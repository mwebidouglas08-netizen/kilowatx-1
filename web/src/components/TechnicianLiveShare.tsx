'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Navigation, MapPin, Loader2, Radio, StopCircle, ShieldCheck } from 'lucide-react';
import { updateTechnicianLocation, notifyClientTechEnRoute } from '@/lib/dispatchEngine';
import type { BookingRecord } from '@/lib/dispatchEngine';

interface TechnicianLiveShareProps {
  booking: BookingRecord;
  technicianName: string;
  technicianPhone?: string;
}

export function TechnicianLiveShare({ booking, technicianName, technicianPhone }: TechnicianLiveShareProps) {
  const [sharing, setSharing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [autoStarted, setAutoStarted] = useState(false);
  const [lastCoord, setLastCoord] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [status, setStatus] = useState<string>('idle');
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const geoWatchRef = useRef<number | null>(null);
  const notifiedRef = useRef<Set<string>>(new Set());

  // Auto-start: when booking is accepted or en_route, begin location tracking automatically
  const shouldAutoStart = booking.dispatch_status === 'accepted' || booking.dispatch_status === 'en_route';

  const stopSharing = useCallback(async () => {
    setSharing(false);
    setLocating(false);
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (geoWatchRef.current && navigator.geolocation) {
      navigator.geolocation.clearWatch(geoWatchRef.current);
      geoWatchRef.current = null;
    }
  }, []);

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const place = addr.suburb || addr.town || addr.city || addr.county || data?.display_name?.split(',')[0];
        if (place) return place;
      }
    } catch {
      // ignore
    }
    return `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  };

  // IP-based geolocation fallback — works without GPS permission
  const getIpLocation = async (): Promise<{ lat: number; lng: number; label: string } | null> => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const d = await res.json();
        if (d.latitude && d.longitude) {
          return {
            lat: Number(d.latitude.toFixed(4)),
            lng: Number(d.longitude.toFixed(4)),
            label: [d.city, d.region, d.country_name].filter(Boolean).join(', ') || 'On the way',
          };
        }
      }
    } catch {
      // ignore
    }
    return null;
  };

  const sendLocation = useCallback(
    async (lat: number, lng: number, label: string, etaMinutes: number) => {
      await updateTechnicianLocation({
        serviceRequestId: booking.id,
        technicianId: booking.technician_id || 'tech_active',
        technicianName,
        latitude: lat,
        longitude: lng,
        locationLabel: label,
        etaMinutes,
      });
      setLastCoord({ lat, lng, label });
    },
    [booking.id, booking.technician_id, technicianName]
  );

  const notifyClient = useCallback(
    async (techName: string) => {
      if (notifiedRef.current.has(booking.id)) return;
      notifiedRef.current.add(booking.id);
      await notifyClientTechEnRoute(booking, techName);
    },
    [booking, technicianName]
  );

  const startSharing = useCallback(async () => {
    if (sharing) return;
    setSharing(true);
    setLocating(true);
    setStatus('requesting GPS...');

    // First, try to get GPS position immediately
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lng = Number(pos.coords.longitude.toFixed(4));
          const label = await reverseGeocode(lat, lng);
          await sendLocation(lat, lng, label, booking.eta_minutes || 0);
          setLocating(false);
          setStatus('GPS tracking active');
          await notifyClient(technicianName);

          // Start continuous GPS tracking
          geoWatchRef.current = navigator.geolocation.watchPosition(
            async (position) => {
              const lat2 = Number(position.coords.latitude.toFixed(4));
              const lng2 = Number(position.coords.longitude.toFixed(4));
              const label2 = await reverseGeocode(lat2, lng2);
              await sendLocation(lat2, lng2, label2, Math.max(0, (booking.eta_minutes || 15) - 1));
            },
            () => {
              // GPS watch failed — fall back to IP polling
              if (!pollRef.current) {
                startIpPolling();
              }
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
          );
        },
        async () => {
          // GPS denied — use IP-based fallback
          setLocating(false);
          setStatus('Using network location...');
          const ipLoc = await getIpLocation();
          if (ipLoc) {
            await sendLocation(ipLoc.lat, ipLoc.lng, ipLoc.label, booking.eta_minutes || 0);
            await notifyClient(technicianName);
            startIpPolling();
          } else {
            setSharing(false);
            setStatus('Unable to determine location');
          }
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
      );
    } else {
      // No geolocation API — use IP fallback
      setLocating(false);
      setStatus('Using network location...');
      const ipLoc = await getIpLocation();
      if (ipLoc) {
        await sendLocation(ipLoc.lat, ipLoc.lng, ipLoc.label, booking.eta_minutes || 0);
        await notifyClient(technicianName);
        startIpPolling();
      } else {
        setSharing(false);
        setStatus('Unable to determine location');
      }
    }
  }, [sharing, booking.id, booking.eta_minutes, sendLocation, notifyClient, technicianName]);

  const startIpPolling = useCallback(async () => {
    if (pollRef.current) return;
    setStatus('Network location updating...');
    pollRef.current = setInterval(async () => {
      const ipLoc = await getIpLocation();
      if (ipLoc) {
        await sendLocation(ipLoc.lat, ipLoc.lng, ipLoc.label, booking.eta_minutes || 0);
      }
    }, 10000);
  }, [booking.eta_minutes, sendLocation]);

  // Auto-start when booking is accepted or en_route
  useEffect(() => {
    if (shouldAutoStart && !sharing && !autoStarted) {
      setAutoStarted(true);
      startSharing();
    }
  }, [shouldAutoStart, sharing, autoStarted, startSharing]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopSharing();
    };
  }, [stopSharing]);

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="flex items-center gap-2 mb-3">
        {sharing ? (
          <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
        ) : (
          <Navigation className="w-4 h-4 text-[#6b8253]" />
        )}
        <span className="font-bold text-sm text-gray-800">
          {sharing ? 'Live Location Sharing Active' : 'Live Location Sharing'}
        </span>
      </div>

      <p className="text-xs text-gray-600 mb-3 leading-relaxed">
        {sharing
          ? `Your live GPS position is being automatically broadcast to the client's map. The client can follow and trace your real-time location. ${status ? `Status: ${status}` : ''}`
          : shouldAutoStart
          ? 'Location sharing will start automatically as you travel to the client. The client will receive an email and app notification with your live tracking.'
          : 'Location sharing will begin automatically once you accept this booking and mark yourself en route. The client will receive an email and app notification with your live tracking.'}
      </p>

      {sharing && status && (
        <div className="mb-3 flex items-center gap-1.5 text-xs text-emerald-700 bg-white rounded-xl px-3 py-2 border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          {status}
        </div>
      )}

      {lastCoord && (
        <div className="mb-3 flex items-center gap-1.5 text-xs text-emerald-700 bg-white rounded-xl px-3 py-2 border border-emerald-200">
          <MapPin className="w-3.5 h-3.5" />
          {lastCoord.label} ({lastCoord.lat.toFixed(4)}, {lastCoord.lng.toFixed(4)})
        </div>
      )}

      {!sharing && (
        <button
          type="button"
          onClick={startSharing}
          disabled={locating}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all disabled:opacity-60"
        >
          {locating ? <><Loader2 className="w-4 h-4 animate-spin" /> Locating...</> : <><Navigation className="w-4 h-4" /> Start Live Location Sharing</>}
        </button>
      )}

      {sharing && (
        <button
          type="button"
          onClick={stopSharing}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-all"
        >
          <StopCircle className="w-4 h-4" /> Stop Sharing
        </button>
      )}
    </div>
  );
}

export default TechnicianLiveShare;
