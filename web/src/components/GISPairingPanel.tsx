'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MapPin,
  Navigation,
  Star,
  Phone,
  Mail,
  CheckCircle2,
  Loader2,
  Radar,
  ShieldCheck,
  Clock,
  Sparkles,
  Send,
  MessageSquare,
  Award,
  Zap,
  RotateCcw,
  FileDown,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  rankTechniciansForRequest,
  dispatchBooking,
  sendBookingMessage,
  type RankedTechnician,
  type BookingRecord,
  type BookingMessage,
  type DispatchStatus,
} from '@/lib/dispatchEngine';
import { LiveVoiceCallModal, type CallSessionRecord } from '@/components/LiveVoiceCallModal';
import { LiveTechnicianMap } from '@/components/LiveTechnicianMap';

const KENYA_HUBS = [
  { label: 'Nairobi CBD', lat: -1.2921, lng: 36.8219 },
  { label: 'Kisii Town', lat: -0.6817, lng: 34.7667 },
  { label: 'Kisumu City', lat: -0.0917, lng: 34.768 },
  { label: 'Mombasa', lat: -4.0435, lng: 39.6682 },
  { label: 'Nakuru', lat: -0.3031, lng: 36.08 },
  { label: 'Eldoret', lat: 0.5143, lng: 35.2698 },
];

const ISSUE_CATEGORIES = [
  'Solar Panel Repair',
  'Battery & Storage',
  'Inverter & Electrical',
  'Emergency Outage',
  'Routine Maintenance',
];

const STATUS_STEPS: { key: DispatchStatus; label: string }[] = [
  { key: 'offered', label: 'Dispatched' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'en_route', label: 'En Route' },
  { key: 'arrived', label: 'Arrived' },
  { key: 'in_progress', label: 'Working' },
  { key: 'completed', label: 'Completed' },
];

export function GISPairingPanel() {
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: -1.2921,
    lng: 36.8219,
    label: 'Nairobi CBD',
  });
  const [issueCategory, setIssueCategory] = useState<string>(ISSUE_CATEGORIES[0]);
  const [issueNotes, setIssueNotes] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [locating, setLocating] = useState(false);
  const [loadingTechs, setLoadingTechs] = useState(true);
  const [technicians, setTechnicians] = useState<RankedTechnician[]>([]);
  const [bookingIdInFlight, setBookingIdInFlight] = useState<string | null>(null);
  const [activeBooking, setActiveBooking] = useState<BookingRecord | null>(null);
  const [bookedTech, setBookedTech] = useState<RankedTechnician | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Live messaging & online calling state
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [activeCall, setActiveCall] = useState<CallSessionRecord | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadRankedTechnicians = useCallback(
    async (lat: number, lng: number, category: string) => {
      setLoadingTechs(true);
      try {
        const ranked = await rankTechniciansForRequest(lat, lng, category);
        setTechnicians(ranked);
      } catch {
        setTechnicians([]);
      } finally {
        setLoadingTechs(false);
      }
    },
    []
  );

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const u = data?.user;
      if (u?.email) setClientEmail((prev) => prev || u.email || '');
      if (u?.user_metadata?.name) setClientName((prev) => prev || String(u.user_metadata.name));
      if (u?.user_metadata?.phone) setClientPhone((prev) => prev || String(u.user_metadata.phone));
    });
  }, []);

  useEffect(() => {
    loadRankedTechnicians(userCoords.lat, userCoords.lng, issueCategory);
  }, [userCoords.lat, userCoords.lng, issueCategory, loadRankedTechnicians]);

  // Realtime subscription for active booking status & messages
  useEffect(() => {
    if (!activeBooking?.id) return;

    const loadMsgs = async () => {
      const { data } = await supabase
        .from('booking_messages')
        .select('*')
        .eq('service_request_id', activeBooking.id)
        .order('created_at', { ascending: true });
      if (data) setMessages(data as BookingMessage[]);
    };
    loadMsgs();

    const channel = supabase
      .channel(`client-booking-${activeBooking.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests', filter: `id=eq.${activeBooking.id}` },
        (payload) => {
          const updated = payload.new as BookingRecord;
          setActiveBooking(updated);
          if (updated.dispatch_status === 'accepted') {
            setStatusMessage(`${updated.technician_name} accepted your booking! Email & app update sent.`);
          } else if (updated.dispatch_status === 'en_route') {
            setStatusMessage(`${updated.technician_name} is now en route to your location.`);
          } else if (updated.dispatch_status === 'arrived') {
            setStatusMessage(`${updated.technician_name} has arrived at your site.`);
          } else if (updated.dispatch_status === 'in_progress') {
            setStatusMessage(`${updated.technician_name} has started the repair.`);
          } else if (updated.dispatch_status === 'completed') {
            setStatusMessage(`Service completed by ${updated.technician_name}!`);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'booking_messages', filter: `service_request_id=eq.${activeBooking.id}` },
        (payload) => {
          const msg = payload.new as BookingMessage;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeBooking?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const place =
          addr.suburb || addr.town || addr.city || addr.county || addr.state || data?.display_name?.split(',')[0];
        const region = addr.county || addr.state || addr.country || '';
        if (place && region && place !== region) return `${place}, ${region}`;
        if (place) return place;
      }
    } catch {
      // ignore
    }
    return `Live GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  };

  const detectViaIpFallback = useCallback(async () => {
    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const d = await res.json();
        if (typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          const label = [d.city, d.region, d.country_name].filter(Boolean).join(', ') || 'Detected Location';
          setUserCoords({ lat: Number(d.latitude.toFixed(4)), lng: Number(d.longitude.toFixed(4)), label });
          setStatusMessage(`Live location detected: ${label}. Paired with your nearest certified technicians.`);
          return true;
        }
      }
    } catch {
      // ignore
    }
    return false;
  }, []);

  const handleDetectGPS = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      setLocating(true);
      detectViaIpFallback().finally(() => setLocating(false));
      return;
    }
    setLocating(true);
    setStatusMessage('Detecting your real live GPS location...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lng = Number(pos.coords.longitude.toFixed(4));
        const placeName = await reverseGeocode(lat, lng);
        setUserCoords({ lat, lng, label: placeName });
        setLocating(false);
        setStatusMessage(`Live GPS locked: ${placeName} (${lat}, ${lng}). Matched with your nearest certified technicians.`);
      },
      async () => {
        const ok = await detectViaIpFallback();
        setLocating(false);
        if (!ok) {
          setStatusMessage('Please allow location access in your browser or choose your town below.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [detectViaIpFallback]);

  // Automatically detect user's real location on mount
  useEffect(() => {
    handleDetectGPS();
  }, [handleDetectGPS]);

  const handleDispatch = async (tech: RankedTechnician) => {
    if (!clientEmail.trim() || !clientEmail.includes('@')) {
      setStatusMessage('Please enter your email address above so we can send your confirmation email and official booking receipt.');
      return;
    }
    setBookingIdInFlight(tech.id);
    setStatusMessage('');
    try {
      const { booking, clientEmailSent, emailError } = await dispatchBooking({
        technician: tech,
        issueType: issueCategory,
        description: issueNotes,
        customerLat: userCoords.lat,
        customerLng: userCoords.lng,
        locationLabel: userCoords.label,
        customerName: clientName.trim() || undefined,
        customerEmail: clientEmail.trim(),
        customerPhone: clientPhone.trim() || undefined,
      });
      setBookedTech(tech);
      setActiveBooking(booking);
      setStatusMessage(
        clientEmailSent
          ? `Dispatched to ${tech.name}! Confirmation email with your official booking receipt attached was delivered to ${clientEmail.trim()}, and ${tech.name} was notified in-app & via email.`
          : `Dispatched to ${tech.name}! Booking confirmed in-app (download your official receipt below). Email delivery note: ${emailError || 'Check SMTP_USER / SMTP_PASS Google App Password in Supabase Secrets.'}`
      );
    } catch (err: any) {
      setStatusMessage(err?.message || 'Could not dispatch technician. Please try again.');
    } finally {
      setBookingIdInFlight(null);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeBooking || !activeBooking.technician_id) return;
    setSendingMsg(true);
    try {
      const msg = await sendBookingMessage({
        serviceRequestId: activeBooking.id,
        senderId: activeBooking.customer_id,
        senderName: activeBooking.customer_name,
        senderRole: 'client',
        recipientId: activeBooking.technician_id,
        recipientEmail: bookedTech?.email,
        recipientName: activeBooking.technician_name,
        content: chatInput,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setChatInput('');
    } catch {
      // ignore
    } finally {
      setSendingMsg(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!activeBooking) return;
    const receiptNo = `KWX-${activeBooking.id.replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;
    const issuedAt = new Date(activeBooking.created_at || Date.now()).toLocaleString();
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><title>KilowattX Official Receipt ${receiptNo}</title>
<style>body{margin:0;padding:32px 16px;background:#f4f6f1;font-family:Georgia,serif;color:#1b2216}.sheet{max-width:700px;margin:0 auto;background:#fff;border:2px solid #3d4b2e;border-radius:14px;overflow:hidden}.hdr{background:linear-gradient(135deg,#141e11,#2b3b22,#3d4b2e);color:#fff;padding:28px 34px;display:flex;justify-content:space-between;align-items:center}.brand{font-size:26px;font-weight:700}.brand span{color:#d8c17a}.tag{font-family:Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#c8e2a8;margin-top:4px}.badge{border:1px solid #d8c17a;color:#f6e7b8;padding:7px 14px;border-radius:999px;font-family:Arial,sans-serif;font-size:11px;font-weight:700;text-transform:uppercase}.body{padding:28px 34px;font-family:Arial,sans-serif;font-size:13px;line-height:1.6}.box{background:#f8faf5;border:1px solid #dde6d3;border-radius:10px;padding:16px;margin:14px 0}.seal{background:#eef4e8;border-left:4px solid #6b8253;padding:12px 16px;border-radius:6px;font-size:12px}</style></head>
<body><div class="sheet"><div class="hdr"><div><div class="brand">Kilowatt<span>X</span></div><div class="tag">Official Solar Dispatch &amp; Care Receipt</div></div><div class="badge">${(activeBooking.dispatch_status || 'CONFIRMED').toUpperCase()}</div></div>
<div class="body"><p><strong>Receipt No:</strong> ${receiptNo} &nbsp;|&nbsp; <strong>Issued:</strong> ${issuedAt}</p>
<div class="box"><strong>Client:</strong> ${activeBooking.customer_name} (${activeBooking.customer_email || 'Registered'})<br/><strong>Location:</strong> ${activeBooking.location}<br/><strong>Service:</strong> ${activeBooking.service_type}</div>
<div class="box"><strong>Assigned Technician:</strong> ${activeBooking.technician_name}<br/><strong>Specialty:</strong> ${bookedTech?.specialty || activeBooking.service_type}<br/><strong>Phone:</strong> ${bookedTech?.phone || 'On file'} &nbsp;|&nbsp; <strong>Email:</strong> ${bookedTech?.email || 'Verified'}<br/><strong>Distance / ETA:</strong> ${activeBooking.distance_km ?? bookedTech?.distanceKm ?? '—'} km (~${activeBooking.eta_minutes ?? bookedTech?.etaMinutes ?? '—'} min)</div>
<div class="seal"><strong>Official KilowattX Guarantee:</strong> Verified GIS solar dispatch. Keep this receipt for your service warranty and records.</div></div></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KilowattX-Receipt-${receiptNo}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStartOnlineCall = async () => {
    if (!activeBooking || !activeBooking.technician_id) return;
    // Use deterministic call session ID based on booking ID to prevent collision
    const callId = `call_${activeBooking.id}`;

    // Check if a call session already exists and is active/ringing
    const { data: existing } = await supabase
      .from('call_sessions')
      .select('*')
      .eq('id', callId)
      .single();

    if (existing && (existing.status === 'ringing' || existing.status === 'active')) {
      // A call is already in progress — actually open it. The modal's
      // startWebRTC rejoins the existing session (creating the peer connection
      // and completing the handshake from the stored SDPs).
      setStatusMessage('Opening the existing call...');
      setActiveCall(existing as CallSessionRecord);
      return;
    }

    // No live call exists for this booking. The modal's startWebRTC upserts the
    // row with a full reset (status ringing, SDPs cleared), so we no longer
    // DELETE the row first — deleting it fires the other participant's DELETE
    // realtime listener, which tears down a live call on re-initiation.
    setActiveCall({
      id: callId,
      service_request_id: activeBooking.id,
      caller_id: activeBooking.customer_id,
      caller_name: activeBooking.customer_name,
      caller_role: 'client',
      caller_phone: activeBooking.customer_phone || '',
      callee_id: activeBooking.technician_id,
      callee_name: activeBooking.technician_name || bookedTech?.name || 'Assigned Technician',
      callee_phone: activeBooking.technician_phone || bookedTech?.phone || '',
      status: 'ringing',
    });
  };

  const currentStepIndex = activeBooking
    ? Math.max(
        0,
        STATUS_STEPS.findIndex((s) => s.key === activeBooking.dispatch_status)
      )
    : -1;

  return (
    <section
      aria-label="KilowattX Smart GIS Technician Dispatch"
      className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden mb-8"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1d2817] via-[#2b3b22] to-[#3d4b2e] p-6 sm:p-8 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-3">
              <Radar className="w-3.5 h-3.5 text-[#c8e2a8]" />
              KilowattX Instant Dispatch &amp; Live Tracking
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Match &amp; Dispatch Certified Solar Technicians
            </h2>
            <p className="text-white/80 text-sm mt-1.5 max-w-2xl">
              Ranked in real time by <strong>skills &amp; certifications (35%)</strong>,{' '}
              <strong>proximity &amp; ETA (25%)</strong>, <strong>live availability (20%)</strong>, and{' '}
              <strong>verified ratings (20%)</strong>.
            </p>
          </div>
          {!activeBooking && (
            <button
              type="button"
              onClick={handleDetectGPS}
              disabled={locating}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#a2b591] hover:bg-[#b5c9a3] text-[#141e11] font-bold text-sm transition-all shadow-md disabled:opacity-60 shrink-0"
            >
              {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
              {locating ? 'Locating...' : 'Use My Live GPS'}
            </button>
          )}
        </div>

        {/* Controls: Location + Issue Category */}
        {!activeBooking && (
          <div className="mt-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-white/70 font-semibold mr-1">Location:</span>
              {KENYA_HUBS.map((hub) => {
                const active = userCoords.label === hub.label;
                return (
                  <button
                    key={hub.label}
                    type="button"
                    onClick={() => setUserCoords({ lat: hub.lat, lng: hub.lng, label: hub.label })}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      active
                        ? 'bg-white text-[#1d2817] shadow-sm'
                        : 'bg-white/10 text-white/90 hover:bg-white/20'
                    }`}
                  >
                    {hub.label}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-white/70 font-semibold mr-1">Issue Type:</span>
              {ISSUE_CATEGORIES.map((cat) => {
                const active = issueCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setIssueCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#c8e2a8] text-[#141e11] shadow-sm'
                        : 'bg-white/10 text-white/90 hover:bg-white/20'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-3xl">
              <input
                type="email"
                required
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="Your email (for booking confirmation & receipt)*"
                className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/25 text-white placeholder-white/70 text-sm focus:outline-none focus:bg-white/15"
              />
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="Your phone number (optional)"
                className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-white/15"
              />
              <input
                type="text"
                value={issueNotes}
                onChange={(e) => setIssueNotes(e.target.value)}
                placeholder="Issue details (e.g. inverter fault E04)..."
                className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/60 text-sm focus:outline-none focus:bg-white/15"
              />
            </div>
          </div>
        )}
      </div>

      {/* Status Banner */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="px-6 py-3 bg-[#f3f6ef] border-b border-[#d5e0ca] text-sm text-[#2b3b22] font-medium flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-[#6b8253] shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* ACTIVE BOOKING LIVE TRACKER + REAL-TIME CHAT */}
      {activeBooking ? (
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef3e8] text-[#3d4b2e] text-xs font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" />
                Live Booking #{activeBooking.id.slice(-6)}
              </span>
              <h3 className="text-xl font-bold text-gray-900 mt-1">
                {activeBooking.service_type} — {activeBooking.technician_name}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {activeBooking.location} &middot; {activeBooking.distance_km ?? bookedTech?.distanceKm} km away &middot; ETA ~{activeBooking.eta_minutes ?? bookedTech?.etaMinutes} min
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3d4b2e] hover:bg-[#2b3b22] text-white text-xs font-bold shadow-sm transition-all"
              >
                <FileDown className="w-3.5 h-3.5" />
                Download Official Receipt
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveBooking(null);
                  setBookedTech(null);
                  setMessages([]);
                  setStatusMessage('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New Booking
              </button>
            </div>
          </div>

          {/* Live Dispatch Status Stepper */}
          <div className="bg-gray-50 rounded-2xl p-4 sm:p-5 border border-gray-200">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STATUS_STEPS.map((step, idx) => {
                const done = idx <= currentStepIndex;
                const current = idx === currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={`rounded-xl p-2.5 text-center border transition-all ${
                      current
                        ? 'bg-[#3d4b2e] text-white border-[#3d4b2e] shadow-sm'
                        : done
                        ? 'bg-[#eef3e8] text-[#3d4b2e] border-[#c8d8b7]'
                        : 'bg-white text-gray-400 border-gray-200'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{idx + 1}. {step.label}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Technician Map — shown when technician is en route or accepted */}
          {(activeBooking.dispatch_status === 'en_route' || activeBooking.dispatch_status === 'accepted') && (
            <div className="mb-6">
              <LiveTechnicianMap
                serviceRequestId={activeBooking.id}
                clientLat={activeBooking.customer_lat ?? userCoords.lat}
                clientLng={activeBooking.customer_lng ?? userCoords.lng}
                clientLabel={activeBooking.location}
                technicianName={activeBooking.technician_name || 'Technician'}
                technicianId={activeBooking.technician_id}
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Booked Technician Full Details */}
            <div className="rounded-2xl border border-gray-200 p-5 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-gray-900">Assigned Technician Details</h4>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {(bookedTech?.rating ?? 4.9).toFixed(1)}
                </span>
              </div>
              <div className="space-y-1.5 text-sm text-gray-700">
                <p><strong>Name:</strong> {activeBooking.technician_name}</p>
                <p><strong>Specialty:</strong> {bookedTech?.specialty || activeBooking.service_type}</p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#6b8253]" />
                  <strong>Phone:</strong> {bookedTech?.phone || 'Available in email'}
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#6b8253]" />
                  <strong>Email:</strong> {bookedTech?.email || 'Notified via KilowattX'}
                </p>
              </div>
              <div className="pt-2 border-t border-gray-100 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleStartOnlineCall}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                >
                  <Phone className="w-4 h-4" />
                  Call Technician Online
                </button>
              </div>
              <div className="pt-2 border-t border-gray-100 text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                Confirmation email sent to your registered address with full technician details. You will also receive live updates as your technician accepts and heads to your location.
              </div>
            </div>

            {/* Real-Time In-App Chat with Booked Technician */}
            <div className="rounded-2xl border border-gray-200 bg-white flex flex-col h-[320px]">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50 rounded-t-2xl">
                <div className="flex items-center gap-2 font-bold text-sm text-gray-900">
                  <MessageSquare className="w-4 h-4 text-[#6b8253]" />
                  Message {activeBooking.technician_name}
                </div>
                <span className="text-[11px] font-semibold text-emerald-600">Live Sync</span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {messages.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-8">
                    Send a message to share gate directions, inverter photos, or arrival instructions. Messages appear immediately on {activeBooking.technician_name}&apos;s Technician Dashboard.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isClient = m.sender_role === 'client';
                    return (
                      <div key={m.id} className={`flex ${isClient ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs ${
                            isClient
                              ? 'bg-[#3d4b2e] text-white rounded-br-sm'
                              : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                          }`}
                        >
                          <div className="font-semibold text-[10px] opacity-75 mb-0.5">{m.sender_name}</div>
                          <div>{m.content}</div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="p-3 border-t border-gray-100 flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type a message to your technician..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#6b8253]"
                />
                <button
                  type="submit"
                  disabled={sendingMsg || !chatInput.trim()}
                  className="px-3.5 py-2 rounded-xl bg-[#6b8253] hover:bg-[#586d43] text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      ) : (
        /* RANKED TECHNICIANS LIST */
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600">
              Showing best-matched available technicians for{' '}
              <strong className="text-gray-900">{issueCategory}</strong> near{' '}
              <strong className="text-gray-900">{userCoords.label}</strong>
            </p>
            <span className="text-xs font-semibold text-[#6b8253] bg-[#f3f6ef] px-3 py-1 rounded-full">
              {technicians.length} Online &amp; Eligible
            </span>
          </div>

          {loadingTechs ? (
            <div className="py-12 flex flex-col items-center justify-center text-gray-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#6b8253]" />
              <span className="text-sm">Scoring technicians by skills, proximity, availability &amp; rating...</span>
            </div>
          ) : technicians.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-500">
              No online technicians matched right now. Try selecting a nearby hub.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {technicians.map((tech, idx) => (
                <article
                  key={tech.id}
                  className={`rounded-2xl border p-5 transition-all flex flex-col justify-between ${
                    idx === 0
                      ? 'border-[#6b8253] bg-[#fafcf8] shadow-sm ring-1 ring-[#6b8253]/20'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          idx === 0
                            ? 'bg-[#6b8253] text-white'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {tech.matchScore}% Match {idx === 0 ? '· Top Pick' : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {tech.availability_status === 'online' ? 'Online' : 'Busy'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900">{tech.name}</h3>
                    <p className="text-xs font-semibold text-[#6b8253] mt-0.5">{tech.specialty}</p>

                    <div className="mt-3 space-y-1.5 text-xs text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#6b8253] shrink-0" />
                        <span>
                          ETA <strong>~{tech.etaMinutes} min</strong> &middot; {tech.distanceKm} km away ({tech.city})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                        <span>
                          <strong>{tech.rating.toFixed(1)}</strong> ({tech.total_jobs} jobs &middot; {tech.experience_years} yrs exp)
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{tech.certifications.join(', ')}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span>{tech.phone}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDispatch(tech)}
                    disabled={bookingIdInFlight === tech.id}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 bg-[#3d4b2e] hover:bg-[#2b3b22] text-white disabled:opacity-60"
                  >
                    {bookingIdInFlight === tech.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Dispatching...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        Book &amp; Dispatch Now
                      </>
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {activeCall && (
        <LiveVoiceCallModal
          mode="caller"
          session={activeCall}
          onClose={() => setActiveCall(null)}
        />
      )}
    </section>
  );
}

export default GISPairingPanel;

