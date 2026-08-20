import Link from 'next/link';
import { Users, Leaf, Building2, Coins, Vote, BarChart3, ArrowRight, Zap, Shield, Globe, Sun } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      {/* Hero Section */}
      <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
        <div className="absolute inset-0 z-0">
          <img src="https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=2072" alt="Solar Energy" className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent"></div>
        </div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }}></div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 text-center text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-full text-sm font-medium mb-8 animate-fade-in-up">
            <Zap className="h-4 w-4 text-yellow-400" />
            <span>Decentralizing Energy Across Africa</span>
          </div>
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold mb-6 leading-tight animate-fade-in-up-delay-1">
            Powering the Future, <br />
            <span className="bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">One Block at a Time</span>
          </h1>
          <p className="text-lg sm:text-xl text-slate-300 max-w-3xl mx-auto mb-10 animate-fade-in-up-delay-2">
            KilowattX combines IoT smart metering, blockchain transparency, and verified solar partnerships to democratize access to electricity. Transparent, tamper-proof, and built for everyone.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up-delay-2">
            <Link href="/dashboard" className="group bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all duration-300 shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-2">
              Open Dashboard <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/solar" className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2">
              <Sun className="h-5 w-5" /> Solar Solutions Hub
            </Link>
          </div>
        </div>
      </section>

      {/* Core Ecosystem Features */}
      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">The Complete Energy Ecosystem</h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">Everything you need to generate, finance, and manage clean energy in a decentralized world.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1: Dashboard */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-blue-100 text-blue-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><BarChart3 className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Personal Energy Dashboard</h3>
              <p className="text-gray-600 leading-relaxed">Real-time, blockchain-verified consumption history, live usage tracking, and a tamper-proof audit trail.</p>
              <Link href="/dashboard" className="mt-6 inline-flex items-center text-blue-600 font-medium group-hover:gap-3 gap-1 transition-all">View Dashboard <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>

          {/* Feature 2: Solar Hub (REPLACED P2P) */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-yellow-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-yellow-100 text-yellow-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><Sun className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Solar Solutions Hub</h3>
              <p className="text-gray-600 leading-relaxed">Calculate your exact system needs and instantly connect with verified, top-rated solar installation companies for formal quotes.</p>
              <Link href="/solar" className="mt-6 inline-flex items-center text-yellow-600 font-medium group-hover:gap-3 gap-1 transition-all">Find Partners <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>

          {/* Feature 3: NFTs */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-green-100 text-green-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><Coins className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Fractional Solar Ownership</h3>
              <p className="text-gray-600 leading-relaxed">Tokenized solar infrastructure via Energy NFTs. Own a share of a solar farm and earn passive income.</p>
              <Link href="/nfts" className="mt-6 inline-flex items-center text-green-600 font-medium group-hover:gap-3 gap-1 transition-all">Invest Now <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>

          {/* Feature 4: DAO */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-purple-100 text-purple-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><Vote className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Community Energy DAOs</h3>
              <p className="text-gray-600 leading-relaxed">Pool resources, collectively own infrastructure, and govern usage via decentralized voting.</p>
              <Link href="/dao" className="mt-6 inline-flex items-center text-purple-600 font-medium group-hover:gap-3 gap-1 transition-all">Join DAO <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>

          {/* Feature 5: Utility */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-red-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-red-100 text-red-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><Building2 className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Utility Integration</h3>
              <p className="text-gray-600 leading-relaxed">Purchase electricity from providers like Kenya Power using stablecoins (USDC, cKES).</p>
              <Link href="/utility" className="mt-6 inline-flex items-center text-red-600 font-medium group-hover:gap-3 gap-1 transition-all">Link Meter <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>

          {/* Feature 6: Carbon */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300"><Leaf className="h-8 w-8" /></div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Smart Metering & Carbon</h3>
              <p className="text-gray-600 leading-relaxed">IoT meters record data on-chain. Generate verifiable carbon credits for clean energy.</p>
              <Link href="/dashboard" className="mt-6 inline-flex items-center text-emerald-600 font-medium group-hover:gap-3 gap-1 transition-all">Track Impact <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
