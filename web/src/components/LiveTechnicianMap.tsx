'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Navigation, MapPin, Clock, Loader2, Radar, RefreshCw, Signal } from 'lucide-react';

interface TechLocation {
  latitude: number;
  longitude: number;
  location_label: string;
  eta_minutes: number;
  updated_at: string;
  accuracy?: number;
  source?: string;
}

interface LiveTechnicianMapProps {
  serviceRequestId: string;
  clientLat: number;
  clientLng: number;
  clientLabel: string;
  technicianName: string;
  technicianId?: string;
}

export function LiveTechnicianMap({
  serviceRequestId,
  clientLat,
  clientLng,
  clientLabel,
  technicianName,
  technicianId,
}: LiveTechnicianMapProps) {
  const [techLoc, setTechLoc] = useState<TechLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [showRetry, setShowRetry] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const techMarkerRef = useRef<any>(null);
  const clientMarkerRef = useRef<any>(null);
  const routeRef = useRef<any>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadLatestLocation = useCallback(async (): Promise<TechLocation | null> => {
    // Try technician_live_locations table first
    try {
      const { data, error } = await supabase
        .from('technician_live_locations')
        .select('*')
        .eq('service_request_id', serviceRequestId)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (!error && data && data.length > 0) {
        const d = data[0];
        const loc: TechLocation = {
          latitude: Number(d.latitude),
          longitude: Number(d.longitude),
          location_label: d.location_label || 'On the way',
          eta_minutes: Number(d.eta_minutes || 0),
          updated_at: d.updated_at,
          accuracy: d.accuracy ? Number(d.accuracy) : undefined,
          source: d.source || 'gps',
        };
        setTechLoc(loc);
        return loc;
      }
    } catch {
      // table might not exist yet — fall through
    }

    // Fallback: check service_requests for embedded location
    try {
      const { data: sr } = await supabase
        .from('service_requests')
        .select('tech_current_lat, tech_current_lng, tech_location_label')
        .eq('id', serviceRequestId)
        .single();

      if (sr && sr.tech_current_lat && sr.tech_current_lng) {
        const loc: TechLocation = {
          latitude: Number(sr.tech_current_lat),
          longitude: Number(sr.tech_current_lng),
          location_label: sr.tech_location_label || 'On the way',
          eta_minutes: 0,
          updated_at: new Date().toISOString(),
        };
        setTechLoc(loc);
        return loc;
      }
    } catch {
      // ignore
    }

    // Fallback: fetch technician's profile location from technicians table
    if (technicianId) {
      try {
        const { data: tech } = await supabase
          .from('technicians')
          .select('latitude, longitude, address, city')
          .eq('id', technicianId)
          .single();

        if (tech && tech.latitude && tech.longitude) {
          const label = [tech.city, tech.address].filter(Boolean).join(', ') || 'Technician location';
          const loc: TechLocation = {
            latitude: Number(tech.latitude),
            longitude: Number(tech.longitude),
            location_label: label,
            eta_minutes: 0,
            updated_at: new Date().toISOString(),
          };
          setTechLoc(loc);
          return loc;
        }
      } catch {
        // ignore
      }
    }

    return null;
  }, [serviceRequestId, technicianId]);

  useEffect(() => {
    let active = true;

    const doLoad = async () => {
      const loc = await loadLatestLocation();
      if (active) {
        if (loc) {
          setLoading(false);
          setError('');
          setShowRetry(false);
        } else {
          setLoading(false);
          setError('No location data yet. The technician needs to start live location sharing from their dashboard.');
          setShowRetry(true);
        }
      }
    };

    doLoad();

    // Realtime subscription for live location updates
    const channel = supabase
      .channel(`live-track-${serviceRequestId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'technician_live_locations',
          filter: `service_request_id=eq.${serviceRequestId}`,
        },
        (payload) => {
          const newLoc = payload.new as any;
          setTechLoc({
            latitude: Number(newLoc.latitude),
            longitude: Number(newLoc.longitude),
            location_label: newLoc.location_label || 'On the way',
            eta_minutes: Number(newLoc.eta_minutes || 0),
            updated_at: newLoc.updated_at,
            accuracy: newLoc.accuracy ? Number(newLoc.accuracy) : undefined,
            source: newLoc.source || 'gps',
          });
          setError('');
          setShowRetry(false);
          setLoading(false);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'service_requests',
          filter: `id=eq.${serviceRequestId}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (updated.tech_current_lat && updated.tech_current_lng) {
            setTechLoc({
              latitude: Number(updated.tech_current_lat),
              longitude: Number(updated.tech_current_lng),
              location_label: updated.tech_location_label || 'On the way',
              eta_minutes: 0,
              updated_at: new Date().toISOString(),
            });
            setError('');
            setShowRetry(false);
            setLoading(false);
          }
        }
      )
      .subscribe();

    // Poll fallback every 5 seconds if no location yet
    const poll = setInterval(async () => {
      if (!techLoc && active) {
        await doLoad();
      }
    }, 5000);

    return () => {
      active = false;
      clearInterval(poll);
      if (pollRef.current) clearInterval(pollRef.current);
      supabase.removeChannel(channel);
    };
  }, [serviceRequestId, techLoc, loadLatestLocation]);

  // Initialize Leaflet map once tech location is available
  useEffect(() => {
    if (!techLoc || !mapRef.current || mapInstanceRef.current) return;

    const loadLeaflet = () => {
      return new Promise<void>((resolve) => {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(css);

        const js = document.createElement('script');
        js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        js.onload = () => resolve();
        document.head.appendChild(js);
      });
    };

    loadLeaflet().then(() => {
      if (typeof window === 'undefined' || !(window as any).L) return;
      const L = (window as any).L;

      const map = L.map(mapRef.current!, { zoomControl: true, attributionControl: true }).setView(
        [(techLoc.latitude + clientLat) / 2, (techLoc.longitude + clientLng) / 2],
        13
      );
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      // Client marker
      clientMarkerRef.current = L.marker([clientLat, clientLng]).addTo(map)
        .bindPopup(`<strong>Your Location</strong><br/>${clientLabel}`)
        .openPopup();

      // Technician marker with pulsing animation
      techMarkerRef.current = L.marker([techLoc.latitude, techLoc.longitude]).addTo(map)
        .bindPopup(`<strong>${technicianName}</strong><br/>${techLoc.location_label}`)
        .openPopup();

      // Draw route line
      const routeLine = L.polyline(
        [
          [techLoc.latitude, techLoc.longitude],
          [clientLat, clientLng],
        ],
        { color: '#6b8253', weight: 4, opacity: 0.7, dashArray: '8, 6' }
      ).addTo(map);
      routeRef.current = routeLine;

      // Extend bounds to show both markers
      map.fitBounds(routeLine.getBounds(), { padding: [50, 50] });
    });
  }, [techLoc, clientLat, clientLng, clientLabel, technicianName]);

  // Update technician marker position on live updates
  useEffect(() => {
    if (!techLoc || !mapInstanceRef.current || !techMarkerRef.current) return;
    const L = (window as any).L;
    techMarkerRef.current.setLatLng([techLoc.latitude, techLoc.longitude]);
    if (routeRef.current) {
      routeRef.current.setLatLngs([
        [techLoc.latitude, techLoc.longitude],
        [clientLat, clientLng],
      ]);
      mapInstanceRef.current.fitBounds(routeRef.current.getBounds(), { padding: [50, 50] });
    }
  }, [techLoc, clientLat, clientLng]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="rounded-2xl border border-gray-200 overflow-hidden bg-white">
      <div className="px-4 py-3 bg-gradient-to-r from-[#1d2817] to-[#3d4b2e] text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radar className="w-4 h-4 text-[#c8e2a8] animate-pulse" />
          <span className="font-bold text-sm">Live Technician Tracker</span>
        </div>
        <span
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
            techLoc
              ? 'text-emerald-700 bg-emerald-50'
              : 'text-amber-600 bg-amber-50'
          }`}
        >
          {techLoc ? (
            <>
              <Signal className="w-3 h-3" />
              Live · {new Date(techLoc.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </>
          ) : (
            'Waiting for location...'
          )}
        </span>
      </div>

      <div className="relative">
        <div ref={mapRef} className="w-full h-72 sm:h-80 z-0" />

        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 z-10">
            <div className="flex flex-col items-center gap-2 text-gray-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#6b8253]" />
              <span className="text-xs">Loading live map...</span>
            </div>
          </div>
        )}

        {!loading && !techLoc && error && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-10 p-4">
            <div className="flex flex-col items-center gap-3 text-center max-w-xs">
              <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center">
                <Signal className="w-6 h-6 text-amber-500" />
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{error}</p>
              {showRetry && (
                <button
                  type="button"
                  onClick={loadLatestLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6b8253] hover:bg-[#586d43] text-white text-xs font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {techLoc && (
        <div className="px-4 py-3 grid grid-cols-2 gap-3 text-xs bg-[#fafcf8] border-t border-gray-100">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#6b8253]" />
            <span className="text-gray-600">
              <strong>Tech Location:</strong> {techLoc.location_label}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#6b8253]" />
            <span className="text-gray-600">
              <strong>ETA:</strong> ~{techLoc.eta_minutes || '—'} min
            </span>
          </div>
          <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span className="flex items-center gap-1.5">
              <Navigation className="w-3 h-3 text-gray-400" />
              Last update: {new Date(techLoc.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            {techLoc.accuracy !== undefined && (
              <span className={`flex items-center gap-1 ${
                techLoc.accuracy <= 50
                  ? 'text-emerald-600'
                  : techLoc.accuracy <= 200
                  ? 'text-amber-600'
                  : 'text-red-500'
              }`}>
                <Signal className="w-3 h-3" />
                Accuracy: ±{techLoc.accuracy.toFixed(0)}m
                <span className="text-gray-400 font-normal">({techLoc.source || 'gps'})</span>
              </span>
            )}
            <span className="text-gray-400">· Follow the dashed green route to trace your technician</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default LiveTechnicianMap;
