'use client';
import Link from 'next/link';
import { Zap, Menu, X, Wallet, XCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAccount, useDisconnect, useConnect } from 'wagmi';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connect, connectors, isPending } = useConnect();

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const navLinks = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/trading', label: 'P2P Trading' },
    { href: '/nfts', label: 'Solar NFTs' },
    { href: '/dao', label: 'Energy DAO' },
    { href: '/utility', label: 'Utility' },
  ];

  return (
    <>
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
              <div className="hidden md:ml-10 md:flex md:space-x-8">
                {navLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
            
            <div className="hidden md:flex items-center">
              {isConnected ? (
                <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-lg">
                  <Wallet className="h-4 w-4 text-slate-700" />
                  <span className="text-sm font-medium text-slate-700">{formatAddress(address!)}</span>
                  <button onClick={() => disconnect()} className="text-xs text-red-500 hover:underline ml-2">Disconnect</button>
                </div>
              ) : (
                <button 
                  onClick={() => setShowConnect(true)}
                  className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10"
                >
                  Connect Wallet
                </button>
              )}
            </div>
            
            <div className="flex items-center md:hidden gap-2">
              {isConnected ? (
                <button onClick={() => disconnect()} className="text-xs text-red-500 bg-gray-100 px-3 py-1 rounded-lg">{formatAddress(address!)}</button>
              ) : (
                <button onClick={() => setShowConnect(true)} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-medium">Connect</button>
              )}
              <button onClick={() => setIsOpen(!isOpen)} className="text-gray-500 hover:text-gray-700 focus:outline-none p-2">
                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>
        
        {isOpen && (
          <div className="md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200/50">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Real Wallet Connection Modal */}
      {showConnect && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-fade-in-up">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-sm w-full relative">
            <button onClick={() => setShowConnect(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <XCircle className="h-6 w-6" />
            </button>
            <h3 className="text-xl font-bold text-gray-900 mb-4">Connect your wallet</h3>
            <p className="text-sm text-gray-500 mb-6">Choose your preferred wallet provider to connect to KilowattX.</p>
            <div className="space-y-3">
              {connectors.map((connector) => (
                <button
                  key={connector.uid}
                  onClick={() => connect({ connector })}
                  disabled={isPending}
                  className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 hover:border-blue-300 transition-all"
                >
                  <span className="font-medium text-gray-900">{connector.name}</span>
                  {isPending ? <Loader2 className="h-5 w-5 animate-spin text-blue-500" /> : <Wallet className="h-5 w-5 text-gray-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
