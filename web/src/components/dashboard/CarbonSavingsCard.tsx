import { Leaf } from "lucide-react";
export function CarbonSavingsCard() {
  return (<div className="bg-gradient-to-br from-green-500 to-emerald-600 text-white p-6 rounded-xl shadow-sm">
    <div className="flex justify-between"><p className="text-sm">Carbon Saved</p><Leaf className="h-6 w-6" /></div>
    <p className="text-3xl font-bold mt-1">45.2 kg</p></div>);
}