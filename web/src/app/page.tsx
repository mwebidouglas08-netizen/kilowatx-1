// web/src/app/page.tsx
import Link from 'next/link';
import { Users, Leaf, Building2, Coins, Vote, BarChart3, ArrowRight, Zap, Shield, Globe, Phone } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      {/* Hero Section */}
      <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&q=80&w=2072" 
            alt="Solar Energy" 
            className="w-full h-full object-cover opacity-30"
          />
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
            KilowattX combines IoT smart metering, blockchain transparency, and decentralized finance to democratize access to electricity. Transparent, tamper-proof, and built for everyone.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up-delay-2">
            <Link href="/dashboard" className="group bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all duration-300 shadow-2xl shadow-blue-500/20 flex items-center justify-center gap-2">
              Open Dashboard
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/trading" className="bg-white/10 backdrop-blur-md border border-white/20 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2">
              Explore P2P Market
            </Link>
          </div>
        </div>
      </section>

      {/* Trust Badges / Stats */}
      <section className="w-full bg-white border-b border-gray-100 py-8 -mt-10 relative z-20 max-w-6xl mx-auto rounded-2xl shadow-xl shadow-gray-200/50 px-8 hidden sm:block">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-3xl font-bold text-slate-900">600M+</p>
            <p className="text-sm text-gray-500 mt-1">Africans needing power</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900">$40B</p>
            <p className="text-sm text-gray-500 mt-1">Market Opportunity</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900">100%</p>
            <p className="text-sm text-gray-500 mt-1">On-Chain Transparency</p>
          </div>
          <div>
            <p className="text-3xl font-bold text-slate-900">0</p>
            <p className="text-sm text-gray-500 mt-1">Middlemen</p>
          </div>
        </div>
      </section>

      {/* NEW: Energy for Marginalized Communities */}
      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full bg-gradient-to-br from-emerald-50 to-blue-50 rounded-3xl my-12">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 flex items-center justify-center gap-2">
            <Phone className="text-emerald-600" /> Energy for Marginalized Communities
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">
            No smartphone? No problem. Access KilowattX via basic feature phones using USSD.
          </p>
        </div>
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl shadow-lg border border-emerald-100">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
              <Phone className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">How to Use KilowattX on Any Phone</h3>
          </div>
          <ol className="space-y-4 text-left">
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xs font-bold">1</span>
              <span>Dial <code className="bg-gray-100 px-2 py-1 rounded font-mono">*384*99#</code> on your phone.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xs font-bold">2</span>
              <span>Select "Check Balance" or "Buy Energy".</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</span>
              <span>Pay via M-Pesa. Your meter is topped up instantly.</span>
            </li>
          </ol>
          <p className="text-sm text-gray-500 mt-6 text-center">
            Available across Kenya, Tanzania, Uganda & Nigeria.
          </p>
        </div>
      </section>

      {/* Core Ecosystem Features (unchanged from previous version) */}
      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">The Complete Energy Ecosystem</h2>
          <p className="text-gray-600 max-w-2xl mx-auto text-lg">Everything you need to generate, trade, and manage clean energy in a decentralized world.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1: Dashboard */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-blue-100 text-blue-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <BarChart3 className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Personal Energy Dashboard</h3>
              <p className="text-gray-600 leading-relaxed">Real-time, blockchain-verified consumption history, live usage tracking, and a tamper-proof audit trail.</p>
              <Link href="/dashboard" className="mt-6 inline-flex items-center text-blue-600 font-medium group-hover:gap-3 gap-1 transition-all">
                View Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Feature 2: P2P Trading */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-green-100 text-green-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <Users className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">P2P Energy Trading</h3>
              <p className="text-gray-600 leading-relaxed">Prosumers sell excess solar power directly to neighbors, eliminating the middleman entirely.</p>
              <Link href="/trading" className="mt-6 inline-flex items-center text-green-600 font-medium group-hover:gap-3 gap-1 transition-all">
                Trade Energy <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Feature 3: NFTs */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-yellow-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-yellow-100 text-yellow-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <Coins className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Fractional Solar Ownership</h3>
              <p className="text-gray-600 leading-relaxed">Tokenized solar infrastructure via Energy NFTs. Own a share of a solar farm and earn passive income.</p>
              <Link href="/nfts" className="mt-6 inline-flex items-center text-yellow-600 font-medium group-hover:gap-3 gap-1 transition-all">
                Invest Now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Feature 4: DAO */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-purple-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-purple-100 text-purple-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <Vote className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Community Energy DAOs</h3>
              <p className="text-gray-600 leading-relaxed">Pool resources, collectively own infrastructure, and govern usage via decentralized voting.</p>
              <Link href="/dao" className="mt-6 inline-flex items-center text-purple-600 font-medium group-hover:gap-3 gap-1 transition-all">
                Join DAO <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Feature 5: Utility */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-red-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-red-100 text-red-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <Building2 className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Utility Integration</h3>
              <p className="text-gray-600 leading-relaxed">Purchase electricity from providers like Kenya Power using stablecoins (USDC, cKES).</p>
              <Link href="/utility" className="mt-6 inline-flex items-center text-red-600 font-medium group-hover:gap-3 gap-1 transition-all">
                Link Meter <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Feature 6: Carbon */}
          <div className="group relative bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>
            <div className="relative z-10">
              <div className="bg-emerald-100 text-emerald-600 p-3 rounded-xl w-fit mb-6 group-hover:scale-110 transition-transform duration-300">
                <Leaf className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Smart Metering & Carbon</h3>
              <p className="text-gray-600 leading-relaxed">IoT meters record data on-chain. Generate verifiable carbon credits for clean energy.</p>
              <Link href="/dashboard" className="mt-6 inline-flex items-center text-emerald-600 font-medium group-hover:gap-3 gap-1 transition-all">
                Track Impact <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Feature Showcase (Image + Text) */}
      <section className="w-full bg-slate-900 text-white py-20 sm:py-28 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold mb-6">Trustless Energy, <br />Powered by Blockchain</h2>
            <p className="text-slate-400 text-lg mb-8 leading-relaxed">
              Every feature of KilowattX is anchored in blockchain not for the hype — but because energy demands trust. Trust that your meter is accurate. Trust that your payment went through. Trust that the energy you bought is real.
            </p>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="bg-blue-500/20 p-3 rounded-lg"><Shield className="h-6 w-6 text-blue-400" /></div>
                <div>
                  <h4 className="font-bold text-lg">Tamper-Proof Audit Trail</h4>
                  <p className="text-slate-400">No falsified readings. No inflated bills. Just transparent, immutable energy data.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="bg-emerald-500/20 p-3 rounded-lg"><Globe className="h-6 w-6 text-emerald-400" /></div>
                <div>
                  <h4 className="font-bold text-lg">Borderless Stablecoin Payments</h4>
                  <p className="text-slate-400">Pay for energy using USDC or cKES. Fast, accessible from any mobile device.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full"></div>
            <img 
              src="https://images.unsplash.com/photo-1559302504-64aae6ca6b6d?auto=format&fit=crop&q=80&w=2072" 
              alt="Smart Grid" 
              className="relative rounded-2xl shadow-2xl border border-white/10 transform hover:scale-[1.02] transition-transform duration-500"
            />
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="max-w-4xl mx-auto py-20 px-4 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">Ready to democratize energy?</h2>
        <p className="text-gray-600 text-lg mb-8">Join the movement. Track, trust, and trade energy fairly.</p>
        <Link href="/dashboard" className="inline-flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-xl">
          Get Started Now <ArrowRight className="h-5 w-5" />
        </Link>
      </section>
    </div>
  );
}
