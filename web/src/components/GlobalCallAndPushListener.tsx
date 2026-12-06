'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Phone, PhoneOff, BellRing, PhoneCall } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { careStore } from '@/lib/careStore';
import { LiveVoiceCallModal, type CallSessionRecord } from '@/components/LiveVoiceCallModal';

async function showOSNotification(title: string, body: string, tag: string, url = '/care/technician/dashboard') {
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
          vibrate: [200, 100, 200, 100, 200],
          data: { url },
        } as NotificationOptions);
        return;
      }
    }
    const n = new Notification(title, {
      body,
      icon: '/icons/icon-192x192.svg',
      tag,
      requireInteraction: true,
    });
    n.onclick = () => {
      window.focus();
      window.location.href = url;
    };
  } catch {
    // ignore OS notification error
  }
}

export function GlobalCallAndPushListener() {
  const [incomingCall, setIncomingCall] = useState<CallSessionRecord | null>(null);
  const [answeredCall, setAnsweredCall] = useState<CallSessionRecord | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>('default');
  const alertedCallIdsRef = useRef<Set<string>>(new Set());
  const alertedNotifIdsRef = useRef<Set<string>>(new Set());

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
      }
    } catch {
      // ignore
    }
  };

  const triggerCallAlert = useCallback((call: CallSessionRecord) => {
    setIncomingCall(call);
    if (!alertedCallIdsRef.current.has(call.id)) {
      alertedCallIdsRef.current.add(call.id);
      showOSNotification(
        `Incoming KilowattX Call: ${call.caller_name}`,
        'Tap to open KilowattX and answer the live online voice call now.',
        `kwx-call-${call.id}`,
        '/care/technician/dashboard'
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    let userId = '';
    let userName = '';
    const techId = careStore.getCurrentTechnicianId() || '';

    const init = async () => {
      const { data } = await supabase.auth.getUser();
      userId = data?.user?.id || '';
      userName = (data?.user?.user_metadata?.name as string) || '';

      const matchesCurrentUser = (call: CallSessionRecord) => {
        if (techId && call.callee_id === techId) return true;
        if (userId && call.callee_id === userId) return true;
        if (userName && call.callee_name && call.callee_name.trim().toLowerCase() === userName.trim().toLowerCase()) {
          return true;
        }
        return false;
      };

      const checkRingingCalls = async () => {
        if (!active) return;
        const { data: calls } = await supabase
          .from('call_sessions')
          .select('*')
          .eq('status', 'ringing')
          .order('created_at', { ascending: false })
          .limit(5);
        if (!calls || !active) return;
        const match = (calls as CallSessionRecord[]).find(matchesCurrentUser);
        if (match) {
          triggerCallAlert(match);
        }
      };

      const channel = supabase
        .channel('global-call-and-push')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'call_sessions' }, (payload) => {
          const call = payload.new as CallSessionRecord;
          if (!call) return;
          if (matchesCurrentUser(call) && call.status === 'ringing') {
            triggerCallAlert(call);
          } else if (call.status === 'ended' || call.status === 'declined' || call.status === 'active') {
            setIncomingCall((prev) => (prev?.id === call.id ? null : prev));
          }
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
          const n = payload.new as any;
          if (!n || alertedNotifIdsRef.current.has(n.id)) return;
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
        })
        .subscribe();

      checkRingingCalls();
      const poll = setInterval(checkRingingCalls, 3000);

      return () => {
        clearInterval(poll);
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
  }, [triggerCallAlert]);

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

  return (
    <>
      {/* Subtle floating button to enable OS background call & push alerts if not yet granted */}
      {notifPerm === 'default' && (
        <button
          type="button"
          onClick={requestPushPermission}
          className="fixed bottom-24 right-5 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1d2817] hover:bg-[#2b3b22] text-white text-xs font-bold shadow-lg border border-white/15 transition-all"
          title="Enable real-time background call & push notifications"
        >
          <BellRing className="w-4 h-4 text-[#c8e2a8]" />
          Enable Background Alerts
        </button>
      )}

      {/* Global Incoming Call Banner (works on ANY page, even outside Technician Dashboard) */}
      {incomingCall && !answeredCall && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[92vw] max-w-lg rounded-2xl bg-emerald-600 text-white shadow-2xl border border-emerald-400/50 p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center animate-bounce">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">Incoming Call: {incomingCall.caller_name}</div>
              <div className="text-xs text-white/85">KilowattX Live Online Voice Call</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAnsweredCall(incomingCall);
                setIncomingCall(null);
              }}
              className="px-4 py-2 rounded-xl bg-white text-emerald-700 font-bold text-xs shadow hover:bg-emerald-50"
            >
              Answer
            </button>
            <a
              href="tel:+254"
              onClick={(e) => {
                // Prevent navigation but attempt to trigger native dialer
                e.preventDefault();
                window.location.href = 'tel:+254';
              }}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs inline-flex items-center gap-1 border border-emerald-300"
              title="Ring your device's native dialer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Ring Device
            </a>
            <button
              type="button"
              onClick={async () => {
                await supabase
                  .from('call_sessions')
                  .update({ status: 'declined', ended_at: new Date().toISOString() } as any)
                  .eq('id', incomingCall.id);
                setIncomingCall(null);
              }}
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs inline-flex items-center gap-1"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              Decline
            </button>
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
