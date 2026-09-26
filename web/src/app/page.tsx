'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CountUp } from '@/components/TextAnimation';
import { Zap, Sun, Wrench, Leaf, Coins, Vote, Building2, Shield, ArrowRight, CheckCircle2, Phone, Mail, MapPin, Star, ChevronRight, BarChart3, Package, Users, Home as HomeIcon, Globe, ArrowUp, Award } from 'lucide-react';

/* Single hero HD image — solar silhouette at sunset over water, verified real Pexels 200 OK */
const HERO_IMAGE = 'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=1920&h=1080&dpr=1';

export default function Home() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="flex flex-col items-center bg-[#f4f2f0]">
      {/* ============ HERO — single HD sunset image (Pexels 371917), editorial left-aligned ============ */}
      <section className="relative w-full min-h-[90vh] flex items-center overflow-hidden bg-[#07152f]">
        <div className="absolute inset-0 z-0">
          <Image
            src={HERO_IMAGE}
            alt="Solar panels silhouetted against a golden sunset over water — clean energy for every African home"
            fill
            className="object-cover"
            priority
            sizes="100vw"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07152f] via-[#07152f]/60 to-[#07152f]/15"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#07152f]/50 via-transparent to-transparent"></div>
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-left text-white pt-24 pb-16 sm:pt-28 sm:pb-20 w-full">
          <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-solar-flare-start mb-4">
            Decentralized Energy · East Africa
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-[4.5rem] font-extrabold leading-[1.02] tracking-tight">
            Decentralizing Energy<br />
            <span className="text-white">Access Across Africa</span>
          </h1>

          <p className="text-base sm:text-lg text-white/80 max-w-2xl mt-5 leading-relaxed">
            IoT smart metering, blockchain transparency, and a collaborative solar partner network — turning clean energy into a verifiable, tradeable, and inclusive asset.
          </p>

          {/* Core KilowattX capabilities */}
          <div className="mt-6 flex flex-wrap gap-3 sm:gap-4">
            {[
              { label: 'Verified technicians & GIS matching', icon: Wrench },
              { label: 'IoT metering & carbon vault', icon: BarChart3 },
              { label: 'Escrow, bulk buy & DAO governance', icon: Shield },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 bg-transparent border border-white/15 px-3 py-1.5 rounded-md">
                <item.icon className="h-3.5 w-3.5 text-solar-flare-start shrink-0" /> {item.label}
              </span>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mt-8">
            <Link
              href="/dashboard"
              aria-label="Launch KilowattX dashboard"
              className="group inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-md bg-solar-flare-start text-deep-night font-semibold hover:bg-[#e6b32e] transition-colors duration-200 text-sm sm:text-base min-w-[200px] focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-end focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night"
            >
              Launch Dashboard <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/bulkbuy"
              aria-label="Explore B2B bulk buy deals"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-md bg-transparent border border-white text-white font-semibold hover:border-solar-flare-start hover:text-solar-flare-start transition-colors duration-200 text-sm sm:text-base min-w-[200px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night"
            >
              <Package className="h-4 w-4" /> Explore Bulk Buy
            </Link>
          </div>

          <Link href="/care/enhanced" aria-label="Find verified technicians near you" className="inline-flex items-center gap-1.5 mt-4 text-sm text-white/60 hover:text-white transition-colors group/link focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night rounded-md px-2 py-1">
            <Wrench className="h-3.5 w-3.5" /> Need a technician?
            <span className="underline underline-offset-4 group-hover/link:text-solar-flare-start">Find verified pros near you</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>

          {/* Mini stats row — animated counters, editorial divider row */}
          <div className="mt-10 flex flex-wrap gap-0 border-t border-white/15 pt-6">
            <div className="pr-8 sm:pr-12 border-r border-white/15">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"><CountUp end={102} suffix="+" duration={1800} /></p>
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-white/50 mt-1">Solar Partners</p>
            </div>
            <div className="px-8 sm:px-12 border-r border-white/15">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"><CountUp end={150} suffix="MW" duration={2000} /></p>
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-white/50 mt-1">Capacity Tracked</p>
            </div>
            <div className="pl-8 sm:pl-12">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white"><CountUp end={45} suffix="K" duration={1800} /></p>
              <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-white/50 mt-1">Tons CO₂ Avoided</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TRUSTED BY — hairline grid ============ */}
      <section className="w-full bg-white border-b border-[#e5e7eb] py-10 sm:py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-500 mb-8">Trusted by leading solar companies & institutions</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-l border-[#e5e7eb]">
              {[
                { name: 'M-KOPA', domain: 'm-kopa.com' },
                { name: 'd.light', domain: 'dlight.com' },
                { name: 'SunCulture', domain: 'sunculture.com' },
                { name: 'Davis & Shirtliff', domain: 'davishirtliff.com' },
                { name: 'PowerGen', domain: 'powergen-renewable-energy.com' },
                { name: 'Sun King', domain: 'sunking.com' },
              ].map((co, idx) => (
                <div key={`${co.name}-${idx}`} className="flex items-center justify-center gap-2.5 border-b border-r border-[#e5e7eb] px-5 py-4 hover:border-gray-400 transition-colors duration-200">
                  <img
                    src={`https://logo.clearbit.com/${co.domain}`}
                    alt={`${co.name} logo`}
                    className="h-7 w-auto object-contain grayscale"
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span className="text-sm font-semibold text-gray-500">{co.name}</span>
                </div>
              ))}
            </div>
        </div>
      </section>

      {/* ============ 3 LIFESTYLES — editorial flat cards ============ */}
      <section className="w-full bg-[#f4f2f0] py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-left max-w-2xl mb-10 sm:mb-14">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-500 mb-3">Designed for Every Lifestyle</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.02] text-graphite">
              Solar that fits<br />
              <span className="text-graphite">your world.</span>
            </h2>
            <span aria-hidden="true" className="mt-4 block h-px w-16 bg-[#e5e7eb]"></span>
            <p className="text-gray-500 mt-4 text-base sm:text-lg max-w-xl">From a single lampe to a full home system — find the KilowattX solution that matches your needs.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { title: 'The Modern Home', desc: 'Power your home efficiently and sustainably.', img: 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/dashboard', cta: 'Explore Solutions' },
              { title: 'The Off-Grid Adventure', desc: 'Reliable energy wherever your journey takes you.', img: 'https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/care/enhanced', cta: 'Find a Technician' },
              { title: 'The Smart Business', desc: 'Reduce costs and enhance your operations with solar.', img: 'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/bulkbuy', cta: 'Explore Bulk Buy' },
            ].map((card) => (
              <Link key={card.title} href={card.href} aria-label={`${card.title} — ${card.cta}`} className="group block bg-white rounded-2xl border border-[#e5e7eb] overflow-hidden hover:border-gray-400 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2">
                <div className="relative h-48 w-full overflow-hidden">
                  <Image src={card.img} alt={card.title} fill className="object-cover" unoptimized sizes="(max-width: 768px) 100vw, 33vw" />
                </div>
                <div className="p-6 sm:p-7">
                  <h3 className="text-2xl font-bold leading-tight tracking-tight text-graphite">{card.title}</h3>
                  <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{card.desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-graphite underline underline-offset-4">
                    {card.cta} <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURES — editorial flat cards ============ */}
      <section className="w-full bg-white py-16 sm:py-24 border-y border-[#e5e7eb]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-left max-w-2xl mb-12 sm:mb-16">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-500 mb-3">The Complete Ecosystem</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.02] text-graphite">
              One Platform.<br />
              <span className="text-graphite">Every Energy Need.</span>
            </h2>
            <span aria-hidden="true" className="mt-4 block h-px w-16 bg-[#e5e7eb]"></span>
            <p className="text-gray-500 mt-4 text-base sm:text-lg max-w-xl">From installation to investment, maintenance to monetization — KilowattX covers the entire solar lifecycle.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              { icon: BarChart3, title: 'Personal Energy Dashboard', desc: 'Blockchain-verified consumption history, live usage tracking, and a tamper-proof audit trail.', link: '/dashboard', img: 'https://images.pexels.com/photos/1599819/pexels-photo-1599819.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Sun, title: 'Solar Collaboration Hub', desc: 'Connect with 102+ verified installers, co-invest in high-yield projects, and share leads to grow together.', link: '/solar', img: 'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Wrench, title: 'KilowattX Care', desc: 'Escrow-backed maintenance & repair. Verified technicians, transparent pricing, guaranteed workmanship.', link: '/care', img: 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Package, title: 'B2B Bulk Buy', desc: 'Pool purchasing power with other installers to unlock wholesale pricing on panels, inverters, and batteries.', link: '/bulkbuy', img: 'https://images.pexels.com/photos/9799727/pexels-photo-9799727.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Leaf, title: 'Carbon Vault', desc: 'Aggregate micro-contributions into tradeable carbon credits. Sell to corporates, earn Energy Cash.', link: '/carbon', img: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Coins, title: 'Fractional Solar NFTs', desc: 'Tokenized solar infrastructure. Own a share of a solar farm and earn passive income from energy generated.', link: '/nfts', img: 'https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Vote, title: 'Community Energy DAOs', desc: 'Pool resources, collectively own infrastructure, and govern local micro-grids via decentralized voting.', link: '/dao', img: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Building2, title: 'Utility Integration', desc: 'Purchase electricity from providers like Kenya Power using stablecoins. Seamless, instant, transparent.', link: '/utility', img: 'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=800' },
              { icon: Shield, title: 'Smart Metering & IoT', desc: 'Tamper-proof IoT meters record data on-chain. Generate verifiable carbon credits automatically.', link: '/dashboard', img: 'https://images.pexels.com/photos/414860/pexels-photo-414860.jpeg?auto=compress&cs=tinysrgb&w=800' },
            ].map((item, idx) => (
              <Link key={idx} href={item.link} aria-label={`${item.title} — learn more`} className="group block bg-white rounded-2xl border border-[#e5e7eb] overflow-hidden hover:border-gray-400 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2">
                <div className="relative h-48 w-full overflow-hidden">
                  <Image src={item.img} alt={item.title} fill className="object-cover" unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                </div>
                <div className="p-6">
                  <div className="h-10 w-10 rounded-md bg-[#f4f2f0] border border-[#e5e7eb] flex items-center justify-center">
                    <item.icon className="h-5 w-5 text-graphite" />
                  </div>
                  <h3 className="text-xl font-bold leading-tight tracking-tight text-graphite mt-4">{item.title}</h3>
                  <p className="text-sm text-gray-500 mt-1.5 leading-relaxed line-clamp-2">{item.desc}</p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-graphite underline underline-offset-4">
                    Learn More <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>



      {/* ============ DUAL PORTALS — flat ============ */}
      <section className="w-full bg-[#f4f2f0] py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            <div className="rounded-2xl bg-deep-night text-white p-8 sm:p-10 flex flex-col justify-between min-h-[400px] border border-deep-night hover:border-gray-500 transition-colors duration-200">
              <div>
                <div className="inline-flex items-center gap-2 bg-transparent border border-white/15 px-3 py-1 rounded-md text-[11px] font-bold tracking-[0.18em] uppercase"><HomeIcon className="h-3 w-3" /> For Households</div>
                <h3 className="text-3xl font-extrabold mt-4 tracking-tight leading-[1.02]">Your Personal Home</h3>
                <p className="text-gray-300 text-sm sm:text-base leading-relaxed mt-3 max-w-md">Create an account, track live energy use, bills, carbon savings, meter health, and get email updates on every milestone.</p>
                <ul className="mt-5 space-y-2.5 text-sm text-gray-300">
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-transparent border border-white/15 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Personal details & meter overview</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-transparent border border-white/15 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Live usage, spending trends & audit trail</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-transparent border border-white/15 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Auto top-up, alerts & support</li>
                </ul>
              </div>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/dashboard" aria-label="Open your personal home dashboard" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-solar-flare-start text-deep-night font-semibold text-sm hover:bg-[#e6b32e] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                  Open My Home <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-xs text-white/40 sm:self-center text-center">Free · Email welcome on sign-up</span>
              </div>
            </div>

            <div className="rounded-2xl bg-solar-flare-start text-deep-night p-8 sm:p-10 flex flex-col justify-between min-h-[400px] border border-[#e5e7eb] hover:border-deep-night transition-colors duration-200">
              <div>
                <div className="inline-flex items-center gap-2 bg-transparent border border-deep-night/20 px-3 py-1 rounded-md text-[11px] font-bold tracking-[0.18em] uppercase"><Wrench className="h-3 w-3" /> For Technicians</div>
                <h3 className="text-3xl font-extrabold mt-4 tracking-tight leading-[1.02]">Technician Portal</h3>
                <p className="text-deep-night/70 text-sm sm:text-base leading-relaxed mt-3 max-w-md">Onboard with KYC (ID required), get verified in 24–48h, access jobs, quote, complete work & get paid via M-Pesa.</p>
                <ul className="mt-5 space-y-2.5 text-sm text-deep-night/80">
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Shield className="h-3 w-3" /></span> KYC compulsory · admin reviewed</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Wrench className="h-3 w-3" /></span> Job board locked until verified</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Globe className="h-3 w-3" /></span> Email on every status update</li>
                </ul>
              </div>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/care/technician/signup" aria-label="Create a technician account" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-deep-night text-white font-semibold text-sm hover:bg-[#0e2145] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-deep-night focus-visible:ring-offset-2"><Users className="h-4 w-4" /> Create Account</Link>
                <Link href="/care/technician" aria-label="Go to technician portal" className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-transparent border border-deep-night text-deep-night font-semibold text-sm hover:bg-deep-night hover:text-white transition-colors duration-200 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-deep-night focus-visible:ring-offset-2">Go to Portal</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS — deep-night flat ============ */}
      <section className="w-full bg-deep-night py-16 sm:py-24 relative overflow-hidden">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-left max-w-2xl mb-12 sm:mb-16">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-solar-flare-start mb-3">How It Works</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.02] text-white">From Panel to Profit</h2>
            <span aria-hidden="true" className="mt-4 block h-px w-16 bg-white/15"></span>
            <p className="text-gray-400 mt-4 text-base sm:text-lg">A seamless journey from installation to monetization, powered by blockchain transparency.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              { step: '01', title: 'Install & Connect', desc: 'Partner with a verified solar installer from our hub of 102+ companies.' },
              { step: '02', title: 'Track & Verify', desc: 'IoT smart meters record every kWh on-chain, creating immutable proof.' },
              { step: '03', title: 'Aggregate & Mint', desc: 'Your energy joins the Carbon Vault, minting tradeable carbon credits.' },
              { step: '04', title: 'Earn & Grow', desc: 'Sell credits to corporates. Earn Energy Cash. Reinvest in more solar.' },
            ].map((item, idx) => (
              <div key={idx} className="relative rounded-2xl p-4 -m-2 border border-transparent hover:border-white/10 transition-colors duration-200 focus-within:ring-2 focus-within:ring-solar-flare-start">
                <div className="h-14 w-14 rounded-full bg-transparent border border-white/15 flex items-center justify-center text-lg font-bold text-solar-flare-start">
                  {item.step}
                </div>
                {idx < 3 && (
                  <div className="hidden lg:block absolute top-7 left-16 right-2 h-px bg-white/15"></div>
                )}
                <h3 className="text-lg font-bold text-white mt-4">{item.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed mt-1.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WHY KILOWATTX — split (image + points), flat ============ */}
      <section className="w-full bg-white py-16 sm:py-24 border-b border-[#e5e7eb]">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="rounded-2xl overflow-hidden border border-[#e5e7eb]">
              <div className="relative aspect-[4/3]">
                <Image src="https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Technician carrying solar panel" fill className="object-cover" unoptimized sizes="(max-width: 1024px) 100vw, 50vw" />
              </div>
              <div className="bg-white p-4 border-t border-[#e5e7eb]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-md bg-[#f4f2f0] border border-[#e5e7eb] flex items-center justify-center shrink-0">
                    <Award className="h-5 w-5 text-graphite" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-graphite">Kenya&apos;s Trusted Solar Platform</p>
                    <p className="text-xs text-gray-500">Over 102 partners · 31,000+ products tracked</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-500 mb-3">Why KilowattX?</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-graphite leading-[1.02]">Kenya&apos;s Most Trusted Solar Platform</h2>
              <span aria-hidden="true" className="mt-4 block h-px w-16 bg-[#e5e7eb]"></span>
              <div className="mt-6 space-y-5">
                {[
                  { title: 'Free Professional Installation & Warranty', desc: 'We handle the process from start to finish — trained representatives install, warrant, and support every product.' },
                  { title: 'Lipa Pole Pole', desc: 'Flexible EasyBuy instalments — pay in small, manageable chunks via M-Pesa or stablecoins. Transparent pricing, no surprises.' },
                  { title: 'Put the Power in Your Hands', desc: 'From single-room lighting to multi-kilowatt inverters — we have the solution for your lifestyle and your wallet.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4 p-4 rounded-2xl bg-white border border-[#e5e7eb] hover:border-gray-400 transition-colors duration-200">
                    <span className="mt-0.5 h-8 w-8 rounded-full bg-[#f4f2f0] border border-[#e5e7eb] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-graphite" />
                    </span>
                    <div>
                      <h3 className="font-bold text-sm text-graphite">{item.title}</h3>
                      <p className="text-sm text-gray-500 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TESTIMONIALS — flat hairline cards + press row ============ */}
      <section className="w-full bg-[#f4f2f0] py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-left max-w-2xl mb-10">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-500 mb-3">What Our Customers Say</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.02] text-graphite">Trusted across Kenya</h2>
            <span aria-hidden="true" className="mt-4 block h-px w-16 bg-[#e5e7eb]"></span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { quote: 'Before, my grandkids were not able to study due to the kerosene lamp smell. Now with bright continuous light, they study for long hours.', name: 'Mwende Kathilu', role: 'Businesswoman · Machakos', initial: 'MK' },
              { quote: 'The lamp is very bright and makes my shop visible from afar. When electricity goes off in the market, I still have power. I feel on top of the world.', name: 'Alvin Muthini', role: 'Businessman · Nairobi', initial: 'AM' },
              { quote: 'My inverter has been a game changer — reliable during blackouts, and neighbours even come to charge phones at my place.', name: 'Margaret Bulimu', role: 'Businesswoman · Kisumu', initial: 'MB' },
            ].map((t) => (
              <div key={t.name} className="bg-white rounded-2xl p-6 sm:p-7 border border-[#e5e7eb] hover:border-gray-400 transition-colors duration-200">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-solar-flare-start fill-solar-flare-start" />
                  ))}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
                <div className="flex items-center gap-3 mt-5">
                  <div className="h-10 w-10 rounded-full bg-[#f4f2f0] border border-[#e5e7eb] flex items-center justify-center text-xs font-bold text-graphite shrink-0">{t.initial}</div>
                  <div>
                    <p className="font-bold text-sm text-graphite">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* As Seen In Press */}
          <div className="mt-14 text-left">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-gray-400 mb-6">As Seen In the Press</p>
            <div className="flex flex-wrap items-center gap-6 sm:gap-10">
              {['Forbes', 'CNN', 'Bloomberg', 'Financial Times'].map((name) => (
                <span key={name} className="text-sm sm:text-base font-bold tracking-tight text-gray-400">{name}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ CTA — About / Work With Us split, flat ============ */}
      <section className="w-full bg-deep-night py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] uppercase text-solar-flare-start mb-3">About KilowattX</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.02]">Powering Africa&apos;s<br />clean energy future</h2>
              <span aria-hidden="true" className="mt-4 block h-px w-16 bg-white/15"></span>
              <p className="text-gray-400 mt-4 text-sm sm:text-base leading-relaxed max-w-lg">
                KilowattX designs, distributes and finances solar solutions — from lanterns to multi-kilowatt systems — for households and businesses across Kenya and East Africa.
              </p>
              <Link href="/about" aria-label="Learn more about KilowattX" className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-transparent border border-white/15 text-white text-sm font-semibold hover:border-solar-flare-start hover:text-solar-flare-start transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                Learn more <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="bg-transparent border border-white/10 rounded-2xl p-6 sm:p-8">
              <h3 className="text-xl font-bold text-white">Work With Us</h3>
              <p className="text-sm text-gray-400 mt-2">Recognized for impact — join Kenya&apos;s leading solar collaboration platform.</p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link href="/care/technician/signup" aria-label="Become a KilowattX technician" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-solar-flare-start text-deep-night font-semibold text-sm hover:bg-[#e6b32e] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                  Become a Technician <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/invest" aria-label="Invest in KilowattX" className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-transparent border border-white/15 text-white font-semibold text-sm hover:border-solar-flare-start hover:text-solar-flare-start transition-colors duration-200 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                  Invest in KilowattX
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SCROLL TO TOP ============ */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 z-50 h-11 w-11 rounded-md bg-deep-night text-white border border-white/10 flex items-center justify-center hover:bg-[#0e2145] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      {/* ============ FOOTER — deep-night + amber top rule, flat ============ */}
      <footer className="bg-deep-night text-gray-300">
        <div className="h-1 bg-solar-flare-start"></div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="col-span-2 lg:col-span-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-solar-flare-start p-1.5 rounded-md"><Zap className="h-5 w-5 text-deep-night" /></div>
                <span className="text-xl font-bold text-white tracking-tight">KilowattX</span>
              </div>
              <p className="text-sm leading-relaxed max-w-md text-gray-400">Decentralizing energy access across Africa through blockchain, IoT, and community collaboration.</p>
              <div className="mt-6 space-y-2.5 text-sm">
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-transparent border border-white/10 flex items-center justify-center"><Phone className="h-4 w-4 text-solar-flare-start" /></span> +254 796 820 013</p>
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-transparent border border-white/10 flex items-center justify-center"><Mail className="h-4 w-4 text-solar-flare-start" /></span> info@kilowattx.com</p>
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-transparent border border-white/10 flex items-center justify-center"><MapPin className="h-4 w-4 text-solar-flare-start" /></span> Nairobi, Kenya</p>
              </div>
            </div>
            <div className="lg:col-span-3">
              <h4 className="font-bold text-white text-sm tracking-wider uppercase mb-4">Platform</h4>
              <ul className="space-y-2.5 text-sm">
                {[
                  { label: 'Dashboard', href: '/dashboard' },
                  { label: 'Solar Hub', href: '/solar' },
                  { label: 'KilowattX Care', href: '/care' },
                  { label: 'Carbon Vault', href: '/carbon' },
                  { label: 'Bulk Buy', href: '/bulkbuy' },
                  { label: 'Solar NFTs', href: '/nfts' },
                  { label: 'Energy DAO', href: '/dao' },
                  { label: 'Utility', href: '/utility' },
                ].map((l) => (
                  <li key={l.href}><Link href={l.href} className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>{l.label}</Link></li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-4">
              <h4 className="font-bold text-white text-sm tracking-wider uppercase mb-4">Company</h4>
              <ul className="space-y-2.5 text-sm">
                <li><Link href="/about" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>About Us</Link></li>
                <li><Link href="/contact" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>Contact</Link></li>
                <li><Link href="/faq" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>FAQ</Link></li>
                <li><Link href="/care/technician/signup" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>Become a Technician</Link></li>
                <li><Link href="/invest" className="group flex items-center gap-2 font-semibold text-solar-flare-start hover:text-solar-flare-end transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-solar-flare-start"></span>Invest in KilowattX</Link></li>
                <li><Link href="/privacy" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>Privacy Policy</Link></li>
                <li><Link href="/terms" className="group flex items-center gap-2 text-gray-400 hover:text-solar-flare-start transition-colors"><span className="h-1.5 w-1.5 rounded-full bg-gray-600 group-hover:bg-solar-flare-start transition-colors"></span>Terms & Conditions</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><Shield className="h-3 w-3 text-solar-flare-start" /> Blockchain Verified</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /> 102+ Partners</span>
              <span className="flex items-center gap-1.5"><Leaf className="h-3 w-3 text-solar-flare-start" /> Carbon Positive</span>
            </div>
            <p className="text-xs text-gray-500">&copy; 2026 KilowattX. Decentralizing energy, one block at a time.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
