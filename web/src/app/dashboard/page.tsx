import { LiveUsageCard } from "@/components/dashboard/LiveUsageCard";
import { CarbonSavingsCard } from "@/components/dashboard/CarbonSavingsCard";
import { LowBalanceAlert } from "@/components/dashboard/LowBalanceAlert";
import { Zap, TrendingUp, History } from "lucide-react";

export default function DashboardPage() {
  const currentBalanceKwh = 14.5; 
  const isLowBalance = currentBalanceKwh < 20.0;
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 bg-gray-50 min-h-screen">
      <header><h1 className="text-3xl font-bold">Personal Energy Dashboard</h1></header>
      {isLowBalance && <LowBalanceAlert balance={currentBalanceKwh} />}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <LiveUsageCard title="Balance" value={`${currentBalanceKwh} kWh`} icon={<Zap className="h-5 w-5 text-yellow-500" />} />
        <LiveUsageCard title="Live Usage" value="1.2 kW" icon={<TrendingUp className="h-5 w-5 text-blue-500" />} />
        <CarbonSavingsCard />
        <LiveUsageCard title="Payments" value="$4.50" icon={<History className="h-5 w-5 text-purple-500" />} />
      </div>
    </div>
  );
}