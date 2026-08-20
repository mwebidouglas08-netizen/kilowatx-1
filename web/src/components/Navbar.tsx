'use client';
import Link from 'next/link';
import { Zap, Menu, X, Wallet, ChevronDown } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAccount, useDisconnect, useConnect } from 'wagmi';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showConnectDropdown, setShowConnectDropdown] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connectors, connect, isPending } = useConnect();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const formatAddress = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowConnectDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleConnect = (e: React.MouseEvent, connector: any) => {
    e.preventDefault();
    e.stopPropagation();
    connect({ connector });
    setShowConnectDropdown(false);
  };

  const ConnectButton = () => (
    <div className="relative" ref={dropdownRef}>
      {isConnected ? (
        <div className="flex items-center gap-2 bg-slate-100 px-4 py-2 rounded-lg border border-gray-200">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-slate-700">{formatAddress(address!)}</span>
          <button type="button" onClick={() => disconnect()} className="text-xs text-red-500 hover:underline ml-2 font-semibold">Disconnect</button>
        </div>
      ) : (
        <>
          <button type="button" onClick={(e) => { e.preventDefault(); setShowConnectDropdown(!showConnectDropdown); }} className="bg-slate-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/10 flex items-center gap-2">
            <Wallet className="h-4 w-4" /> Connect Wallet
            <ChevronDown className={`h-4 w-4 transition-transform ${showConnectDropdown ? 'rotate-180' : ''}`} />
          </button>
          {showConnectDropdown && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-2xl border border-gray-100 p-2 z-[9999] animate-fade-in-up">
              <p className="text-xs font-semibold text-gray-500 uppercase px-3 py-2">Select Wallet</p>
              {connectors.map((connector) => (
                <button key={connector.uid} type="button" onClick={(e) => handleConnect(e, connector)} disabled={isPending} className="w-full flex items-center justify-between px-3 py-3 text-sm text-gray-900 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50">
                  <span className="font-medium capitalize">{connector.name}</span>
                  {isPending && <span className="text-xs text-blue-500">Connecting...</span>}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <nav className="bg-white/80 backdrop-blur-lg border-b border-gray-200/50 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg"><Zap className="h-5 w-5 text-white" /></div>
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>
            <div className="hidden md:ml-10 md:flex md:space-x-6 lg:space-x-8">
              <Link href="/dashboard" className="text-gray-900 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Dashboard</Link>
              <Link href="/solar" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Solar Hub</Link>
              <Link href="/care" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">KilowattX Care</Link>
              <Link href="/bulkbuy" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Bulk Buy</Link>
              <Link href="/carbon" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Carbon Vault</Link>
              <Link href="/nfts" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Solar NFTs</Link>
              <Link href="/dao" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Energy DAO</Link>
              <Link href="/utility" className="text-gray-500 inline-flex items-center px-1 pt-1 text-sm font-medium hover:text-blue-600 transition-colors">Utility</Link>
            </div>
          </div>
          <div className="hidden md:flex items-center"><ConnectButton /></div>
          <div className="flex items-center md:hidden">
            <button type="button" onClick={() => setIsOpen(!isOpen)} className="text-gray-500 hover:text-gray-700 focus:outline-none p-2">
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>
      {isOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-lg border-t border-gray-200/50 z-[9998]">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link href="/dashboard" onClick={() => setIsOpen(false)} className="text-gray-900 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Dashboard</Link>
            <Link href="/solar" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Solar Hub</Link>
            <Link href="/care" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">KilowattX Care</Link>
            <Link href="/bulkbuy" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Bulk Buy</Link>
            <Link href="/carbon" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Carbon Vault</Link>
            <Link href="/nfts" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Solar NFTs</Link>
            <Link href="/dao" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Energy DAO</Link>
            <Link href="/utility" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Utility</Link>
            <div className="pt-2"><ConnectButton /></div>
          </div>
        </div>
      )}
    </nav>
  );
}
