'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap, Menu, X, Wallet, ChevronDown, User, Home, Sun, Wrench, Leaf, Package, Shield, Globe, TrendingUp, BarChart3, Coins, Vote } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAccount, useDisconnect, useConnect } from 'wagmi';

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connectors, connect, isPending } = useConnect();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  const fmt = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowConnect(false);
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setShowMore(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => { setIsOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const mainLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: Home },
    { href: '/solar', label: 'Solar Hub', icon: Sun },
    { href: '/care/enhanced', label: 'Care', icon: Wrench },
    { href: '/bulkbuy', label: 'Bulk Buy', icon: Package },
    { href: '/carbon', label: 'Carbon Vault', icon: Leaf },
    { href: '/utility', label: 'Utility', icon: Globe },
    { href: '/invest', label: 'Invest', icon: TrendingUp },
  ];

  const moreLinks = [
    { href: '/nfts', label: 'Solar NFTs', icon: Coins },
    { href: '/dao', label: 'Energy DAO', icon: Vote },
    { href: '/meter', label: 'My Meter', icon: BarChart3 },
    { href: '/about', label: 'About', icon: Shield },
    { href: '/faq', label: 'FAQ', icon: Shield },
    { href: '/contact', label: 'Contact', icon: Shield },
  ];

  return (
    <>
      <nav className={`bg-white sticky top-0 z-50 transition-shadow duration-300 ${scrolled ? 'shadow-sm' : 'border-b border-gray-100'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <div className="bg-blue-600 p-1.5 rounded-lg"><Zap className="h-5 w-5 text-white" /></div>
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {mainLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive(link.href)
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <link.icon className="h-4 w-4" />
                  {link.label}
                </Link>
              ))}
              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  onClick={() => setShowMore(!showMore)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  More <ChevronDown className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`} />
                </button>
                {showMore && (
                  <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-[60]">
                    {moreLinks.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={`flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${
                          isActive(link.href) ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <link.icon className="h-4 w-4" />
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-3">
              <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700 hover:text-blue-600 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors">
                <User className="h-4 w-4" /> Login
              </Link>
              <div className="relative" ref={dropdownRef}>
                {isConnected ? (
                  <div className="flex items-center gap-2 bg-gray-100 px-3 py-2 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-sm font-medium text-gray-700">{fmt(address!)}</span>
                    <button type="button" onClick={() => disconnect()} className="text-xs text-red-500 hover:text-red-700 font-medium ml-1">Disconnect</button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConnect(!showConnect)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <Wallet className="h-4 w-4" /> Connect
                    <ChevronDown className={`h-4 w-4 transition-transform ${showConnect ? 'rotate-180' : ''}`} />
                  </button>
                )}
                {showConnect && !isConnected && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 p-2 z-[60]">
                    <p className="text-xs font-semibold text-gray-400 uppercase px-3 py-1.5">Select Wallet</p>
                    {connectors.map((c) => (
                      <button key={c.uid} type="button" onClick={(e) => { e.preventDefault(); connect({ connector: c }); setShowConnect(false); }} disabled={isPending} className="w-full flex items-center justify-between px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors disabled:opacity-50">
                        <span className="font-medium">{c.name}</span>
                        {isPending && <span className="text-xs text-blue-500">Connecting...</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button type="button" onClick={() => setIsOpen(!isOpen)} className="lg:hidden p-2 text-gray-600 hover:text-gray-900">
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      {isOpen && (
        <div className="fixed inset-0 z-[55] bg-white lg:hidden overflow-y-auto">
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-100">
            <Link href="/" className="flex items-center gap-2" onClick={() => setIsOpen(false)}>
              <div className="bg-blue-600 p-1.5 rounded-lg"><Zap className="h-5 w-5 text-white" /></div>
              <span className="text-xl font-bold text-gray-900">KilowattX</span>
            </Link>
            <button type="button" onClick={() => setIsOpen(false)} className="p-2 text-gray-600">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="p-4 space-y-1">
            <Link href="/login" onClick={() => setIsOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-50 text-blue-600 font-semibold text-base">
              <User className="h-5 w-5" /> Login / Sign Up
            </Link>
            <div className="border-t border-gray-100 my-3" />
            {mainLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  isActive(link.href) ? 'bg-blue-50 text-blue-600' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <link.icon className="h-5 w-5" />
                {link.label}
              </Link>
            ))}
            <div className="border-t border-gray-100 my-3" />
            {moreLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-colors ${
                  isActive(link.href) ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <link.icon className="h-5 w-5" />
                {link.label}
              </Link>
            ))}
            <div className="border-t border-gray-100 my-3" />
            <div className="pt-2 px-4">
              {isConnected ? (
                <div className="flex items-center gap-2 bg-gray-100 px-4 py-3 rounded-xl">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-sm font-medium text-gray-700">{fmt(address!)}</span>
                  <button type="button" onClick={() => { disconnect(); setIsOpen(false); }} className="text-xs text-red-500 font-semibold ml-auto">Disconnect</button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    connectors.forEach((c) => { connect({ connector: c }); });
                    setIsOpen(false);
                  }}
                  disabled={isPending}
                  className="w-full bg-blue-600 text-white px-4 py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2"
                >
                  <Wallet className="h-5 w-5" /> {isPending ? 'Connecting...' : 'Connect Wallet'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
