'use client';
import { useState, useEffect, useMemo } from 'react';

import { Leaf, TrendingUp, DollarSign, Users, Factory, CheckCircle, Clock, Package, Zap, TreePine, Plus, Globe2, FileText, Shield, ArrowRightLeft, BadgeCheck, History, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { CurrencyDisplay } from '@/components/ui/CurrencyDisplay';
import { Toast } from '@/components/ui/Toast';
import { carbonVaultStore, useCarbonVaultStore, KWH_TO_CO2_FACTOR, CarbonPool, VerificationStage } from '@/lib/carbonVaultStore';
import Link from 'next/link';
import { FadeInText } from '@/components/TextAnimation';

const STAGE_CONFIG: Record<VerificationStage, { label: string; icon: any; color: string }> = {
  collecting: { label: 'Data Collection', icon: Zap, color: 'bg-blue-500' },
  aggregating: { label: 'Aggregating Pool', icon: Package, color: 'bg-indigo-500' },
  auditing: { label: 'Third-Party Audit', icon: Clock, color: 'bg-purple-500' },
  issued: { label: 'Credits Issued', icon: CheckCircle, color: 'bg-green-500' },
  sold: { label: 'Sold to Corporates', icon: DollarSign, color: 'bg-emerald-600' },
};

interface CarbonCredit {
  id: string;
  poolId: string;
  poolName: string;
  tonsAvailable: number;
  pricePerTon: number;
  standard: string;
  vintage: number;
  registryId: string;
}

interface RetirementRecord {
  id: string;
  creditId: string;
  poolName: string;
  tonsRetired: number;
  retireeName: string;
  retireeOrg: string;
  reason: string;
  certificateId: string;
  retiredAt: number;
  registryReference: string;
}

interface AuditEntry {
  id: string;
  type: 'contribution' | 'sale' | 'retirement' | 'stage_advance' | 'revenue_distribution';
  description: string;
  amount?: string;
  actor: string;
  timestamp: number;
  txHash?: string;
}

interface RevenueRecord {
  id: string;
  poolName: string;
  totalRevenue: number;
  userShare: number;
  platformShare: number;
  distributedAt: number;
  recipients: number;
}

const MOCK_CREDITS: CarbonCredit[] = [
  { id: 'cc_1', poolId: 'pool_1', poolName: 'Nairobi Solar Pool Q1', tonsAvailable: 42.5, pricePerTon: 18, standard: 'Verra VCS', vintage: 2026, registryId: 'VCS-2026-001-KW' },
  { id: 'cc_2', poolId: 'pool_2', poolName: 'Mombasa Wind Pool', tonsAvailable: 28.0, pricePerTon: 15, standard: 'Gold Standard', vintage: 2026, registryId: 'GS-2026-002-MB' },
  { id: 'cc_3', poolId: 'pool_3', poolName: 'Kisumu Micro-Grid Pool', tonsAvailable: 65.3, pricePerTon: 20, standard: 'Verra VCS', vintage: 2025, registryId: 'VCS-2025-003-KS' },
];

const MOCK_RETIREMENTS: RetirementRecord[] = [
  { id: 'ret_1', creditId: 'cc_1', poolName: 'Nairobi Solar Pool Q1', tonsRetired: 5.0, retireeName: 'Safaricom PLC', retireeOrg: 'Safaricom', reason: 'CSR carbon neutrality target 2026', certificateId: 'CRT-2026-00001', retiredAt: Date.now() - 86400000 * 3, registryReference: 'VCS-CRT-2026-00001' },
  { id: 'ret_2', creditId: 'cc_2', poolName: 'Mombasa Wind Pool', tonsRetired: 12.0, retireeName: 'East African Breweries', retireeOrg: 'EABL', reason: 'ESG compliance reporting', certificateId: 'CRT-2026-00002', retiredAt: Date.now() - 86400000 * 7, registryReference: 'GS-CRT-2026-00002' },
];

const MOCK_AUDIT: AuditEntry[] = [
  { id: 'a_1', type: 'contribution', description: 'Sunspot Energy contributed 5,200 kWh to Nairobi Solar Pool', amount: '5,200 kWh', actor: 'Sunspot Energy', timestamp: Date.now() - 86400000 * 10 },
  { id: 'a_2', type: 'stage_advance', description: 'Nairobi Solar Pool advanced to Third-Party Audit', actor: 'System', timestamp: Date.now() - 86400000 * 8 },
  { id: 'a_3', type: 'sale', description: 'Safaricom PLC purchased 5 tons from Nairobi Solar Pool', amount: '5 tons / $90', actor: 'Safaricom PLC', timestamp: Date.now() - 86400000 * 5 },
  { id: 'a_4', type: 'revenue_distribution', description: 'Revenue distributed to 12 contributors from Nairobi Solar Pool', amount: '$67.50 (75%)', actor: 'System', timestamp: Date.now() - 86400000 * 4 },
  { id: 'a_5', type: 'retirement', description: 'Safaricom PLC retired 5 carbon credits', amount: '5 tons', actor: 'Safaricom PLC', timestamp: Date.now() - 86400000 * 3 },
  { id: 'a_6', type: 'contribution', description: 'Green Energy Africa contributed 8,100 kWh to Mombasa Wind Pool', amount: '8,100 kWh', actor: 'Green Energy Africa', timestamp: Date.now() - 86400000 * 2 },
  { id: 'a_7', type: 'sale', description: 'East African Breweries purchased 12 tons from Mombasa Wind Pool', amount: '12 tons / $180', actor: 'East African Breweries', timestamp: Date.now() - 86400000 },
];

const MOCK_REVENUE: RevenueRecord[] = [
  { id: 'rev_1', poolName: 'Nairobi Solar Pool Q1', totalRevenue: 90, userShare: 67.50, platformShare: 22.50, distributedAt: Date.now() - 86400000 * 4, recipients: 12 },
  { id: 'rev_2', poolName: 'Mombasa Wind Pool', totalRevenue: 180, userShare: 135, platformShare: 45, distributedAt: Date.now() - 86400000, recipients: 8 },
];

export default function CarbonVaultPage() {
  const store = useCarbonVaultStore();
  const [stats, setStats] = useState(carbonVaultStore.getTotalStats());



  const [activeTab, setActiveTab] = useState<'overview' | 'pools' | 'marketplace' | 'credits' | 'retirements' | 'audit' | 'revenue'>('overview');
  const [addModal, setAddModal] = useState(false);
  const [buyModal, setBuyModal] = useState<CarbonPool | null>(null);
  const [retireModal, setRetireModal] = useState<CarbonCredit | null>(null);
  const [contribKwh, setContribKwh] = useState(1000);
  const [contribName, setContribName] = useState('');
  const [buyTons, setBuyTons] = useState(10);
  const [buyerName, setBuyerName] = useState('');
  const [buyerIndustry, setBuyerIndustry] = useState('Technology');
  const [retireTons, setRetireTons] = useState(1);
  const [retireReason, setRetireReason] = useState('');
  const [retireOrg, setRetireOrg] = useState('');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const credits = MOCK_CREDITS;
  const retirements = MOCK_RETIREMENTS;
  const auditLog = MOCK_AUDIT;
  const revenueRecords = MOCK_REVENUE;

  const totalCreditsAvailable = useMemo(() => credits.reduce((s, c) => s + c.tonsAvailable, 0), [credits]);
  const totalRetired = useMemo(() => retirements.reduce((s, r) => s + r.tonsRetired, 0), [retirements]);

  const handleAddContribution = async () => {
    if (!contribName || contribKwh <= 0) return;
    await carbonVaultStore.addContribution(contribName, 'smart_meter', contribKwh);
    const co2 = (contribKwh * KWH_TO_CO2_FACTOR).toFixed(2);
    setToast({ isVisible: true, message: `✅ Added ${contribKwh} kWh to the vault! (~${co2} tons CO₂ avoided)`, type: 'success' });
    setAddModal(false);
    setContribName('');
    setContribKwh(1000);
    setStats(carbonVaultStore.getTotalStats());
  };

  const handleBuyCredits = async () => {
    if (!buyModal || !buyerName || buyTons <= 0) return;
    await carbonVaultStore.simulateSale(buyModal.id, buyerName, buyerIndustry, buyTons);
    const total = (buyTons * buyModal.pricePerTon).toFixed(2);
    setToast({
      isVisible: true,
      message: `🌍 Purchase complete! ${buyerName} acquired ${buyTons} tons for $${total}. Revenue distributed to ${store.contributions.length} contributors.`,
      type: 'success'
    });
    setBuyModal(null);
    setBuyerName('');
    setBuyTons(10);
    setStats(carbonVaultStore.getTotalStats());
  };

  const handleAdvanceStage = async (poolId: string) => {
    await carbonVaultStore.advancePoolStage(poolId);
    setToast({ isVisible: true, message: '🔄 Pool advanced to next verification stage.', type: 'info' });
    setStats(carbonVaultStore.getTotalStats());
  };

  const [retireCertModal, setRetireCertModal] = useState<{ certId: string; registryRef: string; tons: number; poolName: string; org: string } | null>(null);

  const handleRetireCredit = async () => {
    if (!retireModal || retireTons <= 0 || !retireReason || !retireOrg) return;
    try {
      const result = await carbonVaultStore.retireCredit(
        retireModal.id,
        retireTons,
        retireOrg,
        retireOrg,
        retireReason,
        retireModal.standard
      );
      setRetireCertModal({
        certId: result.certificateId,
        registryRef: result.registryReference,
        tons: retireTons,
        poolName: retireModal.poolName,
        org: retireOrg,
      });
      setToast({
        isVisible: true,
        message: `Successfully retired ${retireTons} tons! Certificate: ${result.certificateId}`,
        type: 'success'
      });
    } catch {
      setToast({ isVisible: true, message: 'Failed to retire credits.', type: 'error' });
    }
    setRetireModal(null);
    setRetireTons(1);
    setRetireReason('');
    setRetireOrg('');
  };

  const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDateTime = (ts: number) => new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const auditTypeConfig: Record<string, { color: string; icon: any }> = {
    contribution: { color: 'bg-blue-100 text-blue-700', icon: Zap },
    sale: { color: 'bg-green-100 text-green-700', icon: DollarSign },
    retirement: { color: 'bg-emerald-100 text-emerald-700', icon: Leaf },
    stage_advance: { color: 'bg-purple-100 text-purple-700', icon: ArrowRightLeft },
    revenue_distribution: { color: 'bg-yellow-100 text-yellow-700', icon: TrendingUp },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="relative h-[60vh] min-h-[450px] w-full overflow-hidden">
        <img
          src="https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800"
          alt="Lush forest canopy"
          className="w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/90 via-green-900/70 to-slate-900/80"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.3),_transparent_50%)]"></div>

        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-8 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 glass-dark px-4 py-1.5 rounded-full text-xs font-medium text-white mb-4 w-fit">
            <Leaf className="h-3 w-3 text-emerald-400" /> Verified by Verra & Gold Standard Methodologies
          </div>
          <FadeInText as="h1" className="text-5xl sm:text-7xl font-extrabold text-white mb-4 leading-[1.05]">
            The <span className="gradient-text">Carbon Vault</span>
          </FadeInText>
          <p className="text-slate-200 text-lg max-w-2xl leading-relaxed">
            Aggregating micro-contributions into tradeable carbon credits. Turning clean energy into climate finance for Africa.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-16 relative z-20">
        {/* Impact Stats */}
        <div className="glass rounded-2xl p-6 shadow-xl mb-8 grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="bg-gradient-to-br from-emerald-500 to-green-600 text-white p-5 rounded-xl shadow-lg col-span-2 lg:col-span-1">
            <Leaf className="h-6 w-6 mb-2 opacity-80" />
            <p className="text-xs opacity-80">Total CO₂ Avoided</p>
            <p className="text-3xl font-extrabold">{stats.totalCo2.toFixed(1)}<span className="text-sm ml-1 opacity-80">tons</span></p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <Zap className="h-6 w-6 text-yellow-500 mb-2" />
            <p className="text-xs text-gray-500">Energy Pooled</p>
            <p className="text-2xl font-extrabold text-gray-900">{(stats.totalKwh / 1000).toFixed(1)}<span className="text-sm ml-1 text-gray-500">MWh</span></p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <TreePine className="h-6 w-6 text-green-600 mb-2" />
            <p className="text-xs text-gray-500">Trees Equivalent</p>
            <p className="text-2xl font-extrabold text-gray-900">{stats.treesEquivalent.toLocaleString()}</p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <DollarSign className="h-6 w-6 text-blue-600 mb-2" />
            <p className="text-xs text-gray-500">Revenue Generated</p>
            <p className="text-2xl font-extrabold text-gray-900"><CurrencyDisplay amount={stats.revenue} fromCurrency="USD" /></p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <Users className="h-6 w-6 text-purple-600 mb-2" />
            <p className="text-xs text-gray-500">Paid to Users (75%)</p>
            <p className="text-2xl font-extrabold text-green-600"><CurrencyDisplay amount={stats.distributed} fromCurrency="USD" /></p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <Shield className="h-6 w-6 text-emerald-600 mb-2" />
            <p className="text-xs text-gray-500">Credits Retired</p>
            <p className="text-2xl font-extrabold text-emerald-700">{totalRetired.toFixed(1)}<span className="text-sm ml-1 text-gray-500">t</span></p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 mb-6 flex-wrap">
          <button
            type="button"
            onClick={() => setAddModal(true)}
            className="bg-gradient-to-r from-emerald-600 to-green-600 text-white px-6 py-3 rounded-xl font-bold hover:from-emerald-700 hover:to-green-700 transition flex items-center gap-2 shadow-lg shadow-emerald-600/30"
          >
            <Plus className="h-5 w-5" /> Contribute Energy
          </button>
        </div>

        {/* Tabs */}
        <div className="glass rounded-2xl p-2 shadow-xl mb-8 inline-flex gap-1 flex-wrap" role="tablist">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'pools', label: `Pools (${store.pools.length})` },
            { id: 'marketplace', label: 'Marketplace' },
            { id: 'credits', label: 'Credits' },
            { id: 'retirements', label: 'Retirements' },
            { id: 'audit', label: 'Audit Trail' },
            { id: 'revenue', label: 'Revenue' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-3 rounded-xl font-medium text-sm transition whitespace-nowrap ${activeTab === tab.id ? 'bg-white text-emerald-600 shadow-md' : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div role="tabpanel" className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-16">
            {/* Verification Pipeline */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-emerald-600" /> Verification Pipeline
              </h2>
              <div className="space-y-4">
                {store.pools.map((pool) => {
                  const stages: VerificationStage[] = ['collecting', 'aggregating', 'auditing', 'issued', 'sold'];
                  const currentIdx = stages.indexOf(pool.stage);
                  return (
                    <div key={pool.id} className="border border-gray-100 rounded-xl p-4 hover:shadow-sm transition">
                      <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                        <div>
                          <h3 className="font-bold text-gray-900">{pool.name}</h3>
                          <p className="text-xs text-gray-500">{pool.totalCo2Tons.toFixed(2)} tons CO₂ · <CurrencyDisplay amount={pool.pricePerTon} fromCurrency="USD" />/ton</p>

                        </div>
                        {pool.stage !== 'sold' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStage(pool.id)}
                            className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition"
                          >
                            Simulate Next Stage →
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {stages.map((stage, idx) => {
                          const config = STAGE_CONFIG[stage];
                          const isActive = idx <= currentIdx;
                          return (
                            <div key={stage} className="flex-1 flex flex-col items-center">
                              <div className={`w-full h-2 rounded-full ${isActive ? config.color : 'bg-gray-100'} transition-all`} />
                              <span className={`text-[9px] mt-1 font-medium ${isActive ? 'text-gray-900' : 'text-gray-400'}`}>
                                {config.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Revenue Breakdown */}
            <div className="relative rounded-2xl overflow-hidden">
              <img
                src="https://images.pexels.com/photos/1470171/pexels-photo-1470171.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Earth from space"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/95 to-green-900/90"></div>
              <div className="relative z-10 p-6 text-white">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-emerald-400" /> Revenue Split
                </h2>
                <div className="space-y-3">
                  <div className="glass-dark rounded-xl p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Users (75%)</span>
                      <span className="text-xs bg-emerald-500/30 text-emerald-300 px-2 py-0.5 rounded-full">Energy Cash</span>
                    </div>
                    <p className="text-2xl font-extrabold text-emerald-400"><CurrencyDisplay amount={stats.distributed} fromCurrency="USD" /></p>
                  </div>
                  <div className="glass-dark rounded-xl p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">KilowattX (25%)</span>
                      <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">Platform Fee</span>
                    </div>
                    <p className="text-2xl font-extrabold"><CurrencyDisplay amount={stats.revenue - stats.distributed} fromCurrency="USD" /></p>
                  </div>
                  <div className="glass-dark rounded-xl p-4">
                    <p className="text-xs opacity-80 mb-1">Conversion Formula</p>
                    <p className="text-sm font-mono">1 MWh solar ≈ 0.8 tons CO₂</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* POOLS TAB */}
        {activeTab === 'pools' && (
          <div role="tabpanel" className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-16">
            {store.pools.map((pool, idx) => {
              const poolImages = [
                'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800',
              ];
              return (
                <div key={pool.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden card-premium">
                  <div className="relative h-40 overflow-hidden">
                    <img src={poolImages[idx % poolImages.length]} alt={pool.name} className="w-full h-full object-cover img-zoom" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                    <div className="absolute bottom-3 left-4 text-white">
                      <h3 className="font-bold text-lg">{pool.name}</h3>
                      <p className="text-xs text-slate-300">Created {formatDate(pool.createdAt)}</p>
                    </div>
                    <span className={`absolute top-3 right-3 ${STAGE_CONFIG[pool.stage].color} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg`}>
                      {STAGE_CONFIG[pool.stage].label}
                    </span>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-center">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Total kWh</p>
                        <p className="text-lg font-bold text-gray-900">{(pool.totalKwh / 1000).toFixed(1)}M</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">CO₂ Tons</p>
                        <p className="text-lg font-bold text-green-700">{pool.totalCo2Tons.toFixed(1)}</p>
                      </div>
                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs text-gray-500">Price/Ton</p>
                        <p className="text-lg font-bold text-blue-700"><CurrencyDisplay amount={pool.pricePerTon} fromCurrency="USD" /></p>
                      </div>
                    </div>

                    {pool.buyers.length > 0 && (
                      <div className="border-t border-gray-100 pt-3 mb-4">
                        <p className="text-xs text-gray-500 mb-2">Corporate Buyers:</p>
                        <div className="space-y-1">
                          {pool.buyers.map((b) => (
                            <div key={b.id} className="flex justify-between text-sm">
                              <span className="text-gray-700">{b.name}</span>
                              <span className="font-semibold text-gray-900">{b.tonsPurchased} tons</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {pool.stage === 'issued' && (
                      <button
                        type="button"
                        onClick={() => setBuyModal(pool)}
                        className="w-full bg-gradient-to-r from-emerald-600 to-green-600 text-white py-2.5 rounded-xl font-medium hover:from-emerald-700 hover:to-green-700 transition flex items-center justify-center gap-2"
                      >
                        <Factory className="h-4 w-4" /> Sell to Corporate Buyer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MARKETPLACE TAB */}
        {activeTab === 'marketplace' && (
          <div role="tabpanel" className="pb-16">
            <div className="relative rounded-2xl overflow-hidden mb-6">
              <img
                src="https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Corporate meeting"
                className="w-full h-48 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-900/95 to-slate-900/60"></div>
              <div className="absolute inset-0 flex items-center px-8">
                <div className="text-white">
                  <div className="flex items-center gap-2 mb-2">
                    <Globe2 className="h-5 w-5 text-emerald-400" />
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Corporate Offtake</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold">Premium African Carbon Credits</h2>
                  <p className="text-sm text-slate-300 mt-1 max-w-xl">Verified for ESG compliance. Premium pricing due to co-benefits (job creation, energy access).</p>
                </div>
              </div>
            </div>

            {store.pools.flatMap((p) => p.buyers.map((b) => ({ ...b, poolName: p.name }))).length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Factory className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No sales yet</h3>
                <p className="text-gray-500">Advance a pool to &quot;Credits Issued&quot; stage to enable corporate purchases.</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden overflow-x-auto">
                <table className="w-full min-w-[640px]">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Corporate Buyer</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Industry</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Pool</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Tons</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Total Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {store.pools.flatMap((p) => p.buyers.map((b) => ({ ...b, poolName: p.name }))).map((b) => (
                      <tr key={b.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-4 font-medium text-gray-900">{b.name}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{b.industry}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{b.poolName}</td>
                        <td className="px-6 py-4 font-semibold text-green-600">{b.tonsPurchased}</td>
                        <td className="px-6 py-4 font-bold text-gray-900"><CurrencyDisplay amount={b.totalPrice} fromCurrency="USD" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* CREDITS TAB */}
        {activeTab === 'credits' && (
          <div role="tabpanel" className="pb-16">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <BadgeCheck className="h-5 w-5 text-emerald-600" /> Carbon Credit Registry
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">Available credits from verified pools. Buy or retire credits for offsetting.</p>
                </div>
                <div className="flex gap-4 text-sm">
                  <div className="bg-emerald-50 px-4 py-2 rounded-xl">
                    <p className="text-xs text-emerald-600">Available</p>
                    <p className="font-bold text-emerald-700">{totalCreditsAvailable.toFixed(1)} tons</p>
                  </div>
                  <div className="bg-gray-50 px-4 py-2 rounded-xl">
                    <p className="text-xs text-gray-500">Retired</p>
                    <p className="font-bold text-gray-700">{totalRetired.toFixed(1)} tons</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {credits.map((credit) => (
                <div key={credit.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900">{credit.poolName}</h3>
                      <p className="text-xs text-gray-500 mt-1">Vintage {credit.vintage}</p>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${credit.standard === 'Verra VCS' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                      {credit.standard}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-gray-500">Available</p>
                      <p className="text-lg font-bold text-gray-900">{credit.tonsAvailable}t</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-3 text-center">
                      <p className="text-xs text-blue-600">Price/Ton</p>
                      <p className="text-lg font-bold text-blue-700"><CurrencyDisplay amount={credit.pricePerTon} fromCurrency="USD" /></p>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-3 mb-4">
                    <p className="text-xs text-gray-500">Registry ID</p>
                    <p className="text-sm font-mono text-gray-700">{credit.registryId}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setRetireModal(credit); setRetireTons(1); }}
                      className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-emerald-700 transition flex items-center justify-center gap-1"
                    >
                      <Leaf className="h-4 w-4" /> Retire
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('marketplace')}
                      className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-200 transition flex items-center justify-center gap-1"
                    >
                      <Factory className="h-4 w-4" /> View Buyers
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RETIREMENTS TAB */}
        {activeTab === 'retirements' && (
          <div role="tabpanel" className="pb-16">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Leaf className="h-5 w-5 text-emerald-600" /> Retirement Tracker
              </h2>
              <p className="text-sm text-gray-500 mt-1">Retired carbon credits are permanently removed from circulation with verified certificates.</p>
            </div>

            {retirements.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Leaf className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No retirements yet</h3>
                <p className="text-gray-500">Retire carbon credits to permanently offset your emissions.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {retirements.map((ret) => (
                  <div key={ret.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                      <div className="flex items-start gap-3">
                        <div className="bg-emerald-100 p-2.5 rounded-xl">
                          <Leaf className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900">{ret.retireeName}</h3>
                          <p className="text-sm text-gray-500">{ret.poolName} • {ret.tonsRetired} tons retired</p>
                          <p className="text-xs text-gray-400 mt-1">{ret.reason}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">{formatDate(ret.retiredAt)}</p>
                      </div>
                    </div>

                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-4 w-4 text-emerald-600" />
                        <span className="text-sm font-bold text-emerald-800">Retirement Certificate</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-emerald-600">Certificate ID</p>
                          <p className="font-mono font-bold text-emerald-800">{ret.certificateId}</p>
                        </div>
                        <div>
                          <p className="text-xs text-emerald-600">Registry Reference</p>
                          <p className="font-mono font-bold text-emerald-800">{ret.registryReference}</p>
                        </div>
                        <div>
                          <p className="text-xs text-emerald-600">Organization</p>
                          <p className="font-bold text-emerald-800">{ret.retireeOrg}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AUDIT TRAIL TAB */}
        {activeTab === 'audit' && (
          <div role="tabpanel" className="pb-16">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <History className="h-5 w-5 text-purple-600" /> Carbon Transaction Audit Trail
              </h2>
              <p className="text-sm text-gray-500 mt-1">Complete immutable record of all carbon-related transactions and activities.</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-100">
                {auditLog.map((entry) => {
                  const config = auditTypeConfig[entry.type];
                  const Icon = config.icon;
                  return (
                    <div key={entry.id} className="p-5 hover:bg-gray-50 transition flex items-start gap-4">
                      <div className={`${config.color} p-2 rounded-xl shrink-0`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">{entry.description}</p>
                        <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-gray-500">
                          <span>{entry.actor}</span>
                          <span>•</span>
                          <span>{formatDateTime(entry.timestamp)}</span>
                          {entry.amount && (
                            <>
                              <span>•</span>
                              <span className="font-semibold text-gray-700">{entry.amount}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${config.color} shrink-0`}>
                        {entry.type.replace('_', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* REVENUE DISTRIBUTION TAB */}
        {activeTab === 'revenue' && (
          <div role="tabpanel" className="pb-16">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-blue-600" /> Revenue Distribution Tracking
              </h2>
              <p className="text-sm text-gray-500 mt-1">Transparent record of all revenue from carbon credit sales and contributor payouts.</p>
            </div>

            <div className="space-y-4">
              {revenueRecords.map((rev) => (
                <div key={rev.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900">{rev.poolName}</h3>
                      <p className="text-xs text-gray-500 mt-1">Distributed {formatDate(rev.distributedAt)} • {rev.recipients} recipients</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Total Revenue</p>
                      <p className="text-xl font-bold text-gray-900"><CurrencyDisplay amount={rev.totalRevenue} fromCurrency="USD" /></p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-green-700">User Share (75%)</span>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Cash Out</span>
                      </div>
                      <p className="text-2xl font-extrabold text-green-700"><CurrencyDisplay amount={rev.userShare} fromCurrency="USD" /></p>
                      <p className="text-xs text-green-600 mt-1">{rev.recipients} contributors paid</p>
                    </div>
                    <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-gray-700">Platform Fee (25%)</span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">KilowattX</span>
                      </div>
                      <p className="text-2xl font-extrabold text-gray-900"><CurrencyDisplay amount={rev.platformShare} fromCurrency="USD" /></p>
                      <p className="text-xs text-gray-500 mt-1">Platform operations</p>
                    </div>
                  </div>
                </div>
              ))}

              {revenueRecords.length === 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                  <DollarSign className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No revenue distributions yet</h3>
                  <p className="text-gray-500">Revenue will appear here when carbon credits are sold to corporate buyers.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Contribution Modal */}
      {addModal && (
        <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Contribute Energy to the Vault">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Name / Company</label>
              <input
                type="text"
                value={contribName}
                onChange={(e) => setContribName(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-green-500 focus:ring-green-500 p-3 border"
                placeholder="e.g., James M. or Sunspot Energy"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Energy Generated (kWh)</label>
              <input
                type="number"
                min="1"
                value={contribKwh}
                onChange={(e) => setContribKwh(Number(e.target.value))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-green-500 focus:ring-green-500 p-3 border"
              />
              <div className="mt-3 bg-green-50 border border-green-100 rounded-xl p-3 text-sm">
                <p className="text-green-800">
                  <strong>Impact Preview:</strong> {contribKwh} kWh will avoid approximately{' '}
                  <strong className="text-green-900">{(contribKwh * KWH_TO_CO2_FACTOR).toFixed(3)} tons CO₂</strong>
                </p>
                <p className="text-green-700 text-xs mt-1">
                  Potential revenue share: ~<CurrencyDisplay amount={(contribKwh * KWH_TO_CO2_FACTOR) * 15 * 0.75} fromCurrency="USD" /> (when pool sells at <CurrencyDisplay amount={15} fromCurrency="USD" />/ton)
                </p>
              </div>
            </div>
            <button type="button" onClick={handleAddContribution} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition">
              Add to Carbon Vault
            </button>
          </div>
        </Modal>
      )}

      {/* Buy Credits Modal */}
      {buyModal && (
        <Modal isOpen={!!buyModal} onClose={() => setBuyModal(null)} title="Corporate Purchase">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="text-sm text-gray-500">Pool:</p>
              <p className="font-bold text-gray-900">{buyModal.name}</p>
              <p className="text-sm text-gray-500 mt-2">Available:</p>
              <p className="font-bold text-green-700">{buyModal.totalCo2Tons.toFixed(2)} tons @ <CurrencyDisplay amount={buyModal.pricePerTon} fromCurrency="USD" />/ton</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-green-500 focus:ring-green-500 p-3 border"
                placeholder="e.g., Safaricom PLC"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
              <select
                value={buyerIndustry}
                onChange={(e) => setBuyerIndustry(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-green-500 focus:ring-green-500 p-3 border"
              >
                <option>Technology</option>
                <option>Telecom</option>
                <option>Beverages</option>
                <option>Manufacturing</option>
                <option>Banking</option>
                <option>Aviation</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tons to Purchase</label>
              <input
                type="number"
                min="1"
                max={buyModal.totalCo2Tons}
                value={buyTons}
                onChange={(e) => setBuyTons(Number(e.target.value))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-green-500 focus:ring-green-500 p-3 border"
              />
              <p className="text-sm text-gray-600 mt-2">
                Total: <span className="font-bold text-gray-900"><CurrencyDisplay amount={buyTons * buyModal.pricePerTon} fromCurrency="USD" /></span>
              </p>
            </div>
            <button type="button" onClick={handleBuyCredits} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition">
              Complete Purchase
            </button>
          </div>
        </Modal>
      )}

      {/* Retire Credits Modal */}
      {retireModal && (
        <Modal isOpen={!!retireModal} onClose={() => setRetireModal(null)} title="Retire Carbon Credits">
          <div className="space-y-4">
            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
              <div className="flex items-center gap-2 mb-2">
                <Leaf className="h-4 w-4 text-emerald-600" />
                <span className="font-bold text-emerald-800">{retireModal.poolName}</span>
              </div>
              <p className="text-sm text-emerald-700">
                Available: {retireModal.tonsAvailable} tons @ <CurrencyDisplay amount={retireModal.pricePerTon} fromCurrency="USD" />/ton • {retireModal.standard}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Organization Name</label>
              <input
                type="text"
                value={retireOrg}
                onChange={(e) => setRetireOrg(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 p-3 border"
                placeholder="e.g., Safaricom PLC"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tons to Retire</label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                max={retireModal.tonsAvailable}
                value={retireTons}
                onChange={(e) => setRetireTons(Number(e.target.value))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 p-3 border"
              />
              <p className="text-xs text-gray-500 mt-1">
                Cost: <span className="font-bold text-gray-900"><CurrencyDisplay amount={retireTons * retireModal.pricePerTon} fromCurrency="USD" /></span>
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Retirement Reason</label>
              <textarea
                value={retireReason}
                onChange={(e) => setRetireReason(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 p-3 border"
                rows={3}
                placeholder="e.g., CSR carbon neutrality target 2026"
              />
            </div>
            <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 text-sm text-yellow-800 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>Retired credits are permanently removed from circulation and cannot be resold. A certificate will be issued.</span>
            </div>
            <button
              type="button"
              onClick={handleRetireCredit}
              disabled={!retireOrg || retireTons <= 0 || !retireReason}
              className="w-full bg-emerald-600 text-white py-3 rounded-xl font-medium hover:bg-emerald-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Retire Credits & Generate Certificate
            </button>
          </div>
        </Modal>
      )}

      {/* Retirement Certificate Modal */}
      {retireCertModal && (
        <Modal isOpen={!!retireCertModal} onClose={() => setRetireCertModal(null)} title="Retirement Certificate">
          <div className="p-6 max-w-md mx-auto">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-emerald-100 mb-3">
                <Leaf className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-emerald-900">Carbon Retirement Certificate</h3>
              <p className="text-sm text-gray-500 mt-1">Your credits have been permanently retired from circulation.</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600">Certificate ID</span>
                <span className="font-mono font-bold text-emerald-800">{retireCertModal.certId}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600">Registry Reference</span>
                <span className="font-mono font-bold text-emerald-800">{retireCertModal.registryRef}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600">Pool</span>
                <span className="font-bold text-emerald-800">{retireCertModal.poolName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600">Tons Retired</span>
                <span className="font-bold text-emerald-800">{retireCertModal.tons} tons</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-emerald-600">Organization</span>
                <span className="font-bold text-emerald-800">{retireCertModal.org}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRetireCertModal(null)}
              className="w-full mt-4 py-2.5 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition"
            >
              Done
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
