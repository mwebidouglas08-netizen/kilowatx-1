'use client';
import { useState, useEffect } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Wrench, DollarSign, Star, Briefcase, CheckCircle, AlertTriangle, Clock, Bell, X, LogOut, Shield, FileText, Lock } from 'lucide-react';
import { careStore, useTechnicianStatus, useTechnicianNotifications, Notification } from '@/lib/careStore';

function NotificationBell({ notifications, onMarkRead }: { notifications: Notification[]; onMarkRead: (id: string) => void }) {
  const [showPanel, setShowPanel] = useState(false);
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setShowPanel(!showPanel)}
        className="relative inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={showPanel}
        aria-haspopup="dialog"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Alerts</span>
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white shadow-lg ring-2 ring-slate-900">{unreadCount}</span>
        )}
      </button>
      {showPanel && (
        <div role="dialog" aria-label="Notifications panel" className="absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl z-50 max-h-96 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50/80 p-3">
            <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
            <button type="button" onClick={() => setShowPanel(false)} className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900" aria-label="Close notifications"><X className="h-4 w-4" /></button>
          </div>
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-500 text-sm">No notifications yet</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => { if (!notif.read) onMarkRead(notif.id); }}
                  className={`block w-full p-3 text-left transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-900 ${!notif.read ? 'bg-blue-50/60' : ''}`}
                  aria-label={`Mark notification "${notif.title}" as read`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${!notif.read ? 'bg-blue-500' : 'bg-gray-300'}`} aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">{notif.title}</p>
                      <p className="mt-0.5 text-xs text-gray-600">{notif.message}</p>
                      <p className="mt-1 text-xs text-gray-400">{new Date(notif.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                </button>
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-b-slate-900 mx-auto mb-4" role="status" aria-label="Loading dashboard" />
          <p className="font-medium text-gray-600">Loading your dashboard...</p>
          <p className="mt-1 text-xs text-gray-400">Fetching status, earnings & notifications</p>
        </div>
      </div>
    );
  }

  if (!currentTech) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 sm:p-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-900 to-slate-700 shadow-lg mb-4">
            <Wrench className="h-8 w-8 text-amber-400" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Account Found</h2>
          <p className="text-gray-600 mb-6">You haven&apos;t registered as a technician yet. Create an account to track earnings, jobs and verification.</p>
          <Link href="/care/technician/signup" className="inline-flex items-center justify-center gap-2 w-full bg-slate-900 text-white px-6 py-3 rounded-xl font-medium hover:bg-slate-800 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2" aria-label="Create technician account">
            Create Technician Account
          </Link>
          <Link href="/care" className="mt-3 inline-block text-xs font-medium text-blue-600 hover:underline" aria-label="Back to customer view">
            Back to Customer View
          </Link>
        </div>
      </div>
    );
  }

  const isVerified = currentTech.status === 'approved';
  const isPending = currentTech.status === 'pending';
  const isRejected = currentTech.status === 'rejected';

  return (
    <div className="min-h-screen bg-gray-50">
    <div className="max-w-6xl mx-auto p-4 sm:p-8 flex flex-col gap-6">
      {/* Premium deep-navy header banner */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 sm:h-16 sm:w-16 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-xl sm:text-2xl font-extrabold text-slate-950 shadow-lg" aria-hidden="true">
              {currentTech.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">Technician Dashboard</p>
              <h1 className="mt-1 text-2xl sm:text-3xl font-bold leading-tight">
                Welcome back, {currentTech.name}
              </h1>
              <p className="mt-1 text-sm text-white/70">
                {currentTech.specialty} <span className="mx-1.5 text-white/30" aria-hidden="true">•</span> Member since signup <span className="mx-1.5 text-white/30" aria-hidden="true">•</span> {currentTech.total_jobs} jobs
              </p>
              <div className="mt-3">
                {isVerified ? (
                  <div role="status" className="inline-flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1.5 text-sm font-medium text-emerald-200">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                    </span>
                    <CheckCircle className="h-4 w-4" aria-hidden="true" /> Verified & Active
                  </div>
                ) : isPending ? (
                  <div role="status" className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/15 px-3 py-1.5 text-sm font-medium text-amber-200">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-300" />
                    </span>
                    <Clock className="h-4 w-4" aria-hidden="true" /> Verification Pending
                  </div>
                ) : (
                  <div role="status" className="inline-flex items-center gap-2 rounded-full border border-red-300/30 bg-red-400/15 px-3 py-1.5 text-sm font-medium text-red-200">
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-300 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-red-300" />
                    </span>
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Application Rejected
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <NotificationBell notifications={notifications} onMarkRead={handleMarkRead} />
            <Link href="/care" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900" aria-label="Back to customer view">
              Back to Customer View
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur transition hover:bg-white/20 hover:text-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900" aria-label="Log out of technician account">
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Log Out
            </button>
          </div>
        </div>
      </header>

      {/* Verification Status Banner */}
      {!isVerified && (
        <section aria-live="polite" className={`rounded-2xl border p-6 shadow-sm sm:p-7 ${isPending ? 'border-amber-200 bg-gradient-to-br from-amber-50 to-white' : 'border-red-200 bg-gradient-to-br from-red-50 to-white'}`}>
          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl shadow-sm ${isPending ? 'bg-amber-100' : 'bg-red-100'}`}>
              {isPending ? <Clock className="h-6 w-6 text-amber-600" aria-hidden="true" /> : <AlertTriangle className="h-6 w-6 text-red-600" aria-hidden="true" />}
            </div>
            <div className="flex-1">
              <h3 className={`text-lg font-bold ${isPending ? 'text-amber-900' : 'text-red-900'}`}>
                {isPending ? 'Account Under Verification' : 'Application Not Approved'}
              </h3>
              {isPending ? (
                <>
                  <p className="mt-1 text-sm text-amber-700">
                    Your application and KYC documents are being reviewed by our admin team. This usually takes 24-48 hours.
                  </p>
                  {/* 3-step mini stepper */}
                  <ol className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-0" aria-label="Verification progress">
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm" aria-hidden="true"><CheckCircle className="h-4 w-4" /></span>
                      <span className="text-xs font-semibold text-gray-900">Application</span>
                      <span className="mx-2 hidden h-px flex-1 bg-emerald-200 sm:block" aria-hidden="true" />
                    </li>
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm" aria-hidden="true">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-40" />
                        <Clock className="relative h-4 w-4" />
                      </span>
                      <span className="text-xs font-semibold text-amber-900">KYC Review</span>
                      <span className="mx-2 hidden h-px flex-1 bg-gray-200 sm:block" aria-hidden="true" />
                    </li>
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-gray-400" aria-hidden="true"><Shield className="h-4 w-4" /></span>
                      <span className="text-xs font-semibold text-gray-500">Verified</span>
                    </li>
                  </ol>
                  <div className="mt-4 rounded-xl border border-amber-100 bg-amber-100/50 p-3 text-sm">
                    <p className="font-semibold text-amber-800">What happens next?</p>
                    <ul className="mt-1 space-y-1 text-amber-700">
                      <li>1. Admin reviews your KYC documents (ID + Certifications)</li>
                      <li>2. You&apos;ll receive an email notification once approved</li>
                      <li>3. Once approved, you can access job postings and start earning</li>
                    </ul>
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-1 text-sm text-red-700">
                    {currentTech.rejection_reason || 'Your application was not approved. Please review the feedback and re-apply with updated documents.'}
                  </p>
                  {/* Rejected stepper: back at Application stage */}
                  <ol className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-0" aria-label="Verification progress">
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow-sm" aria-hidden="true"><FileText className="h-4 w-4" /></span>
                      <span className="text-xs font-semibold text-gray-900">Application</span>
                      <span className="mx-2 hidden h-px flex-1 bg-gray-200 sm:block" aria-hidden="true" />
                    </li>
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-red-600" aria-hidden="true"><AlertTriangle className="h-4 w-4" /></span>
                      <span className="text-xs font-semibold text-red-800">KYC Review</span>
                      <span className="mx-2 hidden h-px flex-1 bg-gray-200 sm:block" aria-hidden="true" />
                    </li>
                    <li className="flex flex-1 items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-200 text-gray-400" aria-hidden="true"><Shield className="h-4 w-4" /></span>
                      <span className="text-xs font-semibold text-gray-500">Verified</span>
                    </li>
                  </ol>
                  <Link href="/care/technician/signup" className="mt-4 inline-block rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2" aria-label="Re-apply with updated documents">
                    Re-apply with Updated Documents
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={`rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${isVerified ? 'border-emerald-400/30 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white' : 'border-gray-100 bg-gray-100 text-gray-400'}`}>
          <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${isVerified ? 'bg-white/20' : 'bg-gray-200'}`}>
            <DollarSign className="h-5 w-5 opacity-90" aria-hidden="true" />
          </div>
          <p className={`text-xs font-medium uppercase tracking-wide ${isVerified ? 'text-white/80' : ''}`}>Total Earnings</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight">${isVerified ? currentTech.earnings.toFixed(2) : '0.00'}</p>
          <p className={`mt-1 text-xs ${isVerified ? 'text-white/70' : ''}`}>{isVerified ? 'Paid out to wallet' : 'Locked until verified'}</p>
        </div>
        <div className={`rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${isVerified ? 'border-gray-100 bg-white' : 'bg-gray-100 text-gray-400 border-gray-100'}`}>
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
            <Star className="h-5 w-5 text-amber-500" aria-hidden="true" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Rating</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">
            {isVerified && currentTech.rating > 0 ? currentTech.rating : 'N/A'}
            {isVerified && currentTech.rating > 0 && <span className="text-sm font-semibold text-gray-400"> /5</span>}
          </p>
          <p className="mt-1 text-xs text-gray-500">Across {currentTech.total_jobs} total jobs</p>
        </div>
        <div className={`rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${isVerified ? 'border-gray-100 bg-white' : 'bg-gray-100 text-gray-400 border-gray-100'}`}>
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100">
            <Briefcase className="h-5 w-5 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Total Jobs</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900">{isVerified ? currentTech.total_jobs : 0}</p>
          <p className="mt-1 text-xs text-gray-500">{isVerified ? `${currentTech.total_jobs} jobs completed` : 'Locked until verified'}</p>
        </div>
        <div className={`rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md ${isVerified ? 'border-gray-100 bg-white' : 'bg-gray-100 text-gray-400 border-gray-100'}`}>
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100">
            <Wrench className="h-5 w-5 text-purple-600" aria-hidden="true" />
          </div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Specialty</p>
          <p className="mt-1 truncate text-lg font-extrabold tracking-tight text-gray-900">{currentTech.specialty}</p>
          <p className="mt-1 text-xs text-gray-500">{isVerified ? 'Verified skill' : 'Pending verification'}</p>
        </div>
      </div>

      {/* KYC Status Card */}
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900"><Shield className="h-4.5 w-4.5 text-amber-400" aria-hidden="true" /></span> KYC Verification Status
          </h2>
          <span role="status" className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${isVerified ? 'bg-emerald-100 text-emerald-800' : isPending ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
            {isVerified ? 'Fully verified' : isPending ? 'In review' : 'Action needed'}
          </span>
        </div>
        <div className="relative">
          <div className="absolute left-0 right-0 top-7 hidden h-0.5 bg-gray-100 md:block" aria-hidden="true" />
          <div className="relative grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm" aria-hidden="true"><CheckCircle className="h-5 w-5" /></span>
              <div>
                <p className="text-sm font-bold text-emerald-900">1. Personal Info <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Done</span></p>
                <p className="text-xs text-emerald-700">Name, Email, Phone</p>
              </div>
            </div>
            <div className={`flex items-center gap-3 rounded-2xl border p-4 ${isVerified ? 'border-emerald-100 bg-emerald-50/60' : isPending ? 'border-amber-200 bg-amber-50' : 'border-red-200 bg-red-50'}`}>
              <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full shadow-sm ${isVerified ? 'bg-emerald-500 text-white' : isPending ? 'bg-amber-500 text-white' : 'bg-red-500 text-white'}`} aria-hidden="true">
                {isVerified ? <CheckCircle className="h-5 w-5" /> : isPending ? <Clock className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
              </span>
              <div>
                <p className={`text-sm font-bold ${isVerified ? 'text-emerald-900' : isPending ? 'text-amber-900' : 'text-red-900'}`}>2. National ID <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isVerified ? 'bg-emerald-100 text-emerald-700' : isPending ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-700'}`}>{isVerified ? 'Done' : isPending ? 'Review' : 'Failed'}</span></p>
                <p className={`text-xs ${isVerified ? 'text-emerald-700' : isPending ? 'text-amber-700' : 'text-red-700'}`}>
                  {isVerified ? 'Verified' : isPending ? 'Under Review' : 'Not Verified'}
                </p>
              </div>
            </div>
            <div className={`flex items-center gap-3 rounded-2xl border p-4 ${isVerified ? 'border-emerald-100 bg-emerald-50/60' : isRejected ? 'border-red-200 bg-red-50/60' : 'border-gray-200 bg-gray-50'}`}>
              <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full shadow-sm ${isVerified ? 'bg-emerald-500 text-white' : isRejected ? 'bg-red-100 text-red-500' : 'bg-gray-200 text-gray-400'}`} aria-hidden="true">
                {isVerified ? <CheckCircle className="h-5 w-5" /> : isRejected ? <AlertTriangle className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
              </span>
              <div>
                <p className={`text-sm font-bold ${isVerified ? 'text-emerald-900' : isRejected ? 'text-red-900' : 'text-gray-700'}`}>3. Certifications <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${isVerified ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-500'}`}>{isVerified ? 'Done' : 'Pending'}</span></p>
                <p className={`text-xs ${isVerified ? 'text-emerald-700' : 'text-gray-500'}`}>
                  {isVerified ? 'Verified' : 'Pending Review'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Job Access Section */}
      {isVerified ? (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-xl sm:p-8">
          <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-lg">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">Job Access Unlocked</p>
              <h2 className="mt-1.5 text-xl sm:text-2xl font-bold">Ready to earn, {currentTech.name.split(' ')[0]}?</h2>
              <p className="mt-1.5 text-sm text-white/70">Your account is verified. Browse live requests, accept jobs in your specialty and grow your rating.</p>
              <p className="mt-3 text-xs text-white/60" aria-label="Technician summary">
                ★ {currentTech.rating > 0 ? currentTech.rating : 'New'} rating <span className="mx-1.5 text-white/30" aria-hidden="true">•</span> {currentTech.total_jobs} jobs done <span className="mx-1.5 text-white/30" aria-hidden="true">•</span> {currentTech.specialty}
              </p>
            </div>
            <Link href="/care/technician" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900" aria-label="Go to job board">
              <Briefcase className="h-4 w-4" aria-hidden="true" /> Go to Job Board
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 ring-8 ring-slate-50" aria-hidden="true">
              <Lock className="h-7 w-7 text-slate-500" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Job Access Locked</h2>
              <p className="mt-0.5 text-sm text-gray-600">You must be verified to access job postings. Complete verification to unlock earning.</p>
            </div>
          </div>
          <div className="mt-5 rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-4 sm:p-5 text-sm text-gray-600">
            <p className="font-bold text-gray-800 mb-2.5">To unlock job access:</p>
            <ol className="space-y-2.5">
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white" aria-hidden="true">1</span> Complete KYC registration (upload National ID)</li>
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white" aria-hidden="true">2</span> Wait for admin verification (24-48 hours)</li>
              <li className="flex items-start gap-2.5"><span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white" aria-hidden="true">3</span> Once approved, you&apos;ll have full access to the job board</li>
            </ol>
          </div>
          <div className="mt-4">
            <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-400" aria-disabled="true" title="Verify your account to access the job board">
              <Lock className="h-4 w-4" aria-hidden="true" /> Go to Job Board — Locked
            </span>
            <p className="mt-2 text-xs text-gray-400">Verify your account to access the job board.</p>
          </div>
        </div>
      )}

      {/* Notifications Section */}
      <section aria-label="Recent notifications">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100"><Bell className="h-4.5 w-4.5 text-blue-600" aria-hidden="true" /></span> Recent Notifications
            {notifications.length > 0 && (
              <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white" aria-label={`${notifications.filter(n => !n.read).length} unread notifications`}>
                {notifications.filter(n => !n.read).length} new
              </span>
            )}
          </h2>
          {notifsLoading && <p className="text-xs text-gray-400">Refreshing…</p>}
        </div>
        {notifications.length > 0 ? (
          <div className="space-y-2.5">
            {notifications.slice(0, 5).map((notif) => (
              <button
                key={notif.id}
                type="button"
                onClick={() => { if (!notif.read) handleMarkRead(notif.id); }}
                className="relative block w-full overflow-hidden rounded-xl border border-gray-100 bg-white p-4 pl-5 text-left shadow-sm transition hover:-translate-y-px hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                aria-label={`${notif.read ? 'Viewed notification' : 'Mark as read'}: ${notif.title}`}
              >
                <span className={`absolute inset-y-0 left-0 w-1.5 ${notif.type === 'success' ? 'bg-emerald-400' : notif.type === 'warning' ? 'bg-amber-400' : notif.type === 'error' ? 'bg-red-400' : 'bg-blue-400'}`} aria-hidden="true" />
                <span className="flex items-start justify-between gap-3">
                  <span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                      {!notif.read && <span className="h-2 w-2 rounded-full bg-blue-500" aria-hidden="true" />}
                      {notif.title}
                    </span>
                    <span className="mt-1 block text-xs text-gray-600">{notif.message}</span>
                    <span className="mt-1.5 block text-xs text-gray-400">{new Date(notif.created_at).toLocaleString()}</span>
                  </span>
                  {!notif.read && (
                    <span className="flex-shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">New</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100" aria-hidden="true">
              <Bell className="h-6 w-6 text-slate-400" />
            </div>
            <p className="font-semibold text-gray-900">You&apos;re all caught up</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">Verification updates, job matches and payouts will appear here.</p>
            {isVerified && (
              <Link href="/care/technician" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2" aria-label="Browse jobs">
                <Briefcase className="h-4 w-4" aria-hidden="true" /> Browse Jobs
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
    </div>
  );
}
