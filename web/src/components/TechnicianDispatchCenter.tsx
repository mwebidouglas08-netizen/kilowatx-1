'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Radio,
  CheckCircle2,
  XCircle,
  Navigation,
  MapPin,
  Clock,
  Phone,
  Mail,
  MessageSquare,
  Send,
  Wrench,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  acceptBookingAtomic,
  rejectAndReassignBooking,
  updateBookingLifecycle,
  sendBookingMessage,
  type AvailabilityStatus,
  type BookingRecord,
  type BookingMessage,
} from '@/lib/dispatchEngine';
import { LiveVoiceCallModal, type CallSessionRecord } from '@/components/LiveVoiceCallModal';

interface Props {
  technicianId?: string;
  technicianName?: string;
  technicianPhone?: string;
}

const AVAILABILITY_OPTIONS: { value: AvailabilityStatus; label: string; dot: string }[] = [
  { value: 'online', label: 'Online (Available)', dot: 'bg-emerald-500' },
  { value: 'busy', label: 'Busy', dot: 'bg-amber-500' },
  { value: 'temporarily_unavailable', label: 'Temporarily Unavailable', dot: 'bg-orange-500' },
  { value: 'offline', label: 'Offline', dot: 'bg-gray-400' },
];

export default function TechnicianDispatchCenter({
  technicianId,
  technicianName = 'KilowattX Technician',
  technicianPhone = '',
}: Props) {
  const [availability, setAvailability] = useState<AvailabilityStatus>('online');
  const [savingAvail, setSavingAvail] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string>('');

  // Messaging & Live Online Calling state
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [incomingCall, setIncomingCall] = useState<CallSessionRecord | null>(null);
  const [answeredCall, setAnsweredCall] = useState<CallSessionRecord | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('service_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (technicianId && technicianName) {
        query = query.or(
          `technician_id.eq.${technicianId},technician_name.ilike.${technicianName},dispatch_status.eq.offered`
        );
      } else if (technicianId) {
        query = query.or(`technician_id.eq.${technicianId},dispatch_status.eq.offered`);
      }

      const { data } = await query;
      if (data) setBookings(data as BookingRecord[]);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [technicianId]);

  useEffect(() => {
    loadBookings();

    // Load current availability if technicianId is known
    if (technicianId) {
      supabase
        .from('technicians')
        .select('availability_status')
        .eq('id', technicianId)
        .single()
        .then(({ data }) => {
          if (data?.availability_status) {
            setAvailability(data.availability_status as AvailabilityStatus);
          }
        });
    }

    const matchesThisTechnician = (call: CallSessionRecord) => {
      if (!technicianId && !technicianName) return true;
      if (technicianId && call.callee_id === technicianId) return true;
      if (
        technicianName &&
        call.callee_name &&
        call.callee_name.trim().toLowerCase() === technicianName.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    };

    const fetchRingingCall = async () => {
      const { data } = await supabase
        .from('call_sessions')
        .select('*')
        .eq('status', 'ringing')
        .order('created_at', { ascending: false })
        .limit(5);
      if (data && data.length > 0) {
        const match = (data as CallSessionRecord[]).find(matchesThisTechnician);
        if (match) {
          setIncomingCall(match);
        }
      }
    };

    const channel = supabase
      .channel('tech-dispatch-inbox')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, () => {
        loadBookings();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_sessions' }, (payload) => {
        const call = payload.new as CallSessionRecord;
        if (!call) return;
        if (matchesThisTechnician(call) && call.status === 'ringing') {
          setIncomingCall(call);
        } else if (call.status === 'ended' || call.status === 'declined' || call.status === 'active') {
          setIncomingCall((prev) => (prev?.id === call.id ? null : prev));
        }
      })
      .subscribe();

    // Immediate check + 3-second polling fallback for mobile & laptop reliability
    fetchRingingCall();
    const pollTimer = setInterval(fetchRingingCall, 3000);

    return () => {
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
    };
  }, [loadBookings, technicianId, technicianName]);

  // Subscribe to messages for selected booking
  useEffect(() => {
    if (!selectedBooking?.id) return;

    const markClientMsgsRead = async (list: BookingMessage[]) => {
      const unreadIds = list.filter((m) => m.sender_role === 'client' && !m.read).map((m) => m.id);
      if (unreadIds.length > 0) {
        await supabase.from('booking_messages').update({ read: true } as any).in('id', unreadIds);
      }
    };

    supabase
      .from('booking_messages')
      .select('*')
      .eq('service_request_id', selectedBooking.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) {
          const list = data as BookingMessage[];
          setMessages(list);
          markClientMsgsRead(list);
        }
      });

    const channel = supabase
      .channel(`tech-chat-${selectedBooking.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'booking_messages',
          filter: `service_request_id=eq.${selectedBooking.id}`,
        },
        (payload) => {
          const msg = payload.new as BookingMessage;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          if (msg.sender_role === 'client' && !msg.read) {
            supabase.from('booking_messages').update({ read: true } as any).eq('id', msg.id).then(() => {});
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'booking_messages',
          filter: `service_request_id=eq.${selectedBooking.id}`,
        },
        (payload) => {
          const updated = payload.new as BookingMessage;
          setMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedBooking?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Audible Web Audio ringtone when an incoming call is ringing
  useEffect(() => {
    if (!incomingCall || answeredCall) return;
    let ctx: AudioContext | null = null;
    const playBeep = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        if (!ctx) ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      } catch {
        // autoplay may require prior user gesture
      }
    };
    playBeep();
    const timer = setInterval(playBeep, 2000);
    return () => {
      clearInterval(timer);
      ctx?.close().catch(() => {});
    };
  }, [incomingCall, answeredCall]);

  const handleAvailabilityChange = async (next: AvailabilityStatus) => {
    setAvailability(next);
    if (!technicianId) return;
    setSavingAvail(true);
    try {
      await Promise.all([
        supabase.from('technicians').update({ availability_status: next } as any).eq('id', technicianId),
        supabase
          .from('technician_locations')
          .update({ is_available: next === 'online', updated_at: new Date().toISOString() } as any)
          .eq('technician_id', technicianId),
      ]);
      setBanner(`Availability updated to "${next.replace('_', ' ')}".`);
    } finally {
      setSavingAvail(false);
    }
  };

  const handleAccept = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setBanner('');
    try {
      const effectiveTechId = technicianId || booking.technician_id || 'tech_active';
      const res = await acceptBookingAtomic(booking, {
        id: effectiveTechId,
        name: technicianName,
        phone: technicianPhone,
      });
      if (!res.ok) {
        setBanner(res.error || 'This booking was already claimed by another technician.');
      } else {
        setBanner(`Booking #${booking.id.slice(-6)} accepted! Client notified via email & live app tracker.`);
        await loadBookings();
      }
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleReject = async (booking: BookingRecord) => {
    setBusyBookingId(booking.id);
    setBanner('');
    try {
      const effectiveTechId = technicianId || booking.technician_id || 'tech_active';
      const { reassignedTo } = await rejectAndReassignBooking(booking, effectiveTechId);
      setBanner(
        reassignedTo
          ? `Booking declined and automatically reassigned to ${reassignedTo}.`
          : 'Booking declined.'
      );
      await loadBookings();
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleLifecycle = async (
    booking: BookingRecord,
    nextStatus: 'en_route' | 'arrived' | 'in_progress' | 'completed'
  ) => {
    setBusyBookingId(booking.id);
    setBanner('');
    try {
      await updateBookingLifecycle(booking, nextStatus, technicianPhone);
      setBanner(`Status updated to "${nextStatus.replace('_', ' ')}". Client notified in real time.`);
      await loadBookings();
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedBooking) return;
    setSendingReply(true);
    try {
      const msg = await sendBookingMessage({
        serviceRequestId: selectedBooking.id,
        senderId: technicianId || selectedBooking.technician_id || 'tech_active',
        senderName: technicianName,
        senderRole: 'technician',
        recipientId: selectedBooking.customer_id,
        content: replyText,
      });
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setReplyText('');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <section className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden mb-8">
      {/* Header + Real-time Availability Toggle */}
      <div className="bg-gradient-to-r from-[#1d2817] to-[#3d4b2e] p-5 sm:p-6 text-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold uppercase tracking-wider mb-2">
            <Radio className="w-3.5 h-3.5 text-[#c8e2a8] animate-pulse" />
            KilowattX Instant Dispatch Center
          </div>
          <h2 className="text-xl font-bold">Incoming GIS Bookings &amp; Client Messaging</h2>
          <p className="text-xs text-white/75 mt-0.5">
            Real-time bookings with atomic claim protection, auto-reassignment, and live client chat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {AVAILABILITY_OPTIONS.map((opt) => {
            const active = availability === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={savingAvail}
                onClick={() => handleAvailabilityChange(opt.value)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white text-[#1d2817] shadow-sm'
                    : 'bg-white/10 text-white/85 hover:bg-white/20'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={loadBookings}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white"
            title="Refresh bookings"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {incomingCall && !answeredCall && (
        <div className="px-6 py-4 bg-emerald-600 text-white flex flex-wrap items-center justify-between gap-3 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">Incoming Online Voice Call from {incomingCall.caller_name}</div>
              <div className="text-xs text-white/85">Live encrypted in-app voice call · Click Answer to talk now</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAnsweredCall(incomingCall);
                setIncomingCall(null);
              }}
              className="px-4 py-2 rounded-xl bg-white text-emerald-700 font-bold text-xs shadow-sm hover:bg-emerald-50"
            >
              Answer Call
            </button>
            <button
              type="button"
              onClick={async () => {
                await supabase
                  .from('call_sessions')
                  .update({ status: 'declined', ended_at: new Date().toISOString() } as any)
                  .eq('id', incomingCall.id);
                setIncomingCall(null);
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {banner && (
        <div className="px-6 py-3 bg-[#f3f6ef] border-b border-[#d5e0ca] text-xs font-semibold text-[#2b3b22] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#6b8253] shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bookings List */}
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Loader2 className="w-5 h-5 animate-spin text-[#6b8253]" />
              Loading live dispatch queue...
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-500 border border-dashed border-gray-200 rounded-2xl">
              No incoming GIS bookings yet. Keep your status <strong>Online</strong> to receive real-time jobs.
            </div>
          ) : (
            bookings.map((b) => {
              const isBusy = busyBookingId === b.id;
              const isSelected = selectedBooking?.id === b.id;
              return (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    isSelected ? 'border-[#6b8253] bg-[#fafcf8]' : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-gray-900">{b.service_type}</span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#eef3e8] text-[#3d4b2e]">
                          {b.dispatch_status || b.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        <strong>Client:</strong> {b.customer_name} &middot;{' '}
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#6b8253]" /> {b.location}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-gray-500">
                        {b.customer_phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {b.customer_phone}
                          </span>
                        )}
                        {b.customer_email && (
                          <span className="inline-flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {b.customer_email}
                          </span>
                        )}
                        {b.eta_minutes && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {b.distance_km} km · ETA ~{b.eta_minutes} min
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBooking(b)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#6b8253]" />
                      Chat
                    </button>
                  </div>

                  {/* Action Buttons by Dispatch Lifecycle */}
                  <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                    {(b.dispatch_status === 'offered' || b.status === 'pending') && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAccept(b)}
                          className="px-3.5 py-1.5 rounded-xl bg-[#3d4b2e] hover:bg-[#2b3b22] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Accept Booking
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReject(b)}
                          className="px-3.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Decline &amp; Reassign
                        </button>
                      </>
                    )}

                    {b.dispatch_status === 'accepted' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLifecycle(b, 'en_route')}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Mark En Route
                      </button>
                    )}

                    {b.dispatch_status === 'en_route' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLifecycle(b, 'arrived')}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Mark Arrived
                      </button>
                    )}

                    {b.dispatch_status === 'arrived' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLifecycle(b, 'in_progress')}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        Start Repair
                      </button>
                    )}

                    {b.dispatch_status === 'in_progress' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleLifecycle(b, 'completed')}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Complete Job
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Live Client Chat Drawer */}
        <div className="rounded-2xl border border-gray-200 bg-white flex flex-col h-[420px]">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
            <div className="font-bold text-sm text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#6b8253]" />
              {selectedBooking ? `Chat with ${selectedBooking.customer_name}` : 'Client Messages'}
            </div>
            <p className="text-[11px] text-gray-500">
              {selectedBooking
                ? `Booking #${selectedBooking.id.slice(-6)} · Live Sync`
                : 'Select "Chat" on any booking to message the client.'}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
            {!selectedBooking ? (
              <p className="text-xs text-gray-400 text-center py-12">
                Click <strong>Chat</strong> on a booking card to view and reply to client messages in real time.
              </p>
            ) : messages.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-12">
                No messages yet. Say hello or confirm your arrival time!
              </p>
            ) : (
              messages.map((m) => {
                const isTech = m.sender_role === 'technician';
                return (
                  <div key={m.id} className={`flex ${isTech ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                        isTech
                          ? 'bg-[#3d4b2e] text-white rounded-br-sm'
                          : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                      }`}
                    >
                      <div className="font-semibold text-[10px] opacity-75 mb-0.5">
                        {m.sender_name} · {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div>{m.content}</div>
                      {isTech && (
                        <div className="mt-1 text-right text-[10px] font-semibold opacity-80">
                          {m.read ? '✓✓ Read' : '✓ Delivered'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendReply} className="p-3 border-t border-gray-100 flex gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              disabled={!selectedBooking}
              placeholder={selectedBooking ? 'Reply to client...' : 'Select a booking first'}
              className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#6b8253] disabled:bg-gray-50"
            />
            <button
              type="submit"
              disabled={!selectedBooking || sendingReply || !replyText.trim()}
              className="px-3.5 py-2 rounded-xl bg-[#6b8253] hover:bg-[#586d43] text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>

      {answeredCall && (
        <LiveVoiceCallModal
          mode="callee"
          session={answeredCall}
          onClose={() => setAnsweredCall(null)}
        />
      )}
    </section>
  );
}
