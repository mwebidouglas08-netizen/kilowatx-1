'use client';
import { useState, useMemo } from 'react';

import { Package, Users, TrendingDown, CheckCircle, Clock, DollarSign, Plus, Truck, Search, Filter, Star, MapPin, Phone, History, ChevronRight, BarChart3, Boxes, Wrench, BatteryFull, Cable, ShoppingCart, Zap } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { bulkBuyStore, useBulkBuyStore, ProcurementPool } from '@/lib/bulkBuyStore';
import Link from 'next/link';
import { FadeInText } from '@/components/TextAnimation';
import { CurrencyDisplay } from '@/components/ui/CurrencyDisplay';

interface ProductCatalogue {
  id: string;
  name: string;
  category: 'panels' | 'inverters' | 'batteries' | 'accessories';
  brand: string;
  model: string;
  description: string;
  retailPrice: number;
  image: string;
  specs: string[];
}

interface Supplier {
  id: string;
  name: string;
  location: string;
  phone: string;
  rating: number;
  products: number;
  verified: boolean;
}

interface DeliveryTracking {
  orderId: string;
  poolName: string;
  status: 'preparing' | 'dispatched' | 'in_transit' | 'out_for_delivery' | 'delivered';
  estimatedDelivery: string;
  trackingId: string;
  updates: { time: string; event: string }[];
}

interface TransactionHistory {
  id: string;
  type: 'pledge' | 'payment' | 'delivery' | 'refund';
  description: string;
  amount: number;
  date: number;
  status: 'completed' | 'pending' | 'failed';
}

const CATALOGUE: ProductCatalogue[] = [
  { id: 'p_1', name: 'JA Solar 550W Mono PERC', category: 'panels', brand: 'JA Solar', model: 'JAM72S30-550/MR', description: 'High-efficiency monocrystalline panel for utility-scale installations', retailPrice: 280, image: 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['550W Output', '21.3% Efficiency', '25yr warranty', 'MC4 connector'] },
  { id: 'p_2', name: 'Longi Hi-MO 6 580W', category: 'panels', brand: 'Longi Solar', model: 'LR5-72HBD-580M', description: 'Next-gen heterojunction technology panel', retailPrice: 310, image: 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['580W Output', '22.5% Efficiency', '30yr warranty', 'Half-cut cells'] },
  { id: 'p_3', name: 'Growatt SPF5000ES', category: 'inverters', brand: 'Growatt', model: 'SPF5000ES', description: '5kW off-grid inverter with MPPT charge controller', retailPrice: 1200, image: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['5kW rated', '93% efficiency', 'Dual MPPT', 'IP65 rated'] },
  { id: 'p_4', name: 'Deye SUN-12K-SG04LP1', category: 'inverters', brand: 'Deye', model: 'SUN-12K-SG04LP1', description: '12kW hybrid inverter for commercial installations', retailPrice: 2800, image: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['12kW rated', '97.6% MPPT', '3-phase', 'Battery ready'] },
  { id: 'p_5', name: 'BYD Battery-Box Premium HVS', category: 'batteries', brand: 'BYD', model: 'HVS 10.2', description: '10.24kWh lithium iron phosphate battery module', retailPrice: 4500, image: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['10.24kWh', 'LFP chemistry', '6000+ cycles', 'Modular'] },
  { id: 'p_6', name: 'Pylontech US5000', category: 'batteries', brand: 'Pylontech', model: 'US5000', description: '4.8kWh lithium battery for residential storage', retailPrice: 2200, image: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['4.8kWh', 'LFP chemistry', '6000 cycles', 'Stackable'] },
  { id: 'p_7', name: 'MC4 Connector Kit', category: 'accessories', brand: 'Staubli', model: 'MC4-Evo2', description: 'Professional MC4 connector set (10 pairs)', retailPrice: 45, image: 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['10 pairs', 'IP67 rated', '30A rated', 'UL certified'] },
  { id: 'p_8', name: 'Solar Mounting Rail Kit', category: 'accessories', brand: 'IronRidge', model: 'XR100', description: 'Complete roof mounting kit for 10 panels', retailPrice: 350, image: 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800', specs: ['10 panel kit', 'Aluminum rail', 'All hardware', 'Wind rated'] },
];

const SUPPLIERS: Supplier[] = [
  { id: 's_1', name: 'Nairobi Solar Distributors', location: 'Nairobi, Kenya', phone: '+254 700 123 456', rating: 4.8, products: 156, verified: true },
  { id: 's_2', name: 'Mombasa Energy Equipment', location: 'Mombasa, Kenya', phone: '+254 700 234 567', rating: 4.5, products: 89, verified: true },
  { id: 's_3', name: 'East Africa Solar Supply', location: 'Kampala, Uganda', phone: '+256 700 345 678', rating: 4.7, products: 234, verified: true },
  { id: 's_4', name: 'GreenTech Components TZ', location: 'Dar es Salaam, Tanzania', phone: '+255 700 456 789', rating: 4.3, products: 67, verified: false },
];

const MOCK_DELIVERIES: DeliveryTracking[] = [
  {
    orderId: 'ord_1', poolName: 'JA Solar 550W Bulk Order', status: 'in_transit', estimatedDelivery: 'Sep 15, 2026', trackingId: 'TRK-2026-001',
    updates: [
      { time: 'Sep 10, 2026 14:00', event: 'Package picked up from Nairobi warehouse' },
      { time: 'Sep 11, 2026 08:30', event: 'In transit via cargo truck to Mombasa' },
      { time: 'Sep 11, 2026 16:00', event: 'Arrived at Voi distribution center' },
    ],
  },
  {
    orderId: 'ord_2', poolName: 'BYD Battery-Box Bulk Order', status: 'preparing', estimatedDelivery: 'Sep 20, 2026', trackingId: 'TRK-2026-002',
    updates: [
      { time: 'Sep 11, 2026 10:00', event: 'Order confirmed by supplier' },
      { time: 'Sep 11, 2026 12:00', event: 'Items being picked from inventory' },
    ],
  },
];

const MOCK_TRANSACTIONS: TransactionHistory[] = [
  { id: 't_1', type: 'pledge', description: 'Pledged 5 units of JA Solar 550W', amount: 1260, date: Date.now() - 86400000 * 5, status: 'completed' },
  { id: 't_2', type: 'payment', description: 'Payment confirmed for JA Solar order', amount: 1260, date: Date.now() - 86400000 * 3, status: 'completed' },
  { id: 't_3', type: 'pledge', description: 'Pledged 2 units of BYD Battery-Box', amount: 8100, date: Date.now() - 86400000 * 2, status: 'completed' },
  { id: 't_4', type: 'payment', description: 'Escrow payment for BYD order', amount: 8100, date: Date.now() - 86400000, status: 'pending' },
];

const CATEGORY_ICONS: Record<string, any> = {
  panels: Boxes,
  inverters: Zap,
  batteries: BatteryFull,
  accessories: Cable,
};

const DELIVERY_STATUS_CONFIG: Record<string, { label: string; color: string; step: number }> = {
  preparing: { label: 'Preparing', color: 'bg-yellow-500', step: 1 },
  dispatched: { label: 'Dispatched', color: 'bg-blue-500', step: 2 },
  in_transit: { label: 'In Transit', color: 'bg-indigo-500', step: 3 },
  out_for_delivery: { label: 'Out for Delivery', color: 'bg-purple-500', step: 4 },
  delivered: { label: 'Delivered', color: 'bg-green-500', step: 5 },
};

export default function BulkBuyPage() {
  const store = useBulkBuyStore();
  const currentInstaller = bulkBuyStore.getCurrentInstaller();
  const myPledges = bulkBuyStore.getMyPledges();

  const [activeTab, setActiveTab] = useState<'pools' | 'my-pledges' | 'catalogue' | 'suppliers' | 'deliveries' | 'transactions'>('pools');
  const [pledgeModal, setPledgeModal] = useState<ProcurementPool | null>(null);
  const [pledgeQty, setPledgeQty] = useState(1);
  const [catalogueFilter, setCatalogueFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const filteredCatalogue = useMemo(() => {
    let items = CATALOGUE;
    if (catalogueFilter !== 'all') items = items.filter((p) => p.category === catalogueFilter);
    if (searchQuery) items = items.filter((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand.toLowerCase().includes(searchQuery.toLowerCase()));
    return items;
  }, [catalogueFilter, searchQuery]);

  const handlePledge = async () => {
    if (!pledgeModal) return;
    await bulkBuyStore.pledgeUnits(pledgeModal.id, pledgeQty);
    setToast({
      isVisible: true,
      message: `✅ Successfully pledged ${pledgeQty} units! You will be notified when the pool locks.`,
      type: 'success'
    });
    setPledgeModal(null);
    setPledgeQty(1);
  };

  const handlePay = async (pledgeId: string) => {
    await bulkBuyStore.confirmPayment(pledgeId);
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

  const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const categories = [
    { id: 'all', label: 'All Products', icon: Package },
    { id: 'panels', label: 'Solar Panels', icon: Boxes },
    { id: 'inverters', label: 'Inverters', icon: Zap },
    { id: 'batteries', label: 'Batteries', icon: BatteryFull },
    { id: 'accessories', label: 'Accessories', icon: Cable },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8">
      <div className="mb-8 flex flex-wrap justify-between items-start gap-4">
        <div>
          <FadeInText as="h1" className="text-3xl sm:text-4xl font-bold text-gray-900 flex items-center gap-3">
            <Package className="text-blue-600 h-8 w-8" /> KilowattX BulkBuy
          </FadeInText>
          <p className="text-gray-600 mt-2">Pool your purchasing power with other installers to unlock wholesale pricing and boost your margins.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/care" className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-full hover:bg-slate-800 transition">
              Switch to KilowattX Care →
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
          <option value="inst_current">My Company</option>
          <option value="inst_1">Sunspot Energy</option>
          <option value="inst_2">Plexus Energy</option>
          <option value="inst_3">Green Energy Africa</option>
          <option value="inst_4">Davis & Shirtliff</option>
          <option value="inst_5">PowerGen Renewable Energy</option>
        </select>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto" role="tablist">
        {[
          { id: 'pools', label: 'Procurement Pools' },
          { id: 'my-pledges', label: `My Pledges (${myPledges.length})` },
          { id: 'catalogue', label: 'Product Catalogue' },
          { id: 'suppliers', label: 'Suppliers' },
          { id: 'deliveries', label: 'Deliveries' },
          { id: 'transactions', label: 'Transactions' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${activeTab === tab.id ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* POOLS TAB */}
      {activeTab === 'pools' && (
        <div role="tabpanel" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                    <p className="text-sm font-semibold text-gray-400 line-through"><CurrencyDisplay amount={pool.retailPricePerUnit} fromCurrency="USD" /></p>
                  </div>
                  <div>
                    <p className="text-xs text-blue-600 font-semibold">Wholesale Price</p>
                    <p className="text-xl font-bold text-blue-700"><CurrencyDisplay amount={pool.wholesalePricePerUnit} fromCurrency="USD" /></p>
                  </div>
                  <div>
                    <p className="text-xs text-green-600 font-semibold">You Save</p>
                    <p className="text-xl font-bold text-green-700 flex items-center justify-center gap-1">
                      <TrendingDown className="h-4 w-4" /> <CurrencyDisplay amount={savingsPerUnit} fromCurrency="USD" />/unit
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
                      ? 'Minimum threshold met! Wholesale price unlocked.'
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
                    Pool is {pool.status}. Check &quot;My Pledges&quot; to manage your order.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* MY PLEDGES TAB */}
      {activeTab === 'my-pledges' && (
        <div role="tabpanel" className="space-y-4">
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
                      <p className="text-sm text-gray-500">Pledged {pledge.quantity} units on {formatDate(pledge.createdAt)}</p>
                    </div>
                    <span className={`${badge.color} text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1`}>
                      <badge.icon className="h-3 w-3" /> {badge.label}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-4 mb-4 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500">Total Cost</p>
                      <p className="text-2xl font-bold text-gray-900"><CurrencyDisplay amount={pledge.totalCost} fromCurrency="USD" /></p>
                      <p className="text-xs text-green-600">Includes 5% KilowattX coordination fee</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Status</p>
                      <p className={`font-bold ${pledge.isPaid ? 'text-green-600' : 'text-yellow-600'}`}>
                        {pledge.isPaid ? 'Paid' : 'Awaiting Payment'}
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

      {/* CATALOGUE TAB */}
      {activeTab === 'catalogue' && (
        <div role="tabpanel">
          {/* Search & Filter */}
          <div className="flex flex-wrap gap-3 mb-6">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCatalogueFilter(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition flex items-center gap-1 ${catalogueFilter === cat.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                >
                  <cat.icon className="h-3 w-3" /> {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredCatalogue.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
              <Search className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-gray-700">No products found</h3>
              <p className="text-xs text-gray-500 mt-1">Try adjusting your search or filter.</p>
              <button type="button" onClick={() => { setSearchQuery(''); setCatalogueFilter('all'); }} className="mt-3 text-xs bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">Clear Filters</button>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredCatalogue.map((product) => {
              const CatIcon = CATEGORY_ICONS[product.category] || Package;
              return (
                <div key={product.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition group">
                  <div className="h-36 overflow-hidden relative">
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <span className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm text-xs font-bold text-gray-700 px-2 py-1 rounded-lg flex items-center gap-1">
                      <CatIcon className="h-3 w-3" /> {product.category}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-blue-600 font-semibold">{product.brand}</p>
                    <h3 className="font-bold text-gray-900 text-sm mt-0.5">{product.name}</h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{product.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {product.specs.slice(0, 3).map((spec) => (
                        <span key={spec} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{spec}</span>
                      ))}
                    </div>
                    <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
                      <p className="text-lg font-bold text-gray-900"><CurrencyDisplay amount={product.retailPrice} fromCurrency="USD" /></p>
                      <button
                        type="button"
                        onClick={() => setToast({ isVisible: true, message: `${product.name} added to comparison. Join a pool to get wholesale pricing!`, type: 'info' })}
                        className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition flex items-center gap-1"
                      >
                        <ShoppingCart className="h-3 w-3" /> View Pool
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* SUPPLIERS TAB */}
      {activeTab === 'suppliers' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" /> Verified Suppliers
            </h2>
            <p className="text-sm text-gray-500 mt-1">Trusted equipment suppliers across East Africa.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SUPPLIERS.map((supplier) => (
              <div key={supplier.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-bold text-gray-900">{supplier.name}</h3>
                    <div className="flex items-center gap-1 mt-1 text-sm text-gray-500">
                      <MapPin className="h-3.5 w-3.5" /> {supplier.location}
                    </div>
                  </div>
                  {supplier.verified && (
                    <span className="bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Verified
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                  <div className="bg-gray-50 rounded-lg p-2">
                    <div className="flex items-center justify-center gap-0.5 text-yellow-500">
                      <Star className="h-3 w-3 fill-current" />
                      <span className="text-sm font-bold text-gray-900">{supplier.rating}</span>
                    </div>
                    <p className="text-[10px] text-gray-500">Rating</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2">
                    <p className="text-sm font-bold text-gray-900">{supplier.products}</p>
                    <p className="text-[10px] text-gray-500">Products</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2">
                    <Phone className="h-3.5 w-3.5 text-blue-600 mx-auto" />
                    <p className="text-[10px] text-gray-500">Contact</p>
                  </div>
                </div>

                <p className="text-xs text-gray-500 mb-3">{supplier.phone}</p>
                <button
                  type="button"
                  onClick={() => setToast({ isVisible: true, message: `Contact request sent to ${supplier.name}!`, type: 'success' })}
                  className="w-full bg-gray-100 text-gray-700 py-2 rounded-xl text-sm font-medium hover:bg-gray-200 transition"
                >
                  Contact Supplier
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DELIVERIES TAB */}
      {activeTab === 'deliveries' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Truck className="h-5 w-5 text-indigo-600" /> Delivery Tracking
            </h2>
            <p className="text-sm text-gray-500 mt-1">Track your equipment deliveries in real-time.</p>
          </div>

          {MOCK_DELIVERIES.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Truck className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active deliveries</h3>
              <p className="text-gray-500">Deliveries will appear here once orders are shipped.</p>
            </div>
          ) : (
            MOCK_DELIVERIES.map((delivery) => {
              const statusConfig = DELIVERY_STATUS_CONFIG[delivery.status];
              const steps = ['preparing', 'dispatched', 'in_transit', 'out_for_delivery', 'delivered'];

              return (
                <div key={delivery.orderId} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900">{delivery.poolName}</h3>
                      <p className="text-xs text-gray-500 mt-1">Tracking: {delivery.trackingId}</p>
                    </div>
                    <span className={`${statusConfig.color} text-white text-xs font-bold px-3 py-1.5 rounded-full`}>
                      {statusConfig.label}
                    </span>
                  </div>

                  {/* Progress Steps */}
                  <div className="flex items-center gap-1 mb-6 overflow-x-auto pb-2">
                    {steps.map((step, idx) => {
                      const isActive = idx + 1 <= statusConfig.step;
                      return (
                        <div key={step} className="flex items-center gap-1 flex-1 min-w-[80px]">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isActive ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                            {idx + 1}
                          </div>
                          <span className={`text-xs capitalize ${isActive ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{step.replace('_', ' ')}</span>
                          {idx < steps.length - 1 && <div className={`flex-1 h-0.5 ${isActive ? 'bg-indigo-600' : 'bg-gray-200'}`} />}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-sm text-gray-600 mb-3">Estimated delivery: <span className="font-bold text-gray-900">{delivery.estimatedDelivery}</span></p>

                  {/* Tracking Updates */}
                  <div className="border-t border-gray-100 pt-4">
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Tracking History</p>
                    <div className="space-y-3">
                      {delivery.updates.map((update, idx) => (
                        <div key={idx} className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${idx === 0 ? 'bg-indigo-600' : 'bg-gray-300'}`} />
                          <div>
                            <p className="text-sm text-gray-900">{update.event}</p>
                            <p className="text-xs text-gray-500">{update.time}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TRANSACTIONS TAB */}
      {activeTab === 'transactions' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <History className="h-5 w-5 text-gray-600" /> Transaction History
            </h2>
            <p className="text-sm text-gray-500 mt-1">Complete record of all your pledges, payments, and deliveries.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {MOCK_TRANSACTIONS.map((tx) => {
                const typeConfig: Record<string, { color: string; bg: string }> = {
                  pledge: { color: 'text-blue-700', bg: 'bg-blue-100' },
                  payment: { color: 'text-green-700', bg: 'bg-green-100' },
                  delivery: { color: 'text-indigo-700', bg: 'bg-indigo-100' },
                  refund: { color: 'text-red-700', bg: 'bg-red-100' },
                };
                const config = typeConfig[tx.type];
                return (
                  <div key={tx.id} className="p-5 hover:bg-gray-50 transition flex items-center gap-4">
                    <div className={`${config.bg} p-2 rounded-xl shrink-0`}>
                      <History className={`h-4 w-4 ${config.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{tx.description}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{formatDate(tx.date)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`font-bold ${tx.type === 'refund' ? 'text-red-600' : 'text-gray-900'}`}>
                        {tx.type === 'refund' ? '-' : ''}<CurrencyDisplay amount={tx.amount} fromCurrency="USD" />
                      </p>
                      <span className={`text-xs font-medium ${tx.status === 'completed' ? 'text-green-600' : tx.status === 'pending' ? 'text-yellow-600' : 'text-red-600'}`}>
                        {tx.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pledge Modal */}
      {pledgeModal && (
        <Modal isOpen={!!pledgeModal} onClose={() => setPledgeModal(null)} title={`Pledge Units: ${pledgeModal.itemName}`}>
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-blue-700">Wholesale Price:</span>
                <span className="font-bold text-blue-900"><CurrencyDisplay amount={pledgeModal.wholesalePricePerUnit} fromCurrency="USD" /> / unit</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-blue-700">Retail Price:</span>
                <span className="font-semibold text-blue-600 line-through"><CurrencyDisplay amount={pledgeModal.retailPricePerUnit} fromCurrency="USD" /> / unit</span>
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
                Estimated Total: <span className="font-bold text-gray-900"><CurrencyDisplay amount={pledgeQty * pledgeModal.wholesalePricePerUnit} fromCurrency="USD" /></span>
                <span className="text-green-600"> (You save <CurrencyDisplay amount={pledgeQty * (pledgeModal.retailPricePerUnit - pledgeModal.wholesalePricePerUnit)} fromCurrency="USD" />)</span>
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
