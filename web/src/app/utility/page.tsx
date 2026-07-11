import { Building2, Zap, CreditCard } from 'lucide-react';

export default function UtilityPage() {
  return (
    <div className="max-w-7xl mx-auto">
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&q=80&w=2072" alt="Utility" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Building2 className="text-red-400" /> Utility Company Integration</h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Purchase electricity from providers like Kenya Power using stablecoins (USDC, cKES) — fast, borderless, and accessible.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 -mt-12 relative z-10">
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-500" /> Link Prepaid Meter</h2>
          <p className="text-sm text-gray-600 mb-4">Connect your existing utility meter to your KilowattX wallet for seamless top-ups.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Utility Provider</label>
              <select className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all">
                <option>Kenya Power (KPLC)</option>
                <option>Tanzania Electric (TANESCO)</option>
                <option>Uganda Electricity (UEGCL)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Meter Number</label>
              <input type="text" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all" placeholder="e.g. 01234567890" />
            </div>
            <button className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
              Link Meter
            </button>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><CreditCard className="h-5 w-5 text-blue-500" /> Buy Utility Tokens</h2>
          <p className="text-sm text-gray-600 mb-4">Instantly purchase prepaid tokens using your USDC or cKES balance.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Linked Meter</label>
              <select className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all">
                <option>Kenya Power - 01234567890</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (KES)</label>
              <input type="number" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all" placeholder="e.g. 1000" />
            </div>
            <div className="bg-gray-50 p-4 rounded-xl flex justify-between text-sm border border-gray-100">
              <span className="text-gray-600">You pay:</span>
              <span className="font-bold text-gray-900">~$7.80 USDC</span>
            </div>
            <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20">
              Purchase Token
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
