'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Inbox,
  MessageSquare,
  Send,
  Phone,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Clock,
  UserCheck,
  MapPin,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  sendBookingMessage,
  type BookingRecord,
  type BookingMessage,
} from '@/lib/dispatchEngine';
import { LiveVoiceCallModal, type CallSessionRecord } from '@/components/LiveVoiceCallModal';
import { LiveTechnicianMap } from '@/components/LiveTechnicianMap';

function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return `${date.getDate()}/${date.getMonth() + 1} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function ClientMessagesInbox() {
  const [userEmail, setUserEmail] = useState<string>('');
  const [userId, setUserId] = useState<string>('');
  const [lookupEmail, setLookupEmail] = useState<string>('');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [replyText, setReplyText] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [activeCall, setActiveCall] = useState<CallSessionRecord | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const loadClientBookings = useCallback(async (uid: string, email: string) => {
    setLoading(true);
    try {
      let query = supabase
        .from('service_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (uid && email) {
        query = query.or(`customer_id.eq.${uid},customer_email.ilike.${email}`);
      } else if (email) {
        query = query.ilike('customer_email', email);
      } else if (uid) {
        query = query.eq('customer_id', uid);
      }

      const { data } = await query;
      const list = (data || []) as BookingRecord[];
      setBookings(list);
      setSelectedBooking((prev) => {
        if (prev && list.some((b) => b.id === prev.id)) {
          return list.find((b) => b.id === prev.id) || list[0] || null;
        }
        return list[0] || null;
      });
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const uid = data?.user?.id || '';
      const email = data?.user?.email || '';
      setUserId(uid);
      setUserEmail(email);
      setLookupEmail(email);
      loadClientBookings(uid, email);
    });
  }, [loadClientBookings]);

  // Realtime updates for booking status changes
  useEffect(() => {
    const channel = supabase
      .channel('client-inbox-bookings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests' }, () => {
        loadClientBookings(userId, userEmail || lookupEmail);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadClientBookings, userId, userEmail, lookupEmail]);

  // Load & subscribe to messages for the selected booking
  useEffect(() => {
    if (!selectedBooking?.id) {
      setMessages([]);
      return;
    }

    const markIncomingAsRead = async (list: BookingMessage[]) => {
      const unreadIds = list.filter((m) => m.sender_role === 'technician' && !m.read).map((m) => m.id);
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
          markIncomingAsRead(list);
        }
      });

    const channel = supabase
      .channel(`client-inbox-chat-${selectedBooking.id}`)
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
          // Insert and keep messages sorted by created_at
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            const updated = [...prev, msg];
            updated.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            return updated;
          });
          if (msg.sender_role === 'technician' && !msg.read) {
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

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedBooking || !selectedBooking.technician_id) return;
    setSending(true);
    try {
      const msg = await sendBookingMessage({
        serviceRequestId: selectedBooking.id,
        senderId: userId || selectedBooking.customer_id,
        senderName: selectedBooking.customer_name || 'KilowattX Client',
        senderRole: 'client',
        recipientId: selectedBooking.technician_id,
        recipientEmail: selectedBooking.technician_email,
        recipientName: selectedBooking.technician_name,
        content: replyText,
      });
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        const updated = [...prev, msg];
        updated.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        return updated;
      });
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  const handleCallTech = async () => {
    if (!selectedBooking || !selectedBooking.technician_id) return;
    const callId = `call_${selectedBooking.id}`;

    const { data: existing } = await supabase
      .from('call_sessions')
      .select('*')
      .eq('id', callId)
      .single();

    // A call is already in progress — open it instead of starting a new one.
    // The modal's startWebRTC rejoins the existing session (creating the peer
    // connection and completing the handshake from the stored SDPs).
    if (existing && (existing.status === 'ringing' || existing.status === 'active')) {
      setActiveCall(existing as CallSessionRecord);
      return;
    }

    // No live call exists for this booking. The modal's startWebRTC upserts the
    // row with a full reset (status ringing, SDPs cleared), so we no longer
    // DELETE the row first — deleting it fires the other participant's DELETE
    // realtime listener, which tears down a live call on re-initiation.
    setActiveCall({
      id: callId,
      service_request_id: selectedBooking.id,
      caller_id: userId || selectedBooking.customer_id,
      caller_name: selectedBooking.customer_name || 'KilowattX Client',
      caller_role: 'client',
      caller_phone: selectedBooking.customer_phone || '',
      callee_id: selectedBooking.technician_id,
      callee_name: selectedBooking.technician_name || 'Assigned Technician',
      callee_phone: selectedBooking.technician_phone || '',
      status: 'ringing',
    });
  };

  // Get last message for each booking for the conversation list
  const getLastMessage = (booking: BookingRecord): BookingMessage | null => {
    const bookingMsgs = messages.filter((m) => m.service_request_id === booking.id);
    if (bookingMsgs.length === 0) return null;
    return bookingMsgs[bookingMsgs.length - 1];
  };

  return (
    <section
      aria-label="Client Messages & Technician Conversations Inbox"
      className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden mb-8"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-[#1d2817] to-[#3d4b2e] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <Inbox className="w-3.5 h-3.5 text-[#c8e2a8]" />
            Client Inbox &amp; Live Technician Replies
          </div>
          <h2 className="text-xl font-bold">Your Technician Conversations</h2>
          <p className="text-xs text-white/75 mt-0.5">
            Track every booked technician, view live replies, and start an online voice call anytime.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!userEmail && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadClientBookings(userId, lookupEmail.trim());
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="email"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                placeholder="Enter your booking email..."
                className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-white placeholder-white/70 text-xs focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#c8e2a8] text-[#141e11] text-xs font-bold"
              >
                Load
              </button>
            </form>
          )}
          <button
            type="button"
            onClick={() => loadClientBookings(userId, userEmail || lookupEmail)}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
            title="Refresh inbox"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 min-h-[480px]">
        {/* Left: Conversation List */}
        <div className="border-b lg:border-b-0 lg:border-r border-gray-100 p-2 space-y-1 max-h-[480px] overflow-y-auto bg-gray-50/50">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin text-[#6b8253]" />
              Loading your conversations...
            </div>
          ) : bookings.length === 0 ? (
            <div className="py-10 text-center text-xs text-gray-500 px-3">
              No technician conversations yet. Book a technician above to start chatting and tracking live replies.
            </div>
          ) : (
            bookings.map((b) => {
              const active = selectedBooking?.id === b.id;
              const lastMsg = getLastMessage(b);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBooking(b)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all ${
                    active
                      ? 'bg-white border-[#6b8253] shadow-sm ring-1 ring-[#6b8253]/20'
                      : 'bg-white/70 border-gray-200 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-gray-900 truncate">
                      {b.technician_name || 'Assigned Technician'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#eef3e8] text-[#3d4b2e] shrink-0">
                      {b.dispatch_status || b.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b8253] font-medium mt-0.5 truncate">{b.service_type}</p>
                  {lastMsg ? (
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5">
                      <span className="truncate flex-1">{lastMsg.content}</span>
                      <span className="shrink-0 ml-2">{formatMessageTime(lastMsg.created_at)}</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5">
                      <span className="truncate">{b.location}</span>
                      <span className="shrink-0 ml-2 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(b.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Right: Active Conversation */}
        <div className="lg:col-span-2 flex flex-col h-[480px]">
          {selectedBooking ? (
            <>
              <div className="px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-full bg-[#eef3e8] text-[#3d4b2e] flex items-center justify-center font-bold text-sm">
                    {(selectedBooking.technician_name || 'T')[0]}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-gray-900">
                      {selectedBooking.technician_name || 'Assigned Technician'}
                    </div>
                    <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {selectedBooking.service_type} · Status:{' '}
                      <strong className="uppercase text-[#3d4b2e]">
                        {selectedBooking.dispatch_status || selectedBooking.status}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {(selectedBooking.dispatch_status === 'en_route' || selectedBooking.dispatch_status === 'accepted') && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                      <MapPin className="w-3 h-3" />
                      Live Tracking
                    </span>
                  )}
                  {selectedBooking.technician_id && (
                    <button
                      type="button"
                      onClick={handleCallTech}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call Online
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-2 bg-[#fafcf8]">
                {messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-gray-400">
                    <MessageSquare className="w-6 h-6 mx-auto mb-2 opacity-40" />
                    No messages in this conversation yet. Send a message below — your technician will see it immediately on their dashboard and can reply live.
                  </div>
                ) : (
                  messages.map((m, idx) => {
                    const isClient = m.sender_role === 'client';
                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const showTime =
                      !prevMsg ||
                      new Date(m.created_at).getTime() - new Date(prevMsg.created_at).getTime() > 5 * 60 * 1000;
                    return (
                      <React.Fragment key={m.id}>
                        {showTime && (
                          <div className="text-center my-2">
                            <span className="text-[10px] text-gray-400 bg-gray-200/60 px-3 py-0.5 rounded-full">
                              {formatMessageTime(m.created_at)}
                            </span>
                          </div>
                        )}
                        <div className={`flex ${isClient ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs shadow-sm ${
                              isClient
                                ? 'bg-[#3d4b2e] text-white rounded-br-sm'
                                : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
                            }`}
                          >
                            <div className="leading-relaxed whitespace-pre-wrap">{m.content}</div>
                            {isClient && (
                              <div className="mt-1 text-right text-[10px] font-semibold opacity-80">
                                {m.read ? '✓✓ Read' : '✓ Delivered'}
                              </div>
                            )}
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSend} className="p-3.5 border-t border-gray-100 bg-white flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Message ${selectedBooking.technician_name || 'technician'}...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#6b8253]"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="px-4 py-2.5 rounded-xl bg-[#6b8253] hover:bg-[#586d43] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>

              {/* Live Technician Map when technician is en route */}
              {(selectedBooking.dispatch_status === 'en_route' || selectedBooking.dispatch_status === 'accepted') && (
                <div className="p-3.5 border-t border-gray-100 bg-gray-50 max-h-[300px] overflow-y-auto">
                  <LiveTechnicianMap
                    serviceRequestId={selectedBooking.id}
                    clientLat={selectedBooking.customer_lat ?? -1.2921}
                    clientLng={selectedBooking.customer_lng ?? 36.8219}
                    clientLabel={selectedBooking.location}
                    technicianName={selectedBooking.technician_name || 'Technician'}
                    technicianId={selectedBooking.technician_id}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-gray-400 p-6">
              Select a conversation on the left to view messages and live technician replies.
            </div>
          )}
        </div>
      </div>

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

export default ClientMessagesInbox;
