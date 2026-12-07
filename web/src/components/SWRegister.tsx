'use client';
import { useEffect } from 'react';

// Read the current technician ID from localStorage
function getTechId(): string {
  try {
    return localStorage.getItem('kilowattx_current_tech_id') || '';
  } catch {
    return '';
  }
}

// Read the current user ID from localStorage
function getUserId(): string {
  try {
    // Try multiple common keys
    const keys = ['kilowattx_user_id', 'kwx_user_id', 'sb-azyycklgfzmyxpztqugw-auth-uid'];
    for (const k of keys) {
      const v = localStorage.getItem(k);
      if (v) return v;
    }
    // Scan all localStorage keys for an auth uid
    for (const k of Object.keys(localStorage)) {
      if (k.includes('auth') && (k.includes('uid') || k.includes('user'))) {
        const v = localStorage.getItem(k);
        if (v) return v;
      }
    }
  } catch {
    // ignore
  }
  return '';
}

// Read the Supabase URL from environment
function getSupabaseUrl(): string {
  if (typeof window !== 'undefined') {
    return (window as any).__SUPABASE_URL__ || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  }
  return process.env.NEXT_PUBLIC_SUPABASE_URL || '';
}

export function SWRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registered = false;

    const sendIdentifiers = (reg: ServiceWorker | null) => {
      if (!reg) return;
      const techId = getTechId();
      reg.postMessage({ type: 'KWX_IDENTIFIERS', techId });
    };

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        registered = true;

        // Tell the service worker to start background call polling
        if (reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
          sendIdentifiers(reg.active);
        }

        // Listen for requests from the service worker
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (!event.data || typeof event.data !== 'object') return;

          // SW requests auth token
          if (event.data.type === 'KWX_GET_AUTH') {
            try {
              let token = '';
              const keys = Object.keys(localStorage);
              for (const key of keys) {
                if (key.includes('sb-') && key.includes('-auth-token')) {
                  const val = localStorage.getItem(key);
                  if (val) {
                    try {
                      const parsed = JSON.parse(val);
                      if (parsed?.access_token) {
                        token = parsed.access_token;
                        break;
                      }
                    } catch {
                      // ignore
                    }
                  }
                }
              }
              if (!token) {
                for (const key of keys) {
                  if (key.includes('gotrue') || key.includes('supabase')) {
                    const val = localStorage.getItem(key);
                    if (val) {
                      try {
                        const parsed = JSON.parse(val);
                        if (parsed?.access_token) {
                          token = parsed.access_token;
                          break;
                        }
                      } catch {
                        // ignore
                      }
                    }
                  }
                }
              }
              if (token && event.source) {
                event.source.postMessage({ type: 'KWX_AUTH_TOKEN', token });
              }
            } catch {
              // ignore
            }
          }

          // SW requests identifiers (tech ID)
          if (event.data.type === 'KWX_GET_IDENTIFIERS') {
            const techId = getTechId();
            if (event.source) {
              event.source.postMessage({ type: 'KWX_IDENTIFIERS', techId });
            }
          }

          // SW received a push notification for an incoming call.
          // GlobalCallAndPushListener handles KWX_INCOMING_CALL directly — no need to re-dispatch.
        });

        // Register for Web Push notifications
        await registerForPush(reg);
      } catch {
        // Service worker registration failed — not critical
      }
    };

    // Register push subscription with the browser and store it in Supabase
    const registerForPush = async (reg: ServiceWorkerRegistration) => {
      try {
        if (!('PushManager' in window)) return;

        // Get notification permission
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') return;

        // Get push subscription from the browser
        const subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'
          ) as BufferSource,
        });

        // Store subscription in Supabase
        const supabaseUrl = getSupabaseUrl();
        const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

        const subAny = subscription as any;
        await fetch(`${supabaseUrl}/rest/v1/push_subscriptions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': anonKey,
            'Authorization': `Bearer ${anonKey}`,
          },
          body: JSON.stringify({
            user_id: getUserId(),
            endpoint: subscription.endpoint,
            keys: {
              auth: subAny.keys?.auth,
              p256dh: subAny.keys?.p256dh,
            },
          }),
        });

        console.log('[SWRegister] Push subscription registered for background call notifications');

        // Show a welcome notification
        reg.showNotification('KilowattX Notifications Enabled', {
          body: 'You will receive incoming call notifications even when the app is in the background.',
          icon: '/icons/icon-192x192.svg',
          badge: '/icons/icon-72x72.svg',
          requireInteraction: false,
        });
      } catch (err) {
        console.warn('[SWRegister] Push subscription failed:', err);
      }
    };

    registerSW();

    // Re-send start polling + identifiers if the service worker activates later
    navigator.serviceWorker.ready
      .then((reg) => {
        if (registered && reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
          sendIdentifiers(reg.active);
        }
      })
      .catch(() => {});

    // Periodically send identifiers to the SW in case they change
    const interval = setInterval(() => {
      navigator.serviceWorker.ready
        .then((reg) => sendIdentifiers(reg.active))
        .catch(() => {});
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return null;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; ++i) arr[i] = raw.charCodeAt(i);
  return arr;
}
