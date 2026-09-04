'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, DollarSign, Star, Briefcase, CheckCircle, Upload, Camera, ArrowRight, AlertTriangle, XCircle, UserPlus, LogOut, Bell, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { careStore, useCareStore, useTechnicianStatus, useTechnicianNotifications, ServiceRequest, Technician, Notification } from '@/lib/careStore';

function NotificationBell({ notifications, onMarkRead }: { notifications: Notification[]; onMarkRead: (id: string) => void }) {
  const [showPanel, setShowPanel] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowPanel(!showPanel)}
        className="relative p-2 text-gray-500 hover:text-gray-700 transition"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
      {showPanel && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 max-h-96 overflow-y-auto">
          <div className="p-3 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
            <button type="button" onClick={() => setShowPanel(false)} className="text-gray-400 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-500 text-sm">No notifications yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3 hover:bg-gray-50 transition cursor-pointer ${!notif.read ? 'bg-blue-50/50' : ''}`}
                  onClick={() => { if (!notif.read) onMarkRead(notif.id); }}
                >
                  <div className="flex items-start gap-2">
                    <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${!notif.read ? 'bg-blue-500' : 'bg-gray-300'}`} />
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{notif.title}</p>
                      <p className="text-gray-600 text-xs mt-0.5">{notif.message}</p>
                      <p className="text-gray-400 text-xs mt-1">{new Date(notif.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function TechnicianPortal() {
  const router = useRouter();
  const store = useCareStore();
  const technicianId = careStore.getCurrentTechnicianId();
  const { technician: currentTech, loading: techLoading } = useTechnicianStatus(technicianId);
  const { notifications, loading: notifsLoading } = useTechnicianNotifications(technicianId);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [quoteModal, setQuoteModal] = useState<ServiceRequest | null>(null);
  const [quoteAmount, setQuoteAmount] = useState(0);
  const [photoModal, setPhotoModal] = useState<{ req: ServiceRequest; type: 'before' | 'after' } | null>(null);

  const handleMarkRead = async (id: string) => {
    await careStore.markNotificationRead(id);
  };

  const handleLogout = () => {
    careStore.logout();
    router.push('/care/technician/signup');
  };

  if (techLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading your account...</p>
        </div>
      </div>
    );
  }

  if (!currentTech) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Wrench className="h-8 w-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Technician Portal</h2>
          <p className="text-gray-600 mb-6">
            Access job postings, manage your earnings, and grow your solar maintenance business.
            All technicians must complete KYC verification before accessing the platform.
          </p>
          <Link
            href="/care/technician/signup"
            className="inline-flex items-center justify-center gap-2 w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition"
          >
            <UserPlus className="h-5 w-5" /> Create Technician Account
          </Link>
        </div>
      </div>
    );
  }

  if (currentTech.status === 'pending') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <AlertTriangle className="h-8 w-8 text-yellow-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Under Review</h2>
          <p className="text-gray-600 mb-6">
            Thank you for applying, {currentTech.name}. Our admin team is currently reviewing your KYC documents and certifications. This usually takes 24-48 hours.
          </p>
          <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left text-sm text-gray-600">
            <p><strong>Submitted Specialty:</strong> {currentTech.specialty}</p>
            <p><strong>Status:</strong> <span className="text-yellow-600 font-semibold">Pending Admin Approval</span></p>
          </div>
          {notifications.length > 0 && (
            <div className="mb-6 space-y-2">
              {notifications.slice(0, 2).map((notif) => (
                <div key={notif.id} className={`p-3 rounded-xl text-left text-sm ${notif.type === 'success' ? 'bg-green-50 border border-green-100' : notif.type === 'warning' ? 'bg-yellow-50 border border-yellow-100' : 'bg-blue-50 border border-blue-100'}`}>
                  <p className="font-semibold text-gray-900">{notif.title}</p>
                  <p className="text-gray-600">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-3">
            <Link href="/care/technician/signup" className="text-blue-600 font-medium hover:underline text-sm">Edit Application Details</Link>
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:underline flex items-center justify-center gap-1"
            >
              <LogOut className="h-4 w-4" /> Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (currentTech.status === 'rejected') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="mx-auto h-16 w-16 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <XCircle className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Not Approved</h2>
          <p className="text-gray-600 mb-2">We are unable to approve your application at this time.</p>
          {currentTech.rejection_reason && (
            <div className="bg-red-50 border border-red-100 rounded-xl p-4 mb-6 text-left">
              <p className="text-sm font-semibold text-red-900 mb-1">Reason for Rejection:</p>
              <p className="text-sm text-red-700">{currentTech.rejection_reason}</p>
            </div>
          )}
          {notifications.length > 0 && (
            <div className="mb-6 space-y-2">
              {notifications.slice(0, 2).map((notif) => (
                <div key={notif.id} className="p-3 rounded-xl text-left text-sm bg-yellow-50 border border-yellow-100">
                  <p className="font-semibold text-gray-900">{notif.title}</p>
                  <p className="text-gray-600">{notif.message}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-col gap-3">
            <Link href="/care/technician/signup" className="inline-block bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition text-center">
              Re-apply with Updated Documents
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-red-600 hover:underline flex items-center justify-center gap-1"
            >
              <LogOut className="h-4 w-4" /> Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const availableJobs = store.requests.filter((r) => r.status === 'pending');
  const myQuotedJobs = store.requests.filter((r) => r.technician_id === currentTech.id && r.status === 'quoted');
  const myActiveJobs = store.requests.filter((r) => r.technician_id === currentTech.id && ['accepted', 'in_progress'].includes(r.status));

  const handleSubmitQuote = () => {
    if (!quoteModal) return;
    careStore.submitQuote(quoteModal.id, quoteAmount);
    setToast({ isVisible: true, message: `Quote of $${quoteAmount} sent to customer!`, type: 'success' });
    setQuoteModal(null);
    setQuoteAmount(0);
  };

  const handlePhotoUpload = () => {
    if (!photoModal) return;
    const mockPhoto = `photo_${Date.now()}.jpg`;
    if (photoModal.type === 'before') {
      careStore.startJob(photoModal.req.id, mockPhoto);
      setToast({ isVisible: true, message: 'Before photo uploaded. Job marked in progress.', type: 'success' });
    } else {
      careStore.completeJob(photoModal.req.id, mockPhoto);
      setToast({ isVisible: true, message: 'Job marked complete! Awaiting customer approval.', type: 'success' });
    }
    setPhotoModal(null);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
            <Wrench className="text-slate-900 h-8 w-8" /> Technician Dashboard
          </h1>
          <p className="text-gray-600 mt-2">Welcome back, {currentTech.name}. Here's your active job board.</p>
          <div className="flex items-center gap-4 mt-2">
            <Link href="/care" className="text-xs text-blue-600 hover:underline">Back to Customer View</Link>
            <button
              onClick={handleLogout}
              className="text-xs text-red-600 hover:underline flex items-center gap-1"
            >
              <LogOut className="h-3 w-3" /> Log Out
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell notifications={notifications} onMarkRead={handleMarkRead} />
          <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1.5 rounded-full text-sm font-medium">
            <CheckCircle className="h-4 w-4" /> Verified & Active
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-5 rounded-2xl shadow-sm">
          <DollarSign className="h-6 w-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80">Total Earnings</p>
          <p className="text-2xl font-bold">${currentTech.earnings.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <Star className="h-6 w-6 text-yellow-500 mb-2" />
          <p className="text-xs text-gray-500">Rating</p>
          <p className="text-2xl font-bold text-gray-900">{currentTech.rating > 0 ? currentTech.rating : 'New'}</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <Briefcase className="h-6 w-6 text-blue-500 mb-2" />
          <p className="text-xs text-gray-500">Total Jobs</p>
          <p className="text-2xl font-bold text-gray-900">{currentTech.total_jobs}</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <Wrench className="h-6 w-6 text-purple-500 mb-2" />
          <p className="text-xs text-gray-500">Active Jobs</p>
          <p className="text-2xl font-bold text-gray-900">{myActiveJobs.length}</p>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <span className="bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded-full">{availableJobs.length}</span>
          Available Jobs Nearby
        </h2>
        {availableJobs.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center text-gray-500">No new jobs right now. Check back soon!</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableJobs.map((req) => (
              <div key={req.id} className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition">
                <div className="flex items-start gap-3 mb-3">
                  <span className="text-3xl">{req.issue_icon}</span>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-900">{req.issue_type}</h3>
                    <p className="text-xs text-gray-500">{req.user_name} - {new Date(req.created_at).toLocaleTimeString()}</p>
                  </div>
                </div>
                {req.description && <p className="text-sm text-gray-600 italic mb-3">{req.description}</p>}
                <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                  <p className="text-sm text-gray-600">Est: <span className="font-semibold">${req.estimated_min}-${req.estimated_max}</span></p>
                  <button
                    type="button"
                    onClick={() => { setQuoteModal(req); setQuoteAmount(req.estimated_min); }}
                    className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition flex items-center gap-1"
                  >
                    Submit Quote <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">My Active Jobs</h2>
        {[...myQuotedJobs, ...myActiveJobs].length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-8 text-center text-gray-500">No active jobs yet.</div>
        ) : (
          <div className="space-y-3">
            {[...myQuotedJobs, ...myActiveJobs].map((req) => (
              <div key={req.id} className="bg-white rounded-xl border border-gray-100 p-5 flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{req.issue_icon}</span>
                  <div>
                    <p className="font-semibold text-gray-900">{req.issue_type}</p>
                    <p className="text-xs text-gray-500">{req.user_name} - Quote: <span className="font-bold text-blue-600">${req.quoted_price}</span></p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {req.status === 'accepted' && (
                    <button type="button" onClick={() => setPhotoModal({ req, type: 'before' })} className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-orange-600 transition flex items-center gap-1">
                      <Camera className="h-4 w-4" /> Start Job
                    </button>
                  )}
                  {req.status === 'in_progress' && (
                    <button type="button" onClick={() => setPhotoModal({ req, type: 'after' })} className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition flex items-center gap-1">
                      <CheckCircle className="h-4 w-4" /> Mark Complete
                    </button>
                  )}
                  <span className={`text-xs font-bold px-3 py-2 rounded-full ${
                    req.status === 'quoted' ? 'bg-blue-100 text-blue-800' :
                    req.status === 'accepted' ? 'bg-purple-100 text-purple-800' : 'bg-orange-100 text-orange-800'
                  }`}>
                    {req.status === 'quoted' ? 'Quoted' : req.status === 'accepted' ? 'En Route' : 'Working'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {quoteModal && (
        <Modal isOpen={!!quoteModal} onClose={() => setQuoteModal(null)} title="Submit Your Quote">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="text-sm text-gray-500">Customer Issue:</p>
              <p className="font-bold text-gray-900">{quoteModal.issue_type}</p>
              <p className="text-xs text-gray-500 mt-2">Estimate: ${quoteModal.estimated_min}-${quoteModal.estimated_max}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Quote ($)</label>
              <input type="number" value={quoteAmount} onChange={(e) => setQuoteAmount(Number(e.target.value))} className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border" />
              <p className="text-xs text-gray-500 mt-1">You'll receive 85% after 15% platform fee.</p>
            </div>
            <button type="button" onClick={handleSubmitQuote} className="w-full bg-slate-900 text-white py-3 rounded-xl font-medium hover:bg-slate-800 transition">Send Quote to Customer</button>
          </div>
        </Modal>
      )}

      {photoModal && (
        <Modal isOpen={!!photoModal} onClose={() => setPhotoModal(null)} title={photoModal.type === 'before' ? 'Upload Before Photo' : 'Upload After Photo'}>
          <div className="space-y-4">
            <div className="aspect-video bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition" onClick={handlePhotoUpload}>
              <Upload className="h-10 w-10 text-gray-400 mb-2" />
              <p className="text-sm text-gray-600 font-medium">Click to upload photo</p>
            </div>
            <button type="button" onClick={handlePhotoUpload} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition">
              {photoModal.type === 'before' ? 'Start Job' : 'Mark as Completed'}
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
