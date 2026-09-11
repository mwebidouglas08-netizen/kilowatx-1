'use client';
import Link from 'next/link';
import { Zap, Menu, X, Wallet, ChevronDown, Wrench, Home, User, Phone, Info, HelpCircle, FileText, Shield, TrendingUp } from 'lucide-react';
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

  const navLinks = [
    { href: '/dashboard', label: 'My Home', icon: Home },
    { href: '/discover', label: 'Find Technicians' },
    { href: '/solar', label: 'Solar Hub' },
    { href: '/care/enhanced', label: 'Care', icon: Wrench, highlight: true },
    { href: '/meter', label: 'My Meter' },
    { href: '/bulkbuy', label: 'Bulk Buy' },
    { href: '/carbon', label: 'Carbon Vault' },
    { href: '/utility', label: 'Utility' },
    { href: '/invest', label: 'Invest' },
  ];

  const secondaryLinks = [
    { href: '/about', label: 'About', icon: Info },
    { href: '/faq', label: 'FAQ', icon: HelpCircle },
    { href: '/contact', label: 'Contact', icon: Phone },
  ];

  return (
    <nav className="bg-white/80 backdrop-blur-lg border-b border-gray-200/50 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-blue-600 p-1.5 rounded-lg"><Zap className="h-5 w-5 text-white" /></div>
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>
            <div className="hidden md:ml-8 md:flex md:items-center md:gap-1">
              {navLinks.map((link) => {
                const Icon = (link as any).icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      (link as any).highlight
                        ? 'bg-yellow-500 text-slate-900 hover:bg-yellow-400 font-bold shadow-sm'
                        : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5" />}
                    {link.label}
                  </Link>
                );
              })}
              <Link href="/nfts" className="text-gray-500 inline-flex items-center px-2.5 py-2 text-sm font-medium hover:text-blue-600">NFTs</Link>
              <Link href="/dao" className="text-gray-500 inline-flex items-center px-2.5 py-2 text-sm font-medium hover:text-blue-600">DAO</Link>
              <span className="w-px h-5 bg-gray-200 mx-1"></span>
              {secondaryLinks.map((link) => (
                <Link key={link.href} href={link.href} className="text-gray-500 inline-flex items-center gap-1 px-2.5 py-2 text-sm font-medium hover:text-blue-600">
                  <link.icon className="h-3.5 w-3.5" />{link.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <Link href="/login" className="hidden lg:inline-flex items-center gap-1.5 bg-white border border-slate-900 text-slate-900 px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-50">
              <User className="h-3.5 w-3.5" /> Login
            </Link>
            <Link href="/care/technician/signup" className="hidden xl:inline-flex items-center gap-1.5 bg-white border border-slate-900 text-slate-900 px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-50">
              <Wrench className="h-3.5 w-3.5" /> Become a Technician
            </Link>
            <ConnectButton />
          </div>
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
            <Link href="/login" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-blue-600 block px-3 py-2 rounded-md text-base font-bold hover:bg-blue-50"><User className="h-4 w-4" /> Login / Sign Up</Link>
            <Link href="/dashboard" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-900 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50"><Home className="h-4 w-4" /> My Home / Dashboard</Link>
            <Link href="/discover" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-900 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50"><svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg> Find Technicians</Link>
            <Link href="/care/technician" onClick={() => setIsOpen(false)} className="flex items-center gap-2 bg-yellow-500 text-slate-900 block px-3 py-2 rounded-md text-base font-bold hover:bg-yellow-400"><Wrench className="h-4 w-4" /> Technician Portal</Link>
            <Link href="/care/technician/signup" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-blue-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-blue-50"><User className="h-4 w-4" /> Become a Technician</Link>
            <div className="border-t my-2" />
            <Link href="/solar" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Solar Hub</Link>
            <Link href="/care" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">KilowattX Care</Link>
            <Link href="/bulkbuy" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Bulk Buy</Link>
            <Link href="/carbon" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Carbon Vault</Link>
            <Link href="/nfts" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Solar NFTs</Link>
            <Link href="/dao" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Energy DAO</Link>
            <Link href="/utility" onClick={() => setIsOpen(false)} className="text-gray-500 block px-3 py-2 rounded-md text-base font-medium hover:bg-gray-50">Utility</Link>
            <Link href="/invest" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-emerald-600 block px-3 py-2 rounded-md text-base font-bold hover:bg-emerald-50"><TrendingUp className="h-4 w-4" /> Invest</Link>
            <div className="border-t my-2" />
            <Link href="/about" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-50"><Info className="h-4 w-4" /> About</Link>
            <Link href="/faq" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-50"><HelpCircle className="h-4 w-4" /> FAQ</Link>
            <Link href="/contact" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-50"><Phone className="h-4 w-4" /> Contact Us</Link>
            <Link href="/privacy" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-50"><Shield className="h-4 w-4" /> Privacy Policy</Link>
            <Link href="/terms" onClick={() => setIsOpen(false)} className="flex items-center gap-2 text-gray-600 block px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-50"><FileText className="h-4 w-4" /> Terms & Conditions</Link>
            <div className="pt-2"><ConnectButton /></div>
          </div>
        </div>
      )}
    </nav>
  );
}
