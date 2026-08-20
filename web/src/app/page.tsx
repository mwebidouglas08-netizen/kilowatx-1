import Link from 'next/link';
import { Users, Leaf, Building2, Coins, Vote, BarChart3, ArrowRight, Zap, Sun, Share2 } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=2072" alt="Solar" className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent"></div>
        </div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl animate-float"></div>
        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-sm font-medium mb-8 animate-fade-in-up">
            <Zap className="h-4 w-4 text-yellow-400" /> <span>Decentralizing Energy Across Africa</span>
          </div>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight animate-fade-in-up-delay-1">
            Powering the Future, <br /><span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">One Block at a Time</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10 animate-fade-in-up-delay-2">
            KilowattX combines IoT smart metering, blockchain transparency, and a collaborative solar partner network to democratize access to electricity.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up-delay-2">
            <Link href="/dashboard" className="group bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all duration-300 shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-2">
              Open Dashboard <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/solar" className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2">
              <Sun className="h-5 w-5" /> Solar Collaboration Hub
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">The Complete Energy Ecosystem</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { icon: BarChart3, color: 'blue', title: 'Personal Energy Dashboard', desc: 'Real-time, blockchain-verified consumption history and audit trails.', link: '/dashboard' },
            { icon: Sun, color: 'yellow', title: 'Solar Collaboration Hub', desc: 'Connect with verified installers, co-invest in projects, and share leads.', link: '/solar' },
            { icon: Coins, color: 'green', title: 'Fractional Solar Ownership', desc: 'Tokenized solar infrastructure via Energy NFTs for passive income.', link: '/nfts' },
            { icon: Vote, color: 'purple', title: 'Community Energy DAOs', desc: 'Pool resources and govern local micro-grids via decentralized voting.', link: '/dao' },
            { icon: Building2, color: 'red', title: 'Utility Integration', desc: 'Purchase electricity from providers like Kenya Power using stablecoins.', link: '/utility' },
            { icon: Leaf, color: 'emerald', title: 'Smart Metering & Carbon', desc: 'Generate verifiable carbon credits for clean energy consumption.', link: '/dashboard' },
          ].map((item, idx) => (
            <div key={idx} className={`group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-${item.color}-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden`}>
              <div className={`absolute top-0 right-0 w-32 h-32 bg-${item.color}-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500`}></div>
              <div className="relative z-10">
                <div className={`bg-${item.color}-100 text-${item.color}-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <item.icon className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-gray-600 leading-relaxed">{item.desc}</p>
                <Link href={item.link} className={`mt-6 inline-flex items-center text-${item.color}-600 font-medium group-hover:gap-3 gap-1 transition-all`}>
                  Explore <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
