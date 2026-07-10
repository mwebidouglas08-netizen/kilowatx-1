import Link from 'next/link';
import { Users, Leaf, Building2, Coins, Vote, BarChart3 } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col items-center">
      <section className="w-full bg-gradient-to-br from-blue-600 to-indigo-800 text-white py-20 px-4 text-center">
        <h1 className="text-5xl font-bold mb-4">Powering the Future, One Block at a Time</h1>
        <p className="text-xl text-blue-100 max-w-2xl mx-auto mb-8">
          KilowattX democratizes access to electricity through IoT smart metering, decentralized finance, and peer-to-peer energy infrastructure.
        </p>
        <Link href="/dashboard" className="bg-white text-blue-600 px-8 py-3 rounded-lg font-bold hover:bg-gray-100 transition">
          Open Dashboard
        </Link>
      </section>

      <section className="max-w-7xl mx-auto py-16 px-4">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">Core Ecosystem Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Link href="/dashboard" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <BarChart3 className="h-10 w-10 text-blue-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Personal Energy Dashboard</h3>
            <p className="text-gray-600">Real-time, blockchain-verified consumption history, live usage, and tamper-proof audit trails.</p>
          </Link>
          <Link href="/trading" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <Users className="h-10 w-10 text-green-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">P2P Energy Trading</h3>
            <p className="text-gray-600">Prosumers sell excess solar power directly to neighbors, eliminating the middleman.</p>
          </Link>
          <Link href="/nfts" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <Coins className="h-10 w-10 text-yellow-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Fractional Solar Ownership</h3>
            <p className="text-gray-600">Tokenized solar infrastructure via Energy NFTs. Own a share, earn passive income.</p>
          </Link>
          <Link href="/dao" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <Vote className="h-10 w-10 text-purple-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Community Energy DAOs</h3>
            <p className="text-gray-600">Pool resources, collectively own infrastructure, and govern usage via decentralized voting.</p>
          </Link>
          <Link href="/utility" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <Building2 className="h-10 w-10 text-red-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Utility Integration</h3>
            <p className="text-gray-600">Purchase electricity from providers like Kenya Power using stablecoins (USDC, cKES).</p>
          </Link>
          <Link href="/dashboard" className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition block">
            <Leaf className="h-10 w-10 text-emerald-500 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Metering & Carbon Credits</h3>
            <p className="text-gray-600">IoT meters record data on-chain. Generate verifiable carbon credits for clean energy.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
