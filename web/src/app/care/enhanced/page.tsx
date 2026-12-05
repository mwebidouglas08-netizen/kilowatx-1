'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  Wrench, MapPin, Clock, CheckCircle, XCircle, Star, ArrowRight,
  Shield, AlertTriangle, Send, FileText,
  ChevronDown, ChevronUp, User, RefreshCw, Lock,
  Phone, Award, Search, Users
} from 'lucide-react';
import { serviceRequestStore, useServiceRequest, type ServiceRequestV2, type Quotation, type Priority } from '@/lib/serviceRequestStore';
import { useAIAnalysis } from '@/lib/aiAnalysisStore';
import { escrowStore } from '@/lib/escrowStore';
import { Toast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { gisStore } from '@/lib/gisStore';
import { useRealtimeTechnicians } from '@/lib/careStore';
import { GISPairingPanel } from '@/components/GISPairingPanel';
import { ClientMessagesInbox } from '@/components/ClientMessagesInbox';

type FlowStep = 'create' | 'waiting' | 'quotations' | 'escrow' | 'tracking' | 'review' | 'history';

const ISSUE_TYPES = [
  { id: 'panel_cleaning', label: 'Panel Cleaning', icon: '🧹', est: 'KES 1,000 - 1,500' },
  { id: 'inverter_repair', label: 'Inverter Repair', icon: '⚠️', est: 'KES 2,000 - 5,000' },
  { id: 'battery_replacement', label: 'Battery Issue', icon: '🔋', est: 'KES 3,000 - 8,000' },
  { id: 'wiring_fuse', label: 'Wiring/Fuse', icon: '🔌', est: 'KES 1,500 - 4,000' },
  { id: 'meter_issue', label: 'Meter Problem', icon: '⚡', est: 'KES 1,500 - 3,000' },
  { id: 'other', label: 'Other', icon: '❓', est: 'KES 1,500 - 3,000' },
];

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { value: 'medium', label: 'Medium', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  { value: 'high', label: 'High', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { value: 'emergency', label: 'Emergency', color: 'bg-red-50 text-red-700 border-red-200' },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  open: { label: 'Open', color: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: Clock },
  quoted: { label: 'Quoted', color: 'bg-blue-50 text-blue-700 border-blue-200', icon: FileText },
  accepted: { label: 'Accepted', color: 'bg-purple-50 text-purple-700 border-purple-200', icon: CheckCircle },
  in_progress: { label: 'In Progress', color: 'bg-orange-50 text-orange-700 border-orange-200', icon: Wrench },
  completed: { label: 'Completed', color: 'bg-indigo-50 text-indigo-700 border-indigo-200', icon: CheckCircle },
  approved: { label: 'Approved', color: 'bg-green-50 text-green-700 border-green-200', icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'bg-gray-50 text-gray-500 border-gray-200', icon: XCircle },
  disputed: { label: 'Disputed', color: 'bg-red-50 text-red-700 border-red-200', icon: AlertTriangle },
};

const PROGRESS_STEPS = ['Open', 'Quoted', 'Accepted', 'In Progress', 'Completed', 'Approved'];
const STATUS_TO_STEP: Record<string, number> = {
  open: 0, quoted: 1, accepted: 2, in_progress: 3, completed: 4, approved: 5,
};

function ScoreBar({ score, label, color }: { score: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-gray-500 w-16">{label}</span>
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score * 100}%` }} />
      </div>
      <span className="text-[10px] text-gray-600 w-8 text-right">{(score * 100).toFixed(0)}%</span>
    </div>
  );
}

function QuotationCard({
  quot,
  analysis,
  onSelect,
  selected,
  isRecommended,
}: {
  quot: Quotation;
  analysis?: { scores: { total: number; price: number; rating: number; distance: number; skillsMatch: number; completionRate: number }; pros: string[]; cons: string[] };
  onSelect: () => void;
  selected: boolean;
  isRecommended: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`rounded-xl border-2 p-5 transition-all ${
      selected ? 'border-green-500 bg-green-50' : isRecommended ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white'
    }`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-900">{quot.technician_name}</span>
            {isRecommended && (
              <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full">AI Recommended</span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{quot.estimated_duration}</p>
        </div>
        <p className="text-lg font-bold text-gray-900">KES {quot.amount.toLocaleString()}</p>
      </div>

      {analysis && (
        <div className="mb-3 space-y-1.5">
          <ScoreBar score={analysis.scores.total} label="Total" color="bg-slate-700" />
          <ScoreBar score={analysis.scores.price} label="Price" color="bg-green-500" />
          <ScoreBar score={analysis.scores.rating} label="Rating" color="bg-yellow-500" />
          <ScoreBar score={analysis.scores.distance} label="Distance" color="bg-blue-500" />
          <ScoreBar score={analysis.scores.skillsMatch} label="Skills" color="bg-purple-500" />
        </div>
      )}

      {quot.breakdown?.length > 0 && (
        <div className="mb-3">
          <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded">
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Breakdown ({quot.breakdown.length} items)
          </button>
          {expanded && (
            <div className="mt-2 space-y-1 pl-2">
              {quot.breakdown.map((b: any, i: number) => (
                <div key={i} className="flex justify-between text-xs text-gray-600">
                  <span>{b.label}</span>
                  <span className="font-mono">KES {b.cost.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {analysis && (
        <div className="flex flex-wrap gap-2 mb-3">
          {analysis.pros.slice(0, 3).map((p, i) => (
            <span key={i} className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
              + {p}
            </span>
          ))}
          {analysis.cons.slice(0, 2).map((c, i) => (
            <span key={i} className="text-[10px] bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-200">
              - {c}
            </span>
          ))}
        </div>
      )}

      <button
        onClick={onSelect}
        aria-label={selected ? 'Selected' : 'Accept quotation'}
        className={`w-full py-2.5 text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
          selected ? 'bg-green-600 text-white focus:ring-green-500' : 'bg-slate-900 text-white hover:bg-slate-800 focus:ring-slate-500'
        }`}
      >
        {selected ? 'Selected' : 'Accept Quotation'}
      </button>
    </div>
  );
}

export default function EnhancedCarePage() {
  const [flowStep, setFlowStep] = useState<FlowStep>('history');
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const { request, quotations, loading: requestLoading } = useServiceRequest(activeRequestId);
  const [allRequests, setAllRequests] = useState<ServiceRequestV2[]>([]);
  const [loadingAll, setLoadingAll] = useState(true);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [escrowModal, setEscrowModal] = useState(false);
  const [ratingModal, setRatingModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');

  // Create form state — structured report (no price suggestions)
  const [selectedIssue, setSelectedIssue] = useState<typeof ISSUE_TYPES[number] | null>(null);
  const [issueSummary, setIssueSummary] = useState('');
  const [description, setDescription] = useState('');
  const [onset, setOnset] = useState('today');
  const [priority, setPriority] = useState<Priority>('medium');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [techSearch, setTechSearch] = useState('');
  const [techSpecialtyFilter, setTechSpecialtyFilter] = useState('all');
  const [gisResults, setGisResults] = useState<any[]>([]);
  const [gisSearching, setGisSearching] = useState(false);
  const [gisRadius, setGisRadius] = useState(20);
  const [gisSearched, setGisSearched] = useState(false);

  // Location state
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; address?: string; accuracy?: number; city?: string; region?: string; country?: string; street?: string; postalCode?: string } | null>(null);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // AI Analysis
  const aiAnalysis = useAIAnalysis(quotations.filter((q) => q.status === 'pending'), request?.issue_type || '');

  const allTechnicians = useRealtimeTechnicians();
  const filteredTechs = allTechnicians.filter((t) => {
    if (t.status !== 'approved') return false;
    if (techSpecialtyFilter !== 'all' && t.specialty !== techSpecialtyFilter) return false;
    if (techSearch && !`${t.name} ${t.specialty} ${t.email}`.toLowerCase().includes(techSearch.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    setLoadingAll(true);
    serviceRequestStore.getAllRequests().then((r) => {
      setAllRequests(r);
      setLoadingAll(false);
    }).catch((err) => {
      console.error('Failed to load requests:', err);
      setLoadingAll(false);
      setToast({ isVisible: true, message: 'Failed to load service requests', type: 'error' });
    });
    const unsub = serviceRequestStore.subscribe(() => {
      serviceRequestStore.getAllRequests().then(setAllRequests).catch(console.error);
    });
    return unsub;
  }, []);

  const handleCreateRequest = useCallback(async () => {
    if (!selectedIssue || !description.trim() || !address.trim()) return;
    setSubmitting(true);
    try {
      const fullDescription = issueSummary.trim()
        ? `${issueSummary.trim()}${description.trim() ? ' — ' + description.trim() : ''} [Started: ${onset}]`
        : `${description.trim() || selectedIssue.label} [Started: ${onset}]`;
      const req = await serviceRequestStore.createRequest(
        'current_user', 'You', '+254700000000',
        userLocation?.lat ?? -1.2921, userLocation?.lng ?? 36.8219, address.trim(),
        selectedIssue.label, fullDescription, priority
      );
      // Store notes in the request if provided
      if (notes.trim()) {
        await serviceRequestStore.updateRequest(req.id, { notes: notes.trim() } as any);
      }
      setActiveRequestId(req.id);
      setFlowStep('waiting');
      setToast({ isVisible: true, message: 'Service request created! Waiting for quotations.', type: 'success' });
      setSelectedIssue(null);
      setIssueSummary('');
      setDescription('');
      setOnset('today');
      setAddress('');
      setNotes('');
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Failed to create request', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }, [selectedIssue, issueSummary, description, onset, priority, address, notes, userLocation]);

  const handleAcceptQuotation = useCallback(async (quot: Quotation) => {
    try {
      await serviceRequestStore.acceptQuotation(quot.id, 'current_user');
      setToast({ isVisible: true, message: `Accepted ${quot.technician_name}'s quotation!`, type: 'success' });
      setEscrowModal(true);
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Failed to accept', type: 'error' });
    }
  }, []);

  const handleFundEscrow = useCallback(async () => {
    if (!request) return;
    try {
      const tx = await escrowStore.createEscrow(
        request.id, 'current_user', 'You',
        request.assigned_technician_id || '', request.assigned_technician_name || 'Technician',
        request.final_amount || 0
      );
      await escrowStore.fundEscrow(tx.id, 'MPESA-' + Date.now());
      await escrowStore.holdFunds(tx.id);
      await serviceRequestStore.startJob(request.id, request.assigned_technician_id || '');
      setEscrowModal(false);
      setToast({ isVisible: true, message: 'Escrow funded! Job started.', type: 'success' });
      setFlowStep('tracking');
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Escrow failed', type: 'error' });
    }
  }, [request]);

  const handleSubmitReview = useCallback(async () => {
    if (!request) return;
    try {
      await serviceRequestStore.approveJob(request.id, 'current_user');
      // Store rating and review in the request
      if (rating > 0 || review.trim()) {
        await serviceRequestStore.updateRequest(request.id, {
          rating,
          review: review.trim()
        } as any);
      }
      setRatingModal(false);
      setRating(5);
      setReview('');
      setToast({ isVisible: true, message: 'Job approved! Payment released to technician.', type: 'success' });
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Failed', type: 'error' });
    }
  }, [request, rating, review]);

  const handleDetectLocation = useCallback(async () => {
    setDetectingLocation(true);
    setLocationError(null);
    try {
      const loc = await gisStore.getUserLocation();
      if (loc) {
        const addr = await gisStore.reverseGeocode(loc.lat, loc.lng);
        setUserLocation({
          lat: loc.lat,
          lng: loc.lng,
          address: addr?.formatted || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`,
          accuracy: loc.accuracy,
          city: addr?.city,
          region: addr?.region,
          country: addr?.country,
          street: addr?.street,
          postalCode: addr?.postalCode,
        });
        setToast({ isVisible: true, message: `Location found: ${addr?.formatted?.slice(0, 60) || 'your current position'}`, type: 'success' });
      }
    } catch (err: any) {
      const msg = err?.message || 'Could not detect location. Please enter your address manually.';
      setLocationError(msg);
      setToast({ isVisible: true, message: msg, type: 'error' });
    } finally {
      setDetectingLocation(false);
    }
  }, []);

  const handleFindNearbyTechs = async () => {
    if (!userLocation) {
      setToast({ isVisible: true, message: 'Please detect your location first.', type: 'error' });
      return;
    }
    setGisSearching(true);
    setGisSearched(true);
    try {
      const skills = selectedIssue ? [selectedIssue.label] : undefined;
      const results = await gisStore.findNearbyTechnicians(userLocation.lat, userLocation.lng, gisRadius, skills);
      setGisResults(results);
      if (results.length === 0) {
        setToast({ isVisible: true, message: 'No technicians found within ' + gisRadius + 'km. Try increasing the radius.', type: 'info' });
      } else {
        setToast({ isVisible: true, message: `Found ${results.length} technician(s) within ${gisRadius}km — ranked by distance & skill match.`, type: 'success' });
      }
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Search failed', type: 'error' });
    } finally {
      setGisSearching(false);
    }
  };

  const handleViewRequest = useCallback((req: ServiceRequestV2) => {
    setActiveRequestId(req.id);
    const step = STATUS_TO_STEP[req.status] || 0;
    if (step >= 4) setFlowStep('review');
    else if (step >= 2) setFlowStep('tracking');
    else if (step >= 1) setFlowStep('quotations');
    else setFlowStep('waiting');
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 pb-20">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Wrench className="text-blue-600 h-7 w-7" /> KilowattX Care
        </h1>
        <p className="text-gray-500 mt-1 text-sm">AI-powered service requests with live GIS technician pairing &amp; escrow protection.</p>
      </div>

      {/* Live GIS Nearest Technician Auto-Pairing */}
      <GISPairingPanel />
      <ClientMessagesInbox />

      {/* Location Prompt Banner */}
      {!userLocation && (
        <div className="mb-6 bg-white border border-gray-100 shadow-sm rounded-xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="bg-emerald-100 p-2.5 rounded-xl">
                <MapPin className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 text-sm">Share your location to find nearby technicians</h3>
                <p className="text-xs text-gray-500 mt-0.5">We use your real GPS position to match you with the closest verified professionals.</p>
              </div>
            </div>
            <button
              onClick={handleDetectLocation}
              disabled={detectingLocation}
              aria-label="Detect my precise location"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
            >
              {detectingLocation ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Locating you...
                </>
              ) : (
                <>
                  <MapPin className="h-4 w-4" />
                  Detect My Location
                </>
              )}
            </button>
          </div>
          {locationError && (
            <p className="text-xs text-red-600 mt-3 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{locationError}</p>
          )}
          <p className="text-[11px] text-gray-400 mt-3">Your browser will ask for permission. We only use your location to find nearby technicians — never stored without your request.</p>
        </div>
      )}
      {userLocation && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <div className="bg-emerald-100 p-2 rounded-lg flex-shrink-0">
              <MapPin className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                <CheckCircle className="h-3.5 w-3.5" /> Your precise location
              </p>
              <p className="text-sm text-gray-900 mt-1 leading-snug">{userLocation.address}</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {userLocation.street && <span className="text-[11px] bg-white border border-emerald-100 text-gray-600 px-2 py-0.5 rounded-full">{userLocation.street}</span>}
                {userLocation.city && <span className="text-[11px] bg-white border border-emerald-100 text-gray-600 px-2 py-0.5 rounded-full">{userLocation.city}</span>}
                {userLocation.region && <span className="text-[11px] bg-white border border-emerald-100 text-gray-600 px-2 py-0.5 rounded-full">{userLocation.region}</span>}
                {userLocation.country && <span className="text-[11px] bg-white border border-emerald-100 text-gray-600 px-2 py-0.5 rounded-full">{userLocation.country}</span>}
                {userLocation.postalCode && <span className="text-[11px] bg-white border border-emerald-100 text-gray-600 px-2 py-0.5 rounded-full">{userLocation.postalCode}</span>}
              </div>
              <p className="text-[11px] text-gray-400 mt-2 font-mono">
                {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                {userLocation.accuracy != null && <span> · ±{Math.round(userLocation.accuracy)}m accuracy</span>}
                <span> · High-accuracy GPS</span>
              </p>
            </div>
            <button onClick={() => { setUserLocation(null); setLocationError(null); }} aria-label="Clear location" className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 rounded p-1">
              <XCircle className="h-5 w-5" />
            </button>
          </div>
          <button
            onClick={handleDetectLocation}
            disabled={detectingLocation}
            className="mt-3 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-800 font-medium bg-white border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${detectingLocation ? 'animate-spin' : ''}`} /> Re-detect location
          </button>
        </div>
      )}

      {/* Flow Navigation */}
      <div role="tablist" aria-label="Service request flow" className="flex gap-1 overflow-x-auto pb-2 mb-6 border-b border-gray-200 -mx-4 px-4 sm:mx-0 sm:px-0">
        {([
          { id: 'history' as FlowStep, label: 'My Requests' },
          { id: 'create' as FlowStep, label: '+ New Request' },
        ]).map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={flowStep === t.id}
            aria-controls={`panel-${t.id}`}
            onClick={() => { setFlowStep(t.id); if (t.id === 'history') setActiveRequestId(null); }}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t-lg ${
              flowStep === t.id ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
        {activeRequestId && (
          <>
            {request?.status === 'open' && (
              <button role="tab" id="tab-waiting" aria-selected={flowStep === 'waiting'} aria-controls="panel-waiting" onClick={() => setFlowStep('waiting')} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t-lg ${flowStep === 'waiting' ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500'}`}>
                Waiting
              </button>
            )}
            {(request?.status === 'quoted' || request?.status === 'open') && quotations.some((q) => q.status === 'pending') && (
              <button role="tab" id="tab-quotations" aria-selected={flowStep === 'quotations'} aria-controls="panel-quotations" onClick={() => setFlowStep('quotations')} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t-lg ${flowStep === 'quotations' ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500'}`}>
                Quotations ({quotations.filter((q) => q.status === 'pending').length})
              </button>
            )}
            {['accepted', 'in_progress'].includes(request?.status || '') && (
              <button role="tab" id="tab-tracking" aria-selected={flowStep === 'tracking'} aria-controls="panel-tracking" onClick={() => setFlowStep('tracking')} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t-lg ${flowStep === 'tracking' ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500'}`}>
                Tracking
              </button>
            )}
            {request?.status === 'completed' && (
              <button role="tab" id="tab-review" aria-selected={flowStep === 'review'} aria-controls="panel-review" onClick={() => setFlowStep('review')} className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-t-lg ${flowStep === 'review' ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500'}`}>
                Review
              </button>
            )}
          </>
        )}
      </div>

      {/* Create Request */}
      {flowStep === 'create' && (
        <div role="tabpanel" id="panel-create" aria-labelledby="tab-create" className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Report an Issue</h2>
          <p className="text-xs text-gray-500 -mt-2">Describe what is wrong in your own words — technicians will quote after reviewing your report.</p>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">1</span>
              <h3 className="text-sm font-semibold text-gray-900">What is affected?</h3>
            </div>
            <div>
              <label htmlFor="issue-category" className="text-sm font-medium text-gray-700 mb-1 block">Category</label>
              <select
                id="issue-category"
                value={selectedIssue?.id || ''}
                onChange={(e) => setSelectedIssue(ISSUE_TYPES.find((i) => i.id === e.target.value) || null)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Select a category...</option>
                {ISSUE_TYPES.map((issue) => (
                  <option key={issue.id} value={issue.id}>{issue.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="issue-summary" className="text-sm font-medium text-gray-700 mb-1 block">Short summary</label>
              <input
                id="issue-summary"
                type="text"
                value={issueSummary}
                onChange={(e) => setIssueSummary(e.target.value.slice(0, 80))}
                placeholder="e.g. Inverter beeping with red light"
                maxLength={80}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-[11px] text-gray-400 mt-1 text-right">{issueSummary.length}/80</p>
            </div>
          </div>

          {/* Browse Available Technicians */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-600" /> Available Technicians
                <span className="text-xs font-normal text-gray-500">({filteredTechs.length} verified)</span>
              </h3>
            </div>
            
            {/* Search + Filter */}
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  value={techSearch}
                  onChange={(e) => setTechSearch(e.target.value)}
                  placeholder="Search by name or specialty..."
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <select
                value={techSpecialtyFilter}
                onChange={(e) => setTechSpecialtyFilter(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white sm:w-48"
              >
                <option value="all">All Specialties</option>
                <option value="Inverter Repair">Inverter Repair</option>
                <option value="Panel Cleaning">Panel Cleaning</option>
                <option value="Battery Maintenance">Battery Maintenance</option>
                <option value="Wiring & Installation">Wiring & Installation</option>
                <option value="All Systems">All Systems</option>
              </select>
            </div>

            {/* Technician Grid */}
            {filteredTechs.length === 0 ? (
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-6 text-center">
                <Wrench className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No technicians found. Try adjusting your search or check back soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredTechs.slice(0, 6).map((tech) => (
                  <div key={tech.id} className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md hover:border-blue-100 transition-all">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                          {tech.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-gray-900">{tech.name}</p>
                          <p className="text-xs text-gray-500">{tech.specialty}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2 py-1 rounded-full">
                        <CheckCircle className="h-3 w-3" /> Verified
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" /> {tech.rating.toFixed(1)}</span>
                      <span className="flex items-center gap-1"><Award className="h-3.5 w-3.5" /> {tech.total_jobs} jobs</span>
                      {tech.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {tech.phone.slice(0, 6)}***</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {filteredTechs.length > 6 && (
              <p className="text-xs text-center text-gray-400 mt-2">Showing 6 of {filteredTechs.length} technicians</p>
            )}
            {/* GIS Manual Nearby Search */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="bg-blue-600 p-1.5 rounded-lg"><MapPin className="h-4 w-4 text-white" /></div>
                <h4 className="font-bold text-sm text-gray-900">Find Nearby Technicians (GIS)</h4>
                <span className="text-[11px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Real GPS</span>
              </div>
              <p className="text-xs text-gray-500 mb-3">Uses your precise GPS + Haversine distance + skill matching to rank verified technicians.</p>
              <div className="flex flex-col sm:flex-row gap-2 mb-3">
                <div className="flex items-center gap-2 flex-1">
                  <label className="text-xs font-medium text-gray-600 whitespace-nowrap">Radius:</label>
                  <select value={gisRadius} onChange={(e) => setGisRadius(Number(e.target.value))} className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value={5}>5 km</option>
                    <option value={10}>10 km</option>
                    <option value={20}>20 km</option>
                    <option value={50}>50 km</option>
                    <option value={100}>100 km</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleFindNearbyTechs}
                  disabled={!userLocation || gisSearching}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {gisSearching ? <><RefreshCw className="h-4 w-4 animate-spin" /> Searching...</> : <><Search className="h-4 w-4" /> Find Nearby Technicians</>}
                </button>
              </div>
              {!userLocation && <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Detect your location first to enable GIS search.</p>}
              {gisSearched && gisResults.length > 0 && (
                <div className="space-y-2 mt-3">
                  {gisResults.map((tech: any) => (
                    <div key={tech.technician_id} className="bg-white rounded-xl border border-gray-100 p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">{tech.name.charAt(0).toUpperCase()}</div>
                        <div>
                          <p className="font-semibold text-sm text-gray-900">{tech.name}</p>
                          <p className="text-xs text-gray-500">{tech.specialty} · {tech.distance_km > 0 ? `${tech.distance_km} km away` : 'Nearby'} · {tech.rating.toFixed(1)}★ · {tech.total_jobs} jobs</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-blue-600">{(tech.rank_score * 100).toFixed(0)}% match</p>
                        <p className="text-[10px] text-gray-400">Skill {(tech.skills_match_score * 100).toFixed(0)}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {gisSearched && gisResults.length === 0 && userLocation && !gisSearching && (
                <p className="text-sm text-gray-500 text-center py-3 bg-white rounded-xl border border-gray-100 mt-3">No technicians within {gisRadius}km. Try a larger radius or different specialty.</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">2</span>
              <h3 className="text-sm font-semibold text-gray-900">Describe what happened</h3>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="description" className="text-sm font-medium text-gray-700">Full description</label>
                <span className="text-[11px] text-gray-400">{description.length}/500</span>
              </div>
              <textarea
                id="description"
                placeholder="What happened, and when? Any sounds, smells, error lights, or things you already tried..."
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                rows={4}
                maxLength={500}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {['No power at all', 'Beeping sound', 'Red warning light', 'Burning smell', 'Worked before, stopped today'].map((hint) => (
                  <button
                    key={hint}
                    type="button"
                    onClick={() => setDescription((d) => (d ? d + ' ' : '') + hint + '. ')}
                    className="text-[11px] bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-600 px-2.5 py-1 rounded-full border border-gray-200 transition-colors"
                  >
                    + {hint}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="onset" className="text-sm font-medium text-gray-700 mb-1 block">When did it start?</label>
                <select
                  id="onset"
                  value={onset}
                  onChange={(e) => setOnset(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="this week">This week</option>
                  <option value="longer ago">Longer ago</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">How urgent is it?</label>
                <div className="flex gap-2 flex-wrap pt-1">
                  {PRIORITY_OPTIONS.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPriority(p.value)}
                      aria-pressed={priority === p.value}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        priority === p.value ? p.color + ' ring-2 ring-offset-1 ring-gray-300' : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">3</span>
              <h3 className="text-sm font-semibold text-gray-900">Where & how to reach you</h3>
            </div>
            <div>
              <label htmlFor="address" className="text-sm font-medium text-gray-700 mb-1 block">Service address *</label>
              <input
                id="address"
                type="text"
                placeholder="e.g. Kilimani, Nairobi — estate, road, house no."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label htmlFor="notes" className="text-sm font-medium text-gray-700 mb-1 block">Access notes <span className="font-normal text-gray-400">(optional)</span></label>
              <textarea
                id="notes"
                placeholder="Gate code, best time to visit, who to ask for..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            </div>
            {(selectedIssue || issueSummary || description) && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Your report preview</p>
                <p className="font-semibold text-gray-900">{issueSummary || selectedIssue?.label || 'Untitled issue'}</p>
                <p className="text-xs text-gray-500 mt-0.5">{selectedIssue?.label || 'No category'} · Started {onset} · {PRIORITY_OPTIONS.find((p) => p.value === priority)?.label} priority</p>
                {description && <p className="text-sm text-gray-600 mt-2 leading-relaxed">{description}</p>}
              </div>
            )}
          </div>

          {!userLocation && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>No precise location yet — we will use your entered address and Nairobi as fallback. Tap <strong>Detect My Location</strong> above for accurate nearby matching.</span>
            </div>
          )}
          <button
            onClick={handleCreateRequest}
            disabled={!selectedIssue || !description.trim() || !address.trim() || submitting}
            aria-label="Submit service request"
            className="w-full py-3 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2"
          >
            {submitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      )}

      {/* Waiting for Quotations */}
      {flowStep === 'waiting' && activeRequestId && requestLoading && (
        <div role="tabpanel" id="panel-waiting" aria-labelledby="tab-waiting" className="text-center py-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
            <RefreshCw className="h-8 w-8 text-gray-400 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Loading request...</h2>
        </div>
      )}
      {flowStep === 'waiting' && request && !requestLoading && (
        <div role="tabpanel" id="panel-waiting" aria-labelledby="tab-waiting" className="text-center py-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-yellow-50 mb-4">
            <Clock className="h-8 w-8 text-yellow-600 animate-pulse" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Waiting for Quotations</h2>
          <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
            Your {request.issue_type} request is visible to nearby technicians. They typically respond within 1 hour.
          </p>
          <div className="mt-6 inline-flex items-center gap-2 text-sm text-gray-600 bg-gray-100 px-4 py-2 rounded-full">
            <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
            {quotations.filter((q) => q.status === 'pending').length} quotation(s) received so far
          </div>
          {quotations.filter((q) => q.status === 'pending').length > 0 && (
            <button
              onClick={() => setFlowStep('quotations')}
              aria-label="View quotations"
              className="mt-4 block mx-auto px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              View Quotations
            </button>
          )}
          {(request.status === 'open') && (
            <button
              onClick={async () => {
                if (confirm('Are you sure you want to cancel this request?')) {
                  try {
                    await serviceRequestStore.updateRequest(request.id, { status: 'cancelled' });
                    setToast({ isVisible: true, message: 'Request cancelled.', type: 'info' });
                    setFlowStep('history');
                  } catch (err: any) {
                    setToast({ isVisible: true, message: err.message || 'Failed to cancel', type: 'error' });
                  }
                }
              }}
              aria-label="Cancel request"
              className="mt-3 block mx-auto px-6 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              Cancel Request
            </button>
          )}
        </div>
      )}

      {/* Quotations with AI Analysis */}
      {flowStep === 'quotations' && activeRequestId && requestLoading && (
        <div role="tabpanel" id="panel-quotations" aria-labelledby="tab-quotations" className="text-center py-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
            <RefreshCw className="h-8 w-8 text-gray-400 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Loading quotations...</h2>
        </div>
      )}
      {flowStep === 'quotations' && request && !requestLoading && (
        <div role="tabpanel" id="panel-quotations" aria-labelledby="tab-quotations" className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Quotations</h2>

          {aiAnalysis && (
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-2 mb-2">
                <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-blue-900">AI Analysis</h3>
                  <p className="text-xs text-blue-700 mt-1">{aiAnalysis.summary}</p>
                </div>
              </div>
              <p className="text-xs text-blue-800 bg-blue-100/50 p-2 rounded-lg mt-2">{aiAnalysis.recommendation}</p>
            </div>
          )}

          <div className="space-y-3">
            {quotations
              .filter((q) => q.status === 'pending')
              .sort((a, b) => {
                const aScore = aiAnalysis?.analyses.find((an) => an.quotationId === a.id)?.scores.total || 0;
                const bScore = aiAnalysis?.analyses.find((an) => an.quotationId === b.id)?.scores.total || 0;
                return bScore - aScore;
              })
              .map((quot) => {
                const analysis = aiAnalysis?.analyses.find((an) => an.quotationId === quot.id);
                const isRecommended = aiAnalysis?.bestValue?.quotationId === quot.id;
                return (
                  <QuotationCard
                    key={quot.id}
                    quot={quot}
                    analysis={analysis}
                    onSelect={() => handleAcceptQuotation(quot)}
                    selected={false}
                    isRecommended={!!isRecommended}
                  />
                );
              })}
            {quotations.filter((q) => q.status === 'pending').length === 0 && (
              <p className="text-center text-gray-400 text-sm py-8">No pending quotations.</p>
            )}
          </div>
        </div>
      )}

      {/* Job Tracking */}
      {flowStep === 'tracking' && activeRequestId && requestLoading && (
        <div role="tabpanel" id="panel-tracking" aria-labelledby="tab-tracking" className="text-center py-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
            <RefreshCw className="h-8 w-8 text-gray-400 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Loading job details...</h2>
        </div>
      )}
      {flowStep === 'tracking' && request && !requestLoading && (
        <div role="tabpanel" id="panel-tracking" aria-labelledby="tab-tracking" className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Track Job</h2>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 bg-purple-100 rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">{request.assigned_technician_name || 'Technician'}</p>
                <p className="text-xs text-gray-500">Assigned technician</p>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              {PROGRESS_STEPS.map((step, i) => {
                const currentStep = STATUS_TO_STEP[request.status] || 0;
                const isActive = i === currentStep;
                const isDone = i < currentStep;
                return (
                  <div key={step} className="relative flex flex-col items-center flex-1">
                    <div className={`w-3 h-3 rounded-full ${
                      isDone ? 'bg-green-500' : isActive ? 'bg-blue-500 ring-4 ring-blue-100' : 'bg-gray-200'
                    }`} />
                    <span className={`text-[9px] mt-1 text-center ${isActive ? 'text-blue-600 font-semibold' : isDone ? 'text-green-600' : 'text-gray-400'}`}>
                      {step}
                    </span>
                    {i < PROGRESS_STEPS.length - 1 && (
                      <div className={`absolute top-1.5 left-1/2 h-0.5 w-full ${i < currentStep ? 'bg-green-500' : 'bg-gray-200'}`} />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Issue</span>
                <span className="font-medium text-gray-900">{request.issue_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Amount</span>
                <span className="font-medium text-gray-900">KES {(request.final_amount || 0).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_CONFIG[request.status]?.color}`}>
                  {STATUS_CONFIG[request.status]?.label}
                </span>
              </div>
            </div>

            {request.status === 'completed' && (
              <button
                onClick={() => setRatingModal(true)}
                aria-label="Approve and release payment"
                className="w-full mt-4 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              >
                Approve & Release Payment
              </button>
            )}
          </div>
        </div>
      )}

      {/* Review */}
      {flowStep === 'review' && activeRequestId && requestLoading && (
        <div role="tabpanel" id="panel-review" aria-labelledby="tab-review" className="text-center py-12">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gray-100 mb-4">
            <RefreshCw className="h-8 w-8 text-gray-400 animate-spin" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Loading review...</h2>
        </div>
      )}
      {flowStep === 'review' && request && !requestLoading && (
        <div role="tabpanel" id="panel-review" aria-labelledby="tab-review" className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Job Complete</h2>
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
            <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-green-900">Payment Released</h3>
            <p className="text-sm text-green-700 mt-1">
              KES {(request.final_amount || 0).toLocaleString()} paid to {request.assigned_technician_name}
            </p>
            <button
              onClick={() => setRatingModal(true)}
              aria-label="Rate and review service"
              className="mt-4 px-6 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2 transition"
            >
              Rate & Review
            </button>
          </div>
        </div>
      )}

      {/* Request History */}
      {flowStep === 'history' && (
        <div role="tabpanel" id="panel-history" aria-labelledby="tab-history" className="space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Service History</h2>
          {loadingAll ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse h-20 bg-gray-100 rounded-xl" />
              ))}
            </div>
          ) : allRequests.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-100 shadow-sm">
              <Wrench className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 text-sm">No service requests yet.</p>
              <button
                onClick={() => setFlowStep('create')}
                aria-label="Create your first request"
                className="mt-3 px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"
              >
                Create Your First Request
              </button>
            </div>
          ) : (
            allRequests.map((req) => {
              const cfg = STATUS_CONFIG[req.status] || STATUS_CONFIG.open;
              const StatusIcon = cfg.icon;
              return (
                <button
                  key={req.id}
                  onClick={() => handleViewRequest(req)}
                  className="w-full text-left bg-white rounded-xl border border-gray-100 shadow-sm p-4 hover:shadow-md transition-shadow focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-900 truncate">{req.issue_type}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${cfg.color}`}>
                          {cfg.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {req.location_address}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(req.created_at).toLocaleDateString()} · KES {(req.final_amount || 0).toLocaleString()}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Escrow Modal */}
      <Modal isOpen={escrowModal} onClose={() => setEscrowModal(false)} title="Fund Escrow">
        <div className="p-6 max-w-sm mx-auto">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-blue-100 mb-3">
              <Lock className="h-7 w-7 text-blue-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Fund Escrow</h3>
            <p className="text-sm text-gray-500 mt-1">
              Your payment of KES {(request?.final_amount || 0).toLocaleString()} will be held in escrow until the job is completed.
            </p>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 mb-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-500">Amount</span>
              <span className="font-semibold">KES {(request?.final_amount || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Platform Fee (15%)</span>
              <span className="text-gray-700">KES {((request?.final_amount || 0) * 0.15).toFixed(0)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2">
              <span className="text-gray-500">Technician Receives</span>
              <span className="font-semibold text-green-600">KES {((request?.final_amount || 0) * 0.85).toFixed(0)}</span>
            </div>
          </div>
          <button
            onClick={handleFundEscrow}
            aria-label="Fund escrow and start job"
            className="w-full py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Fund & Start Job
          </button>
        </div>
      </Modal>

      {/* Rating Modal */}
      <Modal isOpen={ratingModal} onClose={() => setRatingModal(false)} title="Rate Service">
        <div className="p-6 max-w-sm mx-auto">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Rate Service</h3>
          <div className="flex justify-center gap-2 mb-4">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => setRating(s)} aria-label={`Rate ${s} star${s !== 1 ? 's' : ''}`} className="focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2 rounded">
                <Star className={`h-8 w-8 ${s <= rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} />
              </button>
            ))}
          </div>
          <textarea
            placeholder="Leave a review..."
            value={review}
            onChange={(e) => setReview(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none mb-4"
          />
          <button
            onClick={handleSubmitReview}
            aria-label="Submit review"
            className="w-full py-3 bg-green-600 text-white font-medium rounded-xl hover:bg-green-700 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
          >
            Submit Review
          </button>
        </div>
      </Modal>

      <Toast isVisible={toast.isVisible} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, isVisible: false })} />
    </div>
  );
}
