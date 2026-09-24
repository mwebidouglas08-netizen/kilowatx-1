'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface Location {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp?: number;
}

export interface Address {
  formatted: string;
  street?: string;
  city?: string;
  region?: string;
  country?: string;
  postalCode?: string;
}

export interface TechnicianLocation {
  id: string;
  technician_id: string;
  lat: number;
  lng: number;
  address?: string;
  city?: string;
  country?: string;
  is_active: boolean;
  last_updated: string;
}

export interface NearbyTechnician {
  technician_id: string;
  name: string;
  phone: string;
  specialty: string;
  rating: number;
  total_jobs: number;
  distance_km: number;
  is_verified: boolean;
  skills_match_score: number;
  rank_score: number;
  lat: number;
  lng: number;
}

const listeners = new Set<() => void>();
const GEOCODE_CACHE_KEY = 'kilowattx_geocode_cache';
const RATES_CACHE_KEY = 'kilowattx_gis_rates_cache';

function notify() {
  listeners.forEach((l) => l());
}

function generateId(): string {
  return `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function loadGeocodeCache(): Record<string, Address> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(GEOCODE_CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveGeocodeCache(cache: Record<string, Address>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

function isMissingTableError(err: any): boolean {
  const msg = (err?.message || '') + (err?.details || '') + (err?.hint || '');
  return err?.code === '42P01' || msg.includes('Could not find the table') || msg.includes('schema cache');
}

export const gisStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },

  async getUserLocation(): Promise<Location> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp,
          });
        },
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              reject(new Error('Location permission denied. Please enable location access.'));
              break;
            case error.POSITION_UNAVAILABLE:
              reject(new Error('Location information is unavailable.'));
              break;
            case error.TIMEOUT:
              reject(new Error('Location request timed out.'));
              break;
            default:
              reject(new Error('An unknown error occurred while getting location.'));
          }
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    });
  },

  watchUserLocation(callback: (location: Location) => void, errorCallback?: (error: GeolocationPositionError) => void): number | null {
    if (!navigator.geolocation) return null;
    return navigator.geolocation.watchPosition(
      (position) => {
        callback({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: position.timestamp,
        });
      },
      (error) => {
        if (errorCallback) errorCallback(error);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  },

  async reverseGeocode(lat: number, lng: number): Promise<Address> {
    const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const cache = loadGeocodeCache();
    if (cache[cacheKey]) return cache[cacheKey];

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'Accept': 'application/json',
          },
        }
      );
      if (!response.ok) throw new Error('Geocoding request failed');
      const data = await response.json();
      const addr = data.address || {};
      const result: Address = {
        formatted: data.display_name || `${lat}, ${lng}`,
        street: [addr.house_number, addr.road].filter(Boolean).join(' ') || undefined,
        city: addr.city || addr.town || addr.village || addr.hamlet || undefined,
        region: addr.state || addr.county || undefined,
        country: addr.country || undefined,
        postalCode: addr.postcode || undefined,
      };
      cache[cacheKey] = result;
      saveGeocodeCache(cache);
      return result;
    } catch {
      return { formatted: `${lat.toFixed(6)}, ${lng.toFixed(6)}` };
    }
  },

  async reverseGeocodeDetailed(lat: number, lng: number): Promise<{ address: Address; raw: any }> {
    const addr = await this.reverseGeocode(lat, lng);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`, { headers: { Accept: 'application/json' } });
      const raw = await res.json();
      return { address: addr, raw };
    } catch {
      return { address: addr, raw: null };
    }
  },

  async forwardGeocode(query: string): Promise<Location[]> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
        {
          headers: { 'Accept': 'application/json' },
        }
      );
      if (!response.ok) throw new Error('Geocoding request failed');
      const data = await response.json();
      return data.map((item: any) => ({
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      }));
    } catch {
      return [];
    }
  },

  calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    return haversineDistance(lat1, lng1, lat2, lng2);
  },

  async storeTechnicianLocation(
    technicianId: string,
    lat: number,
    lng: number,
    address?: string,
    city?: string,
    country?: string
  ): Promise<void> {
    const id = generateId();
    const location: TechnicianLocation = {
      id,
      technician_id: technicianId,
      lat,
      lng,
      address,
      city,
      country,
      is_active: true,
      last_updated: new Date().toISOString(),
    };

    try {
      const { data: existing } = await supabase
        .from('technician_locations')
        .select('id')
        .eq('technician_id', technicianId)
        .single();

      if (existing) {
        const { error } = await supabase
          .from('technician_locations')
          .update({
            lat,
            lng,
            address,
            city,
            country,
            is_active: true,
            last_updated: new Date().toISOString(),
          } as any)
          .eq('technician_id', technicianId);
        if (error && !isMissingTableError(error)) throw error;
      } else {
        const { error } = await supabase.from('technician_locations').insert(location as any);
        if (error && !isMissingTableError(error)) throw error;
      }
    } catch (err: any) {
      if (isMissingTableError(err)) {
        console.warn('technician_locations table missing — run SQL migration in Supabase.');
      } else {
        throw err;
      }
    }
    notify();
  },

  async getTechnicianLocation(technicianId: string): Promise<TechnicianLocation | null> {
    try {
      const { data, error } = await supabase
        .from('technician_locations')
        .select('*')
        .eq('technician_id', technicianId)
        .single();
      if (!error && data) return data as TechnicianLocation;
      if (error && !isMissingTableError(error)) return null;
    } catch {}
    return null;
  },

  async getAllActiveTechnicianLocations(): Promise<TechnicianLocation[]> {
    try {
      const { data, error } = await supabase
        .from('technician_locations')
        .select('*')
        .eq('is_active', true);
      if (!error && data) return data as TechnicianLocation[];
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return [];
  },

  async deactivateTechnicianLocation(technicianId: string): Promise<void> {
    const { error } = await supabase
      .from('technician_locations')
      .update({ is_active: false } as any)
      .eq('technician_id', technicianId);
    if (error && !isMissingTableError(error)) throw error;
    notify();
  },

  async findNearbyTechnicians(
    userLat: number,
    userLng: number,
    radiusKm: number = 50,
    requiredSkills?: string[]
  ): Promise<NearbyTechnician[]> {
    const allLocations = await this.getAllActiveTechnicianLocations();
    const allTechnicians = await this.getAllTechnicianProfiles();

    // If no geolocated technicians, fall back to all approved technicians (no distance filter)
    if (allLocations.length === 0 && allTechnicians.length > 0) {
      const fallback: NearbyTechnician[] = [];
      for (const tech of allTechnicians) {
        let skillsMatchScore = 0;
        if (requiredSkills && requiredSkills.length > 0) {
          const techSpecialty = (tech.specialty || '').toLowerCase();
          const matched = requiredSkills.filter((s) => techSpecialty.includes(s.toLowerCase()));
          skillsMatchScore = matched.length / requiredSkills.length;
        } else {
          skillsMatchScore = 1;
        }
        const ratingScore = (tech.rating || 0) / 5;
        const jobsScore = Math.min((tech.total_jobs || 0) / 50, 1);
        // Without location, rank by skills + rating + experience only
        const rankScore = ratingScore * 0.4 + skillsMatchScore * 0.4 + 0.1 + jobsScore * 0.1;
        fallback.push({
          technician_id: tech.id,
          name: tech.name || 'Unknown',
          phone: tech.phone || '',
          specialty: tech.specialty || '',
          rating: tech.rating || 0,
          total_jobs: tech.total_jobs || 0,
          distance_km: 0,
          is_verified: true,
          skills_match_score: skillsMatchScore,
          rank_score: Math.round(rankScore * 1000) / 1000,
          lat: userLat,
          lng: userLng,
        });
      }
      fallback.sort((a, b) => b.rank_score - a.rank_score);
      return fallback;
    }

    const techMap = new Map<string, any>();
    allTechnicians.forEach((t) => techMap.set(t.id, t));

    const nearby: NearbyTechnician[] = [];

    for (const loc of allLocations) {
      const tech = techMap.get(loc.technician_id);
      if (!tech || tech.status !== 'approved') continue;

      const distance = haversineDistance(userLat, userLng, loc.lat, loc.lng);
      if (distance > radiusKm) continue;

      let skillsMatchScore = 0;
      if (requiredSkills && requiredSkills.length > 0) {
        const techSpecialty = (tech.specialty || '').toLowerCase();
        const matchedSkills = requiredSkills.filter(
          (s) => techSpecialty.includes(s.toLowerCase())
        );
        skillsMatchScore = matchedSkills.length / requiredSkills.length;
      } else {
        skillsMatchScore = 1;
      }

      const distanceScore = Math.max(0, 1 - distance / radiusKm);
      const ratingScore = (tech.rating || 0) / 5;
      const verifiedScore = tech.status === 'approved' ? 1 : 0;
      const jobsScore = Math.min((tech.total_jobs || 0) / 50, 1);

      const rankScore =
        distanceScore * 0.35 +
        ratingScore * 0.25 +
        skillsMatchScore * 0.25 +
        verifiedScore * 0.1 +
        jobsScore * 0.05;

      nearby.push({
        technician_id: loc.technician_id,
        name: tech.name || 'Unknown',
        phone: tech.phone || '',
        specialty: tech.specialty || '',
        rating: tech.rating || 0,
        total_jobs: tech.total_jobs || 0,
        distance_km: Math.round(distance * 100) / 100,
        is_verified: tech.status === 'approved',
        skills_match_score: skillsMatchScore,
        rank_score: Math.round(rankScore * 1000) / 1000,
        lat: loc.lat,
        lng: loc.lng,
      });
    }

    // If locations exist but none within radius, also fall back to all approved
    if (nearby.length === 0 && allTechnicians.length > 0) {
      for (const tech of allTechnicians) {
        let skillsMatchScore = 0;
        if (requiredSkills && requiredSkills.length > 0) {
          const techSpecialty = (tech.specialty || '').toLowerCase();
          const matched = requiredSkills.filter((s) => techSpecialty.includes(s.toLowerCase()));
          skillsMatchScore = matched.length / requiredSkills.length;
        } else {
          skillsMatchScore = 1;
        }
        const ratingScore = (tech.rating || 0) / 5;
        const jobsScore = Math.min((tech.total_jobs || 0) / 50, 1);
        const rankScore = ratingScore * 0.4 + skillsMatchScore * 0.4 + 0.1 + jobsScore * 0.1;
        nearby.push({
          technician_id: tech.id,
          name: tech.name || 'Unknown',
          phone: tech.phone || '',
          specialty: tech.specialty || '',
          rating: tech.rating || 0,
          total_jobs: tech.total_jobs || 0,
          distance_km: 0,
          is_verified: true,
          skills_match_score: skillsMatchScore,
          rank_score: Math.round(rankScore * 1000) / 1000,
          lat: userLat,
          lng: userLng,
        });
      }
      nearby.sort((a, b) => b.rank_score - a.rank_score);
    } else {
      nearby.sort((a, b) => b.rank_score - a.rank_score);
    }
    return nearby;
  },

  async getAllTechnicianProfiles(): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('technicians')
        .select('*')
        .eq('status', 'approved');
      if (!error && data) return data;
      if (error && !isMissingTableError(error)) return [];
    } catch {}
    return [];
  },
};

export function useUserLocation() {
  const [location, setLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLocation = async () => {
    setLoading(true);
    setError(null);
    try {
      const loc = await gisStore.getUserLocation();
      setLocation(loc);
      const addr = await gisStore.reverseGeocode(loc.lat, loc.lng);
      setAddress(addr);
    } catch (err: any) {
      setError(err.message || 'Failed to get location');
    } finally {
      setLoading(false);
    }
  };

  return { location, address, loading, error, fetchLocation };
}

export function useNearbyTechnicians(userLat?: number, userLng?: number, radiusKm: number = 50) {
  const [technicians, setTechnicians] = useState<NearbyTechnician[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userLat == null || userLng == null) {
      setTechnicians([]);
      setLoading(false);
      return;
    }
    gisStore.findNearbyTechnicians(userLat, userLng, radiusKm).then((t) => {
      setTechnicians(t);
      setLoading(false);
    });
    const unsub = gisStore.subscribe(() => {
      gisStore.findNearbyTechnicians(userLat, userLng, radiusKm).then(setTechnicians);
    });
    return unsub;
  }, [userLat, userLng, radiusKm]);

  return { technicians, loading };
}

export function useRealtimeTechnicianLocations() {
  const [locations, setLocations] = useState<TechnicianLocation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    gisStore.getAllActiveTechnicianLocations().then((l) => {
      setLocations(l);
      setLoading(false);
    });
    const channel: RealtimeChannel = supabase
      .channel('technician-locations-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'technician_locations' },
        async () => {
          const updated = await gisStore.getAllActiveTechnicianLocations();
          setLocations(updated);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { locations, loading };
}

export function useGisStore() {
  const [userLocation, setUserLocation] = useState<Location | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectLocation = async () => {
    setLoading(true); setError(null);
    try {
      const loc = await gisStore.getUserLocation();
      setUserLocation(loc);
      const addr = await gisStore.reverseGeocode(loc.lat, loc.lng);
      setAddress(addr);
      return { location: loc, address: addr };
    } catch (err: any) {
      setError(err.message || 'Failed to detect location');
      throw err;
    } finally { setLoading(false); }
  };

  const getNearbyTechnicians = async (radius: number = 50, skills?: string[]) => {
    if (!userLocation) return [];
    return gisStore.findNearbyTechnicians(userLocation.lat, userLocation.lng, radius, skills);
  };

  return { userLocation, address, loading, error, detectLocation, getNearbyTechnicians };
}
