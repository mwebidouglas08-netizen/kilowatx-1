'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Phone, PhoneOff, BellRing, PhoneCall, Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { careStore } from '@/lib/careStore';
import { LiveVoiceCallModal, type CallSessionRecord } from '@/components/LiveVoiceCallModal';

async function showOSNotification(
  title: string,
  body: string,
  tag: string,
  url = '/care/technician/dashboard'
) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/icons/icon-192x192.svg',
          badge: '/icons/icon-192x192.svg',
          tag,
          requireInteraction: true,
          vibrate: [200, 100, 200, 100, 200, 100, 200],
          data: { url },
        } as any);
        return;
      }
    }
    const n = new Notification(title, {
      body,
      icon: '/icons/icon-192x192.svg',
      tag,
      requireInteraction: true,
      vibrate: [200, 100, 200, 100, 200],
    } as any);
    n.onclick = () => {
      window.focus();
      window.location.href = url;
    };
  } catch {
    // ignore
  }
}

// Broadcast a message to all open tabs/clients via the service worker
async function broadcastToClients(type: string, data: Record<string, unknown>) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const controller = (navigator as any).serviceWorker?.controller;
    if (controller) {
      controller.postMessage({ type, data });
    }
    if (reg?.active) {
      reg.active.postMessage({ type, data });
    }
  } catch {
    // ignore
  }
}

// Read current user identifiers — re-read on every call to avoid stale captures
async function getCurrentUserIdentifiers(): Promise<{ userId: string; userName: string; techId: string }> {
  const userId = '';
  const userName = '';
  const techId = careStore.getCurrentTechnicianId() || '';
  try {
    const { data } = await supabase.auth.getUser();
    const authUserId = data?.user?.id || '';
    const authUserName = (data?.user?.user_metadata?.name as string) || '';
    return { userId: authUserId, userName: authUserName, techId };
  } catch {
    return { userId, userName, techId };
  }
}

// Poll Supabase REST API for ringing calls
async function pollRingingCalls(userId: string, techId: string, userName: string): Promise<CallSessionRecord | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://azyycklgfzmyxpztqugw.supabase.co';
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const url = `${supabaseUrl}/rest/v1/call_sessions?select=*&status=eq.ringing&order=created_at,desc&limit=10`;
    const res = await fetch(url, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'representation',
      },
    });
    if (!res.ok) return null;
    const calls = (await res.json()) as CallSessionRecord[];
    if (!calls || calls.length === 0) return null;

    for (const call of calls) {
      if (
        (techId && call.callee_id === techId) ||
        (userId && call.callee_id === userId) ||
        (userName && call.callee_name && call.callee_name.trim().toLowerCase() === userName.trim().toLowerCase())
      ) {
        return call;
      }
    }
    return null;
  } catch {
    return null;
  }
}

// Match a call to the current user — re-reads identifiers each time
async function matchesCurrentUser(call: CallSessionRecord): Promise<boolean> {
  const { userId, userName, techId } = await getCurrentUserIdentifiers();
  if (techId && call.callee_id === techId) return true;
  if (userId && call.callee_id === userId) return true;
  if (userName && call.callee_name && call.callee_name.trim().toLowerCase() === userName.trim().toLowerCase()) {
    return true;
  }
  return false;
}

export function GlobalCallAndPushListener() {
  const [incomingCall, setIncomingCall] = useState<CallSessionRecord | null>(null);
  const [answeredCall, setAnsweredCall] = useState<CallSessionRecord | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>('default');
  const [bgPolling, setBgPolling] = useState(false);
  // Only track OS notification alerts — NOT in-app UI alerts.
  // The in-app call UI must ALWAYS show for ringing calls.
  const osAlertedCallIdsRef = useRef<Set<string>>(new Set());
  const alertedNotifIdsRef = useRef<Set<string>>(new Set());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm === 'granted') {
        showOSNotification(
          'KilowattX Background Alerts Enabled',
          'You will now receive real-time incoming calls, bookings, and messages even in the background.',
          'kwx-push-ready',
          '/care/technician/dashboard'
        );
        startBackgroundPolling();
      }
    } catch {
      // ignore
    }
  };

  // Show the in-app call UI — ALWAYS, regardless of OS notification state
  const showIncomingCall = useCallback((call: CallSessionRecord) => {
    setIncomingCall(call);
  }, []);

  // Show OS notification — only once per call
  const notifyOSCall = useCallback((call: CallSessionRecord) => {
    if (osAlertedCallIdsRef.current.has(call.id)) return;
    osAlertedCallIdsRef.current.add(call.id);
    const isTech = call.callee_id !== call.caller_id;
    showOSNotification(
      `Incoming KilowattX Call: ${call.caller_name}`,
      'Tap to open KilowattX and answer the live online voice call now.',
      `kwx-call-${call.id}`,
      isTech ? '/care/technician/dashboard' : '/care'
    );
    broadcastToClients('KWX_INCOMING_CALL', { call });
  }, []);

  // Start background polling — re-reads user identifiers on every cycle
  const startBackgroundPolling = useCallback(async () => {
    if (pollRef.current) return;

    setBgPolling(true);

    const doPoll = async () => {
      const { userId, userName, techId } = await getCurrentUserIdentifiers();
      if (!userId && !techId && !userName) return;
      const call = await pollRingingCalls(userId, techId, userName);
      if (call) {
        showIncomingCall(call);
        notifyOSCall(call);
      }
    };

    doPoll();
    pollRef.current = setInterval(doPoll, 3000);
  }, [showIncomingCall, notifyOSCall]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      // If notifications are already granted, start background polling immediately
      if (Notification.permission === 'granted') {
        startBackgroundPolling();
      }

      // Initial check for any ringing calls — re-reads identifiers
      const initialCheck = async () => {
        if (!active) return;
        const { userId, userName, techId } = await getCurrentUserIdentifiers();
        const call = await pollRingingCalls(userId, techId, userName);
        if (call) {
          showIncomingCall(call);
          notifyOSCall(call);
        }
      };
      initialCheck();

      const channel = supabase
        .channel('global-call-and-push')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'call_sessions' },
          async (payload) => {
            const call = payload.new as CallSessionRecord;
            if (!call) return;
            // Re-read identifiers on every realtime event — don't use stale captures
            if (await matchesCurrentUser(call) && call.status === 'ringing') {
              showIncomingCall(call);
              notifyOSCall(call);
            } else if (call.status === 'active') {
              if (incomingCall?.id === call.id) {
                setIncomingCall(null);
                setAnsweredCall(call);
              }
            } else if (call.status === 'ended' || call.status === 'declined' || call.status === 'missed') {
              setIncomingCall((prev) => (prev?.id === call.id ? null : prev));
              setAnsweredCall((prev) => (prev?.id === call.id ? null : prev));
            }
          }
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'notifications' },
          async (payload) => {
            const n = payload.new as any;
            if (!n || alertedNotifIdsRef.current.has(n.id)) return;
            const { userId, techId } = await getCurrentUserIdentifiers();
            const isMine = (userId && n.user_id === userId) || (techId && n.user_id === techId);
            if (isMine) {
              alertedNotifIdsRef.current.add(n.id);
              showOSNotification(
                n.title || 'KilowattX Update',
                n.message || 'You have a new real-time notification.',
                `kwx-notif-${n.id}`,
                techId && n.user_id === techId ? '/care/technician/dashboard' : '/care'
              );
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    let cleanup: (() => void) | undefined;
    init().then((fn) => {
      cleanup = fn;
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [showIncomingCall, notifyOSCall, startBackgroundPolling, incomingCall]);

  // Clean up background polling on unmount
  useEffect(() => {
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, []);

  // Audible ringtone anywhere in the app
  useEffect(() => {
    if (!incomingCall || answeredCall) return;
    let ctx: AudioContext | null = null;
    const playRing = () => {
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
        // ignore
      }
    };
    playRing();
    const timer = setInterval(playRing, 2000);
    return () => {
      clearInterval(timer);
      ctx?.close().catch(() => {});
    };
  }, [incomingCall, answeredCall]);

  // Handle messages from the service worker
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSWMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'KWX_INCOMING_CALL') {
        const call = data.data?.call as CallSessionRecord | undefined;
        if (call) {
          showIncomingCall(call);
          notifyOSCall(call);
        }
      }

      if (data.type === 'KWX_CALL_UPDATE' && data.data) {
        const call = data.data as CallSessionRecord;
        if (call.status === 'ended' || call.status === 'declined' || call.status === 'missed') {
          setIncomingCall((prev) => (prev?.id === call.id ? null : prev));
          setAnsweredCall((prev) => (prev?.id === call.id ? null : prev));
        } else if (call.status === 'active') {
          if (incomingCall?.id === call.id) {
            setIncomingCall(null);
            setAnsweredCall(call);
          }
        }
      }

      // SW requests user identifiers — send current tech ID from localStorage
      if (data.type === 'KWX_GET_IDENTIFIERS') {
        const techId = careStore.getCurrentTechnicianId() || '';
        event.source?.postMessage({ type: 'KWX_IDENTIFIERS', techId });
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSWMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSWMessage);
    };
  }, [incomingCall, showIncomingCall, notifyOSCall]);

  // Also send identifiers to SW on mount and periodically
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const sendIdentifiersToSW = async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        if (reg?.active) {
          const techId = careStore.getCurrentTechnicianId() || '';
          reg.active.postMessage({ type: 'KWX_IDENTIFIERS', techId });
        }
      } catch {
        // ignore
      }
    };

    sendIdentifiersToSW();
    const interval = setInterval(sendIdentifiersToSW, 5000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {/* Floating button to enable OS background call & push alerts */}
      {notifPerm !== 'granted' && (
        <div className="fixed bottom-24 right-5 z-40">
          {!bgPolling && (
            <button
              type="button"
              onClick={requestPushPermission}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1d2817] hover:bg-[#2b3b22] text-white text-xs font-bold shadow-lg border border-white/15 transition-all animate-pulse"
              title="Enable real-time background call & push notifications"
            >
              <BellRing className="w-4 h-4 text-[#c8e2a8]" />
              Enable Background Calls
            </button>
          )}
        </div>
      )}

      {/* Beautiful Full-Screen Incoming Call UI */}
      {incomingCall && !answeredCall && (
        <div
          role="alert"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
        >
          <div className="relative w-full max-w-md rounded-3xl overflow-hidden bg-gradient-to-b from-[#1a2a15] to-[#0d160b] shadow-2xl border border-emerald-500/20 animate-fade-in">
            <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-400 animate-pulse" />

            <div className="p-8 flex flex-col items-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping" />
                <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg">
                  <Phone className="w-10 h-10 text-white" />
                </div>
              </div>

              <div className="text-center mb-8">
                <p className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-1">
                  Incoming Call
                </p>
                <h3 className="text-white text-2xl font-bold mb-1">{incomingCall.caller_name}</h3>
                <p className="text-emerald-300/80 text-sm">
                  KilowattX Live Online Voice Call
                </p>
              </div>

              <div className="flex items-center justify-center gap-8 mb-8">
                <button
                  type="button"
                  onClick={async () => {
                    await supabase
                      .from('call_sessions')
                      .update({ status: 'declined', ended_at: new Date().toISOString() } as any)
                      .eq('id', incomingCall.id);
                    setIncomingCall(null);
                  }}
                  className="group flex flex-col items-center gap-2"
                  aria-label="Decline call"
                >
                  <div className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-all group-hover:scale-105">
                    <PhoneOff className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-white/70 text-xs font-medium">Decline</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAnsweredCall(incomingCall);
                    setIncomingCall(null);
                  }}
                  className="group flex flex-col items-center gap-2"
                  aria-label="Answer call"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg transition-all group-hover:scale-105 animate-pulse">
                    <Phone className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-emerald-300 text-xs font-bold">Answer</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIncomingCall(null);
                }}
                className="text-white/40 text-xs font-medium hover:text-white/70 transition-colors flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Voice call via browser (WebRTC)
              </button>
            </div>
          </div>
        </div>
      )}

      {answeredCall && (
        <LiveVoiceCallModal
          mode="callee"
          session={answeredCall}
          onClose={() => setAnsweredCall(null)}
        />
      )}
    </>
  );
}

export default GlobalCallAndPushListener;
