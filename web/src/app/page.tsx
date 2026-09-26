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
    <div className="flex flex-col items-center bg-cloud-white">
      {/* ============ HERO — single HD sunset image (Pexels 371917) with floating stat chips ============ */}
      <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden bg-[#07152f]">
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
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(212,175,55,0.10),_transparent_55%)]"></div>
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white pt-24 pb-16 sm:pt-28 sm:pb-20">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase text-solar-flare-start mb-4 animate-fade-in">
            Decentralized Energy · East Africa
          </p>

          <h1 className="text-4xl sm:text-5xl lg:text-[4.5rem] font-extrabold leading-[0.95] tracking-tighter animate-fade-in">
            Decentralizing Energy<br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-solar-flare-start to-solar-flare-end">Access Across Africa</span>
          </h1>

          <p className="text-base sm:text-lg text-white/80 max-w-2xl mx-auto mt-5 leading-relaxed animate-fade-in-delay-1">
            IoT smart metering, blockchain transparency, and a collaborative solar partner network — turning clean energy into a verifiable, tradeable, and inclusive asset.
          </p>

          {/* Core KilowattX capabilities */}
          <div className="mt-6 flex flex-wrap justify-center gap-3 sm:gap-4 animate-fade-in-delay-1">
            {[
              { label: 'Verified technicians & GIS matching', icon: Wrench },
              { label: 'IoT metering & carbon vault', icon: BarChart3 },
              { label: 'Escrow, bulk buy & DAO governance', icon: Shield },
            ].map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/90 bg-white/10 backdrop-blur-sm border border-white/15 px-3 py-1.5 rounded-full">
                <item.icon className="h-3.5 w-3.5 text-solar-flare-start shrink-0" /> {item.label}
              </span>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8 animate-fade-in-delay-2">
            <Link
              href="/dashboard"
              aria-label="Launch KilowattX dashboard"
              className="group inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end text-deep-night font-semibold shadow-md hover:shadow-[0_0_35px_rgba(212,175,55,0.4)] hover:shadow-solar-flare-start/30 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 text-sm sm:text-base min-w-[200px] focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-end focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night"
            >
              Launch Dashboard <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <Link
              href="/bulkbuy"
              aria-label="Explore B2B bulk buy deals"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white font-semibold hover:bg-white/15 hover:border-solar-flare-start/50 hover:shadow-[0_0_25px_rgba(212,175,55,0.25)] transition-all duration-300 text-sm sm:text-base min-w-[200px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night"
            >
              <Package className="h-4 w-4" /> Explore Bulk Buy
            </Link>
          </div>

          <Link href="/care/enhanced" aria-label="Find verified technicians near you" className="inline-flex items-center gap-1.5 mt-4 text-sm text-white/60 hover:text-white transition-colors group/link focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night rounded-full px-2 py-1">
            <Wrench className="h-3.5 w-3.5" /> Need a technician?
            <span className="underline underline-offset-4 group-hover/link:text-solar-flare-start">Find verified pros near you</span>
            <ArrowRight className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
          </Link>

          {/* Trusted rating row — human warmth under CTAs */}
          <div className="mt-5 flex items-center justify-center gap-3 animate-fade-in-delay-2">
            <div className="flex -space-x-2" aria-hidden="true">
              {['MK', 'AM', 'MB', '+'].map((t) => (
                <span key={t} className="h-7 w-7 rounded-full ring-2 ring-[#07152f] bg-gradient-to-br from-solar-flare-start to-solar-flare-end flex items-center justify-center text-[10px] font-bold text-deep-night">
                  {t}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="flex gap-0.5" aria-label="Rated 5 out of 5 stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 text-solar-flare-start fill-solar-flare-start" aria-hidden="true" />
                ))}
              </span>
              <span className="text-xs text-white/70">Loved by <span className="font-semibold text-white">2,000+ households</span></span>
            </div>
          </div>

          {/* Subtle animated indicator */}
          <div className="mt-6 flex justify-center gap-2">
            <span className="h-1 w-8 rounded-full bg-solar-flare-start/60"></span>
            <span className="h-1 w-3 rounded-full bg-white/20"></span>
            <span className="h-1 w-3 rounded-full bg-white/20"></span>
          </div>

          {/* Mini stats row — animated counters */}
          <div className="mt-10 flex flex-wrap justify-center gap-8 sm:gap-12 animate-fade-in-delay-3">
            <div className="text-center">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tighter text-white"><CountUp end={102} suffix="+" duration={1800} /></p>
              <p className="text-xs font-medium tracking-widest uppercase text-white/50 mt-1">Solar Partners</p>
            </div>
            <div className="text-center">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tighter text-white"><CountUp end={150} suffix="MW" duration={2000} /></p>
              <p className="text-xs font-medium tracking-widest uppercase text-white/50 mt-1">Capacity Tracked</p>
            </div>
            <div className="text-center">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tighter text-white"><CountUp end={45} suffix="K" duration={1800} /></p>
              <p className="text-xs font-medium tracking-widest uppercase text-white/50 mt-1">Tons CO₂ Avoided</p>
            </div>
          </div>
        </div>

        {/* Floating stat chips — subtle, desktop only */}
        <div className="absolute top-1/3 left-6 xl:left-16 z-10 hidden lg:flex items-center gap-2.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 animate-float-slow" aria-hidden="true">
          <span className="h-8 w-8 rounded-full bg-solar-flare-start/20 border border-solar-flare-start/30 flex items-center justify-center"><Sun className="h-4 w-4 text-solar-flare-start" /></span>
          <span><span className="block text-sm font-bold text-white leading-none">Live IoT</span><span className="block text-[11px] text-white/60 mt-1">Metering on-chain</span></span>
        </div>
        <div className="absolute bottom-1/3 right-6 xl:right-16 z-10 hidden lg:flex items-center gap-2.5 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 animate-float-slow" style={{ animationDelay: '2s' }} aria-hidden="true">
          <span className="h-8 w-8 rounded-full bg-solar-flare-start/20 border border-solar-flare-start/30 flex items-center justify-center"><Shield className="h-4 w-4 text-solar-flare-start" /></span>
          <span><span className="block text-sm font-bold text-white leading-none">Escrow Safe</span><span className="block text-[11px] text-white/60 mt-1">Verified payouts</span></span>
        </div>

        {/* Scrolling hint */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 hidden sm:flex flex-col items-center gap-1.5 text-white/40">
          <span className="text-[10px] tracking-widest uppercase">Scroll</span>
          <div className="h-8 w-px bg-white/20"></div>
        </div>
      </section>

      {/* ============ TRUSTED BY ============ */}
      <section className="w-full bg-white border-b border-gray-100 py-10 sm:py-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-8">Trusted by leading solar companies & institutions</p>
          <div className="marquee-pause relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
            <div className="animate-marquee flex w-max items-center gap-4 sm:gap-6 pr-4 sm:pr-6">
              {[
                { name: 'M-KOPA', domain: 'm-kopa.com' },
                { name: 'd.light', domain: 'dlight.com' },
                { name: 'SunCulture', domain: 'sunculture.com' },
                { name: 'Davis & Shirtliff', domain: 'davishirtliff.com' },
                { name: 'PowerGen', domain: 'powergen-renewable-energy.com' },
                { name: 'Sun King', domain: 'sunking.com' },
                { name: 'M-KOPA', domain: 'm-kopa.com' },
                { name: 'd.light', domain: 'dlight.com' },
                { name: 'SunCulture', domain: 'sunculture.com' },
                { name: 'Davis & Shirtliff', domain: 'davishirtliff.com' },
                { name: 'PowerGen', domain: 'powergen-renewable-energy.com' },
                { name: 'Sun King', domain: 'sunking.com' },
              ].map((co, idx) => (
                <div key={`${co.name}-${idx}`} aria-hidden={idx > 5 ? true : undefined} className="flex shrink-0 items-center gap-2.5 bg-gray-50/80 rounded-2xl px-5 py-2.5 border border-gray-100 hover:bg-white hover:shadow-sm hover:border-solar-flare-start/20 hover:-translate-y-0.5 transition-all duration-300 focus-within:ring-2 focus-within:ring-solar-flare-start">
                  <img
                    src={`https://logo.clearbit.com/${co.domain}`}
                    alt={`${co.name} logo`}
                    className="h-7 w-auto object-contain trusted-logo"
                    loading="lazy"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span className="text-sm font-semibold text-gray-500">{co.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ 3 LIFESTYLES — Sunking: Modern Home / Off-Grid / Smart Business ============ */}
      <section className="w-full bg-cloud-white py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">Designed for Every Lifestyle</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-graphite">
              Solar that fits<br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-solar-flare-start to-solar-flare-end">your world.</span>
            </h2>
            <span aria-hidden="true" className="mt-4 block h-1 w-16 mx-auto rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
            <p className="text-gray-500 mt-4 text-base sm:text-lg max-w-xl mx-auto">From a single lampe to a full home system — find the KilowattX solution that matches your needs.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { title: 'The Modern Home', desc: 'Power your home efficiently and sustainably.', img: 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/dashboard', cta: 'Explore Solutions' },
              { title: 'The Off-Grid Adventure', desc: 'Reliable energy wherever your journey takes you.', img: 'https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/care/enhanced', cta: 'Find a Technician' },
              { title: 'The Smart Business', desc: 'Reduce costs and enhance your operations with solar.', img: 'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800', href: '/bulkbuy', cta: 'Explore Bulk Buy' },
            ].map((card) => (
              <Link key={card.title} href={card.href} aria-label={`${card.title} — ${card.cta}`} className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2">
                <div className="relative h-80 sm:h-96 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <Image src={card.img} alt={card.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" unoptimized sizes="(max-width: 768px) 100vw, 33vw" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent"></div>
                  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-solar-flare-start/20 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500"></div>
                  <div className="absolute inset-0 p-6 sm:p-7 flex flex-col justify-end text-white">
                    <h3 className="text-2xl font-bold leading-tight text-shadow-sm">{card.title}</h3>
                    <p className="text-sm text-white/80 mt-1.5 leading-relaxed">{card.desc}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-solar-flare-start group-hover:gap-2 transition-all">
                      {card.cta} <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURES — Lifestyle card pattern (keep existing ecosystem) ============ */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">The Complete Ecosystem</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-graphite">
              One Platform.<br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-solar-flare-start to-solar-flare-end">Every Energy Need.</span>
            </h2>
            <span aria-hidden="true" className="mt-4 block h-1 w-16 mx-auto rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
            <p className="text-gray-500 mt-4 text-base sm:text-lg max-w-xl mx-auto">From installation to investment, maintenance to monetization — KilowattX covers the entire solar lifecycle.</p>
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
              <Link key={idx} href={item.link} aria-label={`${item.title} — learn more`} className="group block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2">
                <div className="relative h-64 sm:h-72 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  <Image src={item.img} alt={item.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
                  <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-solar-flare-start/20 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-500"></div>
                  <div className="absolute top-4 left-4 h-10 w-10 rounded-full bg-solar-flare-start/15 border border-solar-flare-start/30 backdrop-blur-sm flex items-center justify-center">
                    <item.icon className="h-5 w-5 text-solar-flare-start" />
                  </div>
                  <div className="absolute inset-0 p-6 flex flex-col justify-end text-white">
                    <h3 className="text-xl font-bold leading-tight text-shadow-sm">{item.title}</h3>
                    <p className="text-sm text-white/80 mt-1.5 leading-relaxed line-clamp-2">{item.desc}</p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-solar-flare-start group-hover:gap-2 transition-all">
                      Learn More <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>



      {/* ============ DUAL PORTALS ============ */}
      <section className="w-full bg-white py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            <div className="relative rounded-2xl overflow-hidden bg-deep-night text-white p-8 sm:p-10 flex flex-col justify-between min-h-[400px] border border-white/10 hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
              <div className="absolute top-0 right-0 w-64 h-64 bg-solar-flare-start/5 rounded-full blur-3xl pointer-events-none"></div>
              <div className="relative">
                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase"><HomeIcon className="h-3 w-3" /> For Households</div>
                <h3 className="text-3xl font-extrabold mt-4 tracking-tight">Your Personal Home</h3>
                <p className="text-gray-300 text-sm sm:text-base leading-relaxed mt-3 max-w-md">Create an account, track live energy use, bills, carbon savings, meter health, and get email updates on every milestone.</p>
                <ul className="mt-5 space-y-2.5 text-sm text-gray-300">
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-solar-flare-start/15 border border-solar-flare-start/30 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Personal details & meter overview</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-solar-flare-start/15 border border-solar-flare-start/30 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Live usage, spending trends & audit trail</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-solar-flare-start/15 border border-solar-flare-start/30 flex items-center justify-center shrink-0"><CheckCircle2 className="h-3 w-3 text-solar-flare-start" /></span> Auto top-up, alerts & support</li>
                </ul>
              </div>
              <div className="relative mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/dashboard" aria-label="Open your personal home dashboard" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end text-deep-night font-semibold text-sm shadow-md hover:shadow-lg hover:shadow-solar-flare-start/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                  Open My Home <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-xs text-white/40 sm:self-center text-center">Free · Email welcome on sign-up</span>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-solar-flare-start to-solar-flare-end text-deep-night p-8 sm:p-10 flex flex-col justify-between min-h-[400px] hover:-translate-y-1 hover:shadow-lg transition-all duration-300">
              <div>
                <div className="inline-flex items-center gap-2 bg-deep-night/10 border border-deep-night/15 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase"><Wrench className="h-3 w-3" /> For Technicians</div>
                <h3 className="text-3xl font-extrabold mt-4 tracking-tight">Technician Portal</h3>
                <p className="text-deep-night/70 text-sm sm:text-base leading-relaxed mt-3 max-w-md">Onboard with KYC (ID required), get verified in 24–48h, access jobs, quote, complete work & get paid via M-Pesa.</p>
                <ul className="mt-5 space-y-2.5 text-sm text-deep-night/80">
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Shield className="h-3 w-3" /></span> KYC compulsory · admin reviewed</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Wrench className="h-3 w-3" /></span> Job board locked until verified</li>
                  <li className="flex gap-2.5 items-start"><span className="mt-0.5 h-5 w-5 rounded-full bg-deep-night/10 border border-deep-night/20 flex items-center justify-center shrink-0"><Globe className="h-3 w-3" /></span> Email on every status update</li>
                </ul>
              </div>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <Link href="/care/technician/signup" aria-label="Create a technician account" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-deep-night text-white font-semibold text-sm shadow-md hover:bg-deep-night/90 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-deep-night focus-visible:ring-offset-2"><Users className="h-4 w-4" /> Create Account</Link>
                <Link href="/care/technician" aria-label="Go to technician portal" className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white/20 backdrop-blur-sm border border-deep-night/15 text-deep-night font-semibold text-sm hover:bg-white/30 transition-colors text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-deep-night focus-visible:ring-offset-2">Go to Portal</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS — deep-night ============ */}
      <section className="w-full bg-deep-night py-16 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 pointer-events-none">
          <div className="absolute top-10 right-20 w-72 h-72 bg-solar-flare-start/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-solar-flare-end/5 rounded-full blur-3xl"></div>
        </div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">How It Works</p>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">From Panel to Profit</h2>
            <span aria-hidden="true" className="mt-4 block h-1 w-16 mx-auto rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
            <p className="text-gray-400 mt-4 text-base sm:text-lg">A seamless journey from installation to monetization, powered by blockchain transparency.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              { step: '01', title: 'Install & Connect', desc: 'Partner with a verified solar installer from our hub of 102+ companies.' },
              { step: '02', title: 'Track & Verify', desc: 'IoT smart meters record every kWh on-chain, creating immutable proof.' },
              { step: '03', title: 'Aggregate & Mint', desc: 'Your energy joins the Carbon Vault, minting tradeable carbon credits.' },
              { step: '04', title: 'Earn & Grow', desc: 'Sell credits to corporates. Earn Energy Cash. Reinvest in more solar.' },
            ].map((item, idx) => (
              <div key={idx} className="relative group rounded-2xl p-4 -m-2 hover:-translate-y-1 hover:bg-white/5 transition-all duration-300 focus-within:ring-2 focus-within:ring-solar-flare-start">
                <div className="h-14 w-14 rounded-full bg-solar-flare-start/10 border border-solar-flare-start/30 flex items-center justify-center text-lg font-bold text-solar-flare-start group-hover:bg-solar-flare-start group-hover:text-deep-night group-hover:border-solar-flare-start transition-colors duration-300">
                  {item.step}
                </div>
                {idx < 3 && (
                  <div className="hidden lg:block absolute top-7 left-16 right-2 h-px bg-gradient-to-r from-solar-flare-start/30 to-transparent"></div>
                )}
                <h3 className="text-lg font-bold text-white mt-4">{item.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed mt-1.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ WHY KILOWATTX — Sunking 'Why Sun King?' split (image + points) ============ */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="relative rounded-2xl overflow-hidden aspect-[4/3] shadow-lg">
              <Image src="https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Technician carrying solar panel" fill className="object-cover" unoptimized sizes="(max-width: 1024px) 100vw, 50vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end flex items-center justify-center shrink-0">
                    <Award className="h-5 w-5 text-deep-night" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-graphite">Kenya&apos;s Trusted Solar Platform</p>
                    <p className="text-xs text-gray-500">Over 102 partners · 31,000+ products tracked</p>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">Why KilowattX?</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-graphite leading-tight">Kenya&apos;s Most Trusted Solar Platform</h2>
              <span aria-hidden="true" className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
              <div className="mt-6 space-y-5">
                {[
                  { title: 'Free Professional Installation & Warranty', desc: 'We handle the process from start to finish — trained representatives install, warrant, and support every product.' },
                  { title: 'Lipa Pole Pole', desc: 'Flexible EasyBuy instalments — pay in small, manageable chunks via M-Pesa or stablecoins. Transparent pricing, no surprises.' },
                  { title: 'Put the Power in Your Hands', desc: 'From single-room lighting to multi-kilowatt inverters — we have the solution for your lifestyle and your wallet.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-4 p-4 rounded-2xl hover:bg-gray-50 hover:-translate-y-0.5 hover:shadow-sm border border-transparent hover:border-gray-100 transition-all duration-300">
                    <span className="mt-0.5 h-8 w-8 rounded-full bg-solar-flare-start/10 border border-solar-flare-start/20 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4 text-solar-flare-start" />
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

      {/* ============ TESTIMONIALS — Sunking 3 testimonials + Press logos ============ */}
      <section className="w-full bg-cloud-white py-16 sm:py-24">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">What Our Customers Say</p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-graphite">Trusted across Kenya</h2>
            <span aria-hidden="true" className="mt-4 block h-1 w-16 mx-auto rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { quote: 'Before, my grandkids were not able to study due to the kerosene lamp smell. Now with bright continuous light, they study for long hours.', name: 'Mwende Kathilu', role: 'Businesswoman · Machakos', initial: 'MK' },
              { quote: 'The lamp is very bright and makes my shop visible from afar. When electricity goes off in the market, I still have power. I feel on top of the world.', name: 'Alvin Muthini', role: 'Businessman · Nairobi', initial: 'AM' },
              { quote: 'My inverter has been a game changer — reliable during blackouts, and neighbours even come to charge phones at my place.', name: 'Margaret Bulimu', role: 'Businesswoman · Kisumu', initial: 'MB' },
            ].map((t) => (
              <div key={t.name} className="bg-white rounded-2xl p-6 sm:p-7 shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="flex gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 text-solar-flare-start fill-solar-flare-start" />
                  ))}
                </div>
                <p className="text-sm text-gray-600 leading-relaxed italic">&ldquo;{t.quote}&rdquo;</p>
                <div className="flex items-center gap-3 mt-5">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-br from-solar-flare-start to-solar-flare-end flex items-center justify-center text-xs font-bold text-deep-night shrink-0">{t.initial}</div>
                  <div>
                    <p className="font-bold text-sm text-graphite">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* As Seen In Press */}
          <div className="mt-14 text-center">
            <p className="text-xs font-semibold tracking-widest uppercase text-gray-400 mb-6">As Seen In the Press</p>
            <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-10 opacity-60">
              {['Forbes', 'CNN', 'Bloomberg', 'Financial Times'].map((name) => (
                <span key={name} className="text-sm sm:text-base font-bold tracking-tight text-gray-400">{name}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ============ CTA — Sunking: About / Work With Us split ============ */}
      <section className="w-full bg-deep-night py-16 sm:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div>
              <p className="text-sm font-semibold tracking-widest uppercase text-solar-flare-start mb-3">About KilowattX</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">Powering Africa&apos;s<br />clean energy future</h2>
              <span aria-hidden="true" className="mt-4 block h-1 w-16 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></span>
              <p className="text-gray-400 mt-4 text-sm sm:text-base leading-relaxed max-w-lg">
                KilowattX designs, distributes and finances solar solutions — from lanterns to multi-kilowatt systems — for households and businesses across Kenya and East Africa.
              </p>
              <Link href="/about" aria-label="Learn more about KilowattX" className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/10 border border-white/15 text-white text-sm font-semibold hover:bg-white/15 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                Learn more <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 sm:p-8">
              <h3 className="text-xl font-bold text-white">Work With Us</h3>
              <p className="text-sm text-gray-400 mt-2">Recognized for impact — join Kenya&apos;s leading solar collaboration platform.</p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link href="/care/technician/signup" aria-label="Become a KilowattX technician" className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end text-deep-night font-semibold text-sm shadow-md hover:shadow-lg hover:shadow-solar-flare-start/20 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
                  Become a Technician <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/invest" aria-label="Invest in KilowattX" className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white/10 border border-white/15 text-white font-semibold text-sm hover:bg-white/15 hover:-translate-y-0.5 transition-all duration-300 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-deep-night">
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
          className="fixed bottom-8 right-8 z-50 h-11 w-11 rounded-full bg-deep-night text-white shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-300 border border-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start focus-visible:ring-offset-2"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      {/* ============ FOOTER ============ */}
      <footer className="bg-deep-night text-gray-300">
        <div className="h-1 bg-gradient-to-r from-solar-flare-start to-solar-flare-end"></div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="col-span-2 lg:col-span-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-gradient-to-r from-solar-flare-start to-solar-flare-end p-1.5 rounded-lg"><Zap className="h-5 w-5 text-deep-night" /></div>
                <span className="text-xl font-bold text-white tracking-tight">KilowattX</span>
              </div>
              <p className="text-sm leading-relaxed max-w-md text-gray-400">Decentralizing energy access across Africa through blockchain, IoT, and community collaboration.</p>
              <div className="mt-6 space-y-2.5 text-sm">
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center"><Phone className="h-4 w-4 text-solar-flare-start" /></span> +254 796 820 013</p>
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center"><Mail className="h-4 w-4 text-solar-flare-start" /></span> info@kilowattx.com</p>
                <p className="flex items-center gap-2.5"><span className="h-8 w-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center"><MapPin className="h-4 w-4 text-solar-flare-start" /></span> Nairobi, Kenya</p>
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
