'use client';
import { useEffect, useState, useCallback } from 'react';
import { Bell, BellOff, X } from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';

export function PushNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [supported, setSupported] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator) {
      setSupported(true);
      setPermission(Notification.permission);
    }
    try {
      if (localStorage.getItem('kwx_push_dismissed') === '1') setDismissed(true);
    } catch {}
  }, []);

  const requestPermission = useCallback(async () => {
    if (!supported) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        // Register push via service worker if available
        const reg = await navigator.serviceWorker.ready;
        // Show a welcome notification via SW
        if (reg.active) {
          reg.active.postMessage({ type: 'KWX_WELCOME_PUSH' });
        }
        try {
          const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
          if (vapidKey && reg.pushManager) {
            const existing = await reg.pushManager.getSubscription();
            if (!existing) {
              const sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidKey),
              });
              // Persist to backend. The backend push router is not implemented
              // yet, so failures here are expected and intentionally non-fatal.
              await fetch(`${API_BASE_URL}/api/v1/push/subscribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(sub.toJSON()),
              }).catch(() => {});
            }
          }
        } catch {}
        // Also show in-page confirmation via Notification API as fallback
        try {
          new Notification('KilowattX', {
            body: 'You will now receive updates on service requests, quotations & job progress.',
            icon: '/icons/icon-192x192.svg',
          });
        } catch {}
      }
    } catch {}
  }, [supported]);

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem('kwx_push_dismissed', '1'); } catch {}
  };

  if (!supported || permission !== 'default' || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-4 flex gap-3">
        <div className="h-10 w-10 rounded-full bg-solar-flare-start/10 border border-solar-flare-start/20 flex items-center justify-center shrink-0">
          <Bell className="h-5 w-5 text-solar-flare-start" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-graphite">Enable notifications?</p>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Get updates when technicians quote, jobs progress, and payments settle — even when the app is in the background.</p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={requestPermission}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-solar-flare-start to-solar-flare-end text-deep-night text-xs font-semibold shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Bell className="h-3.5 w-3.5" /> Enable
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="px-4 py-2 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200 transition-colors"
            >
              Not now
            </button>
          </div>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss" className="shrink-0 h-6 w-6 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) arr[i] = raw.charCodeAt(i);
  return arr;
}

// Helper to trigger a local notification via SW (used by service request / escrow flows)
export async function notifyLocal(title: string, body: string) {
  if (typeof window === 'undefined') return;
  if (Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) {
      reg.active.postMessage({ type: 'KWX_NOTIFY', title, body });
    } else {
      new Notification(title, { body, icon: '/icons/icon-192x192.svg' });
    }
  } catch {
    try { new Notification(title, { body, icon: '/icons/icon-192x192.svg' }); } catch {}
  }
}
