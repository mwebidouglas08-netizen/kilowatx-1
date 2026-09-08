'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Users, Leaf, Building2, Coins, Vote, BarChart3, ArrowRight, Zap, Sun, Shield, Globe, Package, Wrench, ChevronRight, Star, CheckCircle2, Home as HomeIcon, Phone, Mail, MapPin } from 'lucide-react';
import { Typewriter } from '@/components/Typewriter';

const HERO_PHRASES = [
  'Decentralizing Energy Access Across Africa',
  'Powering 600 Million Homes',
  'Clean Energy, Verified On-Chain',
  'Solar Made Verifiable & Tradeable',
  'Blockchain-Powered Smart Metering',
];

export default function Home() {
  return (
    <div className="flex flex-col items-center bg-gray-50">
      {/* ============ HERO ============ */}
      <section className="relative w-full min-h-[100vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image 
            src="https://images.pexels.com/photos/15751120/pexels-photo-15751120.jpeg?auto=compress&cs=tinysrgb&w=800" 
            alt="Engineer installing solar panels on rooftop in Africa" 
            fill
            className="object-cover animate-ken-burns"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/85 via-blue-900/65 to-indigo-900/75"></div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(59,130,246,0.25),_transparent_50%)]"></div>
        </div>

        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/15 rounded-full blur-3xl animate-float-slow"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-500/15 rounded-full blur-3xl animate-float-slow" style={{ animationDelay: '3s' }}></div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 text-center text-white pt-20 pb-16">
          <div className="inline-flex items-center gap-2 glass-dark px-5 py-2 rounded-full text-sm font-medium mb-8 animate-fade-in-up">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
            <span>Powering 102+ Verified Solar Partners Across East Africa</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-extrabold mb-6 leading-[1.1] tracking-tight animate-fade-in-up-delay-1">
            <span className="gradient-text block h-[1.2em] overflow-hidden">
              <Typewriter
                phrases={HERO_PHRASES}
                typingSpeed={70}
                deletingSpeed={35}
                pauseDuration={2200}
              />
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-200 max-w-3xl mx-auto mb-10 leading-relaxed animate-fade-in-up-delay-2">
            KilowattX combines IoT smart metering, blockchain transparency, and a collaborative solar partner network to turn clean energy into a verifiable, tradeable, and inclusive asset.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up-delay-3">
            <Link href="/dashboard" className="group bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition-all duration-300 shadow-2xl shadow-blue-500/30 flex items-center justify-center gap-2">
              Launch Dashboard <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/solar" className="glass-dark text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition-all duration-300 flex items-center justify-center gap-2">
              <Sun className="h-5 w-5" /> Explore Solar Hub
            </Link>
            <Link href="/care/technician/signup" className="bg-yellow-500 text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-yellow-400 transition-all duration-300 shadow-2xl shadow-yellow-500/30 flex items-center justify-center gap-2">
              <Wrench className="h-5 w-5" /> Become a Technician
            </Link>
          </div>
          <p className="text-slate-300 text-xs mt-3 animate-fade-in-up-delay-3">Households: create your personal home • Technicians: onboard via KYC & start earning</p>

          <div className="mt-16 grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl mx-auto animate-fade-in-up-delay-3">
            {[
              { value: '102+', label: 'Solar Partners' },
              { value: '150MW', label: 'Capacity Tracked' },
              { value: '45K', label: 'Tons CO₂ Avoided' },
            ].map((stat) => (
              <div key={stat.label} className="glass-dark rounded-xl p-4 text-center">
                <p className="text-3xl sm:text-4xl font-extrabold gradient-text">{stat.value}</p>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/40 rounded-full flex items-start justify-center p-1">
            <div className="w-1 h-2 bg-white/80 rounded-full"></div>
          </div>
        </div>
      </section>

      {/* ============ TRUSTED BY ============ */}
      <section className="w-full bg-white border-b border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <p className="text-center text-xs font-semibold text-gray-400 uppercase tracking-widest mb-6">Trusted by leading solar companies & institutions</p>
          <div className="flex flex-wrap justify-center items-center gap-x-10 gap-y-4 opacity-70">
            {['M-KOPA', 'd.light', 'SunCulture', 'Davis & Shirtliff', 'PowerGen', 'Sun King', 'Plexus Energy'].map((name) => (
              <span key={name} className="text-lg sm:text-xl font-bold text-gray-600 tracking-tight">{name}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURE ECOSYSTEM ============ */}
      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <span className="inline-block bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">The Complete Ecosystem</span>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">One Platform. <br className="sm:hidden" /><span className="gradient-text">Every Energy Need.</span></h2>
          <p className="text-gray-600 text-lg">From installation to investment, maintenance to monetization — KilowattX covers the entire solar lifecycle.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            { 
              icon: BarChart3, bgClass: 'bg-blue-600', title: 'Personal Energy Dashboard', 
              desc: 'Real-time, blockchain-verified consumption history, live usage tracking, and a tamper-proof audit trail.', 
              link: '/dashboard',
              img: 'https://images.pexels.com/photos/1599819/pexels-photo-1599819.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Sun, bgClass: 'bg-yellow-500', title: 'Solar Collaboration Hub', 
              desc: 'Connect with 91+ verified installers, co-invest in high-yield projects, and share leads to grow together.', 
              link: '/solar',
              img: 'https://images.pexels.com/photos/9893727/pexels-photo-9893727.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Wrench, bgClass: 'bg-indigo-600', title: 'KilowattX Care', 
              desc: 'Escrow-backed maintenance & repair. Verified technicians, transparent pricing, guaranteed workmanship.', 
              link: '/care',
              img: 'https://images.pexels.com/photos/9799706/pexels-photo-9799706.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Package, bgClass: 'bg-purple-600', title: 'B2B Bulk Buy', 
              desc: 'Pool purchasing power with other installers to unlock wholesale pricing on panels, inverters, and batteries.', 
              link: '/bulkbuy',
              img: 'https://images.pexels.com/photos/6572421/pexels-photo-6572421.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Leaf, bgClass: 'bg-green-600', title: 'Carbon Vault', 
              desc: 'Aggregate micro-contributions into tradeable carbon credits. Sell to corporates, earn Energy Cash.', 
              link: '/carbon',
              img: 'https://images.pexels.com/photos/9799706/pexels-photo-9799706.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Coins, bgClass: 'bg-amber-500', title: 'Fractional Solar NFTs', 
              desc: 'Tokenized solar infrastructure. Own a share of a solar farm and earn passive income from energy generated.', 
              link: '/nfts',
              img: 'https://images.pexels.com/photos/4148472/pexels-photo-4148472.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Vote, bgClass: 'bg-rose-600', title: 'Community Energy DAOs', 
              desc: 'Pool resources, collectively own infrastructure, and govern local micro-grids via decentralized voting.', 
              link: '/dao',
              img: 'https://images.pexels.com/photos/15751120/pexels-photo-15751120.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Building2, bgClass: 'bg-red-600', title: 'Utility Integration', 
              desc: 'Purchase electricity from providers like Kenya Power using stablecoins. Seamless, instant, transparent.', 
              link: '/utility',
              img: 'https://images.pexels.com/photos/371917/pexels-photo-371917.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
            { 
              icon: Shield, bgClass: 'bg-emerald-600', title: 'Smart Metering & IoT', 
              desc: 'Tamper-proof IoT meters record data on-chain. Generate verifiable carbon credits automatically.', 
              link: '/dashboard',
              img: 'https://images.pexels.com/photos/15751124/pexels-photo-15751124.jpeg?auto=compress&cs=tinysrgb&w=800'
            },
          ].map((item, idx) => (
            <Link key={idx} href={item.link} className="group relative bg-white rounded-2xl overflow-hidden border border-gray-100 card-premium">
              <div className="relative h-48 overflow-hidden">
                <Image src={item.img} alt={item.title} fill className="object-cover img-zoom" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <div className={`absolute top-4 left-4 ${item.bgClass} text-white p-2.5 rounded-xl shadow-lg`}>
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{item.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed mb-4">{item.desc}</p>
                <div className="flex items-center text-blue-600 font-semibold text-sm gap-1 group-hover:gap-2 transition-all">
                  Explore <ArrowRight className="h-4 w-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ DUAL PORTALS ============ */}
      <section className="max-w-7xl mx-auto px-4 w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="relative rounded-3xl overflow-hidden bg-slate-900 text-white p-8 flex flex-col justify-between min-h-[380px]">
            <Image src="https://images.pexels.com/photos/1599819/pexels-photo-1599819.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Household dashboard" fill className="object-cover opacity-20" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-3 py-1 rounded-full text-xs font-bold mb-4"><HomeIcon className="h-3 w-3" /> FOR HOUSEHOLDS</div>
              <h3 className="text-3xl font-extrabold mb-3">Your Personal Home</h3>
              <p className="text-slate-300 leading-relaxed">Create an account, track live energy use, bills, carbon savings, meter health, and get email updates on every milestone.</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-200">
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Personal details & meter overview</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Live usage, spending trends & audit trail</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-400 mt-0.5" /> Auto top-up, alerts & support</li>
              </ul>
            </div>
            <div className="relative z-10 mt-6 flex gap-3">
              <Link href="/dashboard" className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-100 flex items-center gap-2">Open My Home <ArrowRight className="h-4 w-4" /></Link>
              <span className="text-xs text-slate-400 self-center">Free • Email welcome on sign-up</span>
            </div>
          </div>

          <div className="relative rounded-3xl overflow-hidden bg-yellow-500 text-slate-900 p-8 flex flex-col justify-between min-h-[380px]">
            <Image src="https://images.pexels.com/photos/9799706/pexels-photo-9799706.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Technician at work" fill className="object-cover opacity-10" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-slate-900 text-white px-3 py-1 rounded-full text-xs font-bold mb-4"><Wrench className="h-3 w-3" /> FOR TECHNICIANS</div>
              <h3 className="text-3xl font-extrabold mb-3">Technician Portal</h3>
              <p className="text-slate-800 leading-relaxed">Onboard with KYC (ID required), get verified in 24-48h, access jobs, quote, complete work & get paid via M-Pesa.</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-800">
                <li className="flex gap-2"><Shield className="h-4 w-4 mt-0.5" /> KYC compulsory • admin reviewed</li>
                <li className="flex gap-2"><Wrench className="h-4 w-4 mt-0.5" /> Job board locked until verified</li>
                <li className="flex gap-2"><Globe className="h-4 w-4 mt-0.5" /> Email on every status update</li>
              </ul>
            </div>
            <div className="relative z-10 mt-6 flex gap-3 flex-wrap">
              <Link href="/care/technician/signup" className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-slate-800 flex items-center gap-2"><Users className="h-4 w-4" /> Create Technician Account</Link>
              <Link href="/care/technician" className="bg-white text-slate-900 px-6 py-3 rounded-xl font-bold hover:bg-slate-100">Go to Portal</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============ IMPACT STORY ============ */}
      <section className="relative w-full py-24 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image src="https://images.pexels.com/photos/9799762/pexels-photo-9799762.jpeg?auto=compress&cs=tinysrgb&w=800" alt="African community with solar" fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-900/95 to-slate-900/70"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="text-white">
            <span className="inline-block bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider border border-emerald-500/30">Our Impact</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold mb-6 leading-tight">
              Turning <span className="gradient-text">Sunlight</span> Into <br />Verifiable Wealth
            </h2>
            <p className="text-slate-300 text-lg leading-relaxed mb-8">
              Every kilowatt generated on KilowattX is tracked, verified, and monetized. From a single household solar panel to a 50kW community farm — we turn clean energy into a transparent, tradeable asset that benefits everyone.
            </p>
            
            <div className="grid grid-cols-2 gap-4 mb-8">
              {[
                { value: '600M+', label: 'Africans without reliable power' },
                { value: '$40B', label: 'Annual energy market opportunity' },
                { value: '75%', label: 'Revenue returned to users' },
                { value: '24/7', label: 'On-chain verification' },
              ].map((stat) => (
                <div key={stat.label} className="glass-dark rounded-xl p-4">
                  <p className="text-2xl sm:text-3xl font-extrabold gradient-text">{stat.value}</p>
                  <p className="text-xs text-slate-300 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>

            <Link href="/carbon" className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold transition shadow-lg shadow-emerald-600/30">
              See Our Carbon Impact <ArrowRight className="h-5 w-5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-[3/4] relative">
                <Image src="https://images.pexels.com/photos/15751120/pexels-photo-15751120.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Solar technician installing panels" fill className="object-cover" />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-square relative">
                <Image src="https://images.pexels.com/photos/9893729/pexels-photo-9893729.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Solar field at sunset" fill className="object-cover" />
              </div>
            </div>
            <div className="space-y-4 pt-8">
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-square relative">
                <Image src="https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Aerial view of solar farm" fill className="object-cover" />
              </div>
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-[3/4] relative">
                <Image src="https://images.pexels.com/photos/9799712/pexels-photo-9799712.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Wind and solar landscape" fill className="object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="max-w-7xl mx-auto py-20 sm:py-28 px-4 w-full">
        <div className="text-center mb-16 max-w-3xl mx-auto">
          <span className="inline-block bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1 rounded-full mb-4 uppercase tracking-wider">How It Works</span>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">From Panel to <span className="gradient-text">Profit</span></h2>
          <p className="text-gray-600 text-lg">A seamless journey from installation to monetization, powered by blockchain transparency.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'Install & Connect', desc: 'Partner with a verified solar installer from our hub of 91+ companies.', img: 'https://images.pexels.com/photos/15751120/pexels-photo-15751120.jpeg?auto=compress&cs=tinysrgb&w=800' },
            { step: '02', title: 'Track & Verify', desc: 'IoT smart meters record every kWh on-chain, creating immutable proof.', img: 'https://images.pexels.com/photos/9799712/pexels-photo-9799712.jpeg?auto=compress&cs=tinysrgb&w=800' },
            { step: '03', title: 'Aggregate & Mint', desc: 'Your energy joins the Carbon Vault, minting tradeable carbon credits.', img: 'https://images.pexels.com/photos/9799706/pexels-photo-9799706.jpeg?auto=compress&cs=tinysrgb&w=800' },
            { step: '04', title: 'Earn & Grow', desc: 'Sell credits to corporates. Earn Energy Cash. Reinvest in more solar.', img: 'https://images.pexels.com/photos/9893729/pexels-photo-9893729.jpeg?auto=compress&cs=tinysrgb&w=800' },
          ].map((item, idx) => (
            <div key={idx} className="relative group">
              <div className="relative h-64 rounded-2xl overflow-hidden mb-4">
                <Image src={item.img} alt={item.title} fill className="object-cover img-zoom" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/30 to-transparent"></div>
                <div className="absolute top-4 left-4 text-5xl font-extrabold text-white/30">{item.step}</div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{item.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{item.desc}</p>
              {idx < 3 && (
                <div className="hidden md:block absolute top-32 -right-3 text-blue-400 z-10">
                  <ChevronRight className="h-6 w-6" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ============ TESTIMONIAL / CTA ============ */}
      <section className="relative w-full py-24 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image src="https://images.pexels.com/photos/15751131/pexels-photo-15751131.jpeg?auto=compress&cs=tinysrgb&w=800" alt="Clean energy landscape" fill className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/95 via-indigo-900/90 to-slate-900/95"></div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 text-center text-white">
          <div className="flex justify-center mb-6">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-6 w-6 text-yellow-400 fill-yellow-400" />
            ))}
          </div>
          <blockquote className="text-2xl sm:text-3xl font-medium leading-relaxed mb-8 italic">
            "KilowattX transformed our solar business. We pooled resources with 12 other installers to buy panels at 22% below retail, and the Carbon Vault generated an extra $4,200 in revenue last quarter."
          </blockquote>
          <div className="flex items-center justify-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center text-xl font-bold">JM</div>
            <div className="text-left">
              <p className="font-bold text-lg">James Mwangi</p>
              <p className="text-slate-300 text-sm">CEO, Sunspot Energy • Nairobi</p>
            </div>
          </div>

          <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/dashboard" className="bg-white text-slate-900 px-8 py-4 rounded-xl font-bold hover:bg-slate-100 transition shadow-2xl flex items-center justify-center gap-2">
              Start Your Journey <ArrowRight className="h-5 w-5" />
            </Link>
            <Link href="/solar" className="glass-dark text-white px-8 py-4 rounded-xl font-bold hover:bg-white/20 transition flex items-center justify-center gap-2">
              <CheckCircle2 className="h-5 w-5" /> Join as Partner
            </Link>
          </div>
        </div>
      </section>

      {/* ============ INVESTOR CTA ============ */}
      <section className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white py-16 w-full">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <p className="text-emerald-200 text-sm font-semibold uppercase tracking-widest mb-4">For Investors</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">Back Africa's Clean Energy Transition</h2>
          <p className="text-emerald-100 text-lg max-w-2xl mx-auto mb-8">
            600M+ Africans lack reliable power. KilowattX combines IoT, blockchain, and verified solar partnerships to solve this at scale.
          </p>
          <Link href="/invest" className="inline-flex items-center gap-2 bg-white text-emerald-700 px-8 py-4 rounded-xl font-bold hover:bg-emerald-50 transition shadow-2xl">
            View Investment Opportunities <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className="bg-slate-900 text-slate-300 py-16 w-full">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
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
              <li><Link href="/invest" className="hover:text-white transition font-semibold text-emerald-400">Invest in KilowattX</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 text-sm uppercase tracking-wider">Company</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact</Link></li>
              <li><Link href="/faq" className="hover:text-white transition">FAQ</Link></li>
              <li><Link href="/care/technician/signup" className="hover:text-white transition">Become a Technician</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 pt-6 border-t border-slate-800">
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
