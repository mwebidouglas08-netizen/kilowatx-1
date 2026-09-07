'use client';
import { useState, useEffect } from 'react';

import { Leaf, TrendingUp, DollarSign, Users, Factory, CheckCircle, Clock, Package, Zap, TreePine, Plus, Globe2 } from 'lucide-react';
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
  const [stats, setStats] = useState(carbonVaultStore.getTotalStats());
  
  useEffect(() => {
    carbonVaultStore.init();
    const unsub = carbonVaultStore.subscribe(() => setStats(carbonVaultStore.getTotalStats()));
    return unsub;
  }, []);
  
  const [activeTab, setActiveTab] = useState<'overview' | 'pools' | 'marketplace'>('overview');
  const [addModal, setAddModal] = useState(false);
  const [buyModal, setBuyModal] = useState<CarbonPool | null>(null);
  const [contribKwh, setContribKwh] = useState(1000);
  const [contribName, setContribName] = useState('');
  const [buyTons, setBuyTons] = useState(10);
  const [buyerName, setBuyerName] = useState('');
  const [buyerIndustry, setBuyerIndustry] = useState('Technology');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="relative h-[60vh] min-h-[450px] w-full overflow-hidden">
        <img 
          src="https://images.pexels.com/photos/9799706/pexels-photo-9799706.jpeg?auto=compress&cs=tinysrgb&w=800" 
          alt="Lush forest canopy" 
          className="w-full h-full object-cover animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/90 via-green-900/70 to-slate-900/80"></div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.3),_transparent_50%)]"></div>
        
        <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-8 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 glass-dark px-4 py-1.5 rounded-full text-xs font-medium text-white mb-4 w-fit">
            <Leaf className="h-3 w-3 text-emerald-400" /> Verified by Verra & Gold Standard Methodologies
          </div>
          <h1 className="text-5xl sm:text-7xl font-extrabold text-white mb-4 leading-[1.05]">
            The <span className="gradient-text">Carbon Vault</span>
          </h1>
          <p className="text-slate-200 text-lg max-w-2xl leading-relaxed">
            Aggregating micro-contributions into tradeable carbon credits. Turning clean energy into climate finance for Africa.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 -mt-16 relative z-20">
        {/* Impact Stats */}
        <div className="glass rounded-2xl p-6 shadow-xl mb-8 grid grid-cols-2 lg:grid-cols-5 gap-4">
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
            <p className="text-2xl font-extrabold text-gray-900">${stats.revenue.toFixed(0)}</p>
          </div>
          <div className="bg-white p-5 rounded-xl">
            <Users className="h-6 w-6 text-purple-600 mb-2" />
            <p className="text-xs text-gray-500">Paid to Users (75%)</p>
            <p className="text-2xl font-extrabold text-green-600">${stats.distributed.toFixed(0)}</p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end mb-6">
          <button
            type="button"
            onClick={() => setAddModal(true)}
            className="bg-gradient-to-r from-emerald-600 to-green-600 text-white px-6 py-3 rounded-xl font-bold hover:from-emerald-700 hover:to-green-700 transition flex items-center gap-2 shadow-lg shadow-emerald-600/30"
          >
            <Plus className="h-5 w-5" /> Contribute Energy
          </button>
        </div>

        {/* Tabs */}
        <div className="glass rounded-2xl p-2 shadow-xl mb-8 inline-flex gap-1 flex-wrap">
          {[
            { id: 'overview', label: 'Overview & Pipeline' },
            { id: 'pools', label: `Carbon Pools (${store.pools.length})` },
            { id: 'marketplace', label: 'Corporate Buyers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-3 rounded-xl font-medium text-sm transition ${activeTab === tab.id ? 'bg-white text-emerald-600 shadow-md' : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pb-16">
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
            <div className="relative rounded-2xl overflow-hidden">
              <img 
                src="https://images.pexels.com/photos/15751130/pexels-photo-15751130.jpeg?auto=compress&cs=tinysrgb&w=800" 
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
                    <p className="text-2xl font-extrabold text-emerald-400">${stats.distributed.toFixed(2)}</p>
                  </div>
                  <div className="glass-dark rounded-xl p-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">KilowattX (25%)</span>
                      <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">Platform Fee</span>
                    </div>
                    <p className="text-2xl font-extrabold">${(stats.revenue - stats.distributed).toFixed(2)}</p>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-16">
            {store.pools.map((pool, idx) => {
              const poolImages = [
                'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/4148472/pexels-photo-4148472.jpeg?auto=compress&cs=tinysrgb&w=800',
                'https://images.pexels.com/photos/9799762/pexels-photo-9799762.jpeg?auto=compress&cs=tinysrgb&w=800',
              ];
              return (
                <div key={pool.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden card-premium">
                  <div className="relative h-40 overflow-hidden">
                    <img src={poolImages[idx % poolImages.length]} alt={pool.name} className="w-full h-full object-cover img-zoom" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                    <div className="absolute bottom-3 left-4 text-white">
                      <h3 className="font-bold text-lg">{pool.name}</h3>
                      <p className="text-xs text-slate-300">Created {new Date(pool.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`absolute top-3 right-3 ${STAGE_CONFIG[pool.stage].color} text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg`}>
                      {STAGE_CONFIG[pool.stage].label}
                    </span>
                  </div>

                  <div className="p-6">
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
          <div className="pb-16">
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
