'use client';

import { ArrowUpRight, Building2, Compass, Globe2, Sparkles, Users } from 'lucide-react';

interface InvestorListBannerProps {
  variant?: 'light' | 'dark';
}

const INVESTORLIST_URL = 'https://investorlist.com/';

const HIGHLIGHTS = [
  {
    icon: Users,
    title: 'Verified VCs & Angels',
    description: 'Browse curated profiles of active venture capital firms, angel investors, and syndicates.',
  },
  {
    icon: Globe2,
    title: 'Global & Impact Capital',
    description: 'Connect with investors backing climate, clean energy, fintech, and high-growth startups.',
  },
  {
    icon: Compass,
    title: 'Built for Founders',
    description: 'Filter by stage, sector, and check size to reach the right backers faster.',
  },
];

export function InvestorListBanner({ variant = 'light' }: InvestorListBannerProps) {
  const isDark = variant === 'dark';

  return (
    <section
      aria-labelledby="investorlist-heading"
      className={
        isDark
          ? 'w-full bg-slate-900 py-16 sm:py-20 text-white'
          : 'w-full bg-white py-16 sm:py-24 border-y border-[#e5e7eb]'
      }
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`relative overflow-hidden rounded-3xl border transition-all duration-300 ${
            isDark
              ? 'bg-gradient-to-br from-slate-800/90 via-slate-900 to-emerald-950/70 border-emerald-500/30 shadow-2xl'
              : 'bg-gradient-to-br from-[#f6f8f3] via-white to-[#eef2e8] border-olive/25 shadow-sm hover:shadow-md'
          }`}
        >
          {/* Decorative subtle accent glow */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl ${
              isDark ? 'bg-emerald-500/15' : 'bg-olive/15'
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full blur-3xl ${
              isDark ? 'bg-blue-500/10' : 'bg-solar-flare-start/15'
            }`}
          />

          <div className="relative p-8 sm:p-10 lg:p-12">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              {/* Left: Company intro & value prop */}
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-[0.8px] mb-4 bg-olive/15 text-olive-deep dark:text-emerald-300">
                  <Sparkles
                    className={`h-3.5 w-3.5 ${isDark ? 'text-emerald-400' : 'text-olive'}`}
                    aria-hidden="true"
                  />
                  <span className={isDark ? 'text-emerald-300' : 'text-olive-deep'}>
                    Featured Founder Resource &middot; Investor Directory
                  </span>
                </div>

                <h2
                  id="investorlist-heading"
                  className={`font-heading font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight leading-tight ${
                    isDark ? 'text-white' : 'text-ink'
                  }`}
                >
                  Raising capital? Meet investors on{' '}
                  <span className={isDark ? 'text-emerald-400' : 'text-olive'}>InvestorList</span>
                </h2>

                <p
                  className={`mt-4 text-base sm:text-lg leading-[1.7] ${
                    isDark ? 'text-slate-300' : 'text-[#333333]'
                  }`}
                >
                  <strong className={isDark ? 'text-white' : 'text-ink'}>InvestorList</strong>{' '}
                  (<span className="font-medium">investorlist.com</span>) is a curated investor
                  discovery platform helping startup founders find, research, and connect with
                  active venture capital firms, angel investors, and impact funds worldwide.
                </p>
              </div>

              {/* Right: Prominent interactive CTA */}
              <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
                <a
                  href={INVESTORLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit InvestorList at investorlist.com to discover and connect with startup investors (opens in a new tab)"
                  className={`group inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-[48px] font-bold text-sm sm:text-base transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isDark
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 focus-visible:ring-emerald-400 focus-visible:ring-offset-slate-900'
                      : 'bg-olive text-white hover:bg-olive-deep shadow-md shadow-olive/20 focus-visible:ring-olive focus-visible:ring-offset-white'
                  }`}
                >
                  <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Explore Investors on InvestorList</span>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
                <span
                  className={`text-xs flex items-center gap-1.5 ${
                    isDark ? 'text-slate-400' : 'text-[#525252]'
                  }`}
                >
                  <span>Direct link:</span>
                  <a
                    href={INVESTORLIST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`underline underline-offset-4 font-semibold transition-colors ${
                      isDark
                        ? 'text-emerald-300 hover:text-emerald-200'
                        : 'text-olive hover:text-olive-deep'
                    }`}
                  >
                    investorlist.com
                  </a>
                </span>
              </div>
            </div>

            {/* Bottom: 3 clear feature cards */}
            <div className="mt-8 pt-8 border-t border-olive/15 grid grid-cols-1 md:grid-cols-3 gap-5">
              {HIGHLIGHTS.map((item) => (
                <a
                  key={item.title}
                  href={INVESTORLIST_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group flex items-start gap-3.5 p-4 rounded-2xl border transition-all duration-200 focus:outline-none focus-visible:ring-2 ${
                    isDark
                      ? 'bg-white/5 border-white/10 hover:border-emerald-400/50 hover:bg-white/10 focus-visible:ring-emerald-400'
                      : 'bg-white/80 border-[#e5e7eb] hover:border-olive/50 hover:bg-white focus-visible:ring-olive'
                  }`}
                >
                  <div
                    className={`p-2.5 rounded-xl shrink-0 transition-colors ${
                      isDark
                        ? 'bg-emerald-500/15 text-emerald-400 group-hover:bg-emerald-500/25'
                        : 'bg-olive/10 text-olive group-hover:bg-olive group-hover:text-white'
                    }`}
                  >
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3
                      className={`font-heading font-bold text-sm sm:text-base flex items-center gap-1 ${
                        isDark ? 'text-white' : 'text-ink'
                      }`}
                    >
                      <span>{item.title}</span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all"
                        aria-hidden="true"
                      />
                    </h3>
                    <p
                      className={`mt-1 text-xs sm:text-sm leading-relaxed ${
                        isDark ? 'text-slate-300' : 'text-[#525252]'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
