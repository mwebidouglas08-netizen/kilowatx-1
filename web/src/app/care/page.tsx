'use client';
import { useState } from 'react';
import { Wrench, Camera, CheckCircle, Clock, AlertTriangle, Star } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

const ISSUE_TYPES = [
  { id: 'cleaning', label: 'Panel Cleaning', est: '$10 - $15', icon: '🧹' },
  { id: 'inverter', label: 'Inverter Error/Beeping', est: '$20 - $50', icon: '⚠️' },
  { id: 'battery', label: 'Battery Not Charging', est: '$30 - $80', icon: '🔋' },
  { id: 'wiring', label: 'Wiring/Fuse Issue', est: '$15 - $40', icon: '🔌' },
  { id: 'other', label: 'Other / Not Sure', est: '$15 - $30', icon: '❓' },
];

export default function CarePage() {
  const [activeTab, setActiveTab] = useState<'request' | 'tracking'>('request');
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [description, setDescription] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handleSubmitRequest = () => {
    setShowConfirmModal(false);
    // In production: POST to /api/v1/care/request
    setToast({ isVisible: true, message: 'Request broadcasted! A technician will quote within 1 hour.', type: 'success' });
    setActiveTab('tracking');
    setSelectedIssue(null);
    setDescription('');
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Wrench className="text-blue-600 h-8 w-8" /> KilowattX Care
        </h1>
        <p className="text-gray-600 mt-2">Verified, escrow-backed solar maintenance and repair. Trust the process, protect your payment.</p>
      </div>

      <div className="flex gap-4 mb-6 border-b border-gray-200">
        <button onClick={() => setActiveTab('request')} className={`pb-3 px-2 font-medium ${activeTab === 'request' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Request Service</button>
        <button onClick={() => setActiveTab('tracking')} className={`pb-3 px-2 font-medium ${activeTab === 'tracking' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Track Active Jobs</button>
      </div>

      {activeTab === 'request' && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold mb-4">1. What seems to be the problem?</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            {ISSUE_TYPES.map((issue) => (
              <button
                key={issue.id}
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
                onClick={() => setShowConfirmModal(true)}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
              >
                <Camera className="h-5 w-5" /> Submit Request & Get Quotes
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'tracking' && (
        <div className="space-y-4">
          {/* Mock Active Job */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-gray-900">Inverter Error/Beeping</h3>
                <p className="text-sm text-gray-500">Requested 2 hours ago</p>
              </div>
              <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                <Clock className="h-3 w-3" /> Awaiting Technician Quote
              </span>
            </div>
            
            {/* Stepper */}
            <div className="flex items-center justify-between mt-6 relative">
              <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-100 -z-10"></div>
              {['Requested', 'Quoted', 'In Progress', 'Done'].map((step, idx) => (
                <div key={step} className="flex flex-col items-center bg-white px-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${idx === 0 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                    {idx === 0 ? <CheckCircle className="h-5 w-5" /> : idx + 1}
                  </div>
                  <span className="text-[10px] mt-1 text-gray-600 font-medium">{step}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-900 text-sm">How Escrow Protects You</h4>
              <p className="text-xs text-blue-700 mt-1">Your payment is held securely by KilowattX. Funds are only released to the technician after you verify the work is completed satisfactorily.</p>
            </div>
          </div>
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
            <button onClick={handleSubmitRequest} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all">
              Confirm & Broadcast
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
