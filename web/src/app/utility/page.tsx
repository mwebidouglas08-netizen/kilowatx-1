import { Building2, Zap, CreditCard } from 'lucide-react';

export default function UtilityPage() {
  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2"><Building2 className="text-red-500" /> Utility Company Integration</h1>
        <p className="text-gray-500 mt-2 text-sm sm:text-base">Purchase electricity from providers like Kenya Power using stablecoins (USDC, cKES) — fast, borderless, and accessible.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-500" /> Link Prepaid Meter</h2>
          <p className="text-sm text-gray-600 mb-4">Connect your existing utility meter to your KilowattX wallet for seamless top-ups.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Utility Provider</label>
              <select className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2">
                <option>Kenya Power (KPLC)</option>
                <option>Tanzania Electric (TANESCO)</option>
                <option>Uganda Electricity (UEGCL)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Meter Number</label>
              <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2" placeholder="e.g. 01234567890" />
            </div>
            <button className="w-full bg-red-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-red-700 transition">
              Link Meter
            </button>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><CreditCard className="h-5 w-5 text-blue-500" /> Buy Utility Tokens</h2>
          <p className="text-sm text-gray-600 mb-4">Instantly purchase prepaid tokens using your USDC or cKES balance.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Linked Meter</label>
              <select className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2">
                <option>Kenya Power - 01234567890</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (KES)</label>
              <input type="number" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2" placeholder="e.g. 1000" />
            </div>
            <div className="bg-gray-50 p-3 rounded-lg flex justify-between text-sm">
              <span className="text-gray-600">You pay:</span>
              <span className="font-bold text-gray-900">~$7.80 USDC</span>
            </div>
            <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition">
              Purchase Token
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
