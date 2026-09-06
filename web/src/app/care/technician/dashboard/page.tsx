'use client';
import type { Metadata } from 'next';
import { useState, useEffect } from 'react';

export const metadata: Metadata = {
  title: 'Technician Dashboard',
  description: 'Manage your technician applications, track verification status, view notifications, and access your solar maintenance job board.',
};
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, DollarSign, Star, Briefcase, CheckCircle, AlertTriangle, Clock, Bell, X, LogOut, Shield, FileText, Lock } from 'lucide-react';
import { careStore, useTechnicianStatus, useTechnicianNotifications, Notification } from '@/lib/careStore';

function NotificationBell({ notifications, onMarkRead }: { notifications: Notification[]; onMarkRead: (id: string) => void }) {
  const [showPanel, setShowPanel] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button type="button" onClick={() => setShowPanel(!showPanel)} className="relative p-2 text-gray-500 hover:text-gray-700 transition">
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">{unreadCount}</span>
        )}
      </button>
      {showPanel && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-100 z-50 max-h-96 overflow-y-auto">
          <div className="p-3 border-b border-gray-100 flex justify-between items-center">
            <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
            <button type="button" onClick={() => setShowPanel(false)} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-500 text-sm">No notifications yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {notifications.map((notif) => (
                <div key={notif.id} className={`p-3 hover:bg-gray-50 transition cursor-pointer ${!notif.read ? 'bg-blue-50/50' : ''}`} onClick={() => { if (!notif.read) onMarkRead(notif.id); }}>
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

export default function TechnicianDashboard() {
  const router = useRouter();
  const technicianId = careStore.getCurrentTechnicianId();
  const { technician: currentTech, loading: techLoading } = useTechnicianStatus(technicianId);
  const { notifications, loading: notifsLoading } = useTechnicianNotifications(technicianId);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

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
          <p className="text-gray-500">Loading your dashboard...</p>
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
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Account Found</h2>
          <p className="text-gray-600 mb-6">You haven&apos;t registered as a technician yet.</p>
          <Link href="/care/technician/signup" className="inline-flex items-center justify-center gap-2 w-full bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition">
            Create Technician Account
          </Link>
        </div>
      </div>
    );
  }

  const isVerified = currentTech.status === 'approved';
  const isPending = currentTech.status === 'pending';
  const isRejected = currentTech.status === 'rejected';

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
            <Wrench className="text-slate-900 h-8 w-8" /> Technician Dashboard
          </h1>
          <p className="text-gray-600 mt-2">Welcome back, {currentTech.name}</p>
          <div className="flex items-center gap-4 mt-2">
            <Link href="/care" className="text-xs text-blue-600 hover:underline">Back to Customer View</Link>
            <button onClick={handleLogout} className="text-xs text-red-600 hover:underline flex items-center gap-1">
              <LogOut className="h-3 w-3" /> Log Out
            </button>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <NotificationBell notifications={notifications} onMarkRead={handleMarkRead} />
          {isVerified ? (
            <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1.5 rounded-full text-sm font-medium">
              <CheckCircle className="h-4 w-4" /> Verified & Active
            </div>
          ) : isPending ? (
            <div className="flex items-center gap-2 bg-yellow-100 text-yellow-800 px-3 py-1.5 rounded-full text-sm font-medium">
              <Clock className="h-4 w-4" /> Verification Pending
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-red-100 text-red-800 px-3 py-1.5 rounded-full text-sm font-medium">
              <AlertTriangle className="h-4 w-4" /> Application Rejected
            </div>
          )}
        </div>
      </div>

      {/* Verification Status Banner */}
      {!isVerified && (
        <div className={`mb-8 rounded-2xl p-6 ${isPending ? 'bg-yellow-50 border border-yellow-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-start gap-4">
            <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${isPending ? 'bg-yellow-100' : 'bg-red-100'}`}>
              {isPending ? <Clock className="h-6 w-6 text-yellow-600" /> : <AlertTriangle className="h-6 w-6 text-red-600" />}
            </div>
            <div className="flex-1">
              <h3 className={`font-bold text-lg ${isPending ? 'text-yellow-900' : 'text-red-900'}`}>
                {isPending ? 'Account Under Verification' : 'Application Not Approved'}
              </h3>
              {isPending ? (
                <>
                  <p className="text-yellow-700 mt-1">
                    Your application and KYC documents are being reviewed by our admin team. This usually takes 24-48 hours.
                  </p>
                  <div className="mt-3 bg-yellow-100/50 rounded-xl p-3 text-sm">
                    <p className="font-semibold text-yellow-800">What happens next?</p>
                    <ul className="mt-1 space-y-1 text-yellow-700">
                      <li>1. Admin reviews your KYC documents (ID + Certifications)</li>
                      <li>2. You&apos;ll receive an email notification once approved</li>
                      <li>3. Once approved, you can access job postings and start earning</li>
                    </ul>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-red-700 mt-1">
                    {currentTech.rejection_reason || 'Your application was not approved. Please review the feedback and re-apply with updated documents.'}
                  </p>
                  <Link href="/care/technician/signup" className="inline-block mt-3 bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-700 transition">
                    Re-apply with Updated Documents
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className={`p-5 rounded-2xl shadow-sm ${isVerified ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
          <DollarSign className="h-6 w-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80">Total Earnings</p>
          <p className="text-2xl font-bold">${isVerified ? currentTech.earnings.toFixed(2) : '0.00'}</p>
        </div>
        <div className={`p-5 rounded-2xl shadow-sm ${isVerified ? 'bg-white border border-gray-100' : 'bg-gray-100 text-gray-400'}`}>
          <Star className="h-6 w-6 text-yellow-500 mb-2" />
          <p className="text-xs text-gray-500">Rating</p>
          <p className="text-2xl font-bold text-gray-900">{isVerified && currentTech.rating > 0 ? currentTech.rating : 'N/A'}</p>
        </div>
        <div className={`p-5 rounded-2xl shadow-sm ${isVerified ? 'bg-white border border-gray-100' : 'bg-gray-100 text-gray-400'}`}>
          <Briefcase className="h-6 w-6 text-blue-500 mb-2" />
          <p className="text-xs text-gray-500">Total Jobs</p>
          <p className="text-2xl font-bold text-gray-900">{isVerified ? currentTech.total_jobs : 0}</p>
        </div>
        <div className={`p-5 rounded-2xl shadow-sm ${isVerified ? 'bg-white border border-gray-100' : 'bg-gray-100 text-gray-400'}`}>
          <Wrench className="h-6 w-6 text-purple-500 mb-2" />
          <p className="text-xs text-gray-500">Specialty</p>
          <p className="text-lg font-bold text-gray-900">{currentTech.specialty}</p>
        </div>
      </div>

      {/* KYC Status Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
        <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5 text-blue-600" /> KYC Verification Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl border border-green-100">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-semibold text-green-900">Personal Info</p>
              <p className="text-xs text-green-700">Name, Email, Phone</p>
            </div>
          </div>
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${isVerified ? 'bg-green-50 border-green-100' : isPending ? 'bg-yellow-50 border-yellow-100' : 'bg-red-50 border-red-100'}`}>
            {isVerified ? <CheckCircle className="h-5 w-5 text-green-600" /> : isPending ? <Clock className="h-5 w-5 text-yellow-600" /> : <AlertTriangle className="h-5 w-5 text-red-600" />}
            <div>
              <p className={`text-sm font-semibold ${isVerified ? 'text-green-900' : isPending ? 'text-yellow-900' : 'text-red-900'}`}>National ID</p>
              <p className={`text-xs ${isVerified ? 'text-green-700' : isPending ? 'text-yellow-700' : 'text-red-700'}`}>
                {isVerified ? 'Verified' : isPending ? 'Under Review' : 'Not Verified'}
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${isVerified ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-200'}`}>
            {isVerified ? <CheckCircle className="h-5 w-5 text-green-600" /> : <Clock className="h-5 w-5 text-gray-400" />}
            <div>
              <p className={`text-sm font-semibold ${isVerified ? 'text-green-900' : 'text-gray-700'}`}>Certifications</p>
              <p className={`text-xs ${isVerified ? 'text-green-700' : 'text-gray-500'}`}>
                {isVerified ? 'Verified' : 'Pending Review'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Job Access Section */}
      {isVerified ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Job Access</h2>
          <p className="text-gray-600 text-sm mb-4">Your account is verified. You can now access job postings.</p>
          <Link href="/care/technician" className="inline-flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-slate-800 transition">
            <Briefcase className="h-4 w-4" /> Go to Job Board
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
              <Lock className="h-6 w-6 text-gray-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Job Access Locked</h2>
              <p className="text-gray-600 text-sm">You must be verified to access job postings.</p>
            </div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600">
            <p className="font-semibold text-gray-800 mb-1">To unlock job access:</p>
            <ul className="space-y-1">
              <li>1. Complete KYC registration (upload National ID)</li>
              <li>2. Wait for admin verification (24-48 hours)</li>
              <li>3. Once approved, you&apos;ll have full access to the job board</li>
            </ul>
          </div>
        </div>
      )}

      {/* Notifications Section */}
      {notifications.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Bell className="h-5 w-5 text-blue-600" /> Recent Notifications
          </h2>
          <div className="space-y-2">
            {notifications.slice(0, 5).map((notif) => (
              <div key={notif.id} className={`p-4 rounded-xl border ${notif.type === 'success' ? 'bg-green-50 border-green-100' : notif.type === 'warning' ? 'bg-yellow-50 border-yellow-100' : notif.type === 'error' ? 'bg-red-50 border-red-100' : 'bg-blue-50 border-blue-100'}`}>
                <p className="font-semibold text-gray-900 text-sm">{notif.title}</p>
                <p className="text-gray-600 text-xs mt-1">{notif.message}</p>
                <p className="text-gray-400 text-xs mt-1">{new Date(notif.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
