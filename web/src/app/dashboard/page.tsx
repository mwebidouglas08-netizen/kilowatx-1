'use client';
import { Zap, TrendingUp, Leaf, RefreshCw, Shield, Smartphone } from "lucide-react";
import { LiveUsageCard } from "@/components/dashboard/LiveUsageCard";
import { CarbonSavingsCard } from "@/components/dashboard/CarbonSavingsCard";
import { LowBalanceAlert } from "@/components/dashboard/LowBalanceAlert";
import { SpendingTrendsChart } from "@/components/dashboard/SpendingTrendsChart";
import { TransactionAuditTable } from "@/components/dashboard/TransactionAuditTable";
import { useEnergyBalance } from "@/hooks/useEnergyBalance";
import { Modal } from "@/components/ui/Modal";
import { Toast } from "@/components/ui/Toast";
import { METER_MANAGER_ADDRESS, meterManagerAbi, API_BASE_URL, API_V1 } from "@/lib/contracts";
import { useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseUnits } from 'viem';
import { useState, useEffect } from 'react';

export default function DashboardPage() {
  const { balanceKwh: realBalance, isConnected } = useEnergyBalance();
  const { data: hash, writeContract, isPending: isTxPending } = useWriteContract();
  
  const { isLoading: isConfirming, isSuccess: isTxSuccess } = useWaitForTransactionReceipt({ hash });

  const [simulatedBalance, setSimulatedBalance] = useState(14.5);
  const [liveUsageKw, setLiveUsageKw] = useState(1.2);
  const [carbonSavedKg] = useState(45.2);
  const [autoTopUpEnabled, setAutoTopUpEnabled] = useState(true);
  const [isLowBalance, setIsLowBalance] = useState(false);

  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [toast, setToast] = useState({ isVisible: false, message: '', type: 'success' as 'success' | 'error' | 'info' });

  const currentBalanceKwh = isConnected && realBalance > 0 ? realBalance : simulatedBalance;
  const isProcessing = isTxPending || isConfirming;

  useEffect(() => {
    if (isTxSuccess) {
      setShowTopUpModal(false);
      setToast({ isVisible: true, message: 'Smart Contract Top-Up Successful! Energy added on-chain.', type: 'success' });
      if (!isConnected) setSimulatedBalance(prev => prev + 20);
    }
  }, [isTxSuccess, isConnected]);

  const handleTopUp = async (method: string) => {
    try {
      if (method === 'M-Pesa') {
        const res = await fetch(`${API_BASE_URL}${API_V1}/mpesa/stk-push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            phone_number: '+254712345678', 
            amount_kes: 300, 
            account_reference: 'KilowattX Topup',
            transaction_desc: 'Energy Top-Up'
          }),
        });
        
        if (!res.ok) throw new Error('Backend unreachable');
        const data = await res.json();
        setToast({ isVisible: true, message: data.customer_message || 'M-Pesa STK Push sent! Enter PIN.', type: 'info' });
        setShowTopUpModal(false);
      } 
      else if (method === 'USSD') {
        // Real backend call for USSD initiation (Marginalized Communities Feature)
        const res = await fetch(`${API_BASE_URL}${API_V1}/ussd/initiate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone_number: '+254712345678', amount_kes: 300 }),
        });
        if (!res.ok) throw new Error('USSD service unreachable');
        setToast({ isVisible: true, message: 'USSD session initiated on your phone.', type: 'info' });
        setShowTopUpModal(false);
      }
      else if (method === 'USDC') {
        if (!METER_MANAGER_ADDRESS) throw new Error('Meter contract not configured');
        writeContract({
          address: METER_MANAGER_ADDRESS,
          abi: meterManagerAbi,
          functionName: 'topUpEnergy',
          args: ['METER-001', parseUnits('20', 18)],
        });
      }
    } catch (error: any) {
      setToast({ isVisible: true, message: error.message || 'Transaction failed.', type: 'error' });
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-6 p-4 sm:p-8 bg-gray-50 min-h-screen">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Personal Energy Dashboard</h1>
          <p className="text-gray-500 text-sm sm:text-base">{isConnected ? 'Reading live data from Blockchain' : 'Smart Metering & Carbon Tracking'}</p>
        </div>
        <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs sm:text-sm font-medium">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> IoT Meter Connected
        </div>
      </header>

      {isLowBalance && <LowBalanceAlert balance={currentBalanceKwh} onTopUp={() => setShowTopUpModal(true)} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <LiveUsageCard title="Current Balance" value={`${currentBalanceKwh.toFixed(1)} kWh`} icon={<Zap className="h-5 w-5 text-yellow-500" />} />
        <LiveUsageCard title="Live Usage" value={`${liveUsageKw.toFixed(1)} kW`} subtitle="Current draw" icon={<TrendingUp className="h-5 w-5 text-blue-500" />} />
        <CarbonSavingsCard kg={carbonSavedKg} />
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium">Automated Payments</p>
              <p className={`text-2xl font-bold mt-1 ${autoTopUpEnabled ? 'text-green-600' : 'text-gray-400'}`}>{autoTopUpEnabled ? 'Active' : 'Inactive'}</p>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg"><RefreshCw className={`h-5 w-5 ${autoTopUpEnabled ? 'text-green-500' : 'text-gray-300'}`} /></div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-gray-500">Auto Top-up at 5 kWh</span>
            <button onClick={() => { setAutoTopUpEnabled(!autoTopUpEnabled); setToast({ isVisible: true, message: `Smart contract auto-payment ${!autoTopUpEnabled ? 'enabled' : 'disabled'}.`, type: 'info' }); }} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${autoTopUpEnabled ? 'bg-green-500' : 'bg-gray-300'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${autoTopUpEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Spending & Consumption Trends</h2>
          <SpendingTrendsChart />
        </div>
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Carbon Credits Minted</h2>
          <div className="flex flex-col items-center justify-center h-64 bg-gradient-to-br from-emerald-50 to-green-100 rounded-lg p-4">
            <Leaf className="h-12 w-12 sm:h-16 sm:w-16 text-green-600 mb-4" />
            <p className="text-3xl sm:text-4xl font-bold text-gray-900">{carbonSavedKg} kg</p>
            <button onClick={() => setToast({ isVisible: true, message: 'Redirecting to global Carbon Registry...', type: 'info' })} className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 w-full sm:w-auto flex items-center justify-center gap-2">
              <Shield className="h-4 w-4" /> View Registry
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold mb-4">Tamper-Proof Audit Trail</h2>
        <TransactionAuditTable />
      </div>

      {showTopUpModal && (
        <Modal isOpen={showTopUpModal} onClose={() => !isProcessing && setShowTopUpModal(false)} title="Top Up Energy">
          <p className="text-gray-600 mb-4">Select your preferred payment method to add 20 kWh to your meter.</p>
          <div className="space-y-3">
            <button onClick={() => handleTopUp('M-Pesa')} disabled={isProcessing} className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Processing...' : 'Pay via M-Pesa (Real API)'}
            </button>
            <button onClick={() => handleTopUp('USSD')} disabled={isProcessing} className="w-full bg-slate-800 text-white py-3 rounded-xl font-medium hover:bg-slate-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Processing...' : 'Initiate USSD (Feature Phones)'} <Smartphone className="h-4 w-4" />
            </button3>
            <button onClick={() => handleTopUp('USDC')} disabled={isProcessing} className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
              {isProcessing ? 'Waiting for Wallet...' : 'Pay via Smart Contract'}
            </button>
          </div>
        </Modal>
      )}
      <Toast message={toast.message} type={toast.type} isVisible={toast.isVisible} onClose={() => setToast(prev => ({...prev, isVisible: false}))} />
    </div>
  );
}
