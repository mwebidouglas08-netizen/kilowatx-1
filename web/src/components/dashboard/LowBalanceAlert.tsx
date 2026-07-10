import { AlertTriangle } from "lucide-react";
export function LowBalanceAlert({ balance }: { balance: number }) {
  return (<div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-center gap-3">
    <AlertTriangle className="h-6 w-6 text-red-500" />
    <p className="text-red-800 font-semibold">Low Balance: {balance} kWh remaining.</p></div>);
}