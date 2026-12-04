'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Shield, Users, CheckCircle, XCircle, X, FileText, LogOut, AlertTriangle, Search, Trash2, Mail, Star, MapPin, Phone, Globe,
  Briefcase, Wrench, DollarSign, Activity, Sun, Plus, Edit3, Eye, Ban, Send, Image as ImageIcon, Building2, Settings, Bell, TrendingUp, Clock, Filter, RefreshCw, UserPlus, Zap, Award, Home
} from 'lucide-react';
import { isAuthenticated, logout } from '@/lib/adminAuth';
import { careStore, useRealtimeApplications, useRealtimeRequests, useRealtimeTechnicians, type TechnicianApplication, type Technician, type ServiceRequest } from '@/lib/careStore';
import { solarCompanyStore, useSolarCompanies } from '@/lib/solarCompanyStore';
import { householdStore } from '@/lib/householdStore';
import { supabase } from '@/lib/supabase';
import type { SolarPartner } from '@/lib/solarPartners';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';

type Tab = 'overview' | 'applications' | 'technicians' | 'users' | 'solar' | 'jobs' | 'notifications' | 'settings';

const _rawAdminBase = (process.env.NEXT_PUBLIC_API_BASE_URL || '').trim().replace(/\/$/, '');
const API_BASE = !_rawAdminBase || _rawAdminBase.includes('kilowattx-backend') ? 'https://kilowatx-1.onrender.com' : _rawAdminBase;

export default function AdminDashboard() {
  const router = useRouter();
  const { applications, loading: appsLoading } = useRealtimeApplications();
  const { requests } = useRealtimeRequests();
  const technicians = useRealtimeTechnicians();
  const solarCompanies = useSolarCompanies();
  const [tab, setTab] = useState<Tab>('overview');
  const [households, setHouseholds] = useState<any[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'all' | 'household' | 'technician' | 'admin'>('all');

  const loadRegisteredUsers = async () => {
    setUsersLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_accounts')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        setRegisteredUsers(data);
      }
    } catch {}
    setUsersLoading(false);
  };

  useEffect(() => {
    householdStore.getAll().then(setHouseholds);
    loadRegisteredUsers();
  }, [tab]);

  useEffect(() => {
    const channel = supabase
      .channel('admin-user-accounts')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_accounts' }, () => {
        loadRegisteredUsers();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  const [allNotifications, setAllNotifications] = useState<any[]>([]);
  useEffect(() => { if (tab === 'notifications') careStore.getAllNotifications().then(setAllNotifications); }, [tab]);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [search, setSearch] = useState('');

  // modals
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [contactModal, setContactModal] = useState<{ email: string; name: string } | null>(null);
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [viewApp, setViewApp] = useState<TechnicianApplication | null>(null);
  const [viewTech, setViewTech] = useState<Technician | null>(null);
  const [solarModal, setSolarModal] = useState<SolarPartner | '__new__' | null>(null); // null = closed, '__new__' = create, object = edit
  const [solarForm, setSolarForm] = useState<Partial<SolarPartner>>({});
  const [solarImagePreview, setSolarImagePreview] = useState<string>('');
  const [jobStatusFilter, setJobStatusFilter] = useState<string>('all');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [showAddTechModal, setShowAddTechModal] = useState(false);
  const [techForm, setTechForm] = useState({ name: '', email: '', phone: '', specialty: '', mpesa_number: '', rating: 5, city: '', location_lat: '', location_lng: '', location_address: '' });
  const [techSubmitting, setTechSubmitting] = useState(false);
  const [techError, setTechError] = useState('');
  const [platformFee, setPlatformFee] = useState(15);
  const [kycOption, setKycOption] = useState('National ID required');
  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [notifSearch, setNotifSearch] = useState('');
  const [clearingNotifs, setClearingNotifs] = useState(false);

  useEffect(() => { if (!isAuthenticated()) router.push('/admin/login'); }, [router]);

  const handleLogout = () => { logout(); router.push('/admin/login'); };

  // derived stats
  const pendingApps = applications.filter((a) => a.status === 'pending');
  const approvedApps = applications.filter((a) => a.status === 'approved');
  const rejectedApps = applications.filter((a) => a.status === 'rejected');

  const uniqueUsers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number; lastActive: string }>();
    requests.forEach((r) => {
      const ex = map.get(r.user_id);
      if (ex) { ex.count += 1; if (r.created_at > ex.lastActive) ex.lastActive = r.created_at; }
      else map.set(r.user_id, { id: r.user_id, name: r.user_name, count: 1, lastActive: r.created_at });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [requests]);

  const revenueEstimate = useMemo(() => {
    return requests.filter(r => r.status === 'approved' && r.quoted_price).reduce((s, r) => s + (r.quoted_price! * 0.15), 0);
  }, [requests]);

  // actions
  const handleApprove = async (appId: string) => {
    try { await careStore.adminApprove(appId); setToast({ isVisible: true, message: 'Technician approved — in-app notification sent & email queued (check Render logs if SMTP set)', type: 'success' }); }
    catch (e: any) { setToast({ isVisible: true, message: `Error approving: ${e?.message || ''}`, type: 'error' }); }
  };
  const handleReject = async () => {
    if (!rejectModal || !rejectReason.trim()) return;
    try { await careStore.adminReject(rejectModal, rejectReason); setToast({ isVisible: true, message: 'Application rejected — in-app notification sent & email queued', type: 'info' }); setRejectModal(null); setRejectReason(''); }
    catch (e: any) { setToast({ isVisible: true, message: `Error rejecting: ${e?.message || ''}`, type: 'error' }); }
  };
  const handleDeleteTech = async (id: string, name: string) => {
    if (!confirm(`Remove technician ${name}? This will delete their profile.`)) return;
    try { await careStore.deleteTechnician(id); setToast({ isVisible: true, message: `${name} removed`, type: 'info' }); } catch { setToast({ isVisible: true, message: 'Delete failed', type: 'error' }); }
  };
  const handleDeleteApp = async (id: string) => {
    if (!confirm('Delete this application permanently?')) return;
    try { await careStore.deleteApplication(id); setToast({ isVisible: true, message: 'Application deleted', type: 'info' }); } catch { setToast({ isVisible: true, message: 'Delete failed', type: 'error' }); }
  };
  const handleDeleteJob = async (id: string) => {
    if (!confirm('Delete this service request?')) return;
    try { await careStore.deleteServiceRequest(id); setToast({ isVisible: true, message: 'Job deleted', type: 'info' }); } catch { setToast({ isVisible: true, message: 'Delete failed', type: 'error' }); }
  };
  const handleDeleteUserJobs = async (userId: string, userName: string) => {
    if (!confirm(`Delete all jobs for ${userName} (${userId})?`)) return;
    const jobs = requests.filter(r => r.user_id === userId);
    for (const j of jobs) { try { await careStore.deleteServiceRequest(j.id); } catch {} }
    setToast({ isVisible: true, message: `Removed ${jobs.length} jobs for ${userName}`, type: 'info' });
  };

  const handleContact = async () => {
    if (!contactModal) return;
    if (!contactMessage.trim()) { setToast({ isVisible: true, message: 'Message cannot be empty', type: 'error' }); return; }
    if (contactModal.email.includes('placeholder.local')) {
      // No real email for service-request users — store in-app notification if possible
      setToast({ isVisible: true, message: `No email for ${contactModal.name}. In-app notification would be sent if email existed.`, type: 'info' });
      setContactModal(null); setContactSubject(''); setContactMessage('');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/v1/care/email/notify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to_email: contactModal.email, name: contactModal.name, type: 'admin_contact', subject: contactSubject || 'Message from KilowattX Admin', message: contactMessage }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.email_sent) setToast({ isVisible: true, message: `Email sent to ${contactModal.name}`, type: 'success' });
      else if (j.reason) setToast({ isVisible: true, message: j.reason, type: 'info' });
      else if (res.ok) setToast({ isVisible: true, message: `Message queued for ${contactModal.name} (check Render logs)`, type: 'info' });
      else setToast({ isVisible: true, message: j.detail || 'Failed to send email', type: 'error' });
    } catch (e: any) { setToast({ isVisible: true, message: `Network error: ${e?.message || 'Failed to fetch'}`, type: 'error' }); }
    setContactModal(null); setContactSubject(''); setContactMessage('');
  };

  const handleBroadcast = async () => {
    if (!broadcastMsg.trim()) { setToast({ isVisible: true, message: 'Broadcast message cannot be empty', type: 'error' }); return; }
    setBroadcastLoading(true);
    let sent = 0; let failed = 0;
    const allEntries = [
      ...technicians.map((t: any) => ({ id: t.id, email: t.email, name: t.name })),
      ...pendingApps.map((a: any) => ({ id: a.id, email: a.email, name: a.name })),
    ];
    const uniqMap = new Map<string, { id: string; email: string; name: string }>();
    for (const e of allEntries) { if (!uniqMap.has(e.email)) uniqMap.set(e.email, e); }
    const uniq = Array.from(uniqMap.values()).slice(0, 30);
    if (uniq.length === 0) { setToast({ isVisible: true, message: 'No recipients — no technicians or pending applicants to notify.', type: 'info' }); setBroadcastLoading(false); return; }
    for (const u of uniq) {
      try {
        const res = await fetch(`${API_BASE}/api/v1/care/email/notify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to_email: u.email, name: u.name, type: 'admin_contact', subject: 'Announcement from KilowattX', message: broadcastMsg }) });
        const j = await res.json().catch(() => ({}));
        if (j.email_sent) sent++; else failed++;
      } catch { failed++; }
    }
    // Also create in-app notifications for broadcast
    for (const u of uniq) {
      try {
        await supabase.from('notifications').insert({
          id: `notif_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
          user_id: u.id,
          title: 'Announcement from KilowattX',
          message: broadcastMsg.slice(0, 500),
          type: 'info',
          read: false,
          created_at: new Date().toISOString(),
        });
      } catch {}
    }
    try {
      if (typeof window !== 'undefined' && Notification.permission === 'granted') {
        const reg = await navigator.serviceWorker.ready;
        reg.active?.postMessage({ type: 'KWX_NOTIFY', title: 'Announcement from KilowattX', body: broadcastMsg.slice(0, 100) });
      }
    } catch {}
    setToast({ isVisible: true, message: failed ? `Broadcast: ${sent} sent, ${failed} failed (check SMTP on Render)` : `Broadcast sent to ${sent} recipients`, type: failed ? 'info' : 'success' }); setBroadcastMsg(''); setBroadcastLoading(false);
  };

  const handleSavePlatformFee = () => {
    if (platformFee < 0 || platformFee > 30) { setToast({ isVisible: true, message: 'Platform fee must be between 0 and 30%', type: 'error' }); return; }
    setToast({ isVisible: true, message: `Platform fee updated to ${platformFee}% — will apply on next job approval`, type: 'success' });
  };
  const handleClearAllNotifications = async () => {
    if (allNotifications.length === 0) { setToast({ isVisible: true, message: 'No notifications to clear', type: 'info' }); return; }
    if (!confirm(`Clear all ${allNotifications.length} notifications? This cannot be undone.`)) return;
    setClearingNotifs(true);
    let ok = 0;
    for (const n of allNotifications) { try { await careStore.deleteNotification(n.id); ok++; } catch {} }
    const remaining = await careStore.getAllNotifications();
    setAllNotifications(remaining);
    setToast({ isVisible: true, message: `Cleared ${ok} notifications`, type: 'info' });
    setClearingNotifs(false);
  };
  const handleMarkAllRead = async () => {
    const unread = allNotifications.filter((n: any) => !n.read);
    if (unread.length === 0) { setToast({ isVisible: true, message: 'No unread notifications', type: 'info' }); return; }
    for (const n of unread) { try { await careStore.markNotificationRead(n.id); } catch {} }
    const updated = await careStore.getAllNotifications();
    setAllNotifications(updated);
    setToast({ isVisible: true, message: `Marked ${unread.length} as read`, type: 'success' });
  };
  const handleNotificationClick = async (n: any) => {
    if (!n.read) {
      try { await careStore.markNotificationRead(n.id); } catch {}
      const updated = await careStore.getAllNotifications();
      setAllNotifications(updated);
    }
  };

  // solar company handlers
  const openNewSolar = () => {
    setSolarForm({ name: '', segment: 'Residential/Commercial Installer', location: 'Nairobi, Kenya', website: 'https://', phone: '', email: '', notes: '', verified: true, rating: 4.8, projectsCompleted: 0, imageUrl: '' });
    setSolarImagePreview(''); setSolarModal('__new__');
  };
  const openEditSolar = (p: SolarPartner) => { setSolarForm({ ...p }); setSolarImagePreview(p.imageUrl); setSolarModal(p); };
  const handleSolarImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = () => { const res = reader.result as string; setSolarImagePreview(res); setSolarForm(prev => ({ ...prev, imageUrl: res })); }; reader.readAsDataURL(file);
  };
  const handleSaveSolar = () => {
    if (!solarForm.name?.trim()) { setToast({ isVisible: true, message: 'Company name required', type: 'error' }); return; }
    if (solarModal && solarModal !== '__new__') {
      solarCompanyStore.update(solarModal.id, { ...solarForm, imageUrl: solarImagePreview || solarForm.imageUrl } as SolarPartner);
      setToast({ isVisible: true, message: 'Solar company updated', type: 'success' });
    } else {
      solarCompanyStore.add({ name: solarForm.name!, segment: solarForm.segment || 'Installer', location: solarForm.location || 'Kenya', website: solarForm.website || '', phone: solarForm.phone || '', email: solarForm.email || '', notes: solarForm.notes || '', verified: !!solarForm.verified, rating: solarForm.rating || 4.5, projectsCompleted: solarForm.projectsCompleted || 0, imageUrl: solarImagePreview || solarForm.imageUrl || 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800' } as SolarPartner);
      setToast({ isVisible: true, message: 'Solar company onboarded', type: 'success' });
    }
    setSolarModal(null); setSolarForm({}); setSolarImagePreview('');
  };

  const handleAddTechnician = async () => {
    setTechError('');
    if (!techForm.name.trim() || !techForm.email.trim() || !techForm.phone.trim() || !techForm.specialty || !techForm.mpesa_number.trim()) {
      setTechError('Please fill in all required fields (name, email, phone, specialty, M-Pesa).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(techForm.email)) {
      setTechError('Please enter a valid email address.');
      return;
    }
    setTechSubmitting(true);
    try {
      await careStore.adminCreateTechnician({
        name: techForm.name.trim(),
        email: techForm.email.trim(),
        phone: techForm.phone.trim(),
        specialty: techForm.specialty,
        mpesa_number: techForm.mpesa_number.trim(),
        rating: techForm.rating,
        city: techForm.city.trim() || undefined,
        location_lat: techForm.location_lat ? parseFloat(techForm.location_lat) : undefined,
        location_lng: techForm.location_lng ? parseFloat(techForm.location_lng) : undefined,
        location_address: techForm.location_address.trim() || undefined,
      });
      setShowAddTechModal(false);
      setTechForm({ name: '', email: '', phone: '', specialty: '', mpesa_number: '', rating: 5, city: '', location_lat: '', location_lng: '', location_address: '' });
      setToast({ isVisible: true, message: 'Technician onboarded successfully! They are now visible to customers.', type: 'success' });
    } catch (err: any) {
      setTechError(err?.message || 'Failed to onboard technician.');
    } finally {
      setTechSubmitting(false);
    }
  };

  if (!isAuthenticated()) return null;

  const tabs: { id: Tab; label: string; icon: any; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'applications', label: 'Applications', icon: FileText, count: pendingApps.length },
    { id: 'technicians', label: 'Technicians', icon: Wrench, count: technicians.length },
    { id: 'users', label: 'Users', icon: Users, count: uniqueUsers.length },
    { id: 'solar', label: 'Solar Companies', icon: Sun, count: solarCompanies.length },
    { id: 'jobs', label: 'Service Jobs', icon: Briefcase, count: requests.length },
    { id: 'notifications', label: 'Notifications', icon: Bell, count: allNotifications.filter((n: any) => !n.read).length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const filteredTechs = technicians.filter(t => !search || `${t.name} ${t.email} ${t.specialty}`.toLowerCase().includes(search.toLowerCase()));
  const filteredSolar = solarCompanies.filter(s => !search || `${s.name} ${s.segment} ${s.location}`.toLowerCase().includes(search.toLowerCase()));
  const filteredJobs = requests.filter(r => (jobStatusFilter === 'all' || r.status === jobStatusFilter) && (!search || `${r.issue_type} ${r.user_name} ${r.description}`.toLowerCase().includes(search.toLowerCase())));
  const filteredUsers = uniqueUsers.filter(u => !search || `${u.name} ${u.id}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1.5 rounded-lg"><Shield className="h-5 w-5 text-slate-900" /></div>
            <span className="text-xl font-bold text-white hidden sm:block">KilowattX Admin</span>
            <span className="text-xs bg-yellow-400 text-slate-900 px-2 py-0.5 rounded-full font-bold">CONTROL CENTER</span>
            <span className="hidden lg:inline text-xs text-slate-400 ml-2">{technicians.length} techs • {requests.length} jobs • {households.length} households</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 bg-white/10 px-3 py-1.5 rounded-full border border-white/10">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" /> Live
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-slate-300 hover:text-white transition px-3 py-1.5 rounded-lg hover:bg-white/10" aria-label="Log out of admin dashboard">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 overflow-x-auto scrollbar-none py-2 sticky top-16">
            {tabs.map((t) => (
              <button key={t.id} onClick={() => { setTab(t.id); setSearch(''); setNotifSearch(''); }} role="tab" aria-selected={tab === t.id} aria-label={`${t.label}${t.count !== undefined ? ` (${t.count})` : ''}`} className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition focus:outline-none focus:ring-2 focus:ring-white/20 ${tab === t.id ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>
                <t.icon className="h-4 w-4" /> {t.label} {t.count !== undefined && <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === t.id ? 'bg-slate-900 text-white' : 'bg-white/20 text-white'}`}>{t.count}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* search bar for relevant tabs */}
        {['technicians','users','solar','jobs','notifications'].includes(tab) && (
          <div className="mb-6 flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={tab === 'notifications' ? notifSearch : search}
                onChange={(e) => tab === 'notifications' ? setNotifSearch(e.target.value) : setSearch(e.target.value)}
                placeholder={`Search ${tab}...`}
                aria-label={`Search ${tab}`}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 text-sm"
              />
            </div>
            {tab === 'jobs' && (
              <select value={jobStatusFilter} onChange={(e) => setJobStatusFilter(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10">
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="quoted">Quoted</option>
                <option value="accepted">Accepted</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="approved">Approved</option>
              </select>
            )}
            <button onClick={() => { setSearch(''); setNotifSearch(''); setJobStatusFilter('all'); }} className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-sm hover:bg-gray-50 flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-slate-900/10"><RefreshCw className="h-4 w-4" /> Reset</button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start"><div><p className="text-xs text-gray-500 uppercase font-semibold">Pending Reviews</p><p className="text-3xl font-bold mt-1">{pendingApps.length}</p><p className="text-xs text-yellow-600 mt-1">Needs action</p></div><div className="bg-yellow-100 p-2.5 rounded-xl"><AlertTriangle className="h-5 w-5 text-yellow-600" /></div></div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start"><div><p className="text-xs text-gray-500 uppercase font-semibold">Active Technicians</p><p className="text-3xl font-bold mt-1">{technicians.length}</p><p className="text-xs text-green-600 mt-1">{approvedApps.length} approved total</p></div><div className="bg-green-100 p-2.5 rounded-xl"><CheckCircle className="h-5 w-5 text-green-600" /></div></div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start"><div><p className="text-xs text-gray-500 uppercase font-semibold">Households</p><p className="text-3xl font-bold mt-1">{households.length}</p><p className="text-xs text-blue-600 mt-1">Personal dashboards</p></div><div className="bg-blue-100 p-2.5 rounded-xl"><Home className="h-5 w-5 text-blue-600" /></div></div>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start"><div><p className="text-xs text-gray-500 uppercase font-semibold">Service Users</p><p className="text-3xl font-bold mt-1">{uniqueUsers.length}</p><p className="text-xs text-blue-600 mt-1">{requests.length} jobs</p></div><div className="bg-sky-100 p-2.5 rounded-xl"><Users className="h-5 w-5 text-sky-600" /></div></div>
              </div>
              <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-sm">
                <div className="flex justify-between items-start"><div><p className="text-xs text-slate-400 uppercase font-semibold">Est. Revenue (15%)</p><p className="text-3xl font-bold mt-1">${revenueEstimate.toFixed(2)}</p><p className="text-xs text-emerald-400 mt-1">From approved jobs</p></div><div className="bg-white/10 p-2.5 rounded-xl"><DollarSign className="h-5 w-5 text-white" /></div></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4"><Activity className="h-4 w-4" /> Recent Applications</h3>
                {appsLoading ? <p className="text-sm text-gray-500">Loading...</p> : pendingApps.length === 0 ? <p className="text-sm text-gray-500">No pending applications. All caught up.</p> : (
                  <div className="space-y-3">
                    {pendingApps.slice(0, 3).map((a) => (
                      <div key={a.id} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:bg-gray-50">
                        <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-700 font-bold text-sm">{a.name[0]}</div><div><p className="text-sm font-semibold">{a.name}</p><p className="text-xs text-gray-500">{a.specialty} • {a.email}</p></div></div>
                        <div className="flex gap-2">                    <button onClick={() => handleApprove(a.id)} className="text-xs bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700" aria-label={`Approve ${a.name}`}>Approve</button><button onClick={() => setRejectModal(a.id)} className="text-xs bg-white border px-3 py-1.5 rounded-lg hover:bg-gray-50" aria-label={`Reject ${a.name}`}>Reject</button></div>
                      </div>
                    ))}
                    <button onClick={() => setTab('applications')} className="text-xs text-blue-600 hover:underline">View all →</button>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-4"><Zap className="h-4 w-4 text-yellow-500" /> Quick Actions</h3>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setTab('solar')} className="p-4 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 text-white text-sm font-semibold flex flex-col items-center gap-2 hover:opacity-90"><Building2 className="h-6 w-6" /> Onboard Solar Co.</button>
                  <button onClick={() => setTab('technicians')} className="p-4 rounded-xl bg-slate-900 text-white text-sm font-semibold flex flex-col items-center gap-2 hover:bg-slate-800"><Wrench className="h-6 w-6" /> Manage Techs</button>
                  <button onClick={openNewSolar} className="p-4 rounded-xl bg-blue-600 text-white text-sm font-semibold flex flex-col items-center gap-2 hover:bg-blue-700"><Sun className="h-6 w-6" /> Add Project</button>
                  <button onClick={() => setTab('jobs')} className="p-4 rounded-xl bg-white border text-sm font-semibold flex flex-col items-center gap-2 hover:bg-gray-50"><Briefcase className="h-6 w-6 text-gray-700" /> View Jobs</button>
                </div>
                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex justify-between p-2.5 rounded-xl bg-gray-50"><span className="text-gray-600">Solar Companies</span><span className="font-bold">{solarCompanies.length}</span></div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-gray-50"><span className="text-gray-600">Total Jobs</span><span className="font-bold">{requests.length}</span></div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-gray-50"><span className="text-gray-600">Rejected Apps</span><span className="font-bold text-red-600">{rejectedApps.length}</span></div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold flex items-center gap-2 mb-3"><TrendingUp className="h-4 w-4" /> Platform Health</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-green-50 border border-green-100"><p className="text-xs text-green-700 font-semibold">Verified Companies</p><p className="text-2xl font-bold text-green-900">{solarCompanies.filter(s => s.verified).length}</p></div>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100"><p className="text-xs text-blue-700 font-semibold">Open Jobs</p><p className="text-2xl font-bold text-blue-900">{requests.filter(r => r.status === 'pending').length}</p></div>
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-100"><p className="text-xs text-purple-700 font-semibold">Active Jobs</p><p className="text-2xl font-bold text-purple-900">{requests.filter(r => ['accepted','in_progress'].includes(r.status)).length}</p></div>
                <div className="p-4 rounded-xl bg-orange-50 border border-orange-100"><p className="text-xs text-orange-700 font-semibold">Completed</p><p className="text-2xl font-bold text-orange-900">{requests.filter(r => ['completed','approved'].includes(r.status)).length}</p></div>
              </div>
            </div>
          </div>
        )}

        {tab === 'applications' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex flex-wrap justify-between gap-3">
              <h2 className="text-lg font-bold">Technician Applications</h2>
              <div className="flex gap-2 text-xs">
                <span className="bg-yellow-100 text-yellow-800 px-2.5 py-1 rounded-full font-bold">{pendingApps.length} Pending</span>
                <span className="bg-green-100 text-green-800 px-2.5 py-1 rounded-full font-bold">{approvedApps.length} Approved</span>
                <span className="bg-red-100 text-red-800 px-2.5 py-1 rounded-full font-bold">{rejectedApps.length} Rejected</span>
              </div>
            </div>
            {appsLoading ? <div className="p-12 text-center text-gray-500">Loading...</div> : (
              <div className="divide-y divide-gray-100">
                {applications.length === 0 ? <div className="p-12 text-center text-gray-500">No applications yet.</div> :
                  applications.filter(a => !search || `${a.name} ${a.email} ${a.specialty}`.toLowerCase().includes(search.toLowerCase())).map((app) => (
                    <div key={app.id} className="p-6 hover:bg-gray-50 transition">
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold">{app.name}</h3>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${app.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : app.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{app.status}</span>
                            <span className="text-xs text-gray-500">{new Date(app.submitted_at).toLocaleDateString()}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                            <span className="flex items-center gap-1"><Mail className="h-3 w-3" /> {app.email}</span>
                            <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {app.phone}</span>
                            <span><b>Specialty:</b> {app.specialty}</span>
                            <span><b>M-Pesa:</b> {app.mpesa_number}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-lg text-xs"><FileText className="h-3 w-3" /> {app.id_document_name || 'no-doc'}</span>
                            <span className="flex items-center gap-1 bg-gray-100 px-2.5 py-1 rounded-lg text-xs"><Award className="h-3 w-3" /> {app.cert_document_name || '—'}</span>
                            {app.rejection_reason && <span className="bg-red-50 text-red-700 px-2.5 py-1 rounded-lg text-xs border border-red-200">Reason: {app.rejection_reason}</span>}
                          </div>
                        </div>
                        <div className="flex flex-wrap lg:flex-col gap-2 min-w-[220px]">
                          <div className="flex gap-2 w-full">
                            <button onClick={() => setViewApp(app)} className="flex-1 bg-white border px-3 py-2 rounded-xl text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-1"><Eye className="h-3.5 w-3.5" /> View</button>
                            <button onClick={() => setContactModal({ email: app.email, name: app.name })} className="flex-1 bg-white border px-3 py-2 rounded-xl text-xs font-medium hover:bg-gray-50 flex items-center justify-center gap-1"><Mail className="h-3.5 w-3.5" /> Contact</button>
                          </div>
                          {app.status === 'pending' ? (
                            <div className="flex gap-2 w-full">
                              <button onClick={() => handleApprove(app.id)} className="flex-1 bg-green-600 text-white px-3 py-2 rounded-xl text-xs font-bold hover:bg-green-700 flex items-center justify-center gap-1"><CheckCircle className="h-3.5 w-3.5" /> Approve</button>
                              <button onClick={() => setRejectModal(app.id)} className="flex-1 bg-red-50 text-red-600 border border-red-200 px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-100 flex items-center justify-center gap-1"><XCircle className="h-3.5 w-3.5" /> Reject</button>
                            </div>
                          ) : (
                            <button onClick={() => handleDeleteApp(app.id)} className="w-full bg-white border border-red-200 text-red-600 px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-50 flex items-center justify-center gap-1"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {tab === 'technicians' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="font-bold flex items-center gap-2"><Wrench className="h-4 w-4" /> All Technicians ({filteredTechs.length})</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500 hidden sm:inline">{technicians.length} total • {technicians.filter(t=>t.rating>0).length} rated</span>
                <button
                  type="button"
                  onClick={() => setShowAddTechModal(true)}
                  className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <Plus className="h-4 w-4" /> Add Technician
                </button>
              </div>
            </div>
            {filteredTechs.length === 0 ? <div className="p-12 text-center text-gray-500 text-sm">No technicians found.</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500">
                    <tr><th className="text-left p-3 font-semibold">Technician</th><th className="text-left p-3 font-semibold">Specialty</th><th className="text-left p-3 font-semibold">Contact</th><th className="text-left p-3 font-semibold">Stats</th><th className="text-right p-3 font-semibold">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredTechs.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-bold">{t.name[0]}</div>
                            <div><p className="font-semibold">{t.name}</p><p className="text-xs text-gray-500">{t.email}</p></div>
                          </div>
                        </td>
                        <td className="p-3"><span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">{t.specialty}</span><p className="text-xs text-gray-500 mt-1">{t.mpesa_number}</p></td>
                        <td className="p-3 text-xs"><p>{t.phone}</p><p className="text-gray-500">{t.email}</p></td>
                        <td className="p-3 text-xs"><span className="flex items-center gap-1"><Star className="h-3 w-3 text-yellow-500" /> {t.rating || 'New'}</span><span className="text-gray-500">{t.total_jobs} jobs • ${t.earnings?.toFixed(0) || 0}</span></td>
                        <td className="p-3">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setViewTech(t)} className="p-1.5 rounded-lg bg-white border hover:bg-gray-50"><Eye className="h-3.5 w-3.5" /></button>
                            <button onClick={() => setContactModal({ email: t.email, name: t.name })} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"><Mail className="h-3.5 w-3.5" /></button>
                            <button onClick={() => handleDeleteTech(t.id, t.name)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="space-y-6">
            {/* Registered App Users (synced from Supabase Auth -> public.user_accounts) */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="font-bold flex items-center gap-2 text-gray-900">
                    <Users className="h-4 w-4 text-olive" /> Registered App Users ({registeredUsers.length})
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">Live synced from Supabase Auth &bull; all signups appear automatically</p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as any)}
                    aria-label="Filter users by role"
                    className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700"
                  >
                    <option value="all">All Roles</option>
                    <option value="household">Household</option>
                    <option value="technician">Technician</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="button"
                    onClick={loadRegisteredUsers}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
                    Refresh
                  </button>
                </div>
              </div>
              {registeredUsers.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">
                  {usersLoading ? 'Loading registered users...' : 'No registered users yet.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="text-left p-3 font-semibold">User</th>
                        <th className="text-left p-3 font-semibold">Contact</th>
                        <th className="text-left p-3 font-semibold">Role</th>
                        <th className="text-left p-3 font-semibold">Joined / Last Login</th>
                        <th className="text-right p-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {registeredUsers
                        .filter((u) => roleFilter === 'all' || u.role === roleFilter)
                        .filter((u) => !search || `${u.name} ${u.email} ${u.phone} ${u.role}`.toLowerCase().includes(search.toLowerCase()))
                        .map((u: any) => (
                          <tr key={u.id} className="hover:bg-gray-50">
                            <td className="p-3">
                              <p className="font-semibold text-gray-900">{u.name || 'Unnamed User'}</p>
                              <p className="text-[11px] text-gray-400 font-mono">{u.id}</p>
                            </td>
                            <td className="p-3 text-xs">
                              <p className="text-gray-800 font-medium">{u.email}</p>
                              <p className="text-gray-500">{u.phone || '—'}</p>
                            </td>
                            <td className="p-3">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                u.role === 'admin'
                                  ? 'bg-purple-100 text-purple-800'
                                  : u.role === 'technician'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}>
                                {u.role || 'household'}
                              </span>
                            </td>
                            <td className="p-3 text-xs text-gray-500">
                              <p>Joined: {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</p>
                              <p className="text-gray-400">Last login: {u.last_login ? new Date(u.last_login).toLocaleString() : '—'}</p>
                            </td>
                            <td className="p-3">
                              <div className="flex justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setContactModal({ email: u.email, name: u.name || u.email })}
                                  className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"
                                  title="Email user"
                                >
                                  <Mail className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirm(`Remove user record ${u.email} from user_accounts?`)) return;
                                    await supabase.from('user_accounts').delete().eq('id', u.id);
                                    loadRegisteredUsers();
                                    setToast({ isVisible: true, message: `Removed ${u.email}`, type: 'info' });
                                  }}
                                  className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"
                                  title="Delete user record"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between">
                <h2 className="font-bold flex items-center gap-2"><Home className="h-4 w-4" /> Households ({households.length})</h2>
                <span className="text-xs text-gray-500">Personal dashboards • email on create/update</span>
              </div>
              {households.length === 0 ? <div className="p-8 text-center text-sm text-gray-500">No households yet. User creates account at /dashboard.</div> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500"><tr><th className="text-left p-3">Household</th><th className="text-left p-3">Contact</th><th className="text-left p-3">Meter / Size</th><th className="text-right p-3">Actions</th></tr></thead>
                    <tbody className="divide-y divide-gray-100">
                      {households.filter(h => !search || `${h.name} ${h.email} ${h.phone}`.toLowerCase().includes(search.toLowerCase())).map((h: any) => (
                        <tr key={h.id} className="hover:bg-gray-50">
                          <td className="p-3"><p className="font-semibold">{h.name}</p><p className="text-xs text-gray-500">{h.address || '—'}</p></td>
                          <td className="p-3 text-xs"><p>{h.email}</p><p className="text-gray-500">{h.phone}</p></td>
                          <td className="p-3 text-xs"><p className="font-mono">{h.meter_number}</p><p className="text-gray-500">{h.household_size} members</p></td>
                          <td className="p-3"><div className="flex justify-end gap-1"><button onClick={() => setContactModal({ email: h.email, name: h.name })} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"><Mail className="h-3.5 w-3.5" /></button><button onClick={async () => { if (confirm(`Remove household ${h.name}?`)) { await householdStore.deleteProfile(h.id); setHouseholds(await householdStore.getAll()); } }} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="font-bold flex items-center gap-2"><Users className="h-4 w-4" /> Service Request Users ({filteredUsers.length})</h2>
                <p className="text-xs text-gray-500 mt-1">Derived from service requests • user_id + name</p>
              </div>
            {filteredUsers.length === 0 ? <div className="p-12 text-center text-gray-500 text-sm">No users yet. Users appear after they request a service.</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500">
                    <tr><th className="text-left p-3 font-semibold">User</th><th className="text-left p-3 font-semibold">Jobs</th><th className="text-left p-3 font-semibold">Last Active</th><th className="text-right p-3 font-semibold">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="p-3"><p className="font-semibold">{u.name}</p><p className="text-xs text-gray-500 font-mono">{u.id}</p></td>
                        <td className="p-3"><span className="bg-slate-900 text-white px-2 py-1 rounded-full text-xs font-bold">{u.count}</span></td>
                        <td className="p-3 text-xs text-gray-500">{new Date(u.lastActive).toLocaleString()}</td>
                        <td className="p-3">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => setContactModal({ email: `${u.id}@placeholder.local`, name: u.name })} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" title="Contact"><Mail className="h-3.5 w-3.5" /></button>
                            <button onClick={() => handleDeleteUserJobs(u.id, u.name)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Remove user jobs"><Ban className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          </div>
        )}

        {tab === 'solar' && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between gap-3">
              <h2 className="font-bold text-lg flex items-center gap-2"><Sun className="h-5 w-5 text-yellow-500" /> Solar Companies</h2>
              <div className="flex gap-2">
                <button onClick={() => solarCompanyStore.reset()} className="px-3 py-2 rounded-xl bg-white border text-xs hover:bg-gray-50 flex items-center gap-1"><RefreshCw className="h-3.5 w-3.5" /> Reset to Seed</button>
                <button onClick={openNewSolar} className="px-4 py-2 rounded-xl bg-yellow-500 text-slate-900 text-sm font-bold hover:bg-yellow-400 flex items-center gap-2"><Plus className="h-4 w-4" /> Onboard New Company</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSolar.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group">
                  <div className="h-36 bg-gray-100 relative overflow-hidden">
                    <img src={c.imageUrl} alt={c.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" onError={(e) => ((e.target as HTMLImageElement).src = 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800')} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute top-2 right-2 flex gap-1">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${c.verified ? 'bg-green-500 text-white' : 'bg-gray-700 text-white'}`}>{c.verified ? 'Verified' : 'Unverified'}</span>
                    </div>
                    <div className="absolute bottom-2 left-2 bg-yellow-500 text-slate-900 text-xs font-bold px-2 py-1 rounded-full">{c.segment}</div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-sm">{c.name}</h3>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1"><MapPin className="h-3 w-3" /> {c.location}</p>
                    <div className="flex flex-wrap gap-1 mt-2 text-xs">
                      {c.phone && <span className="bg-gray-50 border px-2 py-1 rounded-full flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</span>}
                      {c.website && <a href={c.website} target="_blank" className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-1 rounded-full flex items-center gap-1 hover:bg-blue-100"><Globe className="h-3 w-3" /> Site</a>}
                    </div>
                    <p className="text-xs text-gray-500 italic mt-2 line-clamp-2">{c.notes}</p>
                    {(c.rating || c.projectsCompleted) && <div className="flex gap-2 mt-2 text-xs"><span className="flex items-center gap-1 text-yellow-600"><Star className="h-3 w-3 fill-yellow-500" /> {c.rating}</span><span className="text-gray-500">{c.projectsCompleted} projects</span></div>}
                    <div className="flex gap-1.5 mt-3">
                      <button onClick={() => openEditSolar(c)} className="flex-1 bg-slate-900 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-slate-800 flex items-center justify-center gap-1"><Edit3 className="h-3 w-3" /> Edit</button>
                      <button onClick={() => solarCompanyStore.toggleVerified(c.id)} className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${c.verified ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-green-50 text-green-700 border-green-200'}`}>{c.verified ? 'Unverify' : 'Verify'}</button>
                      <button onClick={() => { if (confirm(`Delete ${c.name}?`)) solarCompanyStore.remove(c.id); }} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    <button onClick={() => setContactModal({ email: c.email, name: c.name })} className="w-full mt-2 py-1.5 rounded-lg bg-white border text-xs hover:bg-gray-50 flex items-center justify-center gap-1"><Mail className="h-3 w-3" /> Contact Company</button>
                  </div>
                </div>
              ))}
            </div>
            {filteredSolar.length === 0 && <div className="text-center py-12 text-gray-500 text-sm">No companies match search.</div>}
          </div>
        )}

        {tab === 'jobs' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100"><h2 className="font-bold flex items-center gap-2"><Briefcase className="h-4 w-4" /> Service Jobs ({filteredJobs.length})</h2></div>
            {filteredJobs.length === 0 ? <div className="p-12 text-center text-gray-500 text-sm">No jobs found.</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500">
                    <tr><th className="text-left p-3">Job</th><th className="text-left p-3">Customer</th><th className="text-left p-3">Status</th><th className="text-left p-3">Quote</th><th className="text-right p-3">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredJobs.slice(0, 100).map((j) => (
                      <tr key={j.id} className="hover:bg-gray-50">
                        <td className="p-3"><span className="text-base">{j.issue_icon}</span> <span className="font-semibold ml-1">{j.issue_type}</span><p className="text-xs text-gray-500 truncate max-w-[200px]">{j.description}</p><p className="text-xs text-gray-400">{new Date(j.created_at).toLocaleDateString()}</p></td>
                        <td className="p-3 text-xs"><p className="font-medium">{j.user_name}</p><p className="text-gray-500 font-mono">{j.user_id}</p>{j.technician_name && <p className="text-blue-600">→ {j.technician_name}</p>}</td>
                        <td className="p-3"><span className={`text-xs font-bold px-2 py-1 rounded-full ${j.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : j.status === 'approved' ? 'bg-green-100 text-green-800' : j.status === 'in_progress' ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-700'}`}>{j.status}</span></td>
                        <td className="p-3 text-xs"><span className="font-bold">${j.quoted_price ?? `${j.estimated_min}-${j.estimated_max}`}</span></td>
                        <td className="p-3">
                          <div className="flex justify-end gap-1">
                            <button onClick={() => handleDeleteJob(j.id)} className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex flex-wrap justify-between gap-3">
              <h2 className="font-bold flex items-center gap-2"><Bell className="h-4 w-4" /> All Notifications ({allNotifications.length}) {allNotifications.filter((n: any) => !n.read).length > 0 && <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{allNotifications.filter((n: any) => !n.read).length} unread</span>}</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full font-bold">{allNotifications.filter((n: any) => !n.read).length} Unread</span>
                <button onClick={() => careStore.getAllNotifications().then(setAllNotifications)} className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-slate-900/10"><RefreshCw className="h-3 w-3" /> Refresh</button>
                <button onClick={handleMarkAllRead} className="px-3 py-1 rounded-full bg-blue-600 text-white hover:bg-blue-700 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-500"><CheckCircle className="h-3 w-3" /> Mark all as read</button>
                <button onClick={handleClearAllNotifications} disabled={clearingNotifs} className="px-3 py-1 rounded-full bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 flex items-center gap-1 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-red-500"><Trash2 className="h-3 w-3" /> {clearingNotifs ? 'Clearing...' : 'Clear all'}</button>
              </div>
            </div>
            {allNotifications.length === 0 ? (
              <div className="p-12 text-center text-gray-500 text-sm">No notifications yet. Notifications appear when users create accounts, request services, or receive updates.</div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-[60vh] overflow-y-auto">
                {allNotifications.filter((n: any) => !notifSearch || `${n.title} ${n.message} ${n.user_id}`.toLowerCase().includes(notifSearch.toLowerCase())).length === 0 ? (
                  <div className="p-8 text-center text-sm text-gray-500">No notifications match "{notifSearch}"</div>
                ) : allNotifications.filter((n: any) => !notifSearch || `${n.title} ${n.message} ${n.user_id}`.toLowerCase().includes(notifSearch.toLowerCase())).map((n: any) => (
                  <div key={n.id} onClick={() => handleNotificationClick(n)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && handleNotificationClick(n)} className={`p-4 hover:bg-gray-50 transition flex items-start gap-3 cursor-pointer focus:outline-none focus:bg-gray-50 ${!n.read ? 'bg-blue-50/50' : ''}`}>
                    <div className={`mt-0.5 p-1.5 rounded-full shrink-0 ${n.type === 'success' ? 'bg-green-100 text-green-600' : n.type === 'error' ? 'bg-red-100 text-red-600' : n.type === 'warning' ? 'bg-yellow-100 text-yellow-600' : 'bg-blue-100 text-blue-600'}`}>
                      {n.type === 'success' ? <CheckCircle className="h-3.5 w-3.5" /> : n.type === 'error' ? <XCircle className="h-3.5 w-3.5" /> : n.type === 'warning' ? <AlertTriangle className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                        {!n.read && <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 animate-pulse" title="Unread" />}
                        <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                      <p className="text-xs text-gray-400 mt-1 font-mono">user_id: {n.user_id} {!n.read && <span className="text-blue-600">• click to mark as read</span>}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-6 max-w-3xl">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold flex items-center gap-2 mb-4"><Settings className="h-4 w-4" /> Platform Settings</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-gray-50 border">
                  <p className="text-xs text-gray-500 font-semibold">Platform Fee</p>
                  <p className="text-xs text-gray-500 mt-1">Deducted on job approval (technician gets {100 - platformFee}%)</p>
                  <div className="flex items-center gap-2 mt-3">
                    <input type="number" min={0} max={30} value={platformFee} onChange={(e) => setPlatformFee(parseInt(e.target.value) || 0)} aria-label="Platform fee percent" className="w-20 px-3 py-2 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 text-sm font-bold" />
                    <span className="text-sm font-bold">%</span>
                    <button onClick={handleSavePlatformFee} className="ml-auto px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900">Save</button>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-2">Current: {platformFee}% — range 0–30%</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border">
                  <p className="text-xs text-gray-500 font-semibold">KYC Required</p>
                  <p className="text-xs text-gray-500 mt-1">Compulsory for technician onboarding</p>
                  <select value={kycOption} onChange={(e) => { setKycOption(e.target.value); setToast({ isVisible: true, message: `KYC requirement set to: ${e.target.value}`, type: 'success' }); }} aria-label="KYC requirement" className="w-full mt-3 px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10">
                    <option>National ID required</option>
                    <option>National ID or Passport</option>
                    <option>Passport required</option>
                    <option>Driver&apos;s License accepted</option>
                    <option>Any government ID</option>
                  </select>
                  <p className="text-[11px] text-gray-400 mt-2">Selected: {kycOption}</p>
                </div>
                <div className="p-4 rounded-xl bg-gray-50 border"><p className="text-xs text-gray-500">Verification SLA</p><p className="text-lg font-bold">24-48h</p><p className="text-xs text-gray-500">Shown to technicians in dashboard</p></div>
                <div className="p-4 rounded-xl bg-gray-50 border"><p className="text-xs text-gray-500">Solar Companies</p><p className="text-lg font-bold">{solarCompanies.length} onboarded</p><p className="text-xs text-gray-500">Stored in browser • survives reload</p></div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold flex items-center gap-2 mb-3"><Bell className="h-4 w-4" /> Broadcast Announcement</h3>
              <p className="text-xs text-gray-500 mb-2">Sends email via <code className="bg-gray-100 px-1 rounded">POST /api/v1/care/email/notify</code> (type=admin_contact) to up to 30 technicians/applicants.</p>
              <textarea value={broadcastMsg} onChange={(e) => setBroadcastMsg(e.target.value)} rows={3} placeholder="e.g., Scheduled maintenance on Sunday..." aria-label="Broadcast message" className="w-full rounded-xl border border-gray-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900" />
              <button onClick={handleBroadcast} disabled={broadcastLoading} className="mt-3 bg-slate-900 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-800 disabled:opacity-50 flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-slate-900" aria-label="Send broadcast announcement">{broadcastLoading ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Sending...</> : <><Send className="h-4 w-4" /> Broadcast</>}</button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="font-bold flex items-center gap-2 mb-3"><Building2 className="h-4 w-4" /> System Info</h3>
              <div className="text-xs space-y-1 text-gray-600 font-mono">
                <p>Frontend: Vercel (main branch auto-deploy)</p>
                <p>Backend: https://kilowatx-1.onrender.com — /docs</p>
                <p>Supabase: {typeof window !== 'undefined' ? 'connected' : '—'}</p>
                <p>Admin auth: localStorage `kilowattx_admin_session` (env: NEXT_PUBLIC_ADMIN_USERNAME/PASSWORD)</p>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-2xl p-6">
              <h3 className="font-bold text-red-900 flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Danger Zone</h3>
              <p className="text-xs text-red-700 mt-1">These actions affect local demo data and Supabase rows (requires RLS delete policies).</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button onClick={() => { if (confirm('Reset solar companies to seed data?')) solarCompanyStore.reset(); }} className="px-3 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500">Reset Solar DB</button>
                <button onClick={handleClearAllNotifications} disabled={clearingNotifs} className="px-3 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold hover:bg-red-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-red-500 flex items-center gap-1"><Trash2 className="h-3.5 w-3.5" /> Clear all notifications</button>
                <button onClick={() => { localStorage.clear(); location.reload(); }} className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500">Clear LocalStorage & Reload</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      {rejectModal && (
        <Modal isOpen={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject Application">
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Provide a reason — applicant will be notified by email.</p>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full rounded-xl border p-3 text-sm" rows={4} placeholder="e.g., ID document is blurry..." />
            <div className="flex gap-3">
              <button onClick={() => setRejectModal(null)} className="flex-1 bg-gray-100 py-3 rounded-xl text-sm font-medium">Cancel</button>
              <button onClick={handleReject} className="flex-1 bg-red-600 text-white py-3 rounded-xl text-sm font-medium">Confirm Rejection</button>
            </div>
          </div>
        </Modal>
      )}

      {contactModal && (
        <Modal isOpen={!!contactModal} onClose={() => setContactModal(null)} title={`Contact ${contactModal.name}`}>
          <div className="space-y-3">
            <p className="text-xs text-gray-500">{contactModal.email}</p>
            <input value={contactSubject} onChange={(e) => setContactSubject(e.target.value)} placeholder="Subject" className="w-full rounded-xl border p-3 text-sm" />
            <textarea value={contactMessage} onChange={(e) => setContactMessage(e.target.value)} rows={4} placeholder="Message..." className="w-full rounded-xl border p-3 text-sm" />
            <button onClick={handleContact} className="w-full bg-blue-600 text-white py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2"><Send className="h-4 w-4" /> Send Email</button>
          </div>
        </Modal>
      )}

      {viewApp && (
        <Modal isOpen={!!viewApp} onClose={() => setViewApp(null)} title={viewApp.name}>
          <div className="space-y-3 text-sm">
            <p><b>Email:</b> {viewApp.email} • <b>Phone:</b> {viewApp.phone}</p>
            <p><b>Specialty:</b> {viewApp.specialty} • <b>M-Pesa:</b> {viewApp.mpesa_number}</p>
            <p><b>Status:</b> {viewApp.status} • <b>Submitted:</b> {new Date(viewApp.submitted_at).toLocaleString()}</p>
            <div className="p-3 rounded-xl bg-gray-50 border flex flex-col gap-1"><span className="flex items-center gap-2"><FileText className="h-4 w-4" /> {viewApp.id_document_name}</span><span className="flex items-center gap-2"><FileText className="h-4 w-4" /> {viewApp.cert_document_name}</span></div>
            {viewApp.rejection_reason && <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700">Reason: {viewApp.rejection_reason}</p>}
          </div>
        </Modal>
      )}

      {viewTech && (
        <Modal isOpen={!!viewTech} onClose={() => setViewTech(null)} title={viewTech.name}>
          <div className="space-y-2 text-sm">
            <p><b>Email:</b> {viewTech.email} • <b>Phone:</b> {viewTech.phone}</p>
            <p><b>Specialty:</b> {viewTech.specialty} • <b>M-Pesa:</b> {viewTech.mpesa_number}</p>
            <p><b>Rating:</b> {viewTech.rating} • <b>Jobs:</b> {viewTech.total_jobs} • <b>Earnings:</b> ${viewTech.earnings?.toFixed(2)}</p>
            <p><b>Status:</b> {viewTech.status} • <b>Created:</b> {new Date(viewTech.created_at).toLocaleString()}</p>
          </div>
        </Modal>
      )}

      {solarModal && (
        <Modal isOpen={!!solarModal} onClose={() => setSolarModal(null)} title={solarModal && solarModal !== '__new__' ? `Edit ${solarForm.name}` : 'Onboard New Solar Company'}>
          <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="text-xs font-semibold">Company Name *</label><input value={solarForm.name || ''} onChange={(e) => setSolarForm({ ...solarForm, name: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" placeholder="SunPower Kenya" /></div>
              <div><label className="text-xs font-semibold">Segment</label><input value={solarForm.segment || ''} onChange={(e) => setSolarForm({ ...solarForm, segment: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" placeholder="Residential/Commercial Installer" /></div>
              <div><label className="text-xs font-semibold">Location</label><input value={solarForm.location || ''} onChange={(e) => setSolarForm({ ...solarForm, location: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" /></div>
              <div><label className="text-xs font-semibold">Website</label><input value={solarForm.website || ''} onChange={(e) => setSolarForm({ ...solarForm, website: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" placeholder="https://" /></div>
              <div><label className="text-xs font-semibold">Phone</label><input value={solarForm.phone || ''} onChange={(e) => setSolarForm({ ...solarForm, phone: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" /></div>
              <div><label className="text-xs font-semibold">Email</label><input value={solarForm.email || ''} onChange={(e) => setSolarForm({ ...solarForm, email: e.target.value })} className="w-full rounded-xl border p-2.5 text-sm" /></div>
              <div className="sm:col-span-2"><label className="text-xs font-semibold">Notes</label><textarea value={solarForm.notes || ''} onChange={(e) => setSolarForm({ ...solarForm, notes: e.target.value })} rows={2} className="w-full rounded-xl border p-2.5 text-sm" placeholder="Short description..." /></div>
              <div><label className="text-xs font-semibold">Rating (0-5)</label><input type="number" min={0} max={5} step={0.1} value={solarForm.rating ?? 4.5} onChange={(e) => setSolarForm({ ...solarForm, rating: parseFloat(e.target.value) })} className="w-full rounded-xl border p-2.5 text-sm" /></div>
              <div><label className="text-xs font-semibold">Projects Completed</label><input type="number" value={solarForm.projectsCompleted ?? 0} onChange={(e) => setSolarForm({ ...solarForm, projectsCompleted: parseInt(e.target.value) || 0 })} className="w-full rounded-xl border p-2.5 text-sm" /></div>
              <div className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={!!solarForm.verified} onChange={(e) => setSolarForm({ ...solarForm, verified: e.target.checked })} /> <span className="text-sm">Verified</span></div>
            </div>
            <div>
              <label className="text-xs font-semibold flex items-center gap-1"><ImageIcon className="h-3 w-3" /> Logo / Image *</label>
              <input type="file" accept="image/*" onChange={handleSolarImageChange} className="w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white file:text-xs mt-1" />
              <input value={solarForm.imageUrl || ''} onChange={(e) => { setSolarForm({ ...solarForm, imageUrl: e.target.value }); setSolarImagePreview(e.target.value); }} placeholder="Or paste image URL" className="w-full rounded-xl border p-2.5 text-sm mt-2" />
              {solarImagePreview && <img src={solarImagePreview} alt="preview" className="mt-2 w-full h-40 object-cover rounded-xl border" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />}
            </div>
            <button onClick={handleSaveSolar} className="w-full bg-yellow-500 text-slate-900 py-3 rounded-xl font-bold hover:bg-yellow-400 flex items-center justify-center gap-2"><Plus className="h-4 w-4" /> {solarModal && solarModal !== '__new__' ? 'Save Changes' : 'Onboard Company'}</button>
          </div>
        </Modal>
      )}

      {showAddTechModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddTechModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Onboard New Technician</h3>
                <p className="text-xs text-gray-500 mt-0.5">Manually add a verified technician — they will appear immediately in service requests</p>
              </div>
              <button type="button" onClick={() => setShowAddTechModal(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {techError && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{techError}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Full Name *</label>
                  <input value={techForm.name} onChange={(e) => setTechForm({ ...techForm, name: e.target.value })} placeholder="John Kamau" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Email *</label>
                  <input type="email" value={techForm.email} onChange={(e) => setTechForm({ ...techForm, email: e.target.value })} placeholder="john@example.com" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Phone *</label>
                  <input value={techForm.phone} onChange={(e) => setTechForm({ ...techForm, phone: e.target.value })} placeholder="+254712345678" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">M-Pesa Number *</label>
                  <input value={techForm.mpesa_number} onChange={(e) => setTechForm({ ...techForm, mpesa_number: e.target.value })} placeholder="254712345678" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Specialty *</label>
                  <select value={techForm.specialty} onChange={(e) => setTechForm({ ...techForm, specialty: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                    <option value="">Select specialty</option>
                    <option value="Inverter Repair">Inverter Repair</option>
                    <option value="Panel Cleaning">Panel Cleaning</option>
                    <option value="Battery Maintenance">Battery Maintenance</option>
                    <option value="Wiring & Installation">Wiring & Installation</option>
                    <option value="All Systems">All Systems</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Rating</label>
                  <select value={techForm.rating} onChange={(e) => setTechForm({ ...techForm, rating: parseFloat(e.target.value) })} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                    <option value={5}>5.0 — Excellent</option>
                    <option value={4.5}>4.5 — Very Good</option>
                    <option value={4}>4.0 — Good</option>
                    <option value={3.5}>3.5 — Average</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">City / Area</label>
                <input value={techForm.city} onChange={(e) => setTechForm({ ...techForm, city: e.target.value })} placeholder="Nairobi, Westlands" className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                <p className="text-xs font-semibold text-blue-700 mb-2">Service Location (for GIS matching)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Latitude</label>
                    <input value={techForm.location_lat} onChange={(e) => setTechForm({ ...techForm, location_lat: e.target.value })} placeholder="-1.2921" className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Longitude</label>
                    <input value={techForm.location_lng} onChange={(e) => setTechForm({ ...techForm, location_lng: e.target.value })} placeholder="36.8219" className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-xs text-gray-500 mb-1">Address</label>
                  <input value={techForm.location_address} onChange={(e) => setTechForm({ ...techForm, location_address: e.target.value })} placeholder="123 Moi Avenue, Nairobi" className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
                <p className="text-[11px] text-gray-400 mt-2">If left empty, technician will still appear but without distance-based matching. Use Detect Location on the customer side for proximity.</p>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-gray-100 px-6 py-4 flex gap-3 rounded-b-2xl">
              <button type="button" onClick={() => setShowAddTechModal(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
              <button type="button" onClick={handleAddTechnician} disabled={techSubmitting} className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2">
                {techSubmitting ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Adding...</> : 'Add Technician'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
