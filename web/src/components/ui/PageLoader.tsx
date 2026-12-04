'use client';

import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Sparkles } from 'lucide-react';

const SPLASH_SEEN_KEY = 'kilowattx_splash_seen';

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
      current = Math.min(100, current + 4);
      setProgress(current);
      if (current >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setFadingOut(true);
          setTimeout(() => setShowSplash(false), 450);
        }, 250);
      }
    }, 55);

    return () => clearInterval(interval);
  }, []);

  // Sleek top progress bar on subsequent route navigations
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setRouteLoading(true);
    const timer = setTimeout(() => setRouteLoading(false), 420);
    return () => clearTimeout(timer);
  }, [pathname]);

  const dismissSplash = () => {
    setFadingOut(true);
    setTimeout(() => setShowSplash(false), 320);
  };

  const stepIndex = Math.min(
    STATUS_STEPS.length - 1,
    Math.floor((progress / 100) * STATUS_STEPS.length)
  );

  return (
    <>
      {/* Sleek Top Route Transition Bar */}
      {routeLoading && !showSplash && (
        <div
          role="progressbar"
          aria-label="Loading page"
          className="fixed top-0 left-0 right-0 z-[120] h-[3px] bg-transparent overflow-hidden pointer-events-none"
        >
          <div className="h-full w-full bg-gradient-to-r from-olive via-solar-flare-start to-olive-soft animate-pulse" />
        </div>
      )}

      {/* Cinematic Interactive App Startup Screen */}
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
          {/* Interactive Cursor-Tracking Solar Aurora */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(255, 200, 55, 0.14), rgba(107, 130, 83, 0.12) 40%, transparent 72%)`,
            }}
          />

          {/* Subtle Atmospheric Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #a2b591 1px, transparent 1px), linear-gradient(to bottom, #a2b591 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />

          {/* Centerpiece Card */}
          <div className="relative z-10 w-full max-w-md px-6 text-center flex flex-col items-center">
            {/* Animated Emblem with Orbital Energy Rings */}
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-7">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border border-dashed border-solar-flare-start/40 animate-spin"
                style={{ animationDuration: '14s' }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-2.5 rounded-full border border-olive-soft/30 animate-ping"
                style={{ animationDuration: '2.8s' }}
              />
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[28px] shadow-2xl shadow-black/60 ring-1 ring-white/15 overflow-hidden bg-[#141e11]">
                <img
                  src="/icons/icon-192x192.svg"
                  alt="KilowattX App Icon"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Eyebrow */}
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-[1.3px] text-olive-soft mb-4">
              <Sparkles className="h-3 w-3 text-solar-flare-start" aria-hidden="true" />
              <span>Clean Energy Network</span>
            </div>

            {/* Brand Title */}
            <h1 className="font-heading font-bold text-4xl sm:text-5xl tracking-tight text-white">
              Kilowatt<span className="text-solar-flare-start">X</span>
            </h1>
            <p className="mt-2.5 text-sm sm:text-base italic font-light text-white/75">
              Powering sustainable futures through clean energy.
            </p>

            {/* Cinematic Progress Bar */}
            <div className="w-full mt-8">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white/65 mb-2">
                <span>{STATUS_STEPS[stepIndex]}</span>
                <span className="tabular-nums text-solar-flare-start">{progress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-olive via-solar-flare-start to-olive-soft transition-all duration-100 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Interactive Skip / Enter Button */}
            <button
              type="button"
              onClick={dismissSplash}
              className="mt-7 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs sm:text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-solar-flare-start"
            >
              <span>Enter KilowattX</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
