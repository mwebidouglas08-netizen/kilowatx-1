'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CountUp } from '@/components/TextAnimation';
import { InvestorListBanner } from '@/components/InvestorListBanner';
import {
  Zap,
  Phone,
  Mail,
  MapPin,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Facebook,
  Instagram,
  Linkedin,
  ShieldCheck,
  Sparkles,
  Leaf,
  Wrench,
} from 'lucide-react';

/* Real HD images — all verified Pexels 200 OK (no AI imagery) */
const HERO_IMAGE = 'https://images.pexels.com/photos/25856874/pexels-photo-25856874.jpeg?auto=compress&cs=tinysrgb&w=1920&dpr=1';
const IMG_HOME = 'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=800';
const IMG_TECH = 'https://images.pexels.com/photos/9875441/pexels-photo-9875441.jpeg?auto=compress&cs=tinysrgb&w=800';
const IMG_WORK = 'https://images.pexels.com/photos/8853500/pexels-photo-8853500.jpeg?auto=compress&cs=tinysrgb&w=800';
const IMG_STREET = 'https://images.pexels.com/photos/3184291/pexels-photo-3184291.jpeg?auto=compress&cs=tinysrgb&w=800';
const IMG_CTA = 'https://images.pexels.com/photos/1036936/pexels-photo-1036936.jpeg?auto=compress&cs=tinysrgb&w=800';

export default function Home() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="flex flex-col items-center bg-white text-[#1b1b1b] font-sans">
      {/* ================= HERO — full-bleed real photo with editorial gradient & trust strip ================= */}
      <section className="relative w-full min-h-[82vh] lg:min-h-[86vh] flex flex-col justify-between overflow-hidden bg-olive-deep">
        <div className="absolute inset-0">
          <Image
            src={HERO_IMAGE}
            alt="A woman crouching over a smoky open wood fire cooking outdoors in daylight — the daily energy struggle in Africa"
            fill
            className="object-cover"
            priority
            sizes="100vw"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />
        </div>

        <div className="relative z-10 flex-1 flex items-center justify-center">
          <div className="max-w-5xl mx-auto px-6 text-center text-white py-20 sm:py-28">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-semibold tracking-wide text-white/95 mb-6">
              <Sparkles className="h-3.5 w-3.5 text-solar-flare-start" aria-hidden="true" />
              <span>Clean Energy Infrastructure for East Africa</span>
            </div>

            <h1 className="font-heading font-bold text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[1.05]">
              KilowattX
            </h1>
            <p className="font-sans italic font-light text-xl sm:text-2xl lg:text-3xl mt-4 text-white/95 max-w-2xl mx-auto">
              Powering sustainable futures through clean energy.
            </p>
            <p className="mt-4 text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed hidden sm:block">
              Verified solar technicians, escrow-protected payments, smart metering, and carbon credit ownership — unified in one transparent platform.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/dashboard"
                aria-label="Get started with your KilowattX dashboard"
                className="inline-flex items-center justify-center gap-2 px-9 py-4 rounded-[48px] bg-olive text-white font-bold text-sm sm:text-base hover:bg-olive-deep transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/25 min-w-[210px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/30"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/care/enhanced"
                aria-label="Find a verified solar technician near you"
                className="inline-flex items-center justify-center px-9 py-4 rounded-[48px] bg-white text-olive-deep font-bold text-sm sm:text-base hover:bg-[#f6f6f6] transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/20 min-w-[210px] focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/30"
              >
                Find a Technician
              </Link>
            </div>
          </div>
        </div>

        {/* Desktop Hero Trust Strip */}
        <div className="relative z-10 hidden md:block border-t border-white/15 bg-black/35 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-6 py-4 grid grid-cols-3 gap-6 text-white/90 text-sm">
            <div className="flex items-center justify-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-olive-soft shrink-0" aria-hidden="true" />
              <span><strong className="text-white">Escrow-Protected</strong> solar repairs &amp; installs</span>
            </div>
            <div className="flex items-center justify-center gap-2.5 border-x border-white/15">
              <Wrench className="h-4 w-4 text-olive-soft shrink-0" aria-hidden="true" />
              <span><strong className="text-white">102+ Verified</strong> solar partners across Kenya</span>
            </div>
            <div className="flex items-center justify-center gap-2.5">
              <Leaf className="h-4 w-4 text-olive-soft shrink-0" aria-hidden="true" />
              <span><strong className="text-white">45K+ Tons CO₂</strong> tracked &amp; avoided on-chain</span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= WHO WE ARE — 2-column editorial layout on desktop ================= */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 text-center lg:text-left">
              <h2 className="font-heading font-bold text-xs sm:text-sm uppercase tracking-[1.4px] text-olive mb-4">
                Who We Are
              </h2>
              <h3 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-ink leading-[1.15]">
                Making clean energy something every family can see, trust, and earn from.
              </h3>
              <p className="mt-5 text-base sm:text-lg leading-[1.8] text-[#333333]">
                KilowattX is a Nairobi-based clean energy platform that connects households with{' '}
                <strong className="font-bold text-ink">verified solar technicians</strong>, protects every payment through{' '}
                <strong className="font-bold text-ink">escrow</strong>, and turns the energy your home generates into{' '}
                <strong className="font-bold text-ink">carbon credits and real ownership</strong>.
              </p>
              <Link
                href="/about"
                aria-label="Find out more about KilowattX"
                className="mt-8 inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-[48px] border-2 border-olive text-olive font-bold text-sm hover:bg-olive hover:text-white transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2"
              >
                Find out more <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Escrow-First Trust',
                  desc: 'Payments are held securely and released only after you inspect and approve the work.',
                },
                {
                  icon: Wrench,
                  title: 'GIS-Matched Fundis',
                  desc: 'Every technician is KYC-verified and matched to your exact location and system type.',
                },
                {
                  icon: Leaf,
                  title: 'Household Carbon Value',
                  desc: 'Turn everyday solar generation into verifiable carbon credits and shared community wealth.',
                },
                {
                  icon: Zap,
                  title: 'Live Smart Metering',
                  desc: 'Track usage, savings, and on-chain audit trails from your phone or desktop in real time.',
                },
              ].map((pillar) => (
                <div
                  key={pillar.title}
                  className="p-6 rounded-2xl bg-[#f9faf7] border border-[#e6ebe0] hover:border-olive/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-olive/10 text-olive flex items-center justify-center mb-4">
                    <pillar.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h4 className="font-heading font-bold text-base text-ink">{pillar.title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-[#525252]">{pillar.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= THE CHALLENGES — polished desktop cards ================= */}
      <section className="w-full bg-warmpaper py-16 sm:py-24 border-y border-[#eceee9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-16">
            <p className="font-heading font-bold text-xs uppercase tracking-[1.4px] text-olive mb-3">
              Why We Exist
            </p>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-ink">
              The Challenges
            </h2>
            <p className="mt-3 text-[#525252] text-base">
              Every day we work to solve three problems that keep Kenyan families in the dark.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
            {[
              {
                img: IMG_HOME,
                alt: 'Solar farm rows at golden hour',
                tag: '01 · Access',
                title: 'Energy Poverty',
                body: (
                  <>
                    In Kenya, <strong className="font-bold text-ink">most households</strong> still burn expensive kerosene or sit through <strong className="font-bold text-ink">daily blackouts</strong>. Going solar means buying alone at full retail — a cost many families simply cannot carry.
                  </>
                ),
              },
              {
                img: IMG_TECH,
                alt: 'Technician carrying a solar panel on a rooftop',
                tag: '02 · Reliability',
                title: 'Untrusted Repairs',
                body: (
                  <>
                    Finding a reliable fundi is a gamble: <strong className="font-bold text-ink">no verification, no fair pricing, no recourse</strong>. A bad repair can silence a whole home system for months.
                  </>
                ),
              },
              {
                img: IMG_WORK,
                alt: 'Two workers installing solar equipment',
                tag: '03 · Equity',
                title: 'Locked-Out Value',
                body: (
                  <>
                    Rooftops generate value nobody can see. <strong className="font-bold text-ink">Carbon credits, bulk savings and shared ownership</strong> stay reserved for big companies — never ordinary families.
                  </>
                ),
              },
            ].map((item) => (
              <article
                key={item.title}
                className="group bg-white rounded-2xl overflow-hidden border border-[#e5e7eb] shadow-soft hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col"
              >
                <div className="relative w-full aspect-[4/3] overflow-hidden bg-warmpaper">
                  <Image
                    src={item.img}
                    alt={item.alt}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[11px] font-bold uppercase tracking-wider text-olive-deep">
                    {item.tag}
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-heading font-bold text-xl tracking-tight text-ink mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-[1.75] text-[#404040]">{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HUMAN QUOTE — framed editorial testimonial ================= */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <figure className="relative rounded-3xl bg-[#f9faf7] border border-[#e6ebe0] px-8 py-12 sm:px-14 sm:py-16 text-center">
            <span
              aria-hidden="true"
              className="font-heading text-6xl text-olive/25 leading-none select-none block mb-2"
            >
              &ldquo;
            </span>
            <blockquote className="font-sans italic text-xl sm:text-2xl leading-[1.65] text-[#262626]">
              When my inverter broke, a KilowattX technician was at my door the next morning. He fixed it, the payment was held in escrow until I approved the work, and I knew the price was fair before he even arrived.
            </blockquote>
            <figcaption className="mt-7 text-[#525252] text-sm">
              <span className="font-bold text-ink">Mwende Kathilu</span> &middot; Household Customer, Machakos
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ================= SEE KILOWATTX IN ACTION — elevated interactive cards ================= */}
      <section className="w-full bg-warmpaper py-16 sm:py-24 border-y border-[#eceee9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-16">
            <p className="font-heading font-bold text-xs uppercase tracking-[1.4px] text-olive mb-3">
              Platform Experience
            </p>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-ink">
              See KilowattX in Action
            </h2>
            <p className="mt-3 text-[#525252] text-base">
              One platform for the whole journey — from your meter to your money.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
            {[
              {
                href: '/dashboard',
                cta: 'Open your dashboard',
                title: 'Know Your Power',
                desc: 'A personal dashboard that shows live usage, spending trends and carbon savings from your own meter.',
                img: IMG_STREET,
                alt: 'People gathered together reviewing something together',
              },
              {
                href: '/care',
                cta: 'Request a repair',
                title: 'Trusted Care, Anytime',
                desc: 'Verified, GIS-matched technicians quote transparently and get paid only over escrow you approve.',
                img: IMG_CTA,
                alt: 'Green landscape representing sustainable energy',
              },
              {
                href: '/bulkbuy',
                cta: 'Join bulk buying',
                title: 'Buy Together, Pay Less',
                desc: 'Pool demand with other households and unlock wholesale prices on panels, inverters and batteries.',
                img: IMG_HOME,
                alt: 'Solar panels arranged for community purchase',
              },
            ].map((card) => (
              <Link
                key={card.href}
                href={card.href}
                aria-label={`${card.title} — ${card.cta}`}
                className="group bg-white rounded-2xl overflow-hidden border border-[#e5e7eb] shadow-soft hover:shadow-lg hover:border-olive/50 hover:-translate-y-1 flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2 transition-all duration-300"
              >
                <div className="relative w-full aspect-[3/2] overflow-hidden">
                  <Image
                    src={card.img}
                    alt={card.alt}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-heading font-bold text-xl tracking-tight text-ink">{card.title}</h3>
                  <p className="text-sm leading-[1.75] text-[#404040] mt-2.5 flex-1">{card.desc}</p>
                  <span className="mt-5 pt-4 border-t border-[#f0f0f0] inline-flex items-center justify-between text-sm font-bold text-olive group-hover:text-olive-deep transition-colors">
                    <span>{card.cta}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ================= WHAT YOU GET — crisp 2-column desktop feature grid ================= */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="font-heading font-bold text-xs uppercase tracking-[1.4px] text-olive mb-3">
              Built for Scale
            </p>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-ink">
              What KilowattX Gives You
            </h2>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: 'Verified technicians matched to your exact location and skill need.', href: '/care/enhanced' },
              { label: 'Escrow payments — your money moves only when you approve the job.', href: '/care' },
              { label: 'Live meter tracking with a tamper-proof, blockchain-verified audit trail.', href: '/dashboard' },
              { label: 'Carbon credits earned from your own generated energy.', href: '/carbon' },
              { label: 'Bulk buying, fractional solar NFTs and a community energy DAO.', href: '/nfts' },
              { label: 'Utility payments via M-Pesa, stablecoins and nine African currencies.', href: '/utility' },
            ].map((line) => (
              <li key={line.href}>
                <Link
                  href={line.href}
                  className="group flex items-start gap-3.5 p-5 rounded-2xl bg-[#f9faf7] border border-[#e6ebe0] hover:border-olive/50 hover:bg-white hover:shadow-sm transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive"
                >
                  <CheckCircle2 className="h-5 w-5 text-olive shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="text-sm sm:text-base text-[#262626] leading-[1.65] group-hover:text-ink">
                    {line.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ================= OUR NETWORK — rounded partner showcase ================= */}
      <section className="w-full bg-warmpaper py-16 sm:py-24 border-t border-[#eceee9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-center tracking-tight mb-10 sm:mb-12 text-ink">
            Our Network
          </h2>
          <div className="rounded-2xl overflow-hidden border border-[#e5e7eb] bg-white shadow-soft grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
            {[
              { name: 'M-KOPA', domain: 'm-kopa.com' },
              { name: 'd.light', domain: 'dlight.com' },
              { name: 'SunCulture', domain: 'sunculture.com' },
              { name: 'Davis & Shirtliff', domain: 'davishirtliff.com' },
              { name: 'PowerGen', domain: 'powergen-renewable-energy.com' },
              { name: 'Sun King', domain: 'sunking.com' },
            ].map((co, idx) => (
              <div
                key={`${co.name}-${idx}`}
                className="flex items-center justify-center gap-2.5 border-b border-r border-[#eceee9] px-4 py-6 hover:bg-[#f9faf7] transition-colors duration-200"
              >
                <img
                  src={`https://logo.clearbit.com/${co.domain}`}
                  alt={`${co.name} logo`}
                  className="h-7 w-auto object-contain grayscale opacity-80"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                <span className="text-sm font-semibold text-[#525252]">{co.name}</span>
              </div>
            ))}
            <a
              href="https://investorlist.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit InvestorList — curated global investor directory for startup founders (opens in a new tab)"
              className="group col-span-2 sm:col-span-3 lg:col-span-1 flex items-center justify-center gap-1.5 border-b border-r border-[#eceee9] px-4 py-6 bg-[#f6f8f3] hover:bg-olive hover:text-white transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-inset"
            >
              <span className="text-sm font-bold text-olive-deep group-hover:text-white transition-colors">
                InvestorList
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 text-olive group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </section>

      {/* ================= INVESTORLIST — featured founder & investor directory ================= */}
      <InvestorListBanner variant="light" />

      {/* ================= IMPACT — elevated olive band with subtle stat cards ================= */}
      <section className="w-full bg-gradient-to-br from-olive-deep via-olive to-olive-dark py-16 sm:py-24 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight mb-3">Our Impact</h2>
          <p className="text-white/80 max-w-xl mx-auto mb-12 sm:mb-14">
            Built with Kenyan partners, measured in what matters.
          </p>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {[
              { value: 102, suffix: '+', label: 'VERIFIED SOLAR PARTNERS' },
              { value: 150, suffix: 'MW', label: 'CAPACITY TRACKED ON-CHAIN' },
              { value: 45, suffix: 'K', label: 'TONS OF CO₂ AVOIDED' },
              { value: 31, suffix: 'K+', label: 'SOLAR PRODUCTS INDEXED' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-7"
              >
                <dd className="font-heading font-bold text-4xl sm:text-5xl tracking-tight">
                  <CountUp end={stat.value} suffix={stat.suffix} duration={1800} />
                </dd>
                <dt className="text-[11px] font-bold uppercase tracking-[1px] text-white/80 mt-2.5">
                  {stat.label}
                </dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ================= JOIN US — clean 2-column split card on desktop ================= */}
      <section className="w-full bg-white py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#f9faf7] border border-[#e6ebe0] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 text-center lg:text-left">
              <p className="font-heading font-bold text-xs uppercase tracking-[1.4px] text-olive mb-3">
                Get Started Today
              </p>
              <h2 className="font-heading font-bold text-3xl sm:text-4xl tracking-tight text-ink leading-tight">
                Homes and technicians &mdash; start today
              </h2>
              <p className="mt-4 text-[#525252] text-base leading-relaxed">
                Household members can create an account and link a meter in minutes. Technicians can apply for KYC and get verified within 24&ndash;48 hours.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center lg:items-start xl:items-center justify-center lg:justify-start gap-3.5">
                <Link
                  href="/dashboard"
                  aria-label="Create a household account on the KilowattX dashboard"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-[48px] bg-olive text-white font-bold text-sm sm:text-base hover:bg-olive-deep transition-colors duration-200 min-w-[220px] focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2"
                >
                  Create Household Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/care/technician/signup"
                  aria-label="Apply to become a KilowattX verified technician"
                  className="inline-flex items-center justify-center px-8 py-3.5 rounded-[48px] border-2 border-ink text-ink font-bold text-sm sm:text-base hover:bg-ink hover:text-white transition-colors duration-200 min-w-[220px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
                >
                  Become a Technician
                </Link>
              </div>
            </div>
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] lg:min-h-full h-full bg-warmpaper">
              <Image
                src={IMG_WORK}
                alt="Technicians collaborating on a solar installation"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================= SCROLL TO TOP ================= */}
      {showScrollTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-8 right-8 z-50 h-11 w-11 rounded-[48px] bg-ink text-white flex items-center justify-center shadow-lg hover:bg-olive-deep transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2"
          aria-label="Scroll to top"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      {/* ================= FOOTER — dark charcoal, olive accents ================= */}
      <footer className="w-full bg-[#151515] text-[#c9c9c9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="bg-olive p-1.5 rounded-lg">
                  <Zap className="h-5 w-5 text-white" />
                </span>
                <span className="font-heading font-bold text-xl text-white tracking-tight">KilowattX</span>
              </div>
              <p className="text-sm leading-[1.75] max-w-md text-[#b5b5b5]">
                Fuelling sustainable futures through clean energy — verifiable, affordable and profitable for every Kenyan household.
              </p>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[1px] text-white/60 mb-3">
                Connect With Us
              </p>
              <div className="flex items-center gap-3">
                {[
                  { icon: Facebook, label: 'Facebook' },
                  { icon: Instagram, label: 'Instagram' },
                  { icon: Linkedin, label: 'LinkedIn' },
                ].map((s) => (
                  <a
                    key={s.label}
                    href="#"
                    aria-label={`KilowattX on ${s.label}`}
                    className="h-9 w-9 rounded-[48px] border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:border-olive hover:bg-olive/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-olive"
                  >
                    <s.icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
            <div className="lg:col-span-3">
              <p className="text-[11px] font-bold uppercase tracking-[1px] text-white/60 mb-4">Platform</p>
              <ul className="space-y-2.5 text-sm">
                {[
                  { label: 'Dashboard', href: '/dashboard' },
                  { label: 'KilowattX Care', href: '/care' },
                  { label: 'Bulk Buy', href: '/bulkbuy' },
                  { label: 'Carbon Vault', href: '/carbon' },
                  { label: 'Solar NFTs', href: '/nfts' },
                  { label: 'Energy DAO', href: '/dao' },
                ].map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="hover:text-white hover:underline underline-offset-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-olive rounded-sm"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-2 border-t border-white/10">
                  <a
                    href="https://investorlist.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Visit InvestorList to find startup investors (opens in a new tab)"
                    className="inline-flex items-center gap-1.5 text-olive-soft font-semibold hover:text-white hover:underline underline-offset-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-olive rounded-sm"
                  >
                    <span>InvestorList &mdash; Find Investors</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-4">
              <p className="text-[11px] font-bold uppercase tracking-[1px] text-white/60 mb-4">
                Help Our Community
              </p>
              <div className="space-y-2.5 text-sm">
                <p className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 text-olive-soft" aria-hidden="true" /> +254 796 820 013
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-olive-soft" aria-hidden="true" /> info@kilowattx.com
                </p>
                <p className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-olive-soft" aria-hidden="true" /> Nairobi, Kenya
                </p>
              </div>
              <ul className="mt-6 space-y-2.5 text-sm">
                <li>
                  <Link href="/faq" className="hover:text-white hover:underline underline-offset-4 transition-colors">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-white hover:underline underline-offset-4 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-white hover:underline underline-offset-4 transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-xs text-white/50">&copy; 2026 KilowattX &mdash; All rights reserved.</p>
            <p className="text-xs text-white/50">Decentralizing energy, one block at a time.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
