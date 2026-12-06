'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Navigation, MapPin, Loader2, Radio, StopCircle, ShieldCheck, AlertTriangle, Crosshair } from 'lucide-react';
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
  const [lastCoord, setLastCoord] = useState<{ lat: number; lng: number; label: string; accuracy?: number } | null>(null);
  const [status, setStatus] = useState<string>('idle');
  const [accuracyWarning, setAccuracyWarning] = useState<boolean>(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const geoWatchRef = useRef<number | null>(null);
  const notifiedRef = useRef<Set<string>>(new Set());
  const lastSentRef = useRef<{ lat: number; lng: number; ts: number } | null>(null);
  const reverseGeocodedRef = useRef<boolean>(false);
  const reverseGeocodePromiseRef = useRef<Promise<string> | null>(null);

  // Auto-start: when booking is accepted or en_route, begin location tracking automatically
  const shouldAutoStart = booking.dispatch_status === 'accepted' || booking.dispatch_status === 'en_route';

  const stopSharing = useCallback(async () => {
    setSharing(false);
    setLocating(false);
    setAccuracyWarning(false);
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    if (geoWatchRef.current && navigator.geolocation) {
      navigator.geolocation.clearWatch(geoWatchRef.current);
      geoWatchRef.current = null;
    }
    lastSentRef.current = null;
    reverseGeocodedRef.current = false;
  }, []);

  // Reverse geocode — only called once per session to get a label, then we use coordinates
  const reverseGeocode = useCallback(async (lat: number, lng: number): Promise<string> => {
    // Use a simple cached promise to avoid repeated calls
    if (reverseGeocodePromiseRef.current) return reverseGeocodePromiseRef.current;
    reverseGeocodePromiseRef.current = (async () => {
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
      return `On the way (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    })();
    return reverseGeocodePromiseRef.current;
  }, []);

  // Get the technician's registered profile location from the DB (fallback when GPS is denied)
  const getProfileLocation = useCallback(async (): Promise<{ lat: number; lng: number; label: string } | null> => {
    try {
      const techId = booking.technician_id;
      if (!techId) return null;
      const { data: tech } = await supabase
        .from('technicians')
        .select('latitude, longitude, address, city')
        .eq('id', techId)
        .single();
      if (tech && tech.latitude && tech.longitude) {
        const label = [tech.city, tech.address].filter(Boolean).join(', ') || 'Technician starting point';
        return { lat: Number(tech.latitude), lng: Number(tech.longitude), label };
      }
    } catch {
      // ignore
    }
    return null;
  }, [booking.technician_id]);

  const sendLocation = useCallback(
    async (lat: number, lng: number, label: string, etaMinutes: number, accuracy?: number, source: string = 'gps') => {
      // Throttle: don't send if the position hasn't moved much and we sent recently
      const now = Date.now();
      if (lastSentRef.current) {
        const dist = Math.sqrt(
          Math.pow(lat - lastSentRef.current.lat, 2) + Math.pow(lng - lastSentRef.current.lng, 2)
        );
        // Rough distance in degrees — 0.001 deg ≈ 111m
        const movedDeg = dist;
        const timeSinceLast = now - lastSentRef.current.ts;
        if (movedDeg < 0.0005 && timeSinceLast < 5000) {
          return; // Not moved enough and sent recently — skip
        }
      }
      lastSentRef.current = { lat, lng, ts: now };

      await updateTechnicianLocation({
        serviceRequestId: booking.id,
        technicianId: booking.technician_id || 'tech_active',
        technicianName,
        latitude: lat,
        longitude: lng,
        locationLabel: label,
        etaMinutes,
        accuracy,
        source,
      });
      setLastCoord({ lat, lng, label, accuracy });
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
    setAccuracyWarning(false);
    setStatus('Requesting GPS position...');

    // GPS is the primary method — it provides accurate real-time positioning
    if (!navigator.geolocation) {
      // No geolocation API at all — use profile location as fallback
      setLocating(false);
      setStatus('GPS not supported — using registered location');
      const profile = await getProfileLocation();
      if (profile) {
        await sendLocation(profile.lat, profile.lng, profile.label, booking.eta_minutes || 0, 1000, 'profile');
        await notifyClient(technicianName);
      } else {
        setSharing(false);
        setStatus('Unable to determine location');
      }
      return;
    }

    // Request GPS position with high accuracy
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6)); // 6 decimal places = ~0.1m precision
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy = pos.coords.accuracy; // meters

        // Warn if accuracy is poor (> 100m means the location is likely wrong)
        if (accuracy > 100) {
          setAccuracyWarning(true);
          setStatus(`GPS accuracy: ${accuracy.toFixed(0)}m — location may be approximate`);
        } else {
          setAccuracyWarning(false);
          setStatus('GPS tracking active');
        }

        // Get a label only once
        const label = await reverseGeocode(lat, lng);
        reverseGeocodedRef.current = true;

        await sendLocation(lat, lng, label, booking.eta_minutes || 0, accuracy, 'gps');
        setLocating(false);
        await notifyClient(technicianName);

        // Start continuous GPS tracking with optimal settings
        geoWatchRef.current = navigator.geolocation.watchPosition(
          async (position) => {
            const lat2 = Number(position.coords.latitude.toFixed(6));
            const lng2 = Number(position.coords.longitude.toFixed(6));
            const acc2 = position.coords.accuracy;

            if (acc2 > 100 && !accuracyWarning) {
              setAccuracyWarning(true);
              setStatus(`GPS accuracy: ${acc2.toFixed(0)}m — location may be approximate`);
            } else if (acc2 <= 100) {
              setAccuracyWarning(false);
              setStatus('GPS tracking active');
            }

            // Use cached label for subsequent updates (reverse geocoding is slow and rate-limited)
            const label2 = reverseGeocodedRef.current ? label : await reverseGeocode(lat2, lng2);
            await sendLocation(lat2, lng2, label2, Math.max(0, (booking.eta_minutes || 15) - 1), acc2, 'gps');
          },
          async () => {
            // GPS watch error — use profile location as fallback instead of inaccurate IP
            setStatus('GPS signal lost — using registered location');
            const profile = await getProfileLocation();
            if (profile) {
              await sendLocation(profile.lat, profile.lng, profile.label, booking.eta_minutes || 0, 1000, 'profile');
            }
          },
          { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }
        );
      },
      async () => {
        // GPS denied — use the technician's registered profile location
        // IMPORTANT: Do NOT use IP-based geolocation — it returns a static city centroid
        // that is highly inaccurate and never updates.
        setLocating(false);
        setAccuracyWarning(true);
        setStatus('GPS permission denied — using registered location');
        const profile = await getProfileLocation();
        if (profile) {
          await sendLocation(profile.lat, profile.lng, profile.label, booking.eta_minutes || 0, 1000, 'profile');
          await notifyClient(technicianName);
        } else {
          setSharing(false);
          setStatus('GPS permission required for accurate live tracking');
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [sharing, booking.id, booking.eta_minutes, sendLocation, notifyClient, technicianName, reverseGeocode, getProfileLocation]);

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
          ? `Your live GPS position is being broadcast to the client's map with high accuracy. ${status ? `Status: ${status}` : ''}`
          : shouldAutoStart
          ? 'Location sharing will start automatically with high-accuracy GPS as you travel to the client. The client will receive an email and app notification with your live tracking.'
          : 'Location sharing will begin automatically with high-accuracy GPS once you accept this booking and mark yourself en route.'}
      </p>

      {sharing && status && (
        <div
          className={`mb-3 flex items-center gap-1.5 text-xs bg-white rounded-xl px-3 py-2 border ${
            accuracyWarning
              ? 'text-amber-700 border-amber-200'
              : 'text-emerald-700 border-emerald-200'
          }`}
        >
          {accuracyWarning ? <AlertTriangle className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
          {status}
        </div>
      )}

      {accuracyWarning && sharing && (
        <div className="mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 leading-relaxed">
          <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
          GPS accuracy is low. For the most accurate tracking, ensure you have a clear view of the sky and allow location access in your browser settings.
        </div>
      )}

      {lastCoord && (
        <div className="mb-3 flex items-center gap-1.5 text-xs text-emerald-700 bg-white rounded-xl px-3 py-2 border border-emerald-200">
          <Crosshair className="w-3.5 h-3.5" />
          {lastCoord.label} ({lastCoord.lat.toFixed(6)}, {lastCoord.lng.toFixed(6)})
          {lastCoord.accuracy && (
            <span className="ml-auto text-[10px] text-gray-400">
              ±{lastCoord.accuracy.toFixed(0)}m
            </span>
          )}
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
