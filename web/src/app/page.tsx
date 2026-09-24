'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Zap, Sun, Wrench, Leaf, Coins, Vote, Building2, Shield, ArrowRight, CheckCircle2, Phone, Mail, MapPin, Star, ChevronRight, BarChart3, Package, Users, Home as HomeIcon, Globe, ArrowUp } from 'lucide-react';
import { CountUp } from '@/components/TextAnimation';

export default function Home() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="flex flex-col items-center bg-gray-50">
      {/* ============ HERO ============ */}
      <section className="relative w-full min-h-[100dvh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0 bg-slate-900">
          <Image 
            src="https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800"
            alt="Solar panels under blue sky" 
            fill
            className="object-cover"
            priority
            sizes="100vw"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/85 via-slate-900/70 to-blue-900/50"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(59,130,246,0.15),_transparent_60%)]"></div>
        </div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 text-center text-white pt-20 sm:pt-24 pb-12 sm:pb-16">
          <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-400/30 px-5 py-2 rounded-full text-sm font-medium mb-8 animate-fade-in backdrop-blur-sm shadow-lg shadow-emerald-900/20">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            <span>Powering 102+ Verified Solar Partners Across East Africa</span>
          </div>
          
          <h1 className="text-3xl sm:text-5xl lg:text-7xl font-extrabold mb-6 leading-[1.15] tracking-tight animate-fade-in">
            Decentralizing Energy<br />
            <span className="bg-gradient-to-r from-emerald-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent">Access Across Africa</span>
          </h1>
          
          <p className="text-base sm:text-xl text-slate-200 max-w-3xl mx-auto mb-8 leading-relaxed px-2 animate-fade-in-delay-1">
            IoT smart metering, blockchain transparency, and a collaborative solar partner network — turning clean energy into a verifiable, tradeable, and inclusive asset for every household.
          </p>
          
          <div className="flex flex-col items-center gap-3 animate-fade-in-delay-2">
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <Link href="/dashboard" className="group bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all duration-300 shadow-xl shadow-white/10 flex items-center justify-center gap-2 text-base min-w-[200px] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-900">
                Launch Dashboard <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/solar" className="bg-white/10 backdrop-blur-sm border border-white/20 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 hover:border-white/30 transition-all duration-300 flex items-center justify-center gap-2 text-base min-w-[200px] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-slate-900">
                <Sun className="h-5 w-5" /> Explore Solar Hub
              </Link>
            </div>
            <Link href="/care/enhanced" className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors group/link">
              <Wrench className="h-3.5 w-3.5" /> Need a technician? <span className="underline underline-offset-4 group-hover/link:text-emerald-300">Find verified pros near you</span> <ArrowRight className="h-3.5 w-3.5 group-hover/link:translate-x-0.5 transition-transform" />
            </Link>
          </div>
          <p className="text-white/40 text-[11px] mt-4 tracking-wide uppercase">Households: create your personal home &nbsp;·&nbsp; Technicians: onboard via KYC & start earning</p>

          <div className="mt-12 sm:mt-16 grid grid-cols-3 gap-2 sm:gap-4 max-w-3xl mx-auto animate-fade-in-delay-3">
            {[
              { value: '102+', label: 'Solar Partners', sublabel: 'Verified installers' },
              { value: '150MW', label: 'Capacity Tracked', sublabel: 'On-chain verified' },
              { value: '45K', label: 'Tons CO₂ Avoided', sublabel: 'Via Carbon Vault' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl p-4 sm:p-5 text-center hover:bg-white/15 transition-colors">
                <p className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-white">{stat.value}</p>
                <p className="text-[11px] sm:text-sm font-semibold text-white mt-1">{stat.label}</p>
                <p className="text-[10px] sm:text-xs text-white/50 mt-0.5 hidden sm:block">{stat.sublabel}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ TRUSTED BY ============ */}
      <section className="w-full bg-white border-b border-gray-100 py-10">
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-center text-xs font-semibold text-gray-400 uppercase tracking-widest mb-8">Trusted by leading solar companies & institutions</p>
          <div className="flex flex-wrap justify-center items-center gap-x-12 gap-y-6">
            {[
              { name: 'M-KOPA', domain: 'm-kopa.com' },
              { name: 'd.light', domain: 'dlight.com' },
              { name: 'SunCulture', domain: 'sunculture.com' },
              { name: 'Davis & Shirtliff', domain: 'davishirtliff.com' },
              { name: 'PowerGen', domain: 'powergen.com' },
              { name: 'Sun King', domain: 'sunking.com' },
            ].map((co) => (
              <div key={co.name} className="flex items-center gap-2.5 bg-gray-50/80 rounded-xl px-5 py-2.5 border border-gray-100 hover:bg-white hover:shadow-sm transition-all duration-300">
                <img
                  src={`https://logo.clearbit.com/${co.domain}`}
                  alt={`${co.name} logo`}
                  className="h-7 w-auto object-contain trusted-logo"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <span className="text-sm font-semibold text-gray-500">{co.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURES GRID ============ */}
      <section className="max-w-7xl mx-auto py-20 lg:py-28 px-4 sm:px-6 w-full">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <span className="inline-block bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">The Complete Ecosystem</span>
          <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">One Platform. Every Energy Need.</h2>
          <p className="text-gray-600 text-lg">From installation to investment, maintenance to monetization — KilowattX covers the entire solar lifecycle.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { 
              icon: BarChart3, bgClass: 'bg-blue-600', title: 'Personal Energy Dashboard', 
              desc: 'Real-time, blockchain-verified consumption history, live usage tracking, and a tamper-proof audit trail.', 
              link: '/dashboard',
              img: 'https://images.pexels.com/photos/1599819/pexels-photo-1599819.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Sun, bgClass: 'bg-yellow-500', title: 'Solar Collaboration Hub', 
              desc: 'Connect with 102+ verified installers, co-invest in high-yield projects, and share leads to grow together.', 
              link: '/solar',
              img: 'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Wrench, bgClass: 'bg-indigo-600', title: 'KilowattX Care', 
              desc: 'Escrow-backed maintenance & repair. Verified technicians, transparent pricing, guaranteed workmanship.', 
              link: '/care',
              img: 'https://images.pexels.com/photos/257736/pexels-photo-257736.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            },
            { 
              icon: Package, bgClass: 'bg-purple-600', title: 'B2B Bulk Buy', 
              desc: 'Pool purchasing power with other installers to unlock wholesale pricing on panels, inverters, and batteries.', 
              link: '/bulkbuy',
              img: 'https://images.pexels.com/photos/9799727/pexels-photo-9799727.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Leaf, bgClass: 'bg-green-600', title: 'Carbon Vault', 
              desc: 'Aggregate micro-contributions into tradeable carbon credits. Sell to corporates, earn Energy Cash.', 
              link: '/carbon',
              img: 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            },
            { 
              icon: Coins, bgClass: 'bg-amber-500', title: 'Fractional Solar NFTs', 
              desc: 'Tokenized solar infrastructure. Own a share of a solar farm and earn passive income from energy generated.', 
              link: '/nfts',
              img: 'https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Vote, bgClass: 'bg-rose-600', title: 'Community Energy DAOs', 
              desc: 'Pool resources, collectively own infrastructure, and govern local micro-grids via decentralized voting.', 
              link: '/dao',
              img: 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            },
            { 
              icon: Building2, bgClass: 'bg-red-600', title: 'Utility Integration', 
              desc: 'Purchase electricity from providers like Kenya Power using stablecoins. Seamless, instant, transparent.', 
              link: '/utility',
              img: 'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            },
            { 
              icon: Shield, bgClass: 'bg-emerald-600', title: 'Smart Metering & IoT', 
              desc: 'Tamper-proof IoT meters record data on-chain. Generate verifiable carbon credits automatically.', 
              link: '/dashboard',
              img: 'https://images.pexels.com/photos/414860/pexels-photo-414860.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1'
            },
          ].map((item, idx) => (
            <Link key={idx} href={item.link} className="group bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="relative h-48 overflow-hidden">
                <Image src={item.img} alt={item.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"></div>
                <div className={`absolute top-4 left-4 ${item.bgClass} text-white p-2.5 rounded-xl shadow-lg`}>
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed mb-4">{item.desc}</p>
                <div className="flex items-center text-blue-600 font-semibold text-sm gap-1 group-hover:gap-2 transition-all">
                  Learn More <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ DUAL PORTALS ============ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl overflow-hidden bg-slate-900 text-white p-8 flex flex-col justify-between min-h-[380px]">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-xs font-bold mb-4"><HomeIcon className="h-3 w-3" /> FOR HOUSEHOLDS</div>
              <h3 className="text-3xl font-extrabold mb-3">Your Personal Home</h3>
              <p className="text-slate-300 text-base leading-relaxed">Create an account, track live energy use, bills, carbon savings, meter health, and get email updates on every milestone.</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-200">
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Personal details & meter overview</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Live usage, spending trends & audit trail</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Auto top-up, alerts & support</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/dashboard" className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-100 flex items-center justify-center gap-2 text-sm">Open My Home <ArrowRight className="h-4 w-4" /></Link>
              <span className="text-xs text-slate-400 sm:self-center text-center">Free &bull; Email welcome on sign-up</span>
            </div>
          </div>

          <div className="rounded-3xl overflow-hidden bg-blue-600 text-white p-8 flex flex-col justify-between min-h-[380px]">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-xs font-bold mb-4"><Wrench className="h-3 w-3" /> FOR TECHNICIANS</div>
              <h3 className="text-3xl font-extrabold mb-3">Technician Portal</h3>
              <p className="text-blue-100 text-base leading-relaxed">Onboard with KYC (ID required), get verified in 24-48h, access jobs, quote, complete work & get paid via M-Pesa.</p>
              <ul className="mt-4 space-y-2 text-sm text-blue-100">
                <li className="flex gap-2"><Shield className="h-4 w-4 mt-0.5" /> KYC compulsory &bull; admin reviewed</li>
                <li className="flex gap-2"><Wrench className="h-4 w-4 mt-0.5" /> Job board locked until verified</li>
                <li className="flex gap-2"><Globe className="h-4 w-4 mt-0.5" /> Email on every status update</li>
              </ul>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link href="/care/technician/signup" className="bg-white text-blue-600 px-6 py-3 rounded-xl font-bold hover:bg-blue-50 flex items-center justify-center gap-2 text-sm"><Users className="h-4 w-4" /> Create Account</Link>
              <Link href="/care/technician" className="bg-white/10 border border-white/30 text-white px-6 py-3 rounded-xl font-bold hover:bg-white/20 text-sm text-center">Go to Portal</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="max-w-7xl mx-auto py-20 lg:py-28 px-4 sm:px-6 w-full">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <span className="inline-block bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">How It Works</span>
          <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">From Panel to Profit</h2>
          <p className="text-gray-600 text-lg">A seamless journey from installation to monetization, powered by blockchain transparency.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'Install & Connect', desc: 'Partner with a verified solar installer from our hub of 102+ companies.' },
            { step: '02', title: 'Track & Verify', desc: 'IoT smart meters record every kWh on-chain, creating immutable proof.' },
            { step: '03', title: 'Aggregate & Mint', desc: 'Your energy joins the Carbon Vault, minting tradeable carbon credits.' },
            { step: '04', title: 'Earn & Grow', desc: 'Sell credits to corporates. Earn Energy Cash. Reinvest in more solar.' },
          ].map((item, idx) => (
            <div key={idx} className="relative">
              <div className="w-14 h-14 bg-blue-600 text-white rounded-full flex items-center justify-center text-xl font-bold mb-4 shadow-lg shadow-blue-600/30">
                {item.step}
              </div>
              {idx < 3 && (
                <div className="hidden lg:block absolute top-7 left-16 w-8">
                  <ChevronRight className="h-6 w-6 text-blue-300" />
                </div>
              )}
              <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============ CTA SECTION ============ */}
      <section className="relative w-full py-24 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image src="https://images.pexels.com/photos/1470171/pexels-photo-1470171.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=1" alt="Solar panels landscape" fill className="object-cover" />
          <div className="absolute inset-0 bg-slate-900/85"></div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center text-white">
          <div className="flex justify-center mb-6">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-6 w-6 text-yellow-400 fill-yellow-400" />
            ))}
          </div>
          <blockquote className="text-2xl lg:text-3xl font-medium leading-relaxed mb-8 italic">
            &ldquo;KilowattX transformed our solar business. We pooled resources with 12 other installers to buy panels at 22% below retail, and the Carbon Vault generated an extra $4,200 in revenue last quarter.&rdquo;
          </blockquote>
          <div className="flex items-center justify-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-xl font-bold">JM</div>
            <div className="text-left">
              <p className="font-bold text-lg">James Mwangi</p>
              <p className="text-slate-300 text-sm">CEO, Sunspot Energy &bull; Nairobi</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dashboard" className="bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition shadow-2xl flex items-center justify-center gap-2 text-base">
              Start Your Journey <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/solar" className="bg-white/10 border border-white/30 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition flex items-center justify-center gap-2 text-base">
              <CheckCircle2 className="h-5 w-5" /> Join as Partner
            </Link>
          </div>
        </div>
      </section>

      {/* ============ SCROLL TO TOP ============ */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 z-50 bg-white text-slate-900 p-3.5 rounded-full shadow-lg hover:shadow-xl border border-gray-200 transition-all duration-300 hover:-translate-y-1 back-to-top"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      {/* ============ FOOTER ============ */}
      <footer className="bg-slate-900 text-slate-300 py-16 w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="bg-blue-600 p-1.5 rounded-lg"><Zap className="h-5 w-5 text-white" /></div>
              <span className="text-xl font-bold text-white">KilowattX</span>
            </div>
            <p className="text-sm leading-relaxed max-w-md mb-4">Decentralizing energy access across Africa through blockchain, IoT, and community collaboration.</p>
            <div className="space-y-2 text-sm">
              <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-blue-400" /> +254 796 820 013</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-blue-400" /> info@kilowattx.com</p>
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-blue-400" /> Nairobi, Kenya</p>
            </div>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/dashboard" className="hover:text-white transition">Dashboard</Link></li>
              <li><Link href="/solar" className="hover:text-white transition">Solar Hub</Link></li>
              <li><Link href="/care" className="hover:text-white transition">KilowattX Care</Link></li>
              <li><Link href="/carbon" className="hover:text-white transition">Carbon Vault</Link></li>
              <li><Link href="/bulkbuy" className="hover:text-white transition">Bulk Buy</Link></li>
              <li><Link href="/nfts" className="hover:text-white transition">Solar NFTs</Link></li>
              <li><Link href="/dao" className="hover:text-white transition">Energy DAO</Link></li>
              <li><Link href="/utility" className="hover:text-white transition">Utility</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact</Link></li>
              <li><Link href="/faq" className="hover:text-white transition">FAQ</Link></li>
              <li><Link href="/care/technician/signup" className="hover:text-white transition">Become a Technician</Link></li>
              <li><Link href="/invest" className="hover:text-emerald-400 transition font-semibold text-emerald-400">Invest in KilowattX</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1"><Shield className="h-3 w-3" /> Blockchain Verified</span>
              <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> 102+ Partners</span>
              <span className="flex items-center gap-1"><Leaf className="h-3 w-3" /> Carbon Positive</span>
            </div>
            <p className="text-xs text-slate-500">&copy; 2026 KilowattX. Decentralizing energy, one block at a time.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
