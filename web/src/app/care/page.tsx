'use client';
import { useState, useEffect } from 'react';

import { Wrench, Camera, CheckCircle, Clock, AlertTriangle, DollarSign, User, ArrowRight, Info, Brain, Sparkles, Shield } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { careStore, useCareStore, ServiceRequest } from '@/lib/careStore';
import Link from 'next/link';
import { FadeInText } from '@/components/TextAnimation';
import { GISPairingPanel } from '@/components/GISPairingPanel';
import { ClientMessagesInbox } from '@/components/ClientMessagesInbox';

const ISSUE_TYPES = [
  { id: 'cleaning', label: 'Panel Cleaning', est: '$10 - $15', min: 10, max: 15, icon: '🧹' },
  { id: 'inverter', label: 'Inverter Error/Beeping', est: '$20 - $50', min: 20, max: 50, icon: '⚠️' },
  { id: 'battery', label: 'Battery Not Charging', est: '$30 - $80', min: 30, max: 80, icon: '🔋' },
  { id: 'wiring', label: 'Wiring/Fuse Issue', est: '$15 - $40', min: 15, max: 40, icon: '🔌' },
  { id: 'other', label: 'Other / Not Sure', est: '$15 - $30', min: 15, max: 30, icon: '❓' },
];

function getStatusBadge(status: ServiceRequest['status']) {
  const map = {
    pending: { label: 'Awaiting Quotes', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
    quoted: { label: 'Quote Received', color: 'bg-blue-100 text-blue-800', icon: DollarSign },
    accepted: { label: 'Technician En Route', color: 'bg-purple-100 text-purple-800', icon: User },
    in_progress: { label: 'Work In Progress', color: 'bg-orange-100 text-orange-800', icon: Wrench },
    completed: { label: 'Awaiting Your Approval', color: 'bg-indigo-100 text-indigo-800', icon: CheckCircle },
    approved: { label: 'Paid & Completed', color: 'bg-green-100 text-green-800', icon: CheckCircle },
    disputed: { label: 'Disputed', color: 'bg-red-100 text-red-800', icon: AlertTriangle },
    cancelled: { label: 'Cancelled', color: 'bg-gray-100 text-gray-600', icon: AlertTriangle },
  };
  return map[status] || { label: status, color: 'bg-gray-100 text-gray-700', icon: Info };
}

export default function CarePage() {
  const store = useCareStore();

  const [currentUserId, setCurrentUserId] = useState<string>('user_1');

  useEffect(() => {
    setCurrentUserId(careStore.getState().currentUserId);
  }, []);

  const [activeTab, setActiveTab] = useState<'request' | 'tracking' | 'history'>('tracking');
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [description, setDescription] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const myRequests = store.requests.filter((r) => r.user_id === currentUserId);
  const activeJobs = myRequests.filter((r) => !['approved', 'disputed'].includes(r.status));
  const pastJobs = myRequests.filter((r) => ['approved', 'disputed'].includes(r.status));

  const handleSubmitRequest = () => {
    if (!selectedIssue) return;
    careStore.createRequest(
      selectedIssue.label,
      selectedIssue.icon,
      description,
      selectedIssue.min,
      selectedIssue.max
    );
    setShowConfirmModal(false);
    setToast({ isVisible: true, message: '✅ Request broadcasted! Technicians will quote within 1 hour.', type: 'success' });
    setSelectedIssue(null);
    setDescription('');
    setActiveTab('tracking');
  };

  const handleApproveJob = (req: ServiceRequest) => {
    careStore.approveCompletion(req.id);
    setToast({
      isVisible: true,
      message: `💰 Escrow released! $${((req.quoted_price || 0) * 0.85).toFixed(2)} paid to ${req.technician_name}. Platform fee: $${((req.quoted_price || 0) * 0.15).toFixed(2)}`,
      type: 'success',
    });
  };

  const STEPS = ['Requested', 'Quoted', 'Accepted', 'In Progress', 'Completed', 'Paid'];
  const STATUS_TO_STEP: Record<string, number> = {
    pending: 0, quoted: 1, accepted: 2, in_progress: 3, completed: 4, approved: 5,
  };

  return (
    <div className="min-h-screen bg-gray-50">
    <div className="max-w-5xl mx-auto p-4 sm:p-8">
      {/* Gradient Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl p-6 sm:p-8 mb-8">
        <div className="absolute inset-0">
          <img
            src="https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-900/70" />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-slate-900/40" />
        </div>
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white flex items-center gap-3" aria-label="KilowattX Care">
              <span className="bg-white/15 backdrop-blur p-2 rounded-xl border border-white/20">
                <Wrench className="text-white h-7 w-7" />
              </span>
              KilowattX Care
            </h1>
            <p className="text-slate-200 mt-3 max-w-xl text-sm sm:text-base">
              Verified, escrow-backed solar maintenance. Trust the process, protect your payment.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/care/technician" className="text-xs bg-white text-slate-900 px-3.5 py-1.5 rounded-full font-semibold hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-900">
                🔧 Switch to Technician Portal →
              </Link>
              <Link href="/care/enhanced" className="text-xs bg-white/15 backdrop-blur border border-white/20 text-white px-3.5 py-1.5 rounded-full font-semibold hover:bg-white/25 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-900">
                ✨ Go to Enhanced Care →
              </Link>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-white/80 bg-white/10 backdrop-blur px-3 py-2 rounded-xl border border-white/20 self-start sm:self-center">
            <Shield className="h-4 w-4 text-emerald-300" />
            <span className="font-medium">Escrow Protected</span>
          </div>
        </div>
      </div>

      {/* AI Recommendations Section */}
      <div role="region" aria-label="AI Recommendations" className="mb-8 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-2 rounded-xl">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">AI Recommendations</h2>
            <p className="text-xs text-gray-500">Personalized insights from your service history</p>
          </div>
          <Sparkles className="h-4 w-4 text-blue-500 ml-auto" />
        </div>
        {pastJobs.length > 0 ? (
          <div className="space-y-3">
            <FadeInText delay={100}>
              <div className="flex items-start gap-3 bg-blue-50 p-4 rounded-xl border border-blue-100">
                <div className="bg-blue-100 p-1.5 rounded-lg mt-0.5">
                  <Sparkles className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Preventive Maintenance</p>
                  <p className="text-xs text-gray-600 mt-0.5">Based on your history, we recommend scheduling panel cleaning every 3 months to maintain optimal efficiency.</p>
                </div>
              </div>
            </FadeInText>
            <FadeInText delay={250}>
              <div className="flex items-start gap-3 bg-green-50 p-4 rounded-xl border border-green-100">
                <div className="bg-green-100 p-1.5 rounded-lg mt-0.5">
                  <DollarSign className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Cost Savings</p>
                  <p className="text-xs text-gray-600 mt-0.5">Your average repair cost is ${(pastJobs.reduce((sum, r) => sum + (r.quoted_price || 0), 0) / pastJobs.length).toFixed(0)}, which is 12% below the market average — you're making smart choices.</p>
                </div>
              </div>
            </FadeInText>
            <FadeInText delay={400}>
              <div className="flex items-start gap-3 bg-purple-50 p-4 rounded-xl border border-purple-100">
                <div className="bg-purple-100 p-1.5 rounded-lg mt-0.5">
                  <Shield className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Preventive Plan</p>
                  <p className="text-xs text-gray-600 mt-0.5">You've completed {pastJobs.length} service{pastJobs.length !== 1 ? 's' : ''} this year. Consider a preventive maintenance plan for continued savings.</p>
                </div>
              </div>
            </FadeInText>
          </div>
        ) : (
          <FadeInText delay={100}>
            <div className="flex items-start gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="bg-blue-100 p-1.5 rounded-lg mt-0.5">
                <Sparkles className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">Welcome to KilowattX Care</p>
                <p className="text-xs text-gray-600 mt-0.5">Once you complete your first service, we'll provide personalized AI recommendations to help you save time and money.</p>
              </div>
            </div>
          </FadeInText>
        )}
      </div>

      <GISPairingPanel />
      <ClientMessagesInbox />

      <div role="tablist" aria-label="Care service tabs" className="flex gap-2 p-1 bg-gray-100 rounded-xl mb-6 overflow-x-auto">
        {[
          { id: 'tracking', label: `Active Jobs (${activeJobs.length})` },
          { id: 'request', label: 'Request Service' },
          { id: 'history', label: `History (${pastJobs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              activeTab === tab.id ? 'bg-white shadow-sm text-slate-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'tracking' && (
        <div role="tabpanel" id="panel-tracking" aria-labelledby="tab-tracking" className="space-y-4">
          {activeJobs.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <Wrench className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active jobs</h3>
              <p className="text-gray-500 mb-6">Request a service to get started.</p>
              <button type="button" onClick={() => setActiveTab('request')} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition">
                Request Service
              </button>
            </div>
          ) : (
            activeJobs.map((req) => {
              const badge = getStatusBadge(req.status);
              const currentStep = STATUS_TO_STEP[req.status] ?? 0;
              return (
                <div key={req.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                  <div className="flex justify-between items-start mb-4 flex-wrap gap-2">
                    <div className="flex items-start gap-3">
                      <span className="text-3xl">{req.issue_icon}</span>
                      <div>
                        <h3 className="font-bold text-gray-900">{req.issue_type}</h3>
                        <p className="text-sm text-gray-500">Requested {new Date(req.created_at).toLocaleString()}</p>
                        {req.technician_name && (
                          <p className="text-sm text-blue-600 mt-1 flex items-center gap-1">
                            <User className="h-3 w-3" /> {req.technician_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className={`${badge.color} text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1`}>
                      <badge.icon className="h-3 w-3" /> {badge.label}
                    </span>
                  </div>

                  {req.description && <p className="text-sm text-gray-600 mb-4 italic">"{req.description}"</p>}

                  {/* Improved Progress Stepper — connected dots with labels below */}
                  <div className="relative my-6">
                    <div className="flex justify-between items-start relative">
                      {/* base track line */}
                      <div className="absolute top-4 left-4 right-4 h-1 bg-gray-100 rounded-full" />
                      {/* progress fill */}
                      <div
                        className="absolute top-4 left-4 h-1 bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
                        style={{ width: `calc(${(currentStep / (STEPS.length - 1)) * 100}% - 2rem * ${(currentStep / (STEPS.length - 1))} )`, maxWidth: 'calc(100% - 2rem)' }}
                      />
                      {STEPS.map((step, idx) => {
                        const isDone = idx < currentStep;
                        const isActive = idx === currentStep;
                        const isUpcoming = idx > currentStep;
                        return (
                          <div key={step} className="flex flex-col items-center relative z-10 flex-1">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all border-2 ${
                                isDone
                                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                                  : isActive
                                  ? 'bg-blue-600 border-blue-600 text-white ring-4 ring-blue-100 shadow-md'
                                  : 'bg-white border-gray-200 text-gray-400'
                              }`}
                              aria-current={isActive ? 'step' : undefined}
                            >
                              {isDone ? <CheckCircle className="h-5 w-5" /> : idx + 1}
                            </div>
                            <span className={`text-[10px] sm:text-xs mt-2 font-medium text-center max-w-[60px] sm:max-w-[80px] leading-tight ${isActive ? 'text-slate-900' : isDone ? 'text-emerald-700' : 'text-gray-500'}`}>
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {req.status === 'quoted' && req.quoted_price && (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mt-4">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <p className="text-xs text-blue-700 font-semibold uppercase tracking-wide">Technician Quote</p>
                          <p className="text-2xl font-bold text-blue-900">${req.quoted_price}</p>
                          <p className="text-xs text-blue-600">Estimate was ${req.estimated_min} - ${req.estimated_max}</p>
                        </div>
                        <button type="button" onClick={() => { careStore.acceptQuote(req.id); setToast({ isVisible: true, message: '✅ Quote accepted! Technician is on the way.', type: 'success' }); }} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition flex items-center gap-2 whitespace-nowrap">
                          Accept & Lock in Escrow <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {req.status === 'completed' && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mt-4">
                      <p className="text-sm font-semibold text-indigo-900 mb-3">Technician submitted proof of work:</p>
                      <div className="grid grid-cols-2 gap-3 mb-4">
                        <div>
                          <p className="text-xs text-indigo-700 mb-1">Before</p>
                          <div className="aspect-video bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-400 text-xs">📷 Photo Attached</div>
                        </div>
                        <div>
                          <p className="text-xs text-indigo-700 mb-1">After</p>
                          <div className="aspect-video bg-green-100 rounded-lg flex items-center justify-center text-green-600 text-xs">✅ {req.after_photo || 'Completed'}</div>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <p className="text-lg font-bold text-indigo-900">Total: ${req.quoted_price}</p>
                        <button type="button" onClick={() => handleApproveJob(req)} className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition flex items-center gap-2">
                          <DollarSign className="h-4 w-4" /> Approve & Release Escrow
                        </button>
                      </div>
                    </div>
                  )}

                  {(req.status === 'pending' || req.status === 'quoted') && (
                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Are you sure you want to cancel this request?')) {
                            careStore.updateRequestStatus(req.id, 'cancelled');
                            setToast({ isVisible: true, message: 'Request cancelled.', type: 'info' });
                          }
                        }}
                        aria-label="Cancel Request"
                        className="text-sm text-red-600 hover:text-white hover:bg-red-600 border border-red-200 hover:border-red-600 font-medium flex items-center gap-1 px-4 py-2 rounded-xl transition-all focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                      >
                        <AlertTriangle className="h-4 w-4" /> Cancel Request
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3 mt-6">
            <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900 text-sm">How Escrow Protects You</h4>
              <p className="text-xs text-blue-700 mt-1">Your payment is held securely by KilowattX. Funds are only released to the technician after you verify the work is completed satisfactorily. 15% platform fee applies.</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'request' && (
        <div role="tabpanel" id="panel-request" aria-labelledby="tab-request" className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sm:p-7">
            <h2 className="text-lg font-semibold mb-1 text-gray-900">1. What is affected?</h2>
            <p className="text-xs text-gray-500 mb-4">Pick the closest category — you will describe the actual problem in your own words next. No prices are shown here; technicians quote after reviewing your report.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
              {ISSUE_TYPES.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  role="radio"
                  aria-checked={selectedIssue?.id === issue.id}
                  aria-pressed={selectedIssue?.id === issue.id}
                  onClick={() => setSelectedIssue(issue)}
                  className={`p-4 rounded-xl border text-left transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    selectedIssue?.id === issue.id
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200 shadow-sm'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                  }`}
                >
                  <span className="text-2xl mb-2 block">{issue.icon}</span>
                  <span className="font-medium text-gray-900 text-sm">{issue.label}</span>
                  <span className="text-xs text-gray-500 block mt-1">Quoted by technicians after review</span>
                </button>
              ))}
            </div>

            {selectedIssue && (
              <div className="animate-fade-in-up border-t border-gray-100 pt-6">
                <h2 className="text-lg font-semibold mb-1 text-gray-900">2. Describe what happened</h2>
                <p className="text-xs text-gray-500 mb-3">Required — helps technicians quote accurately. Be specific about symptoms, sounds, or error lights.</p>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                  aria-label="Describe the issue"
                  className="w-full rounded-xl border border-gray-200 bg-white shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 p-3.5 text-sm placeholder:text-gray-400 focus:outline-none transition"
                  rows={4}
                  maxLength={500}
                  placeholder="e.g., The inverter started beeping 3 times and the red light is on..."
                />
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-[11px] text-gray-400">Avoid sharing sensitive personal data. A photo can be added after a technician accepts.</p>
                  <p className="text-[11px] text-gray-400">{description.length}/500</p>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['No power at all', 'Beeping sound', 'Red warning light', 'Burning smell'].map((hint) => (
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
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  disabled={!description.trim()}
                  className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                >
                  <Camera className="h-5 w-5" /> Submit Report & Get Quotes
                </button>
              </div>
            )}
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
            <Shield className="h-5 w-5 text-slate-600 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-900">Escrow protection:</span> All payments are escrow-protected. Funds released only after you approve completion. 15% platform fee.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div role="tabpanel" id="panel-history" aria-labelledby="tab-history" className="space-y-3">
          {pastJobs.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center">
              <Clock className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No completed jobs yet</h3>
              <p className="text-gray-500 mb-6">Your service history will appear here.</p>
              <button type="button" onClick={() => setActiveTab('request')} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition">
                Request Your First Service
              </button>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
                  <div className="text-center py-2 sm:py-0">
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Total Spent</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">${pastJobs.reduce((sum, r) => sum + (r.quoted_price || 0), 0).toFixed(2)}</p>
                  </div>
                  <div className="text-center py-2 sm:py-0">
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Jobs Completed</p>
                    <p className="text-2xl font-bold text-green-600 mt-1">{pastJobs.length}</p>
                  </div>
                  <div className="text-center py-2 sm:py-0">
                    <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">Avg. Cost</p>
                    <p className="text-2xl font-bold text-blue-600 mt-1">${(pastJobs.reduce((sum, r) => sum + (r.quoted_price || 0), 0) / pastJobs.length).toFixed(2)}</p>
                  </div>
                </div>
              </div>
              {pastJobs.map((req) => (
                <div key={req.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex justify-between items-center hover:shadow-md transition">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{req.issue_icon}</span>
                    <div>
                      <p className="font-medium text-gray-900">{req.issue_type}</p>
                      <p className="text-xs text-gray-500">{req.technician_name} • {new Date(req.approved_at || req.created_at).toLocaleDateString()}</p>
                      {req.status === 'disputed' && (
                        <span className="inline-flex items-center gap-1 text-xs text-red-600 mt-1">
                          <AlertTriangle className="h-3 w-3" /> Disputed
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">${req.quoted_price}</p>
                    <p className="text-xs text-gray-500">Paid</p>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {showConfirmModal && (
        <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} title="Confirm Service Request">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
              <div>
                <p className="text-sm text-gray-500">Category:</p>
                <p className="font-bold text-gray-900">{selectedIssue?.label}</p>
              </div>
              {description.trim() && (
                <div>
                  <p className="text-sm text-gray-500">Your report:</p>
                  <p className="text-sm text-gray-800 leading-relaxed">{description.trim()}</p>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-600">By submitting, your report will be sent to verified technicians in your area. They will review it and send quotes — you only pay after approving a completed job.</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowConfirmModal(false)} className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition">
                Cancel
              </button>
              <button type="button" onClick={handleSubmitRequest} className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all">
                Confirm & Broadcast
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
    </div>
  );
}
