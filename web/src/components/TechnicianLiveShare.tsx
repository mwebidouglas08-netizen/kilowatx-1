'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Navigation, MapPin, Loader2, Radio, StopCircle } from 'lucide-react';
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
  const [lastCoord, setLastCoord] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const geoWatchRef = useRef<number | null>(null);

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

  const startSharing = useCallback(async () => {
    if (!navigator.geolocation) {
      // No GPS — use IP-based fallback
      setSharing(true);
      try {
        const res = await fetch('https://ipapi.co/json/');
        if (res.ok) {
          const d = await res.json();
          const lat = Number(d.latitude.toFixed(4));
          const lng = Number(d.longitude.toFixed(4));
          const label = [d.city, d.region, d.country_name].filter(Boolean).join(', ') || 'On the way';
          await updateTechnicianLocation({
            serviceRequestId: booking.id,
            technicianId: booking.technician_id || 'tech_active',
            technicianName,
            latitude: lat,
            longitude: lng,
            locationLabel: label,
            etaMinutes: booking.eta_minutes || 0,
          });
          setLastCoord({ lat, lng, label });
          // Notify client that technician started en route
          await notifyClientTechEnRoute(booking, technicianName);
          // Poll every 15 seconds with IP fallback (less precise but works without GPS)
          pollRef.current = setInterval(async () => {
            try {
              const r2 = await fetch('https://ipapi.co/json/');
              if (r2.ok) {
                const d2 = await r2.json();
                await updateTechnicianLocation({
                  serviceRequestId: booking.id,
                  technicianId: booking.technician_id || 'tech_active',
                  technicianName,
                  latitude: Number(d2.latitude.toFixed(4)),
                  longitude: Number(d2.longitude.toFixed(4)),
                  locationLabel: [d2.city, d2.region].filter(Boolean).join(', ') || 'On the way',
                  etaMinutes: booking.eta_minutes || 0,
                });
              }
            } catch {
              // ignore
            }
          }, 15000);
        }
      } catch {
        setSharing(false);
      }
      return;
    }

    setSharing(true);
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        const label = await reverseGeocode(lat, lng);
        await updateTechnicianLocation({
          serviceRequestId: booking.id,
          technicianId: booking.technician_id || 'tech_active',
          technicianName,
          latitude: lat,
          longitude: lng,
          locationLabel: label,
          etaMinutes: booking.eta_minutes || 0,
        });
        setLastCoord({ lat, lng, label });
        setLocating(false);
        // Notify client that technician started en route
        await notifyClientTechEnRoute(booking, technicianName);

        // Start continuous tracking via watchPosition
        geoWatchRef.current = navigator.geolocation.watchPosition(
          async (position) => {
            const lat2 = Number(position.coords.latitude.toFixed(4));
            const lng2 = Number(position.coords.longitude.toFixed(4));
            const label2 = await reverseGeocode(lat2, lng2);
            await updateTechnicianLocation({
              serviceRequestId: booking.id,
              technicianId: booking.technician_id || 'tech_active',
              technicianName,
              latitude: lat2,
              longitude: lng2,
              locationLabel: label2,
              etaMinutes: Math.max(0, (booking.eta_minutes || 15) - 1),
            });
            setLastCoord({ lat: lat2, lng: lng2, label: label2 });
          },
          () => {
            // Watch error — fallback to IP polling
            if (!pollRef.current) {
              pollRef.current = setInterval(async () => {
                try {
                  const r = await fetch('https://ipapi.co/json/');
                  if (r.ok) {
                    const d = await r.json();
                    await updateTechnicianLocation({
                      serviceRequestId: booking.id,
                      technicianId: booking.technician_id || 'tech_active',
                      technicianName,
                      latitude: Number(d.latitude.toFixed(4)),
                      longitude: Number(d.longitude.toFixed(4)),
                      locationLabel: [d.city, d.region].filter(Boolean).join(', ') || 'On the way',
                      etaMinutes: booking.eta_minutes || 0,
                    });
                  }
                } catch {
                  // ignore
                }
              }, 15000);
            }
          },
          { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        );
      },
      async () => {
        // Geolocation denied — fallback to IP
        setLocating(false);
        try {
          const res = await fetch('https://ipapi.co/json/');
          if (res.ok) {
            const d = await res.json();
            const lat = Number(d.latitude.toFixed(4));
            const lng = Number(d.longitude.toFixed(4));
            const label = [d.city, d.region, d.country_name].filter(Boolean).join(', ') || 'On the way';
            await updateTechnicianLocation({
              serviceRequestId: booking.id,
              technicianId: booking.technician_id || 'tech_active',
              technicianName,
              latitude: lat,
              longitude: lng,
              locationLabel: label,
              etaMinutes: booking.eta_minutes || 0,
            });
            setLastCoord({ lat, lng, label });
            await notifyClientTechEnRoute(booking, technicianName);
            pollRef.current = setInterval(async () => {
              try {
                const r2 = await fetch('https/ipapi.co/json/'.replace('https/', 'https://'));
                if (r2.ok) {
                  const d2 = await r2.json();
                  await updateTechnicianLocation({
                    serviceRequestId: booking.id,
                    technicianId: booking.technician_id || 'tech_active',
                    technicianName,
                    latitude: Number(d2.latitude.toFixed(4)),
                    longitude: Number(d2.longitude.toFixed(4)),
                    locationLabel: [d2.city, d2.region].filter(Boolean).join(', ') || 'On the way',
                    etaMinutes: booking.eta_minutes || 0,
                  });
                }
              } catch {
                // ignore
              }
            }, 15000);
          }
        } catch {
          setSharing(false);
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  }, [booking, technicianName]);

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
          {sharing ? 'Live Location Sharing Active' : 'Share Live Location'}
        </span>
      </div>

      <p className="text-xs text-gray-600 mb-3 leading-relaxed">
        {sharing
          ? `Your live GPS position is being broadcast to the client's map. The client will receive an email and app notification with your live tracking.`
          : `Start sharing your live GPS position so the client can follow and trace you as you travel to their location. The client will receive an email and app notification when you start.`}
      </p>

      {lastCoord && (
        <div className="mb-3 flex items-center gap-1.5 text-xs text-emerald-700 bg-white rounded-xl px-3 py-2 border border-emerald-200">
          <MapPin className="w-3.5 h-3.5" />
          {lastCoord.label} ({lastCoord.lat.toFixed(4)}, {lastCoord.lng.toFixed(4)})
        </div>
      )}

      {!sharing ? (
        <button
          type="button"
          onClick={startSharing}
          disabled={locating}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all disabled:opacity-60"
        >
          {locating ? <><Loader2 className="w-4 h-4 animate-spin" /> Locating...</> : <><Navigation className="w-4 h-4" /> Start Live Location Sharing</>}
        </button>
      ) : (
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
