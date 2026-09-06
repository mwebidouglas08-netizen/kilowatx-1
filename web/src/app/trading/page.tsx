'use client';
import type { Metadata } from 'next';
import { Users, Zap, ArrowRightLeft } from 'lucide-react';

export const metadata: Metadata = {
  title: 'P2P Energy Trading',
  description: 'Trade energy peer-to-peer via smart contracts. Buy and sell surplus solar energy directly with other prosumers on the KilowattX marketplace.',
};
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { ENERGY_TOKEN_ADDRESS, energyTokenAbi } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits } from 'viem';
import { useState, useEffect } from 'react';

export default function TradingPage() {
  const listings = [
    { id: 1, prosumer: '0x123...abc', fullAddress: '0x5B38Da6a701c568545dCfcB03FcB875f56beddC4' as `0x${string}`, amount: 50, price: 7.5 },
    { id: 2, prosumer: '0x456...def', fullAddress: '0xAb8483F64d9C6d1EcF9b849Ae677dD3315835cb2' as `0x${string}`, amount: 120, price: 17.0 },
    { id: 3, prosumer: '0x789...ghi', fullAddress: '0x4B20993Bc481177ec7E8f571ceCaE8A9e22C02db' as `0x${string}`, amount: 30, price: 4.8 },
  ];

  const { data: hash, writeContract, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });
  
  const [selectedListing, setSelectedListing] = useState<any>(null);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  useEffect(() => {
    if (isSuccess) {
      setToast({ isVisible: true, message: `P2P Transfer Successful! Tx: ${hash?.slice(0, 15)}...`, type: 'success' });
      setSelectedListing(null);
    }
  }, [isSuccess, hash]);

  const handleBuy = () => {
    if (!ENERGY_TOKEN_ADDRESS) {
      setToast({ isVisible: true, message: 'Energy Token contract not configured!', type: 'error' });
      return;
    }
    if (!selectedListing) return;

    const amountWei = parseUnits(selectedListing.amount.toString(), 18);
    writeContract({
      address: ENERGY_TOKEN_ADDRESS,
      abi: energyTokenAbi,
      functionName: 'transfer',
      args: [selectedListing.fullAddress, amountWei],
    });
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&q=80&w=2072" alt="P2P Energy" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Users className="text-green-400" /> P2P Energy Trading</h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Real-time peer-to-peer energy settlement via Smart Contracts.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 -mt-12 relative z-10">
        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1">
          <h2 className="text-lg font-semibold mb-4">Available Energy Listings</h2>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="min-w-[600px] divide-y divide-gray-100 w-full">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Prosumer</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Amount (kWh)</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Price (USDC)</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {listings.map((listing) => (
                  <tr key={listing.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{listing.prosumer}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2"><Zap className="h-4 w-4 text-yellow-500" /> {listing.amount}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">${listing.price}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button onClick={() => setSelectedListing(listing)} className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors shadow-sm">Buy Now</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-blue-500" /> Sell Your Energy</h2>
          <form onSubmit={(e) => { e.preventDefault(); setToast({ isVisible: true, message: 'Listing created on P2P Marketplace!', type: 'success' }); }} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (kWh)</label>
              <input required type="number" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3" placeholder="e.g. 50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Price per kWh (USDC)</label>
              <input required type="number" step="0.01" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3" placeholder="e.g. 0.15" />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
              Create Listing
            </button>
          </form>
        </div>
      </div>

      {selectedListing && (
        <Modal isOpen={!!selectedListing} onClose={() => !(isPending || isConfirming) && setSelectedListing(null)} title="Confirm P2P Purchase">
          <div className="space-y-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <p className="text-sm text-gray-500">Buying from</p>
              <p className="font-mono font-bold text-gray-900 break-all">{selectedListing.fullAddress}</p>
              <div className="flex justify-between mt-3 pt-3 border-t border-gray-200">
                <span className="text-gray-600">Amount:</span>
                <span className="font-bold">{selectedListing.amount} kWh</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-600">Total Price:</span>
                <span className="font-bold text-green-600">${selectedListing.price} USDC</span>
              </div>
            </div>
            <button onClick={handleBuy} disabled={isPending || isConfirming} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition-all disabled:opacity-50">
              {isPending || isConfirming ? 'Waiting for Wallet Confirmation...' : 'Sign & Execute Transfer'}
            </button>
          </div>
        </Modal>
      )}
      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
