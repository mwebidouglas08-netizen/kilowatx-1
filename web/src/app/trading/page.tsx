import { Users, Zap, ArrowRightLeft } from 'lucide-react';

export default function TradingPage() {
  const listings = [
    { id: 1, prosumer: '0x123...abc', amount: 50, price: 7.5, location: 'Nairobi' },
    { id: 2, prosumer: '0x456...def', amount: 120, price: 17.0, location: 'Mombasa' },
    { id: 3, prosumer: '0x789...ghi', amount: 30, price: 4.8, location: 'Kisumu' },
  ];

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2"><Users className="text-green-500" /> P2P Energy Trading</h1>
        <p className="text-gray-500 mt-2 text-sm sm:text-base">Buy excess solar energy directly from prosumers. No middlemen, instant settlement via smart contracts.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4">Available Energy Listings</h2>
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle">
              <table className="min-w-[600px] divide-y divide-gray-200 w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Prosumer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount (kWh)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price (USDC)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {listings.map((listing) => (
                    <tr key={listing.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">{listing.prosumer}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 flex items-center gap-2"><Zap className="h-4 w-4 text-yellow-500" /> {listing.amount}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${listing.price}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button className="bg-green-600 text-white px-3 py-1 rounded-lg text-xs font-medium hover:bg-green-700">Buy Now</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-blue-500" /> Sell Your Energy</h2>
          <p className="text-sm text-gray-600 mb-4">List your excess solar generation on the P2P market and earn stablecoins.</p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Amount (kWh)</label>
              <input type="number" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2" placeholder="e.g. 50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Price per kWh (USDC)</label>
              <input type="number" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm border p-2" placeholder="e.g. 0.15" />
            </div>
            <button className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 transition">
              Create Listing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
