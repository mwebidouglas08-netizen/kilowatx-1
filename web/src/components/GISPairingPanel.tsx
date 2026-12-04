'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Star,
  Phone,
  Mail,
  CheckCircle2,
  Loader2,
  Wrench,
  ShieldCheck,
  AlertCircle,
  Send,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface PairedTechnician {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  rating: number;
  total_jobs: number;
  city: string;
  county: string;
  address: string;
  latitude: number;
  longitude: number;
  is_available: boolean;
  distanceKm: number;
}

const FALLBACK_CITIES = [
  { name: 'Kisii Town', lat: -0.6817, lng: 34.7667 },
  { name: 'Nairobi CBD', lat: -1.2921, lng: 36.8219 },
  { name: 'Kisumu', lat: -0.0917, lng: 34.768 },
  { name: 'Nakuru', lat: -0.3031, lng: 36.08 },
  { name: 'Mombasa', lat: -4.0435, lng: 39.6682 },
  { name: 'Machakos', lat: -1.5177, lng: 37.2634 },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function GISPairingPanel({
  issueType = 'Solar System Service',
  customerName = '',
  customerPhone = '',
  customerEmail = '',
}: {
  issueType?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
}) {
  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [technicians, setTechnicians] = useState<PairedTechnician[]>([]);
  const [loadingTechs, setLoadingTechs] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [pairedSuccess, setPairedSuccess] = useState<PairedTechnician | null>(null);
  const [pairError, setPairError] = useState('');

  const fetchAndRankTechnicians = useCallback(async (lat: number, lng: number) => {
    setLoadingTechs(true);
    setPairError('');
    try {
      const [{ data: techs }, { data: locs }] = await Promise.all([
        supabase.from('technicians').select('*').eq('status', 'approved'),
        supabase.from('technician_locations').select('*'),
      ]);

      const locMap = new Map<string, any>();
      (locs || []).forEach((l: any) => locMap.set(l.technician_id, l));

      const ranked: PairedTechnician[] = (techs || [])
        .map((t: any) => {
          const l = locMap.get(t.id);
          const tLat = l?.latitude ?? -1.2921;
          const tLng = l?.longitude ?? 36.8219;
          return {
            id: t.id,
            name: t.name,
            email: t.email,
            phone: t.phone,
            specialty: t.specialty,
            rating: Number(t.rating || 4.8),
            total_jobs: Number(t.total_jobs || 0),
            city: l?.city || 'Nairobi',
            county: l?.county || 'Nairobi',
            address: l?.address || 'Kenya',
            latitude: tLat,
            longitude: tLng,
            is_available: l?.is_available !== false,
            distanceKm: haversineKm(lat, lng, tLat, tLng),
          };
        })
        .sort((a, b) => {
          if (a.is_available !== b.is_available) return a.is_available ? -1 : 1;
          return a.distanceKm - b.distanceKm;
        });

      setTechnicians(ranked);
    } catch {
      setPairError('Unable to load nearby technicians. Please try again.');
    } finally {
      setLoadingTechs(false);
    }
  }, []);

  const detectLocation = useCallback(() => {
    setLocating(true);
    setLocError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError('GPS is not supported in this browser. Choose your nearest town below.');
      setLocating(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ lat, lng, label: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
        setLocating(false);
        fetchAndRankTechnicians(lat, lng);
      },
      () => {
        setLocError('Location permission denied. Select your nearest town below to pair with a technician.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, [fetchAndRankTechnicians]);

  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  const handleSelectTechnician = async (tech: PairedTechnician) => {
    setSelectingId(tech.id);
    setPairError('');
    try {
      const reqId = `req_${Date.now()}`;
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;
      const finalName =
        customerName ||
        (user?.user_metadata?.name as string) ||
        (user?.email ? user.email.split('@')[0] : 'KilowattX Customer');
      const finalEmail = customerEmail || user?.email || '';
      const finalPhone = customerPhone || (user?.user_metadata?.phone as string) || '';

      await supabase.from('service_requests').insert({
        id: reqId,
        customer_id: user?.id || `guest_${Date.now()}`,
        customer_name: finalName,
        customer_email: finalEmail,
        customer_phone: finalPhone,
        service_type: issueType,
        description: `GIS-paired request (${tech.distanceKm} km away) from ${coords?.label || 'GPS'}`,
        location: coords?.label || tech.city,
        status: 'pending',
        technician_id: tech.id,
        technician_name: tech.name,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as any);

      await supabase.functions.invoke('send-technician-notification', {
        body: {
          technicianId: tech.id,
          technicianEmail: tech.email,
          technicianName: tech.name,
          customerName: finalName,
          customerPhone: finalPhone,
          issueType,
          locationAddress: coords?.label || tech.city,
          distanceKm: tech.distanceKm,
          appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://kilowatx-1-nine.vercel.app',
        },
      });

      setPairedSuccess(tech);
    } catch (err: any) {
      setPairError(err?.message || 'Could not notify technician. Please try again.');
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <section
      aria-labelledby="gis-pairing-heading"
      className="bg-white rounded-3xl border border-[#e5e9df] shadow-sm p-6 sm:p-8 mb-8"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#eceee9]">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive/10 text-olive-deep text-xs font-bold uppercase tracking-wider mb-2">
            <Navigation className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
            Live GIS Auto-Pairing
          </span>
          <h2 id="gis-pairing-heading" className="font-heading font-bold text-xl sm:text-2xl text-ink">
            Nearest Verified Solar Technicians
          </h2>
          <p className="text-sm text-[#525252] mt-1">
            {coords
              ? `Paired using your location: ${coords.label}`
              : 'Share your GPS location or pick your town to match with the closest available technician.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={detectLocation}
            disabled={locating}
            aria-label="Detect my exact GPS location"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-olive text-white text-xs sm:text-sm font-bold hover:bg-olive-deep transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2"
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
            <span>{locating ? 'Locating...' : 'Use My Exact GPS'}</span>
          </button>

          <select
            aria-label="Or choose your nearest town"
            defaultValue=""
            onChange={(e) => {
              const city = FALLBACK_CITIES.find((c) => c.name === e.target.value);
              if (city) {
                setLocError('');
                setCoords({ lat: city.lat, lng: city.lng, label: city.name });
                fetchAndRankTechnicians(city.lat, city.lng);
              }
            }}
            className="px-3.5 py-2.5 rounded-full border border-[#d9dfd2] bg-white text-xs sm:text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-olive"
          >
            <option value="" disabled>
              Or pick town...
            </option>
            {FALLBACK_CITIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {locError && (
        <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{locError}</span>
        </div>
      )}

      {pairError && (
        <div role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{pairError}</span>
        </div>
      )}

      {pairedSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-heading font-bold text-base text-emerald-950">
                {pairedSuccess.name} has been notified!
              </p>
              <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                A real-time alert was sent to their Technician Dashboard and registered email ({pairedSuccess.email}). Distance: <strong>{pairedSuccess.distanceKm} km away</strong>.
              </p>
            </div>
          </div>
          <a
            href={`tel:${pairedSuccess.phone}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shrink-0"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Call {pairedSuccess.phone}</span>
          </a>
        </div>
      )}

      {/* Nearest Technicians Grid */}
      <div className="mt-6">
        {loadingTechs ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#525252]">
            <Loader2 className="h-5 w-5 animate-spin text-olive" />
            <span>Finding nearest verified technicians...</span>
          </div>
        ) : technicians.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#525252]">
            Click <strong>Use My Exact GPS</strong> or choose your town above to see the nearest technicians.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {technicians.slice(0, 3).map((tech, idx) => (
              <div
                key={tech.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  idx === 0
                    ? 'bg-[#f6f8f3] border-olive/50 shadow-sm'
                    : 'bg-white border-[#e5e7eb] hover:border-olive/40'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      {idx === 0 && (
                        <span className="inline-block mb-1.5 px-2.5 py-0.5 rounded-full bg-olive text-white text-[10px] font-bold uppercase tracking-wider">
                          Nearest Match
                        </span>
                      )}
                      <h3 className="font-heading font-bold text-base text-ink">{tech.name}</h3>
                      <p className="text-xs text-[#525252] flex items-center gap-1 mt-0.5">
                        <Wrench className="h-3 w-3 text-olive" aria-hidden="true" />
                        <span>{tech.specialty}</span>
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                        tech.is_available
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tech.is_available ? 'Available Now' : 'Busy'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-[#404040] mb-4">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-olive shrink-0" aria-hidden="true" />
                      <span>
                        <strong>{tech.distanceKm} km away</strong> &middot; {tech.address}
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Star className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>{tech.rating.toFixed(1)}</strong> ({tech.total_jobs} completed jobs)
                      </span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-olive shrink-0" aria-hidden="true" />
                      <span>KYC Verified &middot; Escrow Protected</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[#525252]">
                      <Mail className="h-3.5 w-3.5 text-[#737373] shrink-0" aria-hidden="true" />
                      <span className="truncate">{tech.email}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectTechnician(tech)}
                  disabled={selectingId === tech.id}
                  aria-label={`Select and notify ${tech.name}, ${tech.distanceKm} km away`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-olive text-white text-xs sm:text-sm font-bold hover:bg-olive-deep transition-colors disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-olive focus-visible:ring-offset-2"
                >
                  {selectingId === tech.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Notifying Technician...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Select &amp; Notify Technician</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
