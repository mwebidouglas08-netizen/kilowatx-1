'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { ShieldCheck, Radio, Zap, Globe, ArrowRight, Sparkles } from 'lucide-react';

const BOOT_MODULES = [
  { id: 'gis', label: 'GIS Solar Network', status: 'Online', threshold: 20, icon: Globe },
  { id: 'dispatch', label: 'Technician Dispatch', status: 'Synced', threshold: 48, icon: Zap },
  { id: 'comms', label: 'Encrypted Voice & Chat', status: 'Ready', threshold: 74, icon: Radio },
  { id: 'grid', label: 'Clean Energy Grid', status: 'Verified', threshold: 94, icon: ShieldCheck },
];

export function PageLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Initial cinematic startup screen
  const [showSplash, setShowSplash] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [flarePos, setFlarePos] = useState({ x: 50, y: 40 });
  const [pulseCount, setPulseCount] = useState(0);

  // Route transition progress bar
  const [navLoading, setNavLoading] = useState(false);
  const [navProgress, setNavProgress] = useState(0);
  const firstRenderRef = useRef(true);

  const dismissSplash = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    setTimeout(() => {
      setShowSplash(false);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('kwx_splash_seen', '1');
      }
    }, 550);
  }, [exiting]);

  // First-visit cinematic startup screen (once per browser session)
  useEffect(() => {
    if (typeof window !== 'undefined' && sessionStorage.getItem('kwx_splash_seen') === '1') {
      setShowSplash(false);
      return;
    }

    let current = 0;
    const timer = setInterval(() => {
      current += Math.random() * 11 + 6;
      if (current >= 100) {
        current = 100;
        setProgress(100);
        clearInterval(timer);
        setTimeout(() => {
          dismissSplash();
        }, 900);
      } else {
        setProgress(Math.round(current));
      }
    }, 110);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        dismissSplash();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [dismissSplash]);

  // Route transition bar on navigation
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    setNavLoading(true);
    setNavProgress(35);
    const t1 = setTimeout(() => setNavProgress(78), 140);
    const t2 = setTimeout(() => setNavProgress(100), 360);
    const t3 = setTimeout(() => {
      setNavLoading(false);
      setNavProgress(0);
    }, 560);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pathname, searchParams]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setFlarePos({ x, y });
  };

  return (
    <>
      {/* Sleek Route Transition Bar & Floating Pill */}
      {navLoading && (
        <>
          <div className="fixed top-0 left-0 right-0 z-[9998] h-[3px] bg-transparent pointer-events-none">
            <div
              className="h-full bg-gradient-to-r from-[#6b8253] via-[#c8e2a8] to-[#d8c17a] shadow-[0_0_12px_rgba(200,226,168,0.85)] transition-all duration-300 ease-out"
              style={{ width: `${navProgress}%` }}
            />
          </div>
          <div className="fixed bottom-5 right-5 z-[9998] flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#141e11]/90 backdrop-blur-md border border-[#c8e2a8]/30 text-white text-xs font-semibold shadow-xl pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-[#c8e2a8] animate-ping" />
            Loading...
          </div>
        </>
      )}

      {/* Cinematic Official KilowattX Initialization Screen */}
      {showSplash && (
        <div
          onMouseMove={handlePointerMove}
          onClick={() => setPulseCount((c) => c + 1)}
          className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#0c140a] text-white select-none transition-all duration-500 ${
            exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="KilowattX Platform Initialization"
        >
          {/* Full-bleed HD Solar Farm Backdrop with slow Ken Burns zoom */}
          <div
            className="absolute inset-0 bg-cover bg-center scale-105 animate-[kwxKenBurns_18s_ease-in-out_infinite_alternate]"
            style={{
              backgroundImage:
                "url('https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=1920')",
            }}
          />

          {/* Deep Cinematic Emerald-Obsidian Vignette */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b1309]/85 via-[#141e11]/75 to-[#090f07]/95" />

          {/* Subtle Precision Tech Grid Overlay */}
          <div
            className="absolute inset-0 opacity-[0.09] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(200,226,168,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(200,226,168,0.4) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          {/* Interactive Cursor-Tracking Solar Flare */}
          <div
            className="absolute inset-0 pointer-events-none transition-all duration-200 ease-out"
            style={{
              background: `radial-gradient(520px circle at ${flarePos.x}% ${flarePos.y}%, rgba(216,193,122,0.22), rgba(107,130,83,0.10) 38%, transparent 70%)`,
            }}
          />

          {/* Central Glassmorphic Official Initialization Card */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-[92vw] max-w-xl rounded-[32px] border border-white/15 bg-[#121c0f]/75 backdrop-blur-2xl shadow-[0_30px_90px_rgba(0,0,0,0.65)] p-7 sm:p-10 text-center"
          >
            {/* Top Official Crest Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#d8c17a]/35 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#e7d497] mb-6">
              <Sparkles className="w-3.5 h-3.5 text-[#d8c17a]" />
              Official Clean Energy Grid · Africa
            </div>

            {/* Triple Precision Orbital Emblem */}
            <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
              <div className="absolute inset-0 rounded-full border border-[#c8e2a8]/25 animate-[spin_14s_linear_infinite]" />
              <div className="absolute inset-2 rounded-full border border-dashed border-[#d8c17a]/45 animate-[spin_10s_linear_infinite_reverse]" />
              <div className="absolute inset-4 rounded-full bg-gradient-to-br from-[#2b3b22] via-[#1d2817] to-[#11190d] border border-[#c8e2a8]/40 shadow-[0_0_32px_rgba(162,181,145,0.35)] flex items-center justify-center">
                <svg
                  viewBox="0 0 64 64"
                  className="w-11 h-11 drop-shadow-[0_0_12px_rgba(216,193,122,0.75)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="kwxGoldBolt" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#f5e6b3" />
                      <stop offset="55%" stopColor="#d8c17a" />
                      <stop offset="100%" stopColor="#9ec07c" />
                    </linearGradient>
                  </defs>
                  <path
                    fill="url(#kwxGoldBolt)"
                    d="M36 6L14 35h15l-5 23 26-31H34l2-21z"
                  />
                </svg>
              </div>
            </div>

            {/* Official Brand Wordmark */}
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Kilowatt<span className="text-[#d8c17a]">X</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#c8d7bc] mt-1.5 tracking-wide">
              Decentralizing Clean Solar Access, Smart GIS Care &amp; Energy Trade
            </p>

            {/* Interactive Live Telemetry Boot Checklist */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 text-left">
              {BOOT_MODULES.map((mod) => {
                const ready = progress >= mod.threshold;
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.id}
                    className={`rounded-2xl px-3.5 py-2.5 border transition-all duration-300 flex items-center justify-between gap-2 ${
                      ready
                        ? 'bg-[#21301b]/85 border-[#9ec07c]/40 text-white'
                        : 'bg-white/5 border-white/10 text-white/45'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          ready ? 'text-[#c8e2a8]' : 'text-white/35'
                        }`}
                      />
                      <span className="text-[11px] font-semibold truncate">{mod.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        ready ? 'text-[#d8c17a]' : 'text-white/30'
                      }`}
                    >
                      {ready ? mod.status : '...'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Live Waveform + Golden-Olive Progress Bar */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#c8d7bc] mb-2">
                <span className="flex items-center gap-2">
                  <span className="inline-flex items-end gap-[2px] h-3">
                    {[1, 2, 3, 4, 5].map((bar) => (
                      <span
                        key={bar}
                        className="w-[2.5px] rounded-full bg-[#c8e2a8] animate-pulse"
                        style={{
                          height: `${40 + ((bar * 23 + pulseCount * 17) % 60)}%`,
                          animationDelay: `${bar * 120}ms`,
                        }}
                      />
                    ))}
                  </span>
                  {progress < 100 ? 'Initializing Solar Telemetry...' : 'All Systems Operational'}
                </span>
                <span className="font-mono text-[#e7d497] font-bold">{progress}%</span>
              </div>

              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden p-[1px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6b8253] via-[#a2b591] to-[#d8c17a] shadow-[0_0_16px_rgba(216,193,122,0.75)] transition-all duration-150 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Interactive Enter Action */}
            <div className="mt-6 flex items-center justify-center">
              <button
                type="button"
                onClick={dismissSplash}
                className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#6b8253] to-[#4f643a] hover:from-[#7c9661] hover:to-[#5f7747] text-white text-xs sm:text-sm font-bold tracking-wide shadow-[0_8px_24px_rgba(107,130,83,0.45)] border border-[#c8e2a8]/30 transition-all"
              >
                Enter KilowattX Platform
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>

          <style jsx global>{`
            @keyframes kwxKenBurns {
              0% {
                transform: scale(1.03) translate3d(0, 0, 0);
              }
              100% {
                transform: scale(1.14) translate3d(-1.5%, -1%, 0);
              }
            }
          `}</style>
        </div>
      )}
    </>
  );
}

export default PageLoader;
