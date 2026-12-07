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
        });
      } catch {
        // Service worker registration failed — not critical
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
