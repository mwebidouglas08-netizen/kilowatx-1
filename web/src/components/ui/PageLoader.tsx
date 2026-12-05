'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Sparkles, Zap } from 'lucide-react';

const SPLASH_SEEN_KEY = 'kilowattx_splash_seen';

/* Verified HD Pexels golden-hour solar farm photo */
const SPLASH_BG_IMAGE =
  'https://images.pexels.com/photos/356036/pexels-photo-356036.jpeg?auto=compress&cs=tinysrgb&w=1920&dpr=1';

const STATUS_STEPS = [
  'Initializing Clean Energy Grid...',
  'Connecting Verified Solar Network...',
  'Syncing Smart Metering & Carbon Vault...',
  'Ready to Power Your Future',
];

export function PageLoader() {
  const pathname = usePathname();
  const [showSplash, setShowSplash] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const [pointer, setPointer] = useState({ x: 50, y: 45 });
  const isFirstRender = useRef(true);

  // First-visit cinematic startup screen (once per browser session)
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem(SPLASH_SEEN_KEY);
      if (seen) return;
      sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
    } catch {
      return;
    }

    setShowSplash(true);
    let current = 0;
    const interval = setInterval(() => {
      current = Math.min(100, current + 3);
      setProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setFadingOut(true);
          setTimeout(() => setShowSplash(false), 500);
        }, 300);
      }
    }, 50);

    return () => clearInterval(interval);
  }, []);

  // Sleek route transition animation on subsequent page navigations
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setRouteLoading(true);
    const timer = setTimeout(() => setRouteLoading(false), 480);
    return () => clearTimeout(timer);
  }, [pathname]);

  const dismissSplash = () => {
    setFadingOut(true);
    setTimeout(() => setShowSplash(false), 350);
  };

  const stepIndex = Math.min(
    STATUS_STEPS.length - 1,
    Math.floor((progress / 100) * STATUS_STEPS.length)
  );

  return (
    <>
      {/* Sleek Route Transition Bar + Floating Pill */}
      {routeLoading && !showSplash && (
        <>
          <div
            role="progressbar"
            aria-label="Loading page"
            className="fixed top-0 left-0 right-0 z-[120] h-[3px] bg-black/10 overflow-hidden pointer-events-none"
          >
            <div className="h-full w-full bg-gradient-to-r from-olive via-solar-flare-start to-olive-soft animate-pulse shadow-[0_0_12px_rgba(255,200,55,0.75)]" />
          </div>
          <div
            aria-hidden="true"
            className="fixed bottom-5 right-5 z-[120] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#141e11]/90 backdrop-blur-md border border-white/15 text-white text-xs font-semibold shadow-xl pointer-events-none"
          >
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-solar-flare-start/20 text-solar-flare-start animate-spin">
              <Zap className="h-2.5 w-2.5" />
            </span>
            <span>Loading...</span>
          </div>
        </>
      )}

      {/* Cinematic HD Photo Interactive App Startup Screen */}
      {showSplash && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Launching KilowattX"
          onPointerMove={(e) => {
            const x = (e.clientX / window.innerWidth) * 100;
            const y = (e.clientY / window.innerHeight) * 100;
            setPointer({ x, y });
          }}
          className={`fixed inset-0 z-[150] flex items-center justify-center overflow-hidden bg-[#0e160c] text-white transition-opacity duration-500 ${
            fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Real HD Solar Farm Background Photo with Subtle Ken Burns Zoom */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <img
              src={SPLASH_BG_IMAGE}
              alt=""
              className="w-full h-full object-cover scale-105 transition-transform duration-[4000ms] ease-out"
              style={{ transform: `scale(${1.04 + progress * 0.0008})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0b1209]/80 via-[#121d0f]/75 to-[#0b1209]/90 backdrop-blur-[2px]" />
          </div>

          {/* Interactive Cursor-Tracking Solar Flare */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(640px circle at ${pointer.x}% ${pointer.y}%, rgba(255, 200, 55, 0.2), rgba(107, 130, 83, 0.14) 38%, transparent 72%)`,
            }}
          />

          {/* Glassmorphic Centerpiece Card */}
          <div className="relative z-10 w-full max-w-md mx-4 px-7 py-9 sm:px-9 sm:py-11 rounded-3xl bg-[#10190e]/70 backdrop-blur-xl border border-white/15 shadow-2xl shadow-black/60 text-center flex flex-col items-center">
            {/* Dual Orbital Rings + Bespoke KilowattX Emblem */}
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-6">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-dashed border-solar-flare-start/50 animate-spin"
                style={{ animationDuration: '12s' }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-2.5 rounded-full border border-olive-soft/40 animate-ping"
                style={{ animationDuration: '2.4s' }}
              />
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] shadow-2xl shadow-black/70 ring-1 ring-white/25 overflow-hidden bg-[#141e11]">
                <img
                  src="/icons/icon-192x192.svg"
                  alt="KilowattX App Icon"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Eyebrow Badge */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-[1.3px] text-olive-soft mb-3.5">
              <Sparkles className="h-3 w-3 text-solar-flare-start" aria-hidden="true" />
              <span>Clean Energy Network</span>
            </div>

            {/* Brand Title */}
            <h1 className="font-heading font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Kilowatt<span className="text-solar-flare-start">X</span>
            </h1>
            <p className="mt-2 text-sm sm:text-base italic font-light text-white/80">
              Powering sustainable futures through clean energy.
            </p>

            {/* Animated Energy Waveform Bars */}
            <div aria-hidden="true" className="mt-5 flex items-end justify-center gap-1.5 h-5">
              {[40, 85, 60, 100, 70, 90, 50].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-olive to-solar-flare-start animate-pulse"
                  style={{
                    height: `${h}%`,
                    animationDelay: `${i * 110}ms`,
                    animationDuration: '1.1s',
                  }}
                />
              ))}
            </div>

            {/* Cinematic Progress Bar */}
            <div className="w-full mt-6">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white/75 mb-2">
                <span>{STATUS_STEPS[stepIndex]}</span>
                <span className="tabular-nums font-bold text-solar-flare-start">{progress}%</span>
              </div>
              <div className="relative h-2 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-olive via-solar-flare-start to-[#FFE066] transition-all duration-100 ease-out shadow-[0_0_12px_rgba(255,200,55,0.75)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Interactive Enter Button */}
            <button
              type="button"
              onClick={dismissSplash}
              className="mt-7 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-white/15 hover:bg-solar-flare-start hover:text-[#141e11] border border-white/25 text-xs sm:text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start"
            >
              <span>Enter KilowattX</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
