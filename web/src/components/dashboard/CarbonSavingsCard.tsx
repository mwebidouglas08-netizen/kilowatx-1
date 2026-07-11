// web/src/components/dashboard/CarbonSavingsCard.tsx
import { Leaf } from "lucide-react";

export function CarbonSavingsCard({ kg = 45.2 }: { kg?: number }) {
  const treesEquivalent = Math.floor(kg / 22.6); // 1 tree ≈ 22.6 kg CO2/year

  return (
    <div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 rounded-xl shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-green-100 text-sm font-medium">Carbon Savings</p>
          <p className="text-3xl font-bold mt-1">{kg} kg</p>
          <p className="text-green-100 text-xs mt-1">CO2 offset this month</p>
        </div>
        <div className="bg-white/20 p-2 rounded-lg">
          <Leaf className="h-6 w-6" />
        </div>
      </div>
      <div className="mt-4 pt-4 border-t border-white/20">
        <p className="text-sm">
          Equivalent to planting <span className="font-bold">{treesEquivalent} trees</span>
        </p>
      </div>
    </div>
  );
}
