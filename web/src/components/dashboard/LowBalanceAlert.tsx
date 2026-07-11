// src/components/dashboard/LowBalanceAlert.tsx
import { AlertTriangle } from "lucide-react";

export function LowBalanceAlert({ balance }: { balance: number }) {
  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-center justify-between">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-6 w-6 text-red-500" />
        <div>
          <p className="font-semibold text-red-800">Low Energy Balance</p>
          <p className="text-red-600 text-sm">
            Your meter has only {balance} kWh remaining. Auto top-up will trigger at 0 kWh.
          </p>
        </div>
      </div>
      <button className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
        Top Up Now
      </button>
    </div>
  );
}
