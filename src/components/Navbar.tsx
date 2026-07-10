import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Navbar() {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <Zap className="h-8 w-8 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              <Link href="/dashboard" className="text-gray-900 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600">Dashboard</Link>
              <Link href="/trading" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600">P2P Trading</Link>
              <Link href="/nfts" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600">Solar NFTs</Link>
              <Link href="/dao" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600">Energy DAO</Link>
              <Link href="/utility" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600">Utility Integration</Link>
            </div>
          </div>
          <div className="flex items-center">
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
              Connect Wallet
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
