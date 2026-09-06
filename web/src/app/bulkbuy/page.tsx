'use client';
import type { Metadata } from 'next';
import { useState } from 'react';

export const metadata: Metadata = {
  title: 'B2B Bulk Buy — Wholesale Solar Equipment',
  description: 'Pool your purchasing power with other installers to unlock wholesale pricing on solar equipment and boost your margins.',
};
import { Package, Users, TrendingDown, CheckCircle, Clock, DollarSign, Plus, Truck } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { bulkBuyStore, useBulkBuyStore, ProcurementPool } from '@/lib/bulkBuyStore';
import Link from 'next/link';

export default function BulkBuyPage() {
  const store = useBulkBuyStore();
  const currentInstaller = bulkBuyStore.getCurrentInstaller();
  const myPledges = bulkBuyStore.getMyPledges();
  
  const [activeTab, setActiveTab] = useState<'pools' | 'my-pledges'>('pools');
  const [pledgeModal, setPledgeModal] = useState<ProcurementPool | null>(null);
  const [pledgeQty, setPledgeQty] = useState(1);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handlePledge = () => {
    if (!pledgeModal) return;
    bulkBuyStore.pledgeUnits(pledgeModal.id, pledgeQty);
    setToast({ 
      isVisible: true, 
      message: `✅ Successfully pledged ${pledgeQty} units! You will be notified when the pool locks.`, 
      type: 'success' 
    });
    setPledgeModal(null);
    setPledgeQty(1);
  };

  const handlePay = (pledgeId: string) => {
    bulkBuyStore.confirmPayment(pledgeId);
    setToast({ isVisible: true, message: '💰 Payment confirmed via Escrow! Your order is now processing.', type: 'success' });
  };

  const getStatusBadge = (status: ProcurementPool['status']) => {
    const map = {
      open: { label: 'Open for Pledges', color: 'bg-blue-100 text-blue-800', icon: Users },
      locked: { label: 'Threshold Met - Awaiting Payment', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
      processing: { label: 'Order Processing', color: 'bg-purple-100 text-purple-800', icon: Package },
      shipped: { label: 'Shipped', color: 'bg-indigo-100 text-indigo-800', icon: Truck },
      delivered: { label: 'Delivered', color: 'bg-green-100 text-green-800', icon: CheckCircle },
      cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800', icon: CheckCircle },
    };
    return map[status];
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
            <Package className="text-blue-600 h-8 w-8" /> KilowattX BulkBuy
          </h1>
          <p className="text-gray-600 mt-2">Pool your purchasing power with other installers to unlock wholesale pricing and boost your margins.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/care" className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-full hover:bg-slate-800 transition">
              🔧 Switch to KilowattX Care →
            </Link>
          </div>
        </div>
        <select
          value={currentInstaller.id}
          onChange={(e) => {
            const name = e.target.selectedOptions[0].text;
            bulkBuyStore.switchInstaller(e.target.value, name);
          }}
          className="bg-white border border-gray-200 rounded-xl px-4 py-2 text-sm font-medium"
        >
          <option value="inst_1">Sunspot Energy (Demo)</option>
          <option value="inst_2">Plexus Energy (Demo)</option>
          <option value="inst_3">Green Energy Africa (Demo)</option>
        </select>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('pools')}
          className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${activeTab === 'pools' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          Active Procurement Pools
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('my-pledges')}
          className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${activeTab === 'my-pledges' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
        >
          My Pledges & Orders ({myPledges.length})
        </button>
      </div>

      {/* POOLS TAB */}
      {activeTab === 'pools' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {store.pools.map((pool) => {
            const badge = getStatusBadge(pool.status);
            const progress = Math.min((pool.currentPledged / pool.targetGoal) * 100, 100);
            const savingsPerUnit = pool.retailPricePerUnit - pool.wholesalePricePerUnit;
            const isLocked = pool.status !== 'open';

            return (
              <div key={pool.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{pool.itemName}</h3>
                    <p className="text-sm text-gray-500 mt-1">Supplier: {pool.createdBy}</p>
                  </div>
                  <span className={`${badge.color} text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1`}>
                    <badge.icon className="h-3 w-3" /> {badge.label}
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-4">{pool.description}</p>

                {/* Pricing & Savings */}
                <div className="bg-gray-50 rounded-xl p-4 mb-4 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-gray-500">Retail Price</p>
                    <p className="text-sm font-semibold text-gray-400 line-through">${pool.retailPricePerUnit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600 font-semibold">Wholesale Price</p>
                    <p className="text-xl font-bold text-blue-700">${pool.wholesalePricePerUnit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-green-600 font-semibold">You Save</p>
                    <p className="text-xl font-bold text-green-700 flex items-center justify-center gap-1">
                      <TrendingDown className="h-4 w-4" /> ${savingsPerUnit}/unit
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{pool.currentPledged} / {pool.targetGoal} units pledged</span>
                    <span className="font-semibold text-gray-900">{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                    <div 
                      className={`h-3 rounded-full transition-all duration-1000 ${pool.currentPledged >= pool.minThreshold ? 'bg-green-500' : 'bg-blue-500'}`} 
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {pool.currentPledged >= pool.minThreshold 
                      ? '🎉 Minimum threshold met! Wholesale price unlocked.' 
                      : `Need ${pool.minThreshold - pool.currentPledged} more units to unlock wholesale pricing.`}
                  </p>
                </div>

                {/* Action Button */}
                {!isLocked ? (
                  <button
                    type="button"
                    onClick={() => { setPledgeModal(pool); setPledgeQty(1); }}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
                  >
                    <Plus className="h-5 w-5" /> Pledge Units Now
                  </button>
                ) : (
                  <div className="w-full bg-gray-100 text-gray-500 py-3 rounded-xl font-medium text-center cursor-not-allowed">
                    Pool is {pool.status}. Check "My Pledges" to manage your order.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MY PLEDGES TAB */}
      {activeTab === 'my-pledges' && (
        <div className="space-y-4">
          {myPledges.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active pledges</h3>
              <p className="text-gray-500 mb-6">Join a procurement pool to start saving on equipment.</p>
              <button type="button" onClick={() => setActiveTab('pools')} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition">
                Browse Pools
              </button>
            </div>
          ) : (
            myPledges.map((pledge) => {
              const pool = store.pools.find((p) => p.id === pledge.poolId);
              if (!pool) return null;
              const badge = getStatusBadge(pool.status);

              return (
                <div key={pledge.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900">{pool.itemName}</h3>
                      <p className="text-sm text-gray-500">Pledged {pledge.quantity} units on {new Date(pledge.createdAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`${badge.color} text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1`}>
                      <badge.icon className="h-3 w-3" /> {badge.label}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4 mb-4 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500">Total Cost</p>
                      <p className="text-2xl font-bold text-gray-900">${pledge.totalCost.toLocaleString()}</p>
                      <p className="text-xs text-green-600">Includes 5% KilowattX coordination fee</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Status</p>
                      <p className={`font-bold ${pledge.isPaid ? 'text-green-600' : 'text-yellow-600'}`}>
                        {pledge.isPaid ? '✅ Paid' : '⏳ Awaiting Payment'}
                      </p>
                    </div>
                  </div>

                  {!pledge.isPaid && pool.status === 'locked' && (
                    <button
                      type="button"
                      onClick={() => handlePay(pledge.id)}
                      className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition flex items-center justify-center gap-2"
                    >
                      <DollarSign className="h-5 w-5" /> Confirm Payment & Secure Allocation
                    </button>
                  )}
                  
                  {pledge.isPaid && pool.status === 'processing' && (
                    <div className="w-full bg-blue-50 text-blue-800 py-3 rounded-xl font-medium text-center flex items-center justify-center gap-2">
                      <Clock className="h-5 w-5" /> Order is being consolidated. Expected dispatch in 3-5 days.
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Pledge Modal */}
      {pledgeModal && (
        <Modal isOpen={!!pledgeModal} onClose={() => setPledgeModal(null)} title={`Pledge Units: ${pledgeModal.itemName}`}>
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-blue-700">Wholesale Price:</span>
                <span className="font-bold text-blue-900">${pledgeModal.wholesalePricePerUnit} / unit</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-blue-700">Retail Price:</span>
                <span className="font-semibold text-blue-600 line-through">${pledgeModal.retailPricePerUnit} / unit</span>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity to Pledge</label>
              <input
                type="number"
                min="1"
                value={pledgeQty}
                onChange={(e) => setPledgeQty(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-3 border"
              />
              <p className="text-xs text-gray-500 mt-1">
                Estimated Total: <span className="font-bold text-gray-900">${(pledgeQty * pledgeModal.wholesalePricePerUnit).toLocaleString()}</span> 
                <span className="text-green-600"> (You save ${(pledgeQty * (pledgeModal.retailPricePerUnit - pledgeModal.wholesalePricePerUnit)).toLocaleString()})</span>
              </p>
            </div>

            <p className="text-xs text-gray-500">
              By pledging, you commit to purchasing these units at the wholesale price if the pool meets its minimum threshold. 
            </p>

            <button type="button" onClick={handlePledge} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition">
              Confirm Pledge
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast((prev) => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
