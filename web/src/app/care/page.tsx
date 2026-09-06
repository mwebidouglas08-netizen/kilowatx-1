'use client';
import type { Metadata } from 'next';
import { useState } from 'react';

export const metadata: Metadata = {
  title: 'KilowattX Care — Escrow-Backed Solar Maintenance & Repair',
  description: 'Connect with verified solar technicians, transparent pricing, escrow-backed payments, and guaranteed workmanship for all maintenance and repair jobs.',
};
import { Wrench, Camera, CheckCircle, Clock, AlertTriangle, DollarSign, User, ArrowRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { careStore, useCareStore, ServiceRequest } from '@/lib/careStore';
import Link from 'next/link';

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
  };
  return map[status];
}

export default function CarePage() {
  const store = useCareStore();
  
  // FIX: Get currentUserId directly from the careStore state, not the hook return
  const currentUserId = careStore.getState().currentUserId;

  const [activeTab, setActiveTab] = useState<'request' | 'tracking' | 'history'>('tracking');
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [description, setDescription] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  // FIX: Use the locally defined currentUserId variable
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
    <div className="max-w-5xl mx-auto p-4 sm:p-8">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
          <Wrench className="text-blue-600 h-8 w-8" /> KilowattX Care
        </h1>
        <p className="text-gray-600 mt-2">Verified, escrow-backed solar maintenance. Trust the process, protect your payment.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/care/technician" className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-full hover:bg-slate-800 transition">
            🔧 Switch to Technician Portal →
          </Link>
        </div>
      </div>

      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'tracking', label: `Active Jobs (${activeJobs.length})` },
          { id: 'request', label: 'Request Service' },
          { id: 'history', label: `History (${pastJobs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${
              activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'tracking' && (
        <div className="space-y-4">
          {activeJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Wrench className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active jobs</h3>
              <p className="text-gray-500 mb-6">Request a service to get started.</p>
              <button type="button" onClick={() => setActiveTab('request')} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition">
                Request Service
              </button>
            </div>
          ) : (
            activeJobs.map((req) => {
              const badge = getStatusBadge(req.status);
              const currentStep = STATUS_TO_STEP[req.status] ?? 0;
              return (
                <div key={req.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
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

                  <div className="relative my-6">
                    <div className="absolute top-4 left-0 right-0 h-1 bg-gray-100 -z-0" />
                    <div className="absolute top-4 left-0 h-1 bg-blue-600 -z-0 transition-all duration-500" style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }} />
                    <div className="flex justify-between relative z-10">
                      {STEPS.map((step, idx) => (
                        <div key={step} className="flex flex-col items-center">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                            idx <= currentStep ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
                          }`}>
                            {idx < currentStep ? <CheckCircle className="h-5 w-5" /> : idx + 1}
                          </div>
                          <span className="text-[10px] mt-1 text-gray-600 font-medium text-center max-w-[60px]">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {req.status === 'quoted' && req.quoted_price && (
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mt-4">
                      <div className="flex justify-between items-center mb-3">
                        <div>
                          <p className="text-xs text-blue-700 font-semibold uppercase">Technician Quote</p>
                          <p className="text-2xl font-bold text-blue-900">${req.quoted_price}</p>
                          <p className="text-xs text-blue-600">Estimate was {req.estimated_min}-{req.estimated_max}</p>
                        </div>
                        <button type="button" onClick={() => { careStore.acceptQuote(req.id); setToast({ isVisible: true, message: '✅ Quote accepted! Technician is on the way.', type: 'success' }); }} className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition flex items-center gap-2">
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
                      <div className="flex justify-between items-center">
                        <p className="text-lg font-bold text-indigo-900">Total: ${req.quoted_price}</p>
                        <button type="button" onClick={() => handleApproveJob(req)} className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center gap-2">
                          <DollarSign className="h-4 w-4" /> Approve & Release Escrow
                        </button>
                      </div>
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
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold mb-4">1. What seems to be the problem?</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            {ISSUE_TYPES.map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelectedIssue(issue)}
                className={`p-4 rounded-xl border text-left transition-all ${
                  selectedIssue?.id === issue.id
                    ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                    : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                }`}
              >
                <span className="text-2xl mb-2 block">{issue.icon}</span>
                <span className="font-medium text-gray-900 text-sm">{issue.label}</span>
                <span className="text-xs text-gray-500 block mt-1">Est: {issue.est}</span>
              </button>
            ))}
          </div>

          {selectedIssue && (
            <div className="animate-fade-in-up">
              <h2 className="text-lg font-semibold mb-2">2. Describe the issue (Optional)</h2>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border mb-4"
                rows={3}
                placeholder="e.g., The inverter started beeping 3 times and the red light is on..."
              />
              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
              >
                <Camera className="h-5 w-5" /> Submit Request & Get Quotes
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {pastJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <p className="text-gray-500">No past jobs yet.</p>
            </div>
          ) : (
            pastJobs.map((req) => (
              <div key={req.id} className="bg-white rounded-xl border border-gray-100 p-4 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{req.issue_icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{req.issue_type}</p>
                    <p className="text-xs text-gray-500">{req.technician_name} • {new Date(req.approved_at || req.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-600">${req.quoted_price}</p>
                  <p className="text-xs text-gray-500">Paid</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showConfirmModal && (
        <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} title="Confirm Service Request">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="text-sm text-gray-500">Issue:</p>
              <p className="font-bold text-gray-900">{selectedIssue?.label}</p>
              <p className="text-sm text-gray-500 mt-2">Estimated Range:</p>
              <p className="font-bold text-blue-600">{selectedIssue?.est}</p>
            </div>
            <p className="text-sm text-gray-600">By submitting, your request will be sent to verified technicians in your area. You will only be charged once you approve a quote and the job is completed.</p>
            <button type="button" onClick={handleSubmitRequest} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all">
              Confirm & Broadcast
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
