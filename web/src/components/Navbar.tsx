'use client';
import Link from 'next/link';
import { Zap, Menu, X } from 'lucide-react';
import { useState } from 'react';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-white/80 backdrop-blur-lg border-b border-gray-200/50 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>
            {/* Desktop Menu */}
            <div className="hidden md:ml-10 md:flex md:space-x-8">
              <Link href="/dashboard" className="text-gray-900 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Dashboard</Link>
              <Link href="/trading" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">P2P Trading</Link>
              <Link href="/nfts" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Solar NFTs</Link>
              <Link href="/dao" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Energy DAO</Link>
              <Link href="/utility" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Utility</Link>
            </div>
          </div>
          
          {/* Desktop Connect Button */}
          <div className="hidden md:flex items-center">
            <button className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10">
              Connect Wallet
            </button>
          </div>
          
          {/* Mobile Hamburger Button */}
          <div className="flex items-center md:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-500 hover:text-gray-700 focus:outline-none p-2">
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Dropdown Menu */}
      {isOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200/50">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link href="/dashboard" onClick={() => setIsOpen(false)} className="text-gray-900 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Dashboard</Link>
            <Link href="/trading" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">P2P Trading</Link>
            <Link href="/nfts" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Solar NFTs</Link>
            <Link href="/dao" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Energy DAO</Link>
            <Link href="/utility" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Utility</Link>
            <button className="w-full mt-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all">
              Connect Wallet
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
