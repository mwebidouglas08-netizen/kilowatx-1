import { Coins, TrendingUp } from 'lucide-react';

export default function NFTsPage() {
  const solarFarms = [
    { id: 1, name: 'Garissa Solar Farm', capacity: '50 kW', apy: '8.5%', funded: 75, price: 50, img: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=800' },
    { id: 2, name: 'Mombasa Rooftop Initiative', capacity: '20 kW', apy: '7.2%', funded: 40, price: 20, img: 'https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&q=80&w=800' },
    { id: 3, name: 'Kisumu Micro-Grid', capacity: '100 kW', apy: '9.1%', funded: 90, price: 100, img: 'https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&q=80&w=800' },
  ];

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <header className="mb-6 sm:mb-8 animate-fade-in-up">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2"><Coins className="text-yellow-500" /> Fractional Solar Ownership</h1>
        <p className="text-gray-500 mt-2 text-sm sm:text-base">Tokenized solar infrastructure via Energy NFTs. Own a share of a solar farm and earn passive income.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {solarFarms.map((farm) => (
          <div key={farm.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-2xl hover:shadow-yellow-500/10 transition-all duration-500 hover:-translate-y-2">
            <div className="h-48 relative overflow-hidden">
              <img src={farm.img} alt={farm.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                 <p className="text-xs font-medium bg-white/20 backdrop-blur-md px-2 py-1 rounded-full w-fit">{farm.capacity}</p>
              </div>
            </div>
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900">{farm.name}</h3>
              
              <div className="flex justify-between items-center mt-4">
                <div>
                  <p className="text-xs text-gray-500">Est. APY</p>
                  <p className="text-lg font-bold text-green-600 flex items-center gap-1"><TrendingUp className="h-4 w-4" /> {farm.apy}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Fraction Price</p>
                  <p className="text-lg font-bold text-gray-900">${farm.price}</p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Funded</span>
                  <span>{farm.funded}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div className="bg-gradient-to-r from-yellow-400 to-orange-500 h-2 rounded-full transition-all duration-1000" style={{ width: `${farm.funded}%` }}></div>
                </div>
              </div>

              <button className="w-full mt-6 bg-slate-900 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
                Invest Now
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
