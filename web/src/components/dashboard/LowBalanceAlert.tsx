import { AlertTriangle } from "lucide-react";

// The onTopUp prop has been added to the TypeScript definition here
export function LowBalanceAlert({ balance, onTopUp }: { balance: number; onTopUp: () => void }) {
  return (
    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-start sm:items-center gap-3">
        <AlertTriangle className="h-6 w-6 text-red-500 flex-shrink-0 mt-0.5 sm:mt-0" />
        <div>
          <p className="font-semibold text-red-800">Low Energy Balance</p>
          <p className="text-red-600 text-sm">Your meter has only {balance.toFixed(1)} kWh remaining. Auto top-up will trigger at 0 kWh.</p>
        </div>
      </div>
      <button 
        onClick={onTopUp}
        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition w-full sm:w-auto flex-shrink-0"
      >
        Top Up Now
      </button>
    </div>
  );
}
