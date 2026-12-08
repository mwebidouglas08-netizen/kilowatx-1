'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Phone, PhoneOff, BellRing, PhoneCall, Loader2, X, Wifi } from 'lucide-react';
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
async function getCurrentUserIdentifiers(): Promise<{
  userId: string;
  userName: string;
  techId: string;
  techIds: string[];
  techName: string;
}> {
  const techId = careStore.getCurrentTechnicianId() || '';
  const techIds = careStore.getTechnicianIds();
  const techName = careStore.getTechnicianName() || '';
  try {
    const { data } = await supabase.auth.getUser();
    const authUserId = data?.user?.id || '';
    const authUserName = (data?.user?.user_metadata?.name as string) || '';
    return { userId: authUserId, userName: authUserName, techId, techIds, techName };
  } catch {
    return { userId: '', userName: '', techId, techIds, techName };
  }
}

// Shared matching used by realtime, REST polling and the service worker:
// a call belongs to this user if callee_id matches ANY of the technician's
// known ids, or the callee name matches the technician/auth name.
function callMatchesUser(
  call: CallSessionRecord,
  userId: string,
  userName: string,
  techId: string,
  techIds: string[],
  techName: string
): boolean {
  if (techIds.length > 0 && techIds.includes(call.callee_id)) return true;
  if (techId && call.callee_id === techId) return true;
  if (userId && call.callee_id === userId) return true;
  const calleeName = (call.callee_name || '').trim().toLowerCase();
  if (calleeName) {
    const names = [userName, techName].filter(Boolean);
    if (names.some((n) => n.trim().toLowerCase() === calleeName)) return true;
  }
  return false;
}

// Poll Supabase REST API for ringing calls
async function pollRingingCalls(
  userId: string,
  techId: string,
  userName: string,
  techIds: string[] = [],
  techName: string = ''
): Promise<CallSessionRecord | null> {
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
      if (callMatchesUser(call, userId, userName, techId, techIds, techName)) {
        return call;
      }
    }
    return null;
  } catch {
    return null;
  }
}

// Poll Supabase REST API for active calls — used to let a technician rejoin a
// call that is already live (e.g. after the dashboard page was reloaded).
async function pollActiveCalls(
  userId: string,
  techId: string,
  userName: string,
  techIds: string[] = [],
  techName: string = ''
): Promise<CallSessionRecord | null> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://azyycklgfzmyxpztqugw.supabase.co';
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
    const url = `${supabaseUrl}/rest/v1/call_sessions?select=*&status=eq.active&order=created_at,desc&limit=10`;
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
      if (callMatchesUser(call, userId, userName, techId, techIds, techName)) {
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
  const { userId, userName, techId, techIds, techName } = await getCurrentUserIdentifiers();
  return callMatchesUser(call, userId, userName, techId, techIds, techName);
}

// Store a Web Push subscription in Supabase
async function storePushSubscription(userId: string, subscription: PushSubscription) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://azyycklgfzmyxpztqugw.supabase.co';
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
      const subAny = subscription as any;
      // IMPORTANT: push_subscriptions.id is NOT NULL with no default — the id
      // MUST be supplied or every insert fails (this silently broke push
      // delivery: the table stayed empty and the call push never fired).
      const subId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await fetch(`${supabaseUrl}/rest/v1/push_subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': anonKey,
          'Authorization': `Bearer ${anonKey}`,
        },
        body: JSON.stringify({
          id: subId,
          user_id: userId,
          endpoint: subscription.endpoint,
          keys: {
            auth: subAny.keys?.auth,
            p256dh: subAny.keys?.p256dh,
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    console.log('[GlobalCallAndPushListener] Push subscription stored for user:', userId);
  } catch (err) {
    console.warn('[GlobalCallAndPushListener] Failed to store push subscription:', err);
  }
}

export function GlobalCallAndPushListener() {
  const [incomingCall, setIncomingCall] = useState<CallSessionRecord | null>(null);
  const [answeredCall, setAnsweredCall] = useState<CallSessionRecord | null>(null);
  const [rejoinCall, setRejoinCall] = useState<CallSessionRecord | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>('default');
  const [bgPolling, setBgPolling] = useState(false);
  const osAlertedCallIdsRef = useRef<Set<string>>(new Set());
  const alertedNotifIdsRef = useRef<Set<string>>(new Set());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Refs to avoid recreating the realtime channel on every state change
  const incomingCallRef = useRef(incomingCall);
  const answeredCallRef = useRef(answeredCall);
  const rejoinCallRef = useRef(rejoinCall);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  useEffect(() => {
    answeredCallRef.current = answeredCall;
  }, [answeredCall]);

  useEffect(() => {
    rejoinCallRef.current = rejoinCall;
  }, [rejoinCall]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPerm(Notification.permission);
    }
  }, []);

  const requestPushPermission = useCallback(async () => {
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
        // Register Web Push subscription now that permission is granted
        await registerPushSubscription();
        startBackgroundPolling();
      }
    } catch {
      // ignore
    }
  }, []);

  // Register a Web Push subscription with the browser and store it in Supabase
  const registerPushSubscription = useCallback(async () => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const { userId, techId, techIds } = await getCurrentUserIdentifiers();
      // IMPORTANT: store the subscription under EVERY technician id this browser
      // is associated with. The send-call-push-notification edge function looks
      // up push_subscriptions by user_id = calleeId, and callee_id is the
      // technician id assigned on the booking — which may be any of the
      // technician's application/tech ids, not just the primary one.
      const subscriptionUserIds =
        techIds.length > 0 ? techIds : techId ? [techId] : userId ? [userId] : [];
      if (subscriptionUserIds.length === 0) {
        console.warn('[GlobalCallAndPushListener] No user ID or tech ID found for push subscription');
        return;
      }

      // Check if we already have a subscription
      const existingSub = await reg.pushManager.getSubscription();
      if (existingSub) {
        for (const uid of subscriptionUserIds) {
          await storePushSubscription(uid, existingSub);
        }
        return;
      }

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || 'BCgUE_M0i9QvWfklxllKcOMYoZ9Dis-8cXUQtIQyFxSPoQF9ti3c_ty2Uex_ouJl6pLTUXfE7dwqaMb65fbTqyg';
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
      });
      for (const uid of subscriptionUserIds) {
        await storePushSubscription(uid, subscription);
      }
      console.log('[GlobalCallAndPushListener] Push subscription registered for:', subscriptionUserIds.join(', '));
    } catch (err) {
      console.warn('[GlobalCallAndPushListener] Push subscription failed:', err);
    }
  }, []);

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
      const { userId, userName, techId, techIds, techName } = await getCurrentUserIdentifiers();
      if (!userId && !techId && !userName && techIds.length === 0) return;
      const call = await pollRingingCalls(userId, techId, userName, techIds, techName);
      if (call) {
        // Don't override an already-answered call
        if (answeredCallRef.current?.id !== call.id) {
          showIncomingCall(call);
          notifyOSCall(call);
        }
        return;
      }
      // No ringing call — check for a live call we can rejoin (e.g. after a
      // page reload the technician's answeredCall state was lost).
      const activeCall = await pollActiveCalls(userId, techId, userName, techIds, techName);
      if (activeCall && answeredCallRef.current?.id !== activeCall.id && incomingCallRef.current?.id !== activeCall.id) {
        setRejoinCall(activeCall);
      }
    };

    doPoll();
    pollRef.current = setInterval(doPoll, 3000);
  }, [showIncomingCall, notifyOSCall]);

  // Register push + start background polling whenever notification permission
  // becomes granted — covers both the in-app "Enable Background Calls" button
  // and the PushNotifications banner (which only grants permission). Browsers
  // do not fire a permission-change event, so poll for the transition.
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const checkPermission = () => {
      if (Notification.permission === 'granted') {
        registerPushSubscription();
        startBackgroundPolling();
      }
    };
    checkPermission();
    const interval = setInterval(checkPermission, 2000);
    return () => clearInterval(interval);
  }, [registerPushSubscription, startBackgroundPolling]);

  // Set up realtime subscription — runs once on mount, uses refs for state
  useEffect(() => {
    let active = true;

    const channel = supabase
      .channel('global-call-and-push')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'call_sessions' },
        async (payload) => {
          const call = payload.new as CallSessionRecord;
          if (!call) return;

          // For ringing calls matching this user — show incoming call UI
          if (await matchesCurrentUser(call) && call.status === 'ringing') {
            // Don't show if already answered
            if (answeredCallRef.current?.id !== call.id && incomingCallRef.current?.id !== call.id) {
              showIncomingCall(call);
              notifyOSCall(call);
            }
          }
          // For active calls matching this user — offer to rejoin. The call is
          // already live; the technician may have reloaded the page and lost
          // their answeredCall state.
          if (await matchesCurrentUser(call) && call.status === 'active') {
            if (!answeredCallRef.current && !incomingCallRef.current) {
              setRejoinCall(call);
            }
          }
          // For ended/declined/missed — clear UI states
          if (call.status === 'ended' || call.status === 'declined' || call.status === 'missed') {
            if (incomingCallRef.current?.id === call.id) {
              setIncomingCall(null);
            }
            if (answeredCallRef.current?.id === call.id) {
              setAnsweredCall(null);
            }
            if (rejoinCallRef.current?.id === call.id) {
              setRejoinCall(null);
            }
          }
          // NOTE: We do NOT set answeredCall from realtime 'active' status.
          // The answeredCall is set ONLY when the user clicks "Answer".
          // This prevents the session object from being replaced mid-call,
          // which would cause the WebRTC effect to re-run and end the call.
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        async (payload) => {
          const n = payload.new as any;
          if (!n || alertedNotifIdsRef.current.has(n.id)) return;
          const { userId, techId, techIds } = await getCurrentUserIdentifiers();
          const knownIds = [userId, techId, ...techIds].filter(Boolean);
          const isMine = knownIds.some((id) => id && n.user_id === id);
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

    // Initial check for any ringing calls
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

    // If notifications are already granted, start polling and register push
    if (Notification.permission === 'granted') {
      registerPushSubscription();
      startBackgroundPolling();
    }

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [showIncomingCall, notifyOSCall, registerPushSubscription, startBackgroundPolling]);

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
          // Don't override an already-answered call
          if (answeredCallRef.current?.id !== call.id) {
            showIncomingCall(call);
            notifyOSCall(call);
          }
        }
      }

      // SW requests user identifiers — send current tech ids from localStorage
      if (data.type === 'KWX_GET_IDENTIFIERS') {
        const techIds = careStore.getTechnicianIds();
        const techId = careStore.getCurrentTechnicianId() || '';
        const techName = careStore.getTechnicianName() || '';
        event.source?.postMessage({ type: 'KWX_IDENTIFIERS', techId, techIds, techName });
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSWMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSWMessage);
    };
  }, [showIncomingCall, notifyOSCall]);

  // Also send identifiers to SW on mount and periodically
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    const sendIdentifiersToSW = async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        if (reg?.active) {
          const techIds = careStore.getTechnicianIds();
          const techId = careStore.getCurrentTechnicianId() || '';
          const techName = careStore.getTechnicianName() || '';
          reg.active.postMessage({ type: 'KWX_IDENTIFIERS', techId, techIds, techName });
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

      {/* Rejoin a call that is already live (e.g. after a page reload) */}
      {rejoinCall && !answeredCall && (
        <div
          role="alert"
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
        >
          <div className="relative w-full max-w-md rounded-3xl overflow-hidden bg-gradient-to-b from-[#1a2a15] to-[#0d160b] shadow-2xl border border-emerald-500/20 animate-fade-in">
            <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-400" />

            <div className="p-8 flex flex-col items-center">
              <div className="relative mb-6">
                <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg">
                  <Wifi className="w-10 h-10 text-white" />
                </div>
              </div>

              <div className="text-center mb-8">
                <p className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-1">
                  Call In Progress
                </p>
                <h3 className="text-white text-2xl font-bold mb-1">{rejoinCall.caller_name}</h3>
                <p className="text-emerald-300/80 text-sm">
                  This online voice call is already live. Rejoin to continue.
                </p>
              </div>

              <div className="flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAnsweredCall(rejoinCall);
                    setRejoinCall(null);
                  }}
                  className="group flex flex-col items-center gap-2"
                  aria-label="Rejoin call"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg transition-all group-hover:scale-105">
                    <Phone className="w-8 h-8 text-white" />
                  </div>
                  <span className="text-emerald-300 text-xs font-bold">Rejoin Call</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRejoinCall(null);
                  }}
                  className="text-white/40 text-xs font-medium hover:text-white/70 transition-colors flex items-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  Voice call via browser (WebRTC)
                </button>
              </div>
            </div>
          </div>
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

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) arr[i] = raw.charCodeAt(i);
  return arr;
}

export default GlobalCallAndPushListener;
