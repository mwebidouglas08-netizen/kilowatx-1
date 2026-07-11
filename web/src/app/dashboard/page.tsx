'use client';
import { Zap, TrendingUp, Leaf, RefreshCw, Shield, AlertTriangle } from "lucide-react";
import { LiveUsageCard } from "@/components/dashboard/LiveUsageCard";
import { CarbonSavingsCard } from "@/components/dashboard/CarbonSavingsCard";
import { LowBalanceAlert } from "@/components/dashboard/LowBalanceAlert";
import { SpendingTrendsChart } from "@/components/dashboard/SpendingTrendsChart";
import { TransactionAuditTable } from "@/components/dashboard/TransactionAuditTable";
import { useState, useEffect } from 'react';
import { useAccount, useReadContract } from 'wagmi';
import EnergyTokenABI from '@/lib/contracts/EnergyTokenABI.json';

export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const [autoTopUpEnabled, setAutoTopUpEnabled] = useState(true);
  const [liveUsageKw, setLiveUsageKw] = useState(1.2);

  const tokenAddress = process.env.NEXT_PUBLIC_ENERGY_TOKEN_ADDRESS as `0x${string}` | undefined;
  
  // Fetch Real Smart Contract Balance
  const { data: balanceData, isLoading: isBalanceLoading } = useReadContract({
    address: tokenAddress,
    abi: EnergyTokenABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!isConnected && !!tokenAddress,
    }
  });

  // Convert from 18 decimals to readable kWh
  const contractBalance = balanceData ? Number(balanceData.toString()) / 10**18 : 0;
  const currentBalanceKwh = isConnected && tokenAddress ? contractBalance : 14.5; 
  const isLowBalance = currentBalanceKwh < 5.0;

  const handleTopUp = () => {
    alert('Triggering Smart Contract Auto-TopUp via Mobile Money...');
    // In production, this calls the SmartMeterManager.topUpEnergy() contract function
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setLiveUsageKw(prev => Math.max(0.5, Math.min(3.0, prev + (Math.random() * 0.4 - 0.2))));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col gap-4 sm:gap-6 p-4 sm:p-8 bg-gray-50 min-h-screen">
      {!isConnected && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg flex items-center gap-3 animate-fade-in-up">
          <AlertTriangle className="h-6 w-6 text-yellow-500" />
          <p className="text-yellow-800 text-sm">Please connect your wallet to view your real-time, on-chain energy balance.</p>
        </div>
      )}

      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Personal Energy Dashboard</h1>
          <p className="text-gray-500 text-sm sm:text-base">Smart Metering, Automated Payments & Carbon Tracking</p>
        </div>
        <div className="flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs sm:text-sm font-medium">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          IoT Meter Connected
        </div>
      </header>

      {isLowBalance && <LowBalanceAlert balance={currentBalanceKwh} onTopUp={handleTopUp} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <LiveUsageCard 
          title="Current Balance" 
          value={isBalanceLoading ? "Loading..." : `${currentBalanceKwh.toFixed(2)} kWh`} 
          icon={<Zap className="h-5 w-5 text-yellow-500" />} 
        />
        <LiveUsageCard title="Live Usage" value={`${liveUsageKw.toFixed(1)} kW`} subtitle="Current draw" icon={<TrendingUp className="h-5 w-5 text-blue-500" />} />
        <CarbonSavingsCard kg={45.2} />
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium">Automated Payments</p>
              <p className={`text-2xl font-bold mt-1 ${autoTopUpEnabled ? 'text-green-600' : 'text-gray-400'}`}>
                {autoTopUpEnabled ? 'Active' : 'Inactive'}
              </p>
              <p className="text-xs text-gray-400 mt-1">Smart Contract Enabled</p>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg">
              <RefreshCw className={`h-5 w-5 ${autoTopUpEnabled ? 'text-green-500' : 'text-gray-300'}`} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-gray-500">Auto Top-up at 5 kWh</span>
            <button 
              onClick={() => setAutoTopUpEnabled(!autoTopUpEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                autoTopUpEnabled ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                autoTopUpEnabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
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
            <p className="text-3xl sm:text-4xl font-bold text-gray-900">45.2 kg</p>
            <p className="text-gray-600 mt-2 text-center text-sm sm:text-base">CO2 Offset & Verified On-Chain</p>
            <button className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 w-full sm:w-auto flex items-center justify-center gap-2">
              <Shield className="h-4 w-4" /> View Registry
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold mb-4">Tamper-Proof Audit Trail</h2>
        <TransactionAuditTable />
      </div>
    </div>
  );
}
