import { Users, Zap, ArrowRightLeft } from 'lucide-react';

export default function TradingPage() {
  const listings = [
    { id: 1, prosumer: '0x123...abc', amount: 50, price: 7.5, location: 'Nairobi' },
    { id: 2, prosumer: '0x456...def', amount: 120, price: 17.0, location: 'Mombasa' },
    { id: 3, prosumer: '0x789...ghi', amount: 30, price: 4.8, location: 'Kisumu' },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      {/* Premium Header with Image */}
      <div className="relative h-48 sm:h-64 w-full overflow-hidden rounded-b-3xl">
        <img src="https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&q=80&w=2072" alt="P2P Energy" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
        <div className="absolute bottom-6 left-6 text-white animate-fade-in-up">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2"><Users className="text-green-400" /> P2P Energy Trading</h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">Buy excess solar energy directly from prosumers. No middlemen, instant settlement via smart contracts.</p>
        </div>
      </div>

      <div className="p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 -mt-12 relative z-10">
        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-1">
          <h2 className="text-lg font-semibold mb-4">Available Energy Listings</h2>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-[600px] divide-y divide-gray-100 w-full">
                <thead className="bg-gray-50/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Prosumer</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount (kWh)</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Price (USDC)</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {listings.map((listing) => (
                    <tr key={listing.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{listing.prosumer}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2"><Zap className="h-4 w-4 text-yellow-500" /> {listing.amount}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">${listing.price}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors shadow-sm">Buy Now</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-gray-100 animate-fade-in-up-delay-2">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-blue-500" /> Sell Your Energy</h2>
          <p className="text-sm text-gray-600 mb-4">List your excess solar generation on the P2P market and earn stablecoins.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (kWh)</label>
              <input type="number" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all" placeholder="e.g. 50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Price per kWh (USDC)</label>
              <input type="number" className="mt-1 block w-full rounded-xl border-gray-200 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-3 transition-all" placeholder="e.g. 0.15" />
            </div>
            <button className="w-full bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
              Create Listing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
