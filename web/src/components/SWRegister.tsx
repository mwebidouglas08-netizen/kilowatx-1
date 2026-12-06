'use client';
import { useEffect } from 'react';

export function SWRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registered = false;

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        registered = true;

        // Tell the service worker to start background call polling
        if (reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
        }

        // Listen for auth requests from the service worker
        navigator.serviceWorker.addEventListener('message', async (event) => {
          if (event.data?.type !== 'KWX_GET_AUTH') return;

          try {
            // Get the Supabase auth token from localStorage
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
            // Also check for GoTrue tokens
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
        });
      } catch {
        // Service worker registration failed — not critical
      }
    };

    registerSW();

    // Re-send start polling if the service worker activates later
    navigator.serviceWorker.ready
      .then((reg) => {
        if (registered && reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
        }
      })
      .catch(() => {});
  }, []);
  return null;
}
