import { Zap, TrendingUp, Leaf, RefreshCw } from "lucide-react";
import { LiveUsageCard } from "@/components/dashboard/LiveUsageCard";
import { CarbonSavingsCard } from "@/components/dashboard/CarbonSavingsCard";
import { LowBalanceAlert } from "@/components/dashboard/LowBalanceAlert";
import { SpendingTrendsChart } from "@/components/dashboard/SpendingTrendsChart";
import { TransactionAuditTable } from "@/components/dashboard/TransactionAuditTable";

export default function DashboardPage() {
  const currentBalanceKwh = 14.5; 
  const isLowBalance = currentBalanceKwh < 20.0;

  return (
    <div className="flex flex-col gap-4 sm:gap-6 p-4 sm:p-8 bg-gray-50 min-h-screen">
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

      {isLowBalance && <LowBalanceAlert balance={currentBalanceKwh} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <LiveUsageCard title="Current Balance" value={`${currentBalanceKwh} kWh`} icon={<Zap className="h-5 w-5 text-yellow-500" />} />
        <LiveUsageCard title="Live Usage" value="1.2 kW" subtitle="Current draw" icon={<TrendingUp className="h-5 w-5 text-blue-500" />} />
        <CarbonSavingsCard />
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-gray-500 text-sm font-medium">Automated Payments</p>
              <p className="text-2xl font-bold mt-1 text-gray-900">Active</p>
              <p className="text-xs text-gray-400 mt-1">Smart Contract Enabled</p>
            </div>
            <div className="bg-gray-50 p-2 rounded-lg"><RefreshCw className="h-5 w-5 text-purple-500" /></div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-gray-500">Auto Top-up at 5 kWh</span>
            <div className="w-10 h-5 bg-green-500 rounded-full relative cursor-pointer">
              <div className="absolute right-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow"></div>
            </div>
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
            <button className="mt-4 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 w-full sm:w-auto">
              View Carbon Registry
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
