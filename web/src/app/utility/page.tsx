'use client';
import { Building2, Zap, CreditCard } from 'lucide-react';
import { CurrencyConverter } from '@/components/ui/CurrencyConverter';

import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { API_BASE_URL, API_V1 } from "@/lib/contracts";
import { meterStore } from "@/lib/meterStore";
import { useState } from 'react';

export default function UtilityPage() {
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const handlePurchase = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch(`${API_BASE_URL}${API_V1}/utility/purchase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'Kenya Power',
          meter_number: '01234567890',
          amount_kes: 1000,
          phone_number: '+254712345678'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Backend API unreachable');
      }
      
      const data = await response.json();
      setToast({ isVisible: true, message: data.message || 'Utility purchase initiated successfully!', type: 'success' });
    } catch (error: any) {
      setToast({ isVisible: true, message: error.message || 'Failed to connect to Utility Backend.', type: 'error' });
    } finally {
      setIsProcessing(false);
      setShowPurchaseModal(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Utility" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Building2 className="text-red-400" /> Utility Company Integration</h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Real-time API integration with Kenya Power & M-Pesa.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 -mt-12 relative z-10">
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-500" /> Link Prepaid Meter</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Utility Provider</label>
              <select className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3">
                <option>Kenya Power (KPLC)</option>
                <option>Tanzania Electric (TANESCO)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Meter Number</label>
              <input type="text" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3" placeholder="e.g. 01234567890" />
            </div>
            <button
              onClick={async () => {
                setIsLinking(true);
                try {
                  const meterInput = document.querySelector('input[placeholder="e.g. 01234567890"]') as HTMLInputElement | null;
                  const selectInput = document.querySelector('select') as HTMLSelectElement | null;
                  const meterNumber = meterInput?.value?.trim();
                  const provider = selectInput?.value || 'Kenya Power (KPLC)';
                  if (!meterNumber) {
                    setToast({ isVisible: true, message: 'Please enter a meter number.', type: 'error' });
                    return;
                  }
                  await meterStore.registerMeter(
                    meterNumber,
                    'default',
                    'Household',
                    'smart',
                    provider.includes('Kenya') ? 'Kenya Power' : 'TANESCO',
                    provider,
                  );
                  setToast({ isVisible: true, message: `Meter ${meterNumber} linked to your wallet via Smart Contract!`, type: 'success' });
                } catch (err: any) {
                  setToast({ isVisible: true, message: err.message || 'Failed to link meter.', type: 'error' });
                } finally {
                  setIsLinking(false);
                }
              }}
              disabled={isLinking}
              className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLinking ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Linking...
                </>
              ) : (
                'Link Meter'
              )}
            </button>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><CreditCard className="h-5 w-5 text-blue-500" /> Buy Utility Tokens</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Linked Meter</label>
              <select className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3">
                <option>Kenya Power - 01234567890</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (KES)</label>
              <input type="number" defaultValue={1000} className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3" placeholder="e.g. 1000" />
            </div>
            <div className="bg-gray-50 p-4 rounded-xl flex justify-between text-sm border border-gray-100">
              <span className="text-gray-600">You pay:</span>
              <span className="font-bold text-gray-900">~$7.80 USDC</span>
            </div>
            <button onClick={() => setShowPurchaseModal(true)} className="w-full bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
              Purchase Token
            </button>
          </div>
        </div>
      </div>

      {showPurchaseModal && (
        <Modal isOpen={showPurchaseModal} onClose={() => !isProcessing && setShowPurchaseModal(false)} title="Confirm Utility Purchase">
          <p className="text-gray-600 mb-4">You are about to purchase a Kenya Power prepaid token for 1000 KES. This will trigger a real M-Pesa STK push and API call to the utility provider.</p>
          <button onClick={handlePurchase} disabled={isProcessing} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all disabled:opacity-50">
            {isProcessing ? 'Connecting to Backend...' : 'Confirm & Pay via M-Pesa'}
          </button>
        </Modal>
      )}

      <div className="mt-8">
        <CurrencyConverter defaultAmount={1000} defaultFrom="KES" defaultTo="USD" />
      </div>

      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
