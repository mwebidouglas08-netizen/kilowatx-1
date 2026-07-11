import { Coins, Sun, TrendingUp } from 'lucide-react';

export default function NFTsPage() {
  const solarFarms = [
    { id: 1, name: 'Garissa Solar Farm', capacity: '50 kW', apy: '8.5%', funded: 75, price: 50 },
    { id: 2, name: 'Mombasa Rooftop Initiative', capacity: '20 kW', apy: '7.2%', funded: 40, price: 20 },
    { id: 3, name: 'Kisumu Micro-Grid', capacity: '100 kW', apy: '9.1%', funded: 90, price: 100 },
  ];

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <header className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2"><Coins className="text-yellow-500" /> Fractional Solar Ownership</h1>
        <p className="text-gray-500 mt-2 text-sm sm:text-base">Tokenized solar infrastructure via Energy NFTs. Own a share of a solar farm and earn passive income from the energy it generates.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {solarFarms.map((farm) => (
          <div key={farm.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition">
            <div className="h-32 sm:h-40 bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
              <Sun className="h-16 w-16 sm:h-20 sm:w-20 text-white/80" />
            </div>
            <div className="p-4 sm:p-6">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900">{farm.name}</h3>
              <p className="text-gray-500 text-sm mt-1">Capacity: {farm.capacity}</p>
              
              <div className="flex justify-between items-center mt-4">
                <div>
                  <p className="text-xs text-gray-500">Est. APY</p>
                  <p className="text-base sm:text-lg font-bold text-green-600 flex items-center gap-1"><TrendingUp className="h-4 w-4" /> {farm.apy}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Fraction Price</p>
                  <p className="text-base sm:text-lg font-bold text-gray-900">${farm.price}</p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Funded</span>
                  <span>{farm.funded}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${farm.funded}%` }}></div>
                </div>
              </div>

              <button className="w-full mt-6 bg-yellow-500 text-white py-2 px-4 rounded-lg font-medium hover:bg-yellow-600 transition">
                Invest Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
