'use client';

import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Navigation, MapPin, Clock, Loader2, Radar } from 'lucide-react';

interface TechLocation {
  latitude: number;
  longitude: number;
  location_label: string;
  eta_minutes: number;
  updated_at: string;
}

interface LiveTechnicianMapProps {
  serviceRequestId: string;
  clientLat: number;
  clientLng: number;
  clientLabel: string;
  technicianName: string;
}

export function LiveTechnicianMap({
  serviceRequestId,
  clientLat,
  clientLng,
  clientLabel,
  technicianName,
}: LiveTechnicianMapProps) {
  const [techLoc, setTechLoc] = useState<TechLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const techMarkerRef = useRef<any>(null);
  const clientMarkerRef = useRef<any>(null);
  const routeRef = useRef<any>(null);

  useEffect(() => {
    let active = true;

    // Load latest location
    const loadLatest = async () => {
      const { data } = await supabase
        .from('technician_live_locations')
        .select('*')
        .eq('service_request_id', serviceRequestId)
        .order('updated_at', { ascending: false })
        .limit(1);
      if (active && data && data.length > 0) {
        setTechLoc({
          latitude: Number(data[0].latitude),
          longitude: Number(data[0].longitude),
          location_label: data[0].location_label,
          eta_minutes: Number(data[0].eta_minutes),
          updated_at: data[0].updated_at,
        });
      } else {
        // Fallback: check service_requests for embedded location
        const { data: sr } = await supabase
          .from('service_requests')
          .select('tech_current_lat, tech_current_lng, tech_location_label')
          .eq('id', serviceRequestId)
          .single();
        if (active && sr && sr.tech_current_lat) {
          setTechLoc({
            latitude: Number(sr.tech_current_lat),
            longitude: Number(sr.tech_current_lng),
            location_label: sr.tech_location_label || 'On the way',
            eta_minutes: 0,
            updated_at: new Date().toISOString(),
          });
        }
        if (active) setLoading(false);
      }
    };

    loadLatest();

    // Realtime subscription for live location updates
    const channel = supabase
      .channel(`live-track-${serviceRequestId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'technician_live_locations', filter: `service_request_id=eq.${serviceRequestId}` }, (payload) => {
        const newLoc = payload.new as any;
        setTechLoc({
          latitude: Number(newLoc.latitude),
          longitude: Number(newLoc.longitude),
          location_label: newLoc.location_label,
          eta_minutes: Number(newLoc.eta_minutes),
          updated_at: newLoc.updated_at,
        });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'service_requests', filter: `id=eq.${serviceRequestId}` }, (payload) => {
        const updated = payload.new as any;
        if (updated.tech_current_lat && updated.tech_current_lng) {
          setTechLoc({
            latitude: Number(updated.tech_current_lat),
            longitude: Number(updated.tech_current_lng),
            location_label: updated.tech_location_label || 'On the way',
            eta_minutes: 0,
            updated_at: new Date().toISOString(),
          });
        }
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [serviceRequestId]);

  // Initialize Leaflet map once tech location is available
  useEffect(() => {
    if (!techLoc || !mapRef.current || mapInstanceRef.current) return;

    // Inject Leaflet CSS + JS dynamically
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

      // Technician marker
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
        <span className="text-[11px] font-semibold text-[#c8e2a8] bg-white/15 px-2.5 py-1 rounded-full">
          {techLoc ? 'Live' : 'Waiting for location...'}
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
          <div className="col-span-2 flex items-center gap-1.5 text-[11px] text-gray-400">
            <Navigation className="w-3 h-3" />
            Last update: {new Date(techLoc.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            <span className="mx-1">·</span>
            Follow the dashed green route to trace your technician in real time.
          </div>
        </div>
      )}
    </div>
  );
}

export default LiveTechnicianMap;
