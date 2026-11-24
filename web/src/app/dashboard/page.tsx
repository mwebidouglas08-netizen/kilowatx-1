'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Zap, TrendingUp, Leaf, RefreshCw, Shield, Smartphone, User, Home, MapPin, Phone, Mail, Lightbulb, Edit3, LogOut, Bell, Wrench, Sun, Award, Calendar, FileText, HelpCircle, Brain } from "lucide-react";
import { LiveUsageCard } from "@/components/dashboard/LiveUsageCard";
import { CarbonSavingsCard } from "@/components/dashboard/CarbonSavingsCard";
import { LowBalanceAlert } from "@/components/dashboard/LowBalanceAlert";
import { SpendingTrendsChart } from "@/components/dashboard/SpendingTrendsChart";
import { TransactionAuditTable } from "@/components/dashboard/TransactionAuditTable";
import { useEnergyBalance } from "@/hooks/useEnergyBalance";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { METER_MANAGER_ADDRESS, meterManagerAbi, API_BASE_URL, API_V1, DEMO_MODE } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits } from 'viem';
import { householdStore, useHouseholdProfile } from '@/lib/householdStore';
import { useTechnicianNotifications } from '@/lib/careStore';
import { AIInsights } from '@/components/AIInsights';
import { meterStore, useMeters } from '@/lib/meterStore';
import { useServiceRequests } from '@/lib/serviceRequestStore';

export default function DashboardPage() {
  const { balanceKwh: realBalance, isConnected } = useEnergyBalance();
  const { data: hash, writeContract, isPending: isTxPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({ hash });
  const { profile, loading: profileLoading, id: householdId } = useHouseholdProfile();
  const { notifications } = useTechnicianNotifications(householdId);
  const { meters } = useMeters(householdId || undefined);
  const { requests: serviceRequests } = useServiceRequests(householdId || undefined);

  const [simulatedBalance, setSimulatedBalance] = useState(0);
  const [liveUsageKw, setLiveUsageKw] = useState(0);
  const [carbonSavedKg, setCarbonSavedKg] = useState(0);
  const [applianceData, setApplianceData] = useState<{ name: string; estimated_kwh: number; percentage: number; icon: string }[]>([]);
  const [autoTopUpEnabled, setAutoTopUpEnabled] = useState(true);
  const [isLowBalance, setIsLowBalance] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [topUpAmountKes, setTopUpAmountKes] = useState(300);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', address: '', meter_number: '', household_size: 1 });
  const [signupForm, setSignupForm] = useState({ name: '', email: '', phone: '', address: '', meter_number: '', household_size: 3 });
  const [signupLoading, setSignupLoading] = useState(false);

  const currentBalanceKwh = isConnected && realBalance > 0 ? realBalance : simulatedBalance;
  const isProcessing = isTxPending || isConfirming;

  useEffect(() => { if (isTxSuccess) { setShowTopUpModal(false); setToast({ isVisible: true, message: 'Smart Contract Top-Up Successful! Energy added on-chain.', type: 'success' }); if (!isConnected) setSimulatedBalance(prev => prev + 20); } }, [isTxSuccess, isConnected]);
  useEffect(() => { if (profile) setEditForm({ name: profile.name, email: profile.email, phone: profile.phone, address: profile.address, meter_number: profile.meter_number, household_size: profile.household_size }); }, [profile]);

  useEffect(() => {
    // Real telemetry would arrive from the IoT oracle. Until that wiring is
    // live, only render a simulated waveform when DEMO_MODE is enabled.
    if (!DEMO_MODE) return;
    const interval = setInterval(() => {
      setLiveUsageKw(+(0.5 + Math.random() * 3).toFixed(2));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchCarbonData = async () => {
      if (meters.length === 0) {
        setCarbonSavedKg(0);
        return;
      }
      try {
        const meterId = meters[0].id;
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1).toISOString().split('T')[0];
        const endDate = now.toISOString().split('T')[0];
        const summary = await meterStore.getConsumptionSummary(meterId, startDate, endDate);
        const carbonKg = summary.total_kwh * 0.5;
        setCarbonSavedKg(Math.round(carbonKg * 100) / 100);
      } catch {
        setCarbonSavedKg(0);
      }
    };
    fetchCarbonData();
    const unsub = meterStore.subscribe(fetchCarbonData);
    return unsub;
  }, [meters]);

  useEffect(() => {
    const fetchApplianceData = async () => {
      if (meters.length === 0 || !householdId) {
        setApplianceData([]);
        return;
      }
      try {
        const meterId = meters[0].id;
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        const endDate = now.toISOString().split('T')[0];
        const breakdown = await meterStore.estimateApplianceConsumption(meterId, householdId, startDate, endDate);
        setApplianceData(breakdown.appliances);
      } catch {
        setApplianceData([]);
      }
    };
    fetchApplianceData();
    const unsub = meterStore.subscribe(fetchApplianceData);
    return unsub;
  }, [meters, householdId]);

  const handleTopUp = async (method: string) => {
    const kwhAmount = Math.round(topUpAmountKes / 15);
    try {
      if (method === 'M-Pesa') {
        const res = await fetch(`${API_BASE_URL}${API_V1}/mpesa/stk-push`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone_number: profile?.phone || '', amount_kes: topUpAmountKes, account_reference: 'KilowattX Topup', transaction_desc: 'Energy Top-Up' }) });
        if (!res.ok) throw new Error('Backend unreachable');
        const data = await res.json();
        setToast({ isVisible: true, message: data.customer_message || 'M-Pesa STK Push sent! Enter PIN.', type: 'info' }); setShowTopUpModal(false);
      } else if (method === 'USSD') {
        // No server-initiated USSD session API: the user dials the gateway.
        setToast({
          isVisible: true,
          message: 'Dial *384*1234# on your phone to top up via USSD.',
          type: 'info',
        });
        setShowTopUpModal(false);
      } else if (method === 'USDC') {
        if (!METER_MANAGER_ADDRESS) throw new Error('Meter contract not configured');
        writeContract({ address: METER_MANAGER_ADDRESS, abi: meterManagerAbi, functionName: 'topUpEnergy', args: ['METER-001', parseUnits(String(kwhAmount), 18)] });
      }
    } catch (error: any) { setToast({ isVisible: true, message: error.message || 'Transaction failed.', type: 'error' }); }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault(); setSignupLoading(true);
    try {
      await householdStore.createProfile({ name: signupForm.name, email: signupForm.email, phone: signupForm.phone, address: signupForm.address, meter_number: signupForm.meter_number || `MTR-${Date.now().toString().slice(-6)}`, household_size: Number(signupForm.household_size) });
      setToast({ isVisible: true, message: `Welcome ${signupForm.name}! Your personal dashboard is ready. Redirecting...`, type: 'success' });
      setTimeout(() => window.location.reload(), 1200);
    } catch (e: any) { setToast({ isVisible: true, message: e.message || 'Failed to create account', type: 'error' }); }
    finally { setSignupLoading(false); }
  };

  const handleUpdate = async () => {
    if (!householdId) return;
    try { await householdStore.updateProfile(householdId, { ...editForm, household_size: Number(editForm.household_size) }); setToast({ isVisible: true, message: 'Profile updated — email notification sent', type: 'success' }); setShowEditModal(false); }
    catch (e: any) { setToast({ isVisible: true, message: e.message || 'Update failed', type: 'error' }); }
  };

  const handleLogout = () => { householdStore.logout(); location.reload(); };

  if (profileLoading) return <div role="status" aria-label="Loading" className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" /></div>;

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <div className="mx-auto w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center mb-4"><Home className="h-7 w-7 text-white" /></div>
            <h1 className="text-3xl font-extrabold text-gray-900">Create Your Personal Home</h1>
            <p className="text-gray-600 mt-2">One account for your household — track live use, bills, carbon & get email updates.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleSignup} className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><User className="h-4 w-4" /> Household Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="text-sm font-medium">Full Name *</label><input required value={signupForm.name} onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })} className="w-full rounded-xl border p-3 text-sm" placeholder="Jane Doe" /></div>
                <div><label className="text-sm font-medium">Email *</label><input required type="email" value={signupForm.email} onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })} className="w-full rounded-xl border p-3 text-sm" placeholder="jane@example.com" /></div>
                <div><label className="text-sm font-medium">Phone *</label><input required value={signupForm.phone} onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })} className="w-full rounded-xl border p-3 text-sm" placeholder="+254..." /></div>
                <div><label className="text-sm font-medium">Household Size</label><input type="number" min={1} value={signupForm.household_size} onChange={(e) => setSignupForm({ ...signupForm, household_size: Number(e.target.value) })} className="w-full rounded-xl border p-3 text-sm" /></div>
                <div className="md:col-span-2"><label className="text-sm font-medium">Home Address</label><input value={signupForm.address} onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })} className="w-full rounded-xl border p-3 text-sm" placeholder="Estate, House No, Town" /></div>
                <div className="md:col-span-2"><label className="text-sm font-medium">Meter Number (optional — auto if empty)</label><input value={signupForm.meter_number} onChange={(e) => setSignupForm({ ...signupForm, meter_number: e.target.value })} className="w-full rounded-xl border p-3 text-sm" placeholder="MTR-..." /></div>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs text-blue-700 flex gap-2"><Mail className="h-4 w-4 flex-shrink-0" /> You’ll receive a welcome email immediately and future updates (low balance, job completion, carbon milestones) automatically.</div>
              <button type="submit" disabled={signupLoading} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50">{signupLoading ? 'Creating...' : 'Create My Home →'}</button>
              <p className="text-xs text-gray-500 text-center">Already have an account on this device? It will load automatically. Use logout to switch.</p>
            </form>
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-6 border border-gray-100">
                <h3 className="font-bold flex items-center gap-2"><Award className="h-4 w-4 text-yellow-500" /> What you get</h3>
                <ul className="mt-3 space-y-2 text-sm text-gray-600">
                  <li className="flex gap-2"><Zap className="h-4 w-4 text-yellow-500" /> Live usage & tamper-proof audit</li>
                  <li className="flex gap-2"><TrendingUp className="h-4 w-4 text-blue-500" /> Spending trends & bill history</li>
                  <li className="flex gap-2"><Leaf className="h-4 w-4 text-green-500" /> Carbon savings & credits</li>
                  <li className="flex gap-2"><Bell className="h-4 w-4 text-purple-500" /> Email + in-app notifications</li>
                  <li className="flex gap-2"><Wrench className="h-4 w-4 text-slate-700" /> One-tap Care & technician help</li>
                </ul>
              </div>
              <div className="bg-slate-900 text-white rounded-2xl p-6">
                <h3 className="font-bold flex items-center gap-2"><Wrench className="h-4 w-4" /> Are you a technician?</h3>
                <p className="text-sm text-slate-300 mt-1">Join the verified network, get jobs & earn via M-Pesa.</p>
                <Link href="/care/technician/signup" className="mt-3 inline-flex bg-yellow-500 text-slate-900 px-4 py-2 rounded-xl text-sm font-bold hover:bg-yellow-400">Become a Technician →</Link>
              </div>
            </div>
          </div>
        </div>
        <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({ ...prev, isVisible: false }))} />
      </div>
    );
  }

  // Authenticated household view
  const recentServiceRequests = serviceRequests.slice(0, 3);

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-8 bg-gray-50 min-h-screen">
      <header className="relative overflow-hidden rounded-2xl bg-slate-900 text-white p-6 sm:p-8">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 via-transparent to-emerald-900/30 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-widest uppercase text-white/50">Household Dashboard</p>
            <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 mt-1"><Home className="h-6 w-6 text-solar-flare-start" /> Welcome home, {profile.name}</h1>
            {DEMO_MODE && (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-semibold text-amber-100">
                Demo mode: live usage and balance values are simulated
              </p>
            )}
            <p className="text-white/60 text-sm mt-1">Your household • {profile.household_size} members • Meter {profile.meter_number}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => setShowEditModal(true)} aria-label="Edit Profile" className="text-xs bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg hover:bg-white/20 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-white/60"><Edit3 className="h-3 w-3" /> Edit Profile</button>
              <button onClick={handleLogout} aria-label="Switch Account" className="text-xs bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg hover:bg-white/20 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-white/60"><LogOut className="h-3 w-3" /> Switch Account</button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {isConnected ? (
              <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 px-3 py-1.5 rounded-full text-xs font-medium"><span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" /> IoT Meter Connected</div>
            ) : (
              <div className="flex items-center gap-2 bg-amber-500/15 border border-amber-400/30 text-amber-200 px-3 py-1.5 rounded-full text-xs font-medium"><span className="w-2 h-2 bg-amber-400 rounded-full" /> Meter Not Connected</div>
            )}
            <Link href="/care/enhanced" className="bg-gradient-to-r from-solar-flare-start to-solar-flare-end text-deep-night px-4 py-2 rounded-xl text-xs font-bold hover:opacity-95 flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-solar-flare-start"><Wrench className="h-3.5 w-3.5" /> Request Repair</Link>
          </div>
        </div>
      </header>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link href="/care" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-blue-50 border border-blue-100 hover:bg-blue-100 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
            <Wrench className="h-6 w-6 text-blue-600" />
            <span className="text-xs font-medium text-gray-900">Request Repair</span>
          </Link>
          <button onClick={() => setShowTopUpModal(true)} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-green-50 border border-green-100 hover:bg-green-100 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2">
            <Zap className="h-6 w-6 text-green-600" />
            <span className="text-xs font-medium text-gray-900">Top Up Energy</span>
          </button>
          <Link href="/utility" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-yellow-50 border border-yellow-100 hover:bg-yellow-100 transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-offset-2">
            <Sun className="h-6 w-6 text-yellow-600" />
            <span className="text-xs font-medium text-gray-900">Buy Tokens</span>
          </Link>
          <Link href="/solar" className="flex flex-col items-center gap-2 p-4 rounded-xl bg-purple-50 border border-purple-100 hover:bg-purple-100 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2">
            <Leaf className="h-6 w-6 text-purple-600" />
            <span className="text-xs font-medium text-gray-900">Solar Offers</span>
          </Link>
        </div>
      </div>

      {/* Household overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2">
          <h2 className="font-semibold flex items-center gap-2"><User className="h-4 w-4" /> Household Details</h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border"><Mail className="h-4 w-4 text-gray-400" /> <span className="truncate">{profile.email}</span></div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border"><Phone className="h-4 w-4 text-gray-400" /> {profile.phone}</div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border sm:col-span-2"><MapPin className="h-4 w-4 text-gray-400" /> {profile.address || 'No address on file'}</div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-100"><Home className="h-4 w-4 text-blue-600" /> {profile.household_size} members</div>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-yellow-50 border border-yellow-100"><Zap className="h-4 w-4 text-yellow-600" /> Meter: {profile.meter_number}</div>
          </div>
        </div>
        <div role="region" aria-label="Energy Tips" className="bg-gradient-to-br from-blue-600 to-emerald-600 text-white rounded-xl p-5 flex flex-col justify-between">
          <div><p className="text-blue-100 text-xs font-semibold uppercase">Energy Tips for Households</p><p className="font-bold mt-1">Save ~15% this month</p><p className="text-sm text-blue-100 mt-1">Run water heating at midday when solar is peak. Your Carbon Vault earns while you save.</p></div>
          <Link href="/solar" className="mt-4 bg-white text-slate-900 px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 hover:bg-slate-100 w-fit focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"><Sun className="h-3.5 w-3.5" /> Explore Solar Offers</Link>
        </div>
      </div>

      {isLowBalance && <LowBalanceAlert balance={currentBalanceKwh} onTopUp={() => setShowTopUpModal(true)} />}

      {notifications.length > 0 && (
        <div role="region" aria-label="Notifications" className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold flex items-center gap-2 mb-3"><Bell className="h-4 w-4 text-blue-600" /> Recent Notifications</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className={`min-w-[260px] p-4 rounded-xl border text-xs ${n.type === 'success' ? 'bg-green-50 border-green-200' : n.type === 'warning' ? 'bg-yellow-50 border-yellow-200' : 'bg-blue-50 border-blue-200'}`}>
                <p className="font-bold text-gray-900">{n.title}</p>
                <p className="text-gray-600 mt-1 line-clamp-2">{n.message}</p>
                <p className="text-gray-400 mt-2">{new Date(n.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div role="region" aria-label="Energy Balance" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <LiveUsageCard title="Current Balance" value={`${currentBalanceKwh.toFixed(1)} kWh`} icon={<Zap className="h-5 w-5 text-yellow-500" />} />
        <LiveUsageCard title="Live Usage" value={`${liveUsageKw.toFixed(1)} kW`} subtitle="Current draw" icon={<TrendingUp className="h-5 w-5 text-blue-500" />} />
        <CarbonSavingsCard kg={carbonSavedKg} />
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div><p className="text-gray-500 text-sm font-medium">Automated Payments</p><p className={`text-2xl font-bold mt-1 ${autoTopUpEnabled ? 'text-green-600' : 'text-gray-400'}`}>{autoTopUpEnabled ? 'Active' : 'Inactive'}</p></div>
            <div className="bg-gray-50 p-2 rounded-lg"><RefreshCw className={`h-5 w-5 ${autoTopUpEnabled ? 'text-green-500' : 'text-gray-300'}`} /></div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-gray-500">Auto Top-up at 5 kWh</span>
            <button role="switch" aria-checked={autoTopUpEnabled} aria-label="Auto top-up toggle" onClick={() => { setAutoTopUpEnabled(!autoTopUpEnabled); setToast({ isVisible: true, message: `Smart contract auto-payment ${!autoTopUpEnabled ? 'enabled' : 'disabled'}.`, type: 'info' }); }} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 ${autoTopUpEnabled ? 'bg-green-500' : 'bg-gray-300'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoTopUpEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>
      </div>

      <div role="region" aria-label="AI Insights" className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2"><Brain className="h-4 w-4 text-purple-600" /> AI Insights</h2>
        <AIInsights
          consumptionData={isConnected ? [1.2, 2.1, 1.8, liveUsageKw, 2.5, 1.9] : []}
          meterStatus={isConnected ? 'connected' : 'disconnected'}
          carbonSaved={carbonSavedKg}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2"><Home className="h-4 w-4" /> Appliance Breakdown</h2>
            {isConnected && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">AI Estimated</span>}
          </div>
          {isConnected ? (
            <div className="space-y-3">
              {applianceData.map((a) => (
                <div key={a.name} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{a.icon} {a.name}</span>
                    <span className="text-sm font-bold">{a.estimated_kwh} kWh</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${a.percentage}%` }} />
                  </div>
                  <p className="text-[10px] text-gray-400 text-right">{a.percentage}%</p>
                </div>
              ))}
              <p className="text-xs text-gray-500 mt-2">Estimates from smart meter disaggregation. Helps households cut waste.</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <Lightbulb className="h-10 w-10 mb-2" />
              <p className="text-sm font-medium">No meter connected</p>
              <p className="text-xs mt-1">Connect your IoT meter to see appliance-level usage.</p>
            </div>
          )}
        </div>
        <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp className="h-4 w-4" /> Spending & Consumption Trends</h2>
          {isConnected ? (
            <SpendingTrendsChart />
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <TrendingUp className="h-10 w-10 mb-2" />
              <p className="text-sm font-medium">No spending data yet</p>
              <p className="text-xs mt-1">Connect your meter to start tracking consumption.</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Calendar className="h-4 w-4" /> Bill History</h2>
          <div className="flex flex-col items-center justify-center py-8 text-gray-400">
            <FileText className="h-10 w-10 mb-2" />
            <p className="text-sm font-medium">No bills yet</p>
            <p className="text-xs mt-1 text-center">Bills appear after your first billing cycle.</p>
            <Link href="/utility" className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition">
              Buy Tokens Now
            </Link>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Leaf className="h-4 w-4 text-green-600" /> Carbon Credits Minted</h2>
          <div className="flex flex-col items-center justify-center h-56 bg-gradient-to-br from-emerald-50 to-green-100 rounded-xl p-4">
            <Leaf className="h-12 w-12 sm:h-16 sm:w-16 text-green-600 mb-4" />
            <p className="text-3xl sm:text-4xl font-bold text-gray-900">{carbonSavedKg} kg</p>
            <p className="text-xs text-gray-500 mt-1">Connect your meter to start earning carbon credits.</p>
            <Link href="/nfts" aria-label="View Registry" className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 w-full sm:w-auto flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition">
              <Shield className="h-4 w-4" /> View Registry
            </Link>
          </div>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><HelpCircle className="h-4 w-4" /> Household Help</h2>
          <div className="space-y-2">
            <Link href="/care" className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"><span className="flex items-center gap-2"><Wrench className="h-4 w-4" /> Request Technician</span> <span className="text-blue-600">→</span></Link>
            <Link href="/utility" className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"><span className="flex items-center gap-2"><Zap className="h-4 w-4" /> Buy Tokens</span> <span className="text-blue-600">→</span></Link>
            <Link href="/solar" className="flex items-center justify-between p-3 rounded-xl border hover:bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition"><span className="flex items-center gap-2"><Sun className="h-4 w-4" /> Solar Offers</span> <span className="text-blue-600">→</span></Link>
            <p className="text-xs text-gray-500 mt-2">Need help? Email updates are sent automatically. Check your inbox & bell.</p>
          </div>
        </div>
      </div>

      {recentServiceRequests.length > 0 && (
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2"><Wrench className="h-4 w-4" /> Recent Service History</h2>
            <Link href="/care/enhanced" className="text-blue-600 text-xs font-medium hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded">View All →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentServiceRequests.map((req) => (
              <div key={req.id} className="p-3 rounded-xl border bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">{req.issue_type}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    req.status === 'completed' || req.status === 'approved' ? 'bg-green-100 text-green-700' :
                    req.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                    req.status === 'open' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-gray-100 text-gray-700'
                  }`}>{req.status}</span>
                </div>
                {req.assigned_technician_name && (
                  <p className="text-xs text-gray-600">Technician: {req.assigned_technician_name}</p>
                )}
                <p className="text-xs text-gray-500">{new Date(req.created_at).toLocaleDateString()}</p>
                {req.final_amount && (
                  <p className="text-xs font-bold text-gray-900 mt-1">KES {req.final_amount.toFixed(2)}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Shield className="h-4 w-4" /> Tamper-Proof Audit Trail</h2>
        <TransactionAuditTable />
      </div>

      {showTopUpModal && (
        <Modal isOpen={showTopUpModal} onClose={() => !isProcessing && setShowTopUpModal(false)} title="Top Up Energy">
          <p className="text-gray-600 mb-4">Select your preferred payment method to add energy to your meter.</p>
          <div className="mb-4">
            <label htmlFor="topUpAmount" className="block text-sm font-medium text-gray-700 mb-1">Top-Up Amount (KES)</label>
            <input id="topUpAmount" type="number" min={100} step={50} value={topUpAmountKes} onChange={(e) => setTopUpAmountKes(Number(e.target.value))} className="w-full rounded-xl border border-gray-200 p-3 text-sm" />
            <p className="text-xs text-gray-400 mt-1">≈ {Math.round(topUpAmountKes / 15)} kWh</p>
          </div>
          <div className="space-y-3">
            <button onClick={() => handleTopUp('M-Pesa')} disabled={isProcessing} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Processing...' : 'Pay via M-Pesa (Real API)'}
            </button>
            <button onClick={() => handleTopUp('USSD')} disabled={isProcessing} className="w-full bg-slate-800 text-white py-3 rounded-xl font-medium hover:bg-slate-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Processing...' : 'Initiate USSD (Feature Phones)'} <Smartphone className="h-4 w-4" />
            </button>
            <button onClick={() => handleTopUp('USDC')} disabled={isProcessing} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Waiting for Wallet...' : 'Pay via Smart Contract'}
            </button>
          </div>
        </Modal>
      )}

      {showEditModal && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Household Profile">
          <div className="space-y-3">
            <div><label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">Name</label><input id="edit-name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Name" className="w-full rounded-xl border p-3 text-sm" /></div>
            <div><label htmlFor="edit-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label><input id="edit-email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="Email" className="w-full rounded-xl border p-3 text-sm" /></div>
            <div><label htmlFor="edit-phone" className="block text-sm font-medium text-gray-700 mb-1">Phone</label><input id="edit-phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="Phone" className="w-full rounded-xl border p-3 text-sm" /></div>
            <div><label htmlFor="edit-address" className="block text-sm font-medium text-gray-700 mb-1">Address</label><input id="edit-address" value={editForm.address} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} placeholder="Address" className="w-full rounded-xl border p-3 text-sm" /></div>
            <div><label htmlFor="edit-meter" className="block text-sm font-medium text-gray-700 mb-1">Meter</label><input id="edit-meter" value={editForm.meter_number} onChange={(e) => setEditForm({ ...editForm, meter_number: e.target.value })} placeholder="Meter" className="w-full rounded-xl border p-3 text-sm" /></div>
            <div><label htmlFor="edit-size" className="block text-sm font-medium text-gray-700 mb-1">Household Size</label><input id="edit-size" type="number" value={editForm.household_size} onChange={(e) => setEditForm({ ...editForm, household_size: Number(e.target.value) })} placeholder="Size" className="w-full rounded-xl border p-3 text-sm" /></div>
            <button onClick={handleUpdate} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700">Save & Notify via Email</button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
