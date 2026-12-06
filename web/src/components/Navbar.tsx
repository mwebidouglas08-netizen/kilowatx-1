'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Zap,
  Menu,
  X,
  Wallet,
  ChevronDown,
  User,
  Home,
  Sun,
  Wrench,
  Leaf,
  Package,
  Shield,
  Globe,
  TrendingUp,
  BarChart3,
  Coins,
  Vote,
  ArrowUpRight,
  Building2,
  LayoutGrid,
  HelpCircle,
  Mail,
  Inbox,
  MessageSquare,
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAccount, useDisconnect, useConnect } from 'wagmi';
import { CurrencySelector } from '@/components/ui/CurrencySelector';

const CORE_LINKS = [
  { href: '/dashboard', label: 'Dashboard', desc: 'Live meter usage & savings', icon: Home },
  { href: '/solar', label: 'Solar Hub', desc: 'Browse clean solar systems', icon: Sun },
  { href: '/care/enhanced', label: 'KilowattX Care', desc: 'Verified solar technicians', icon: Wrench },
  { href: '/inbox', label: 'Inbox', desc: 'Technician messages & live calls', icon: Inbox },
  { href: '/meter', label: 'My Meter', desc: 'Smart metering & audit trail', icon: BarChart3 },
];

const MARKETPLACE_LINKS = [
  { href: '/bulkbuy', label: 'Bulk Buy', desc: 'Pool demand for wholesale pricing', icon: Package },
  { href: '/carbon', label: 'Carbon Vault', desc: 'Earn & track carbon credits', icon: Leaf },
  { href: '/utility', label: 'Utility', desc: 'M-Pesa & multi-currency pay', icon: Globe },
  { href: '/nfts', label: 'Solar NFTs', desc: 'Fractional solar ownership', icon: Coins },
  { href: '/dao', label: 'Energy DAO', desc: 'Community governance', icon: Vote },
];

const COMPANY_LINKS = [
  { href: '/invest', label: 'Invest in KilowattX', desc: 'Partner & funding tiers', icon: TrendingUp },
  { href: '/about', label: 'About Us', desc: 'Our mission in East Africa', icon: Shield },
  { href: '/faq', label: 'FAQ', desc: 'Common questions answered', icon: HelpCircle },
  { href: '/contact', label: 'Contact', desc: 'Reach our Nairobi team', icon: Mail },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showConnect, setShowConnect] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connectors, connect, isPending } = useConnect();
  const walletRef = useRef<HTMLDivElement>(null);

  const fmt = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (walletRef.current && !walletRef.current.contains(e.target as Node)) {
        setShowConnect(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowConnect(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <>
      <header
        className={`sticky top-0 z-50 transition-all duration-200 ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-b border-[#e5e7eb] shadow-sm'
            : 'bg-white border-b border-[#eceee9]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-[72px] gap-4">
            {/* Brand */}
            <Link
              href="/"
              className="flex items-center gap-2.5 shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-olive rounded-lg"
            >
              <div className="bg-olive group-hover:bg-olive-deep transition-colors p-2 rounded-xl shadow-sm">
                <Zap className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-heading text-xl font-bold text-ink tracking-tight leading-none">
                  KilowattX
                </span>
                <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.9px] text-olive mt-0.5">
                  Clean Energy Network
                </span>
              </div>
            </Link>

            {/* Right Controls — clean, uncluttered on all laptop & desktop widths */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Quick Dashboard pill on desktop */}
              <Link
                href="/dashboard"
                className={`hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                  isActive('/dashboard')
                    ? 'bg-[#eef2e8] text-olive-deep'
                    : 'text-[#333333] hover:text-olive-deep hover:bg-[#f6f8f3]'
                }`}
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Dashboard</span>
              </Link>

              {/* Login link on desktop */}
              <Link
                href="/login"
                className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold text-[#333333] hover:text-olive-deep hover:bg-[#f6f8f3] transition-colors"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>Login</span>
              </Link>

              {/* Wallet status / Connect button on desktop */}
              <div className="hidden sm:block relative" ref={walletRef}>
                {isConnected ? (
                  <div className="flex items-center gap-2 bg-[#f6f8f3] border border-olive/20 px-3.5 py-2 rounded-full">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-xs font-semibold text-ink">{fmt(address!)}</span>
                    <button
                      type="button"
                      onClick={() => disconnect()}
                      className="text-xs text-red-600 hover:text-red-700 font-semibold ml-1"
                    >
                      Disconnect
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConnect(!showConnect)}
                    aria-label="Connect wallet"
                    aria-expanded={showConnect}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#d9dfd2] bg-white hover:border-olive hover:bg-[#f6f8f3] text-ink text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-olive"
                  >
                    <Wallet className="h-4 w-4 text-olive" aria-hidden="true" />
                    <span>Connect</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#525252] transition-transform ${
                        showConnect ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                )}

                {showConnect && !isConnected && (
                  <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-[#e5e7eb] shadow-xl p-2 z-[60]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#737373] px-3 py-2">
                      Select Wallet
                    </p>
                    {connectors.map((c) => (
                      <button
                        key={c.uid}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          connect({ connector: c });
                          setShowConnect(false);
                        }}
                        disabled={isPending}
                        className="w-full flex items-center justify-between px-3 py-2.5 text-sm text-ink hover:bg-[#f6f8f3] rounded-xl transition-colors disabled:opacity-50"
                      >
                        <span className="font-semibold">{c.name}</span>
                        {isPending && <span className="text-xs text-olive">Connecting...</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Primary Navigation Menu Button — visible on BOTH desktop/laptop AND mobile */}
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="kilowattx-nav-menu"
                className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2 ${
                  menuOpen
                    ? 'bg-ink text-white hover:bg-[#2a2a2a]'
                    : 'bg-olive text-white hover:bg-olive-deep shadow-sm'
                }`}
              >
                {menuOpen ? (
                  <>
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Close</span>
                  </>
                ) : (
                  <>
                    <LayoutGrid className="h-4 w-4 hidden sm:inline" aria-hidden="true" />
                    <Menu className="h-4 w-4 sm:hidden" aria-hidden="true" />
                    <span>Menu</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ================= UNIFIED DESKTOP & MOBILE NAVIGATION DRAWER / MEGA-MENU ================= */}
      {menuOpen && (
        <div
          id="kilowattx-nav-menu"
          role="dialog"
          aria-modal="true"
          aria-label="KilowattX navigation menu"
          className="fixed inset-0 z-[60] flex justify-end"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />

          {/* Slide-over panel */}
          <div className="relative z-10 w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl border-l border-[#e5e7eb] flex flex-col">
            {/* Panel Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md flex items-center justify-between px-6 py-4 border-b border-[#eceee9]">
              <div className="flex items-center gap-2.5">
                <div className="bg-olive p-1.5 rounded-lg">
                  <Zap className="h-4 w-4 text-white" aria-hidden="true" />
                </div>
                <span className="font-heading font-bold text-lg text-ink">Explore KilowattX</span>
              </div>
              <div className="flex items-center gap-3">
                <CurrencySelector compact />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-full text-[#525252] hover:text-ink hover:bg-[#f6f6f6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-olive"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Panel Body */}
            <div className="p-6 space-y-8 flex-1">
              {/* Core Platform */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1px] text-olive mb-3">
                  Core Platform
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CORE_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-start gap-3 p-3.5 rounded-2xl border transition-all duration-150 ${
                        isActive(link.href)
                          ? 'bg-[#eef2e8] border-olive/40 text-olive-deep'
                          : 'bg-white border-[#eceee9] hover:border-olive/40 hover:bg-[#f9faf7]'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-xl shrink-0 transition-colors ${
                          isActive(link.href)
                            ? 'bg-olive text-white'
                            : 'bg-[#f3f5ef] text-olive group-hover:bg-olive group-hover:text-white'
                        }`}
                      >
                        <link.icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-heading font-bold text-sm text-ink">{link.label}</p>
                        <p className="text-xs text-[#525252] mt-0.5">{link.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Marketplace & Web3 */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1px] text-olive mb-3">
                  Marketplace &amp; Finance
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MARKETPLACE_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-start gap-3 p-3.5 rounded-2xl border transition-all duration-150 ${
                        isActive(link.href)
                          ? 'bg-[#eef2e8] border-olive/40 text-olive-deep'
                          : 'bg-white border-[#eceee9] hover:border-olive/40 hover:bg-[#f9faf7]'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-xl shrink-0 transition-colors ${
                          isActive(link.href)
                            ? 'bg-olive text-white'
                            : 'bg-[#f3f5ef] text-olive group-hover:bg-olive group-hover:text-white'
                        }`}
                      >
                        <link.icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-heading font-bold text-sm text-ink">{link.label}</p>
                        <p className="text-xs text-[#525252] mt-0.5">{link.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Featured Partner: InvestorList */}
              <a
                href="https://investorlist.com/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                aria-label="Visit InvestorList to discover and connect with startup investors (opens in a new tab)"
                className="group flex items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-[#f3f6ee] to-[#eef2e8] border border-olive/30 hover:border-olive transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="p-2.5 rounded-xl bg-olive text-white shrink-0">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-heading font-bold text-sm text-olive-deep flex items-center gap-1.5">
                      <span>InvestorList &mdash; Find Investors</span>
                    </p>
                    <p className="text-xs text-[#525252] mt-0.5">
                      Curated global directory of VCs, angels &amp; impact funds at investorlist.com
                    </p>
                  </div>
                </div>
                <ArrowUpRight
                  className="h-5 w-5 text-olive shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>

              {/* Company & Support */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1px] text-olive mb-3">
                  Company &amp; Support
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {COMPANY_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-center gap-3 p-3 rounded-xl border transition-all duration-150 ${
                        isActive(link.href)
                          ? 'bg-[#eef2e8] border-olive/40 text-olive-deep'
                          : 'bg-white border-[#eceee9] hover:border-olive/40 hover:bg-[#f9faf7]'
                      }`}
                    >
                      <link.icon className="h-4 w-4 text-olive shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-heading font-bold text-sm text-ink">{link.label}</p>
                        <p className="text-xs text-[#525252]">{link.desc}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Panel Footer — Account & Wallet Actions */}
            <div className="sticky bottom-0 bg-[#f9faf7] border-t border-[#e5e7eb] p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-olive text-white font-bold text-sm hover:bg-olive-deep transition-colors"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>Login / Sign Up</span>
              </Link>

              {isConnected ? (
                <div className="flex items-center justify-between sm:justify-end gap-2 bg-white border border-[#e5e7eb] px-4 py-2 rounded-full">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                  <span className="text-xs font-semibold text-ink">{fmt(address!)}</span>
                  <button
                    type="button"
                    onClick={() => {
                      disconnect();
                      setMenuOpen(false);
                    }}
                    className="text-xs text-red-600 font-semibold ml-1"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {connectors.slice(0, 2).map((c) => (
                    <button
                      key={c.uid}
                      type="button"
                      onClick={() => {
                        connect({ connector: c });
                        setMenuOpen(false);
                      }}
                      disabled={isPending}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#d9dfd2] bg-white hover:border-olive text-ink font-semibold text-xs transition-colors disabled:opacity-50"
                    >
                      <Wallet className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
