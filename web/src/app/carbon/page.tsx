'use client';
import { useState } from 'react';
import { Leaf, TrendingUp, DollarSign, Users, Factory, CheckCircle, Clock, Package, Zap, TreePine, Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { carbonVaultStore, useCarbonVaultStore, KWH_TO_CO2_FACTOR, CarbonPool, VerificationStage } from '@/lib/carbonVaultStore';
import Link from 'next/link';

const STAGE_CONFIG: Record<VerificationStage, { label: string; icon: any; color: string }> = {
  collecting: { label: 'Data Collection', icon: Zap, color: 'bg-blue-500' },
  aggregating: { label: 'Aggregating Pool', icon: Package, color: 'bg-indigo-500' },
  auditing: { label: 'Third-Party Audit', icon: Clock, color: 'bg-purple-500' },
  issued: { label: 'Credits Issued', icon: CheckCircle, color: 'bg-green-500' },
  sold: { label: 'Sold to Corporates', icon: DollarSign, color: 'bg-emerald-600' },
};

export default function CarbonVaultPage() {
  const store = useCarbonVaultStore();
  const stats = carbonVaultStore.getTotalStats();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'pools' | 'marketplace'>('overview');
  const [addModal, setAddModal] = useState(false);
  const [buyModal, setBuyModal] = useState<CarbonPool | null>(null);
  const [contribKwh, setContribKwh] = useState(1000);
  const [contribName, setContribName] = useState('');
  const [buyTons, setBuyTons] = useState(10);
  const [buyerName, setBuyerName] = useState('');
  const [buyerIndustry, setBuyerIndustry] = useState('Technology');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handleAddContribution = () => {
    if (!contribName || contribKwh <= 0) return;
    carbonVaultStore.addContribution(contribName, 'smart_meter', contribKwh);
    const co2 = (contribKwh * KWH_TO_CO2_FACTOR).toFixed(2);
    setToast({ isVisible: true, message: `✅ Added ${contribKwh} kWh to the vault! (~${co2} tons CO₂ avoided)`, type: 'success' });
    setAddModal(false);
    setContribName('');
    setContribKwh(1000);
  };

  const handleBuyCredits = () => {
    if (!buyModal || !buyerName || buyTons <= 0) return;
    carbonVaultStore.simulateSale(buyModal.id, buyerName, buyerIndustry, buyTons);
    const total = (buyTons * buyModal.pricePerTon).toFixed(2);
    setToast({ 
      isVisible: true, 
      message: `🌍 Purchase complete! ${buyerName} acquired ${buyTons} tons for $${total}. Revenue distributed to ${store.contributions.length} contributors.`, 
      type: 'success' 
    });
    setBuyModal(null);
    setBuyerName('');
    setBuyTons(10);
  };

  const handleAdvanceStage = (poolId: string) => {
    carbonVaultStore.advancePoolStage(poolId);
    setToast({ isVisible: true, message: '🔄 Pool advanced to next verification stage.', type: 'info' });
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
            <Leaf className="text-green-600 h-8 w-8" /> The Carbon Vault
          </h1>
          <p className="text-gray-600 mt-2">Aggregating micro-contributions into tradeable carbon credits. Turning clean energy into climate finance.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/bulkbuy" className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-full hover:bg-slate-800 transition">
              📦 Switch to Bulk Buy →
            </Link>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAddModal(true)}
          className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center gap-2 shadow-lg shadow-green-600/20"
        >
          <Plus className="h-4 w-4" /> Contribute Energy
        </button>
      </div>

      {/* Impact Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-5 rounded-2xl shadow-sm col-span-2 lg:col-span-1">
          <Leaf className="h-6 w-6 mb-2 opacity-80" />
          <p className="text-xs opacity-80">Total CO₂ Avoided</p>
          <p className="text-2xl font-bold">{stats.totalCo2.toFixed(1)} tons</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <Zap className="h-6 w-6 text-yellow-500 mb-2" />
          <p className="text-xs text-gray-500">Energy Pooled</p>
          <p className="text-2xl font-bold text-gray-900">{(stats.totalKwh / 1000).toFixed(1)} MWh</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <TreePine className="h-6 w-6 text-green-600 mb-2" />
          <p className="text-xs text-gray-500">Trees Equivalent</p>
          <p className="text-2xl font-bold text-gray-900">{stats.treesEquivalent.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <DollarSign className="h-6 w-6 text-blue-600 mb-2" />
          <p className="text-xs text-gray-500">Revenue Generated</p>
          <p className="text-2xl font-bold text-gray-900">${stats.revenue.toFixed(0)}</p>
        </div>
        <div className="bg-white border border-gray-100 p-5 rounded-2xl shadow-sm">
          <Users className="h-6 w-6 text-purple-600 mb-2" />
          <p className="text-xs text-gray-500">Paid to Users (75%)</p>
          <p className="text-2xl font-bold text-green-600">${stats.distributed.toFixed(0)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview & Pipeline' },
          { id: 'pools', label: `Carbon Pools (${store.pools.length})` },
          { id: 'marketplace', label: 'Corporate Buyers' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${activeTab === tab.id ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Verification Pipeline */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" /> Verification Pipeline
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
                        <p className="text-xs text-gray-500">{pool.totalCo2Tons.toFixed(2)} tons CO₂ • ${pool.pricePerTon}/ton</p>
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
          <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-2xl border border-green-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" /> Revenue Split
            </h2>
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-4 border border-green-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">Users (75%)</span>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Energy Cash</span>
                </div>
                <p className="text-2xl font-bold text-green-600">${stats.distributed.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">Redeemable via M-Pesa or top-ups</p>
              </div>
              <div className="bg-white rounded-xl p-4 border border-green-100">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-600">KilowattX (25%)</span>
                  <span className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">Platform Fee</span>
                </div>
                <p className="text-2xl font-bold text-slate-900">${(stats.revenue - stats.distributed).toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">Covers verification & operations</p>
              </div>
              <div className="bg-green-600 text-white rounded-xl p-4">
                <p className="text-xs opacity-80 mb-1">Conversion Formula</p>
                <p className="text-sm font-mono">1 MWh solar ≈ 0.8 tons CO₂</p>
                <p className="text-xs opacity-80 mt-2">Based on Kenya grid + diesel displacement baseline</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POOLS TAB */}
      {activeTab === 'pools' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {store.pools.map((pool) => (
            <div key={pool.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-gray-900">{pool.name}</h3>
                  <p className="text-xs text-gray-500">Created {new Date(pool.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`${STAGE_CONFIG[pool.stage].color} text-white text-xs font-bold px-3 py-1.5 rounded-full`}>
                  {STAGE_CONFIG[pool.stage].label}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4 text-center">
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
                  <p className="text-lg font-bold text-blue-700">${pool.pricePerTon}</p>
                </div>
              </div>

              {pool.buyers.length > 0 && (
                <div className="border-t border-gray-100 pt-3">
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
                  className="w-full mt-4 bg-green-600 text-white py-2.5 rounded-xl font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                >
                  <Factory className="h-4 w-4" /> Sell to Corporate Buyer
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MARKETPLACE TAB */}
      {activeTab === 'marketplace' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-slate-900 to-slate-700 text-white rounded-2xl p-6 mb-6">
            <h2 className="text-xl font-bold mb-2">Corporate Offtake Marketplace</h2>
            <p className="text-sm opacity-80">Verified African carbon credits for ESG compliance. Premium pricing due to co-benefits (job creation, energy access).</p>
          </div>

          {store.pools.flatMap((p) => p.buyers.map((b) => ({ ...b, poolName: p.name }))).length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Factory className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No sales yet</h3>
              <p className="text-gray-500">Advance a pool to "Credits Issued" stage to enable corporate purchases.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full">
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
                      <td className="px-6 py-4 font-bold text-gray-900">${b.totalPrice.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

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
                  Potential revenue share: ~${((contribKwh * KWH_TO_CO2_FACTOR) * 15 * 0.75).toFixed(2)} (when pool sells at $15/ton)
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
              <p className="font-bold text-green-700">{buyModal.totalCo2Tons.toFixed(2)} tons @ ${buyModal.pricePerTon}/ton</p>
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
                Total: <span className="font-bold text-gray-900">${(buyTons * buyModal.pricePerTon).toFixed(2)}</span>
              </p>
            </div>
            <button type="button" onClick={handleBuyCredits} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition">
              Complete Purchase
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
