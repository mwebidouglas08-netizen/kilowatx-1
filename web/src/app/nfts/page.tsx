'use client';
import { Coins, TrendingUp, ArrowRightLeft, Zap, DollarSign, Users, BarChart3, FileText, Clock, CheckCircle, Wallet, ChevronRight, Info, Sun } from 'lucide-react';

import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { NFT_CONTRACT_ADDRESS, nftAbi } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { useState, useEffect, useMemo } from 'react';
import { FadeInText } from '@/components/TextAnimation';

interface SolarFarm {
  id: number;
  name: string;
  capacity: string;
  apy: string;
  funded: number;
  price: number;
  location: string;
  annualGeneration: string;
  co2Offset: string;
  ownerCount: number;
  description: string;
  monthlyRevenue: string;
  panelType: string;
  inverterType: string;
  installDate: string;
  nftSymbol: string;
  totalSupply: number;
  minInvestment: number;
}

interface OwnershipRecord {
  farmId: number;
  farmName: string;
  fractions: number;
  purchaseDate: number;
  purchasePrice: number;
  currentValue: number;
  earnedRevenue: number;
  txHash: string;
}

interface RevenueDistribution {
  farmId: number;
  farmName: string;
  period: string;
  totalRevenue: number;
  sharePerFraction: number;
  totalEarned: number;
  distributedAt: number;
  status: 'distributed' | 'pending';
}

interface EnergyGenerationRecord {
  farmId: number;
  farmName: string;
  month: string;
  kwhGenerated: number;
  revenue: number;
  co2Offset: number;
}

interface TransferRecord {
  id: string;
  farmName: string;
  fractions: number;
  from: string;
  to: string;
  price: number;
  date: number;
  txHash: string;
}

const SOLAR_FARMS: SolarFarm[] = [
  {
    id: 1, name: 'Garissa Solar Farm', capacity: '50 kW', apy: '8.5%', funded: 75, price: 0.05,
    location: 'Garissa, Kenya', annualGeneration: '85,000 kWh', co2Offset: '68 tons', ownerCount: 142,
    description: 'Utility-scale solar farm powering 200+ homes in Garissa County. Grid-tied with net metering.',
    monthlyRevenue: '$4,250', panelType: 'JA Solar 550W', inverterType: 'SMA Sunny Tripower', installDate: 'Mar 2025',
    nftSymbol: 'GASF', totalSupply: 1000, minInvestment: 1,
  },
  {
    id: 2, name: 'Mombasa Rooftop Initiative', capacity: '20 kW', apy: '7.2%', funded: 40, price: 0.02,
    location: 'Mombasa, Kenya', annualGeneration: '34,000 kWh', co2Offset: '27 tons', ownerCount: 87,
    description: 'Commercial rooftop installation across 5 buildings in Mombasa old town. Powers local businesses.',
    monthlyRevenue: '$1,700', panelType: 'Longi Hi-MO 6', inverterType: 'Growatt SPF5000ES', installDate: 'Jun 2025',
    nftSymbol: 'MROI', totalSupply: 500, minInvestment: 1,
  },
  {
    id: 3, name: 'Kisumu Micro-Grid', capacity: '100 kW', apy: '9.1%', funded: 90, price: 0.1,
    location: 'Kisumu, Kenya', annualGeneration: '170,000 kWh', co2Offset: '136 tons', ownerCount: 256,
    description: 'Community micro-grid serving 500+ households and 20 businesses with reliable solar power.',
    monthlyRevenue: '$8,500', panelType: 'JA Solar 550W', inverterType: 'Deye SUN-12K', installDate: 'Jan 2025',
    nftSymbol: 'KMG', totalSupply: 2000, minInvestment: 1,
  },
];

const MOCK_OWNERSHIP: OwnershipRecord[] = [
  { farmId: 1, farmName: 'Garissa Solar Farm', fractions: 5, purchaseDate: Date.now() - 86400000 * 30, purchasePrice: 0.25, currentValue: 0.27, earnedRevenue: 0.0089, txHash: '0x1234...5678' },
  { farmId: 3, farmName: 'Kisumu Micro-Grid', fractions: 10, purchaseDate: Date.now() - 86400000 * 15, purchasePrice: 1.0, currentValue: 1.05, earnedRevenue: 0.0455, txHash: '0x9abc...def0' },
];

const MOCK_REVENUE_DISTRIBUTIONS: RevenueDistribution[] = [
  { farmId: 1, farmName: 'Garissa Solar Farm', period: 'Aug 2026', totalRevenue: 4250, sharePerFraction: 4.25, totalEarned: 21.25, distributedAt: Date.now() - 86400000 * 5, status: 'distributed' },
  { farmId: 3, farmName: 'Kisumu Micro-Grid', period: 'Aug 2026', totalRevenue: 8500, sharePerFraction: 4.25, totalEarned: 42.50, distributedAt: Date.now() - 86400000 * 3, status: 'distributed' },
  { farmId: 2, farmName: 'Mombasa Rooftop Initiative', period: 'Aug 2026', totalRevenue: 1700, sharePerFraction: 3.40, totalEarned: 0, distributedAt: Date.now() + 86400000 * 2, status: 'pending' },
];

const MOCK_ENERGY_RECORDS: EnergyGenerationRecord[] = [
  { farmId: 1, farmName: 'Garissa Solar Farm', month: 'Aug 2026', kwhGenerated: 7200, revenue: 4250, co2Offset: 5.76 },
  { farmId: 1, farmName: 'Garissa Solar Farm', month: 'Jul 2026', kwhGenerated: 7100, revenue: 4190, co2Offset: 5.68 },
  { farmId: 1, farmName: 'Garissa Solar Farm', month: 'Jun 2026', kwhGenerated: 6900, revenue: 4070, co2Offset: 5.52 },
  { farmId: 3, farmName: 'Kisumu Micro-Grid', month: 'Aug 2026', kwhGenerated: 14500, revenue: 8500, co2Offset: 11.6 },
  { farmId: 3, farmName: 'Kisumu Micro-Grid', month: 'Jul 2026', kwhGenerated: 14200, revenue: 8320, co2Offset: 11.36 },
  { farmId: 2, farmName: 'Mombasa Rooftop Initiative', month: 'Aug 2026', kwhGenerated: 2850, revenue: 1700, co2Offset: 2.28 },
];

const MOCK_TRANSFERS: TransferRecord[] = [
  { id: 'tr_1', farmName: 'Garissa Solar Farm', fractions: 2, from: '0x1234...5678', to: '0x9abc...def0', price: 0.10, date: Date.now() - 86400000 * 20, txHash: '0xaaaa...1111' },
  { id: 'tr_2', farmName: 'Kisumu Micro-Grid', fractions: 5, from: '0x9abc...def0', to: '0x5678...9abc', price: 0.50, date: Date.now() - 86400000 * 10, txHash: '0xbbbb...2222' },
];

export default function NFTsPage() {
  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const [selectedFarm, setSelectedFarm] = useState<SolarFarm | null>(null);
  const [fractions, setFractions] = useState(1);
  const [activeTab, setActiveTab] = useState<'marketplace' | 'ownership' | 'revenue' | 'energy' | 'transfers'>('marketplace');
  const [transferModal, setTransferModal] = useState<OwnershipRecord | null>(null);
  const [transferTo, setTransferTo] = useState('');
  const [transferQty, setTransferQty] = useState(1);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const totalOwnership = useMemo(() => {
    return MOCK_OWNERSHIP.reduce((acc, o) => ({
      fractions: acc.fractions + o.fractions,
      currentValue: acc.currentValue + o.currentValue,
      earnedRevenue: acc.earnedRevenue + o.earnedRevenue,
    }), { fractions: 0, currentValue: 0, earnedRevenue: 0 });
  }, []);

  useEffect(() => {
    if (isSuccess && selectedFarm) {
      setToast({ isVisible: true, message: `Successfully minted ${fractions} fraction(s) of ${selectedFarm.name}! Your NFT has been added to your portfolio.`, type: 'success' });
      setSelectedFarm(null);
    }
  }, [isSuccess, selectedFarm, fractions]);

  const handleInvest = () => {
    if (!selectedFarm) return;
    if (!NFT_CONTRACT_ADDRESS) {
      setToast({ isVisible: true, message: 'NFT contract not configured — running in demo mode. Your investment is simulated.', type: 'info' });
      // Demo fallback: simulate success
      setTimeout(() => {
        setToast({ isVisible: true, message: `Demo: minted ${fractions} fraction(s) of ${selectedFarm.name}!`, type: 'success' });
        setSelectedFarm(null);
      }, 800);
      return;
    }
    try {
      writeContract({
        address: NFT_CONTRACT_ADDRESS,
        abi: nftAbi,
        functionName: 'mintFraction',
        args: [BigInt(selectedFarm.id), BigInt(fractions)],
        value: parseEther((selectedFarm.price * fractions).toString()),
      });
    } catch (err: any) {
      setToast({ isVisible: true, message: err.message || 'Wallet not connected. Please connect your wallet.', type: 'error' });
    }
  };

  const handleTransfer = () => {
    if (!transferModal || !transferTo || transferQty <= 0) return;
    setToast({
      isVisible: true,
      message: `Transferred ${transferQty} fractions of ${transferModal.farmName} to ${transferTo.slice(0, 10)}...! Transaction submitted.`,
      type: 'success'
    });
    setTransferModal(null);
    setTransferTo('');
    setTransferQty(1);
  };

  const formatDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <header className="mb-6 sm:mb-8 animate-fade-in-up">
        <FadeInText as="h1" className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2"><Coins className="text-yellow-500" /> Fractional Solar Ownership</FadeInText>
        <p className="text-gray-500 mt-2 text-sm sm:text-base">Tokenized solar infrastructure via Energy NFTs. Own a share and earn passive income.</p>
      </header>

      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <Wallet className="h-6 w-6 text-yellow-500 mb-2" />
          <p className="text-xs text-gray-500">Total Fractions</p>
          <p className="text-2xl font-extrabold text-gray-900">{totalOwnership.fractions}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <DollarSign className="h-6 w-6 text-green-500 mb-2" />
          <p className="text-xs text-gray-500">Portfolio Value</p>
          <p className="text-2xl font-extrabold text-gray-900">{totalOwnership.currentValue.toFixed(4)} ETH</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <TrendingUp className="h-6 w-6 text-blue-500 mb-2" />
          <p className="text-xs text-gray-500">Revenue Earned</p>
          <p className="text-2xl font-extrabold text-green-600">{totalOwnership.earnedRevenue.toFixed(4)} ETH</p>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
          <Sun className="h-6 w-6 text-orange-500 mb-2" />
          <p className="text-xs text-gray-500">Active Investments</p>
          <p className="text-2xl font-extrabold text-gray-900">{MOCK_OWNERSHIP.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-gray-200 overflow-x-auto" role="tablist">
        {[
          { id: 'marketplace', label: 'Marketplace' },
          { id: 'ownership', label: 'My Ownership' },
          { id: 'revenue', label: 'Revenue' },
          { id: 'energy', label: 'Energy Records' },
          { id: 'transfers', label: 'Transfers' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`pb-3 px-4 font-medium text-sm whitespace-nowrap transition ${activeTab === tab.id ? 'text-yellow-600 border-b-2 border-yellow-500' : 'text-gray-500 hover:text-gray-700'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* MARKETPLACE TAB */}
      {activeTab === 'marketplace' && (
        <div role="tabpanel" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {SOLAR_FARMS.map((farm) => (
            <div key={farm.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-2xl hover:shadow-yellow-500/10 transition-all duration-500 hover:-translate-y-1">
              <div className="h-48 relative overflow-hidden">
                <img src={`https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800`} alt={farm.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                <div className="absolute bottom-4 left-4 text-white">
                  <p className="text-xs font-medium bg-white/20 backdrop-blur-md px-2 py-1 rounded-full w-fit">{farm.capacity}</p>
                  <p className="text-xs mt-1 opacity-80">{farm.location}</p>
                </div>
                <span className="absolute top-3 right-3 bg-yellow-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">{farm.nftSymbol}</span>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900">{farm.name}</h3>
                <p className="text-xs text-gray-500 mt-1">{farm.description}</p>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div><p className="text-xs text-gray-500">Est. APY</p><p className="text-lg font-bold text-green-600 flex items-center gap-1"><TrendingUp className="h-4 w-4" /> {farm.apy}</p></div>
                  <div className="text-right"><p className="text-xs text-gray-500">Fraction Price</p><p className="text-lg font-bold text-gray-900">{farm.price} ETH</p></div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-gray-50 rounded-lg p-2"><p className="text-gray-500">Annual Gen.</p><p className="font-bold text-gray-900">{farm.annualGeneration}</p></div>
                  <div className="bg-green-50 rounded-lg p-2"><p className="text-gray-500">CO₂ Offset</p><p className="font-bold text-green-700">{farm.co2Offset}/yr</p></div>
                  <div className="bg-blue-50 rounded-lg p-2"><p className="text-gray-500">Monthly Rev.</p><p className="font-bold text-blue-700">{farm.monthlyRevenue}</p></div>
                  <div className="bg-purple-50 rounded-lg p-2"><p className="text-gray-500">Owners</p><p className="font-bold text-purple-700">{farm.ownerCount}</p></div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs text-gray-500 mb-1"><span>Funded</span><span>{farm.funded}%</span></div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden"><div className="bg-gradient-to-r from-yellow-400 to-orange-500 h-2 rounded-full transition-all duration-1000" style={{ width: `${farm.funded}%` }}></div></div>
                </div>

                <button onClick={() => { setSelectedFarm(farm); setFractions(1); }} aria-label={`Invest in ${farm.name}`} className="w-full mt-6 bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10 focus:outline-none focus:ring-2 focus:ring-slate-500 focus:ring-offset-2">
                  Invest Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* OWNERSHIP TAB */}
      {activeTab === 'ownership' && (
        <div role="tabpanel" className="space-y-4">
          {MOCK_OWNERSHIP.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Wallet className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No ownership records</h3>
              <p className="text-gray-500 mb-6">Invest in a solar farm to start earning passive income.</p>
              <button type="button" onClick={() => setActiveTab('marketplace')} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-slate-800 transition">
                Browse Marketplace
              </button>
            </div>
          ) : (
            MOCK_OWNERSHIP.map((record) => {
              const farm = SOLAR_FARMS.find((f) => f.id === record.farmId);
              const pnl = record.currentValue - record.purchasePrice;
              const pnlPercent = ((pnl / record.purchasePrice) * 100).toFixed(1);

              return (
                <div key={`${record.farmId}-${record.purchaseDate}`} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                  <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">{record.farmName}</h3>
                      <p className="text-sm text-gray-500">Purchased {formatDate(record.purchaseDate)}</p>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${pnl >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {pnl >= 0 ? '+' : ''}{pnlPercent}% P&L
                    </span>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                    <div className="bg-gray-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-gray-500">Fractions Owned</p>
                      <p className="text-xl font-bold text-gray-900">{record.fractions}</p>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-blue-600">Current Value</p>
                      <p className="text-xl font-bold text-blue-700">{record.currentValue.toFixed(4)} ETH</p>
                    </div>
                    <div className="bg-green-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-green-600">Revenue Earned</p>
                      <p className="text-xl font-bold text-green-700">{record.earnedRevenue.toFixed(4)} ETH</p>
                    </div>
                    <div className="bg-yellow-50 rounded-xl p-3 text-center">
                      <p className="text-xs text-yellow-600">Purchase Price</p>
                      <p className="text-xl font-bold text-yellow-700">{record.purchasePrice.toFixed(4)} ETH</p>
                    </div>
                  </div>

                  {farm && (
                    <div className="bg-gray-50 rounded-xl p-4 mb-4 text-xs grid grid-cols-3 gap-3">
                      <div><p className="text-gray-500">APY</p><p className="font-bold text-gray-900">{farm.apy}</p></div>
                      <div><p className="text-gray-500">Capacity</p><p className="font-bold text-gray-900">{farm.capacity}</p></div>
                      <div><p className="text-gray-500">NFT Symbol</p><p className="font-bold text-gray-900">{farm.nftSymbol}</p></div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setTransferModal(record); setTransferQty(1); }}
                      className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-200 transition flex items-center justify-center gap-1"
                    >
                      <ArrowRightLeft className="h-4 w-4" /> Transfer
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('revenue')}
                      className="flex-1 bg-yellow-500 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-yellow-600 transition flex items-center justify-center gap-1"
                    >
                      <DollarSign className="h-4 w-4" /> View Revenue
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* REVENUE TAB */}
      {activeTab === 'revenue' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-600" /> Revenue Distribution
            </h2>
            <p className="text-sm text-gray-500 mt-1">Monthly revenue distributions from your solar farm investments.</p>
          </div>

          {MOCK_REVENUE_DISTRIBUTIONS.map((rev, idx) => (
            <div key={idx} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-4">
                <div>
                  <h3 className="font-bold text-gray-900">{rev.farmName}</h3>
                  <p className="text-sm text-gray-500">{rev.period}</p>
                </div>
                <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${rev.status === 'distributed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  {rev.status === 'distributed' ? 'Distributed' : 'Pending'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">Total Farm Revenue</p>
                  <p className="text-lg font-bold text-gray-900">${rev.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3">
                  <p className="text-xs text-green-600">Per Fraction</p>
                  <p className="text-lg font-bold text-green-700">${rev.sharePerFraction.toFixed(2)}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-xs text-blue-600">Your Earnings</p>
                  <p className="text-lg font-bold text-blue-700">${rev.totalEarned.toFixed(2)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ENERGY RECORDS TAB */}
      {activeTab === 'energy' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-600" /> Energy Generation Records
            </h2>
            <p className="text-sm text-gray-500 mt-1">Monthly energy generation data from your invested solar farms.</p>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Farm</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Month</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">kWh Generated</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Revenue</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">CO₂ Offset</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {MOCK_ENERGY_RECORDS.map((record, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-900">{record.farmName}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{record.month}</td>
                    <td className="px-6 py-4 font-semibold text-yellow-600">{record.kwhGenerated.toLocaleString()} kWh</td>
                    <td className="px-6 py-4 font-bold text-green-600">${record.revenue.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm text-emerald-600">{record.co2Offset} tons</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* TRANSFERS TAB */}
      {activeTab === 'transfers' && (
        <div role="tabpanel" className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-indigo-600" /> Transfer History
            </h2>
            <p className="text-sm text-gray-500 mt-1">Record of all NFT fraction transfers between wallets.</p>
          </div>

          {MOCK_TRANSFERS.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <ArrowRightLeft className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No transfers yet</h3>
              <p className="text-gray-500">Transfer records will appear here.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="divide-y divide-gray-100">
                {MOCK_TRANSFERS.map((transfer) => (
                  <div key={transfer.id} className="p-5 hover:bg-gray-50 transition">
                    <div className="flex flex-wrap justify-between items-start gap-3">
                      <div className="flex items-start gap-3">
                        <div className="bg-indigo-100 p-2 rounded-xl shrink-0">
                          <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{transfer.farmName} - {transfer.fractions} fractions</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            From <span className="font-mono">{transfer.from}</span> → <span className="font-mono">{transfer.to}</span>
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5">{formatDate(transfer.date)} • Tx: {transfer.txHash}</p>
                        </div>
                      </div>
                      <p className="font-bold text-gray-900">{transfer.price} ETH</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Invest Modal */}
      {selectedFarm && (
        <Modal isOpen={!!selectedFarm} onClose={() => !(isPending || isConfirming) && setSelectedFarm(null)} title={`Invest in ${selectedFarm.name}`}>
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div><p className="text-gray-500">Location</p><p className="font-bold">{selectedFarm.location}</p></div>
                <div><p className="text-gray-500">Capacity</p><p className="font-bold">{selectedFarm.capacity}</p></div>
                <div><p className="text-gray-500">Panel Type</p><p className="font-bold">{selectedFarm.panelType}</p></div>
                <div><p className="text-gray-500">Inverter</p><p className="font-bold">{selectedFarm.inverterType}</p></div>
                <div><p className="text-gray-500">APY</p><p className="font-bold text-green-600">{selectedFarm.apy}</p></div>
                <div><p className="text-gray-500">Install Date</p><p className="font-bold">{selectedFarm.installDate}</p></div>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Number of Fractions</label>
              <input type="number" min="1" value={fractions} onChange={(e) => setFractions(Number(e.target.value))} className="block w-full rounded-xl border-gray-200 shadow-sm focus:border-yellow-500 focus:ring-yellow-500 sm:text-sm border p-3" />
              <p className="text-xs text-gray-500 mt-1">Total Cost: <span className="font-bold text-gray-900">{(selectedFarm.price * fractions).toFixed(4)} ETH</span></p>
              <p className="text-xs text-green-600 mt-0.5">Min investment: {selectedFarm.minInvestment} fraction(s) • Total supply: {selectedFarm.totalSupply} {selectedFarm.nftSymbol}</p>
            </div>
            <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-3 text-xs text-yellow-800 flex items-start gap-2">
              <Info className="h-4 w-4 mt-0.5 shrink-0" />
              <span>NFT fractions represent proportional ownership. Revenue is distributed monthly based on energy generation.</span>
            </div>
            <button onClick={handleInvest} disabled={isPending || isConfirming} className="w-full bg-yellow-500 text-white py-3 rounded-xl font-medium hover:bg-yellow-600 transition-all disabled:opacity-50">
              {isPending || isConfirming ? 'Minting NFT on Blockchain...' : 'Confirm Investment'}
            </button>
          </div>
        </Modal>
      )}

      {/* Transfer Modal */}
      {transferModal && (
        <Modal isOpen={!!transferModal} onClose={() => setTransferModal(null)} title="Transfer Fractions">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="font-bold text-gray-900">{transferModal.farmName}</p>
              <p className="text-sm text-gray-500 mt-1">Available: {transferModal.fractions} fractions</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Address</label>
              <input
                type="text"
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 border font-mono text-sm"
                placeholder="0x..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fractions to Transfer</label>
              <input
                type="number"
                min="1"
                max={transferModal.fractions}
                value={transferQty}
                onChange={(e) => setTransferQty(Math.max(1, Math.min(transferModal.fractions, Number(e.target.value))))}
                className="w-full rounded-xl border-gray-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 border"
              />
            </div>
            <button
              type="button"
              onClick={handleTransfer}
              disabled={!transferTo || transferQty <= 0}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-medium hover:bg-indigo-700 transition disabled:opacity-50"
            >
              Confirm Transfer
            </button>
          </div>
        </Modal>
      )}

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({ ...prev, isVisible: false }))} />
    </div>
  );
}
