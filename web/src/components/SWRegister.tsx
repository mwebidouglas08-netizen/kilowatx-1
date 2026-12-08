'use client';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

// Read the current technician ids from localStorage (primary + full set)
function getTechIds(): string[] {
  try {
    const raw = localStorage.getItem('kilowattx_tech_ids');
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as string[];
  } catch {}
  const primary = localStorage.getItem('kilowattx_current_tech_id');
  return primary ? [primary] : [];
}

function getTechName(): string {
  try {
    return localStorage.getItem('kilowattx_tech_name') || '';
  } catch {
    return '';
  }
}

// Read the current Supabase auth access token from localStorage
function getAuthToken(): string {
  try {
    const keys = Object.keys(localStorage);
    for (const key of keys) {
      if (key.includes('sb-') && key.includes('-auth-token')) {
        const val = localStorage.getItem(key);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed?.access_token) return parsed.access_token;
          } catch {}
        }
      }
    }
    for (const key of keys) {
      if (key.includes('gotrue') || key.includes('supabase')) {
        const val = localStorage.getItem(key);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (parsed?.access_token) return parsed.access_token;
          } catch {}
        }
      }
    }
  } catch {}
  return '';
}

export function SWRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let registered = false;

    const sendIdentifiers = (reg: ServiceWorker | null) => {
      if (!reg) return;
      const techIds = getTechIds();
      const techId = techIds[0] || '';
      const techName = getTechName();
      reg.postMessage({ type: 'KWX_IDENTIFIERS', techId, techIds, techName });
    };

    const sendAuthToken = (reg: ServiceWorker | null) => {
      if (!reg) return;
      const token = getAuthToken();
      if (token) reg.postMessage({ type: 'KWX_AUTH_TOKEN', token });
    };

    const registerSW = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        registered = true;

        // Tell the service worker to start background call polling
        if (reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
          sendIdentifiers(reg.active);
          sendAuthToken(reg.active);
        }

        // Listen for requests from the service worker
        navigator.serviceWorker.addEventListener('message', (event) => {
          if (!event.data || typeof event.data !== 'object') return;

          // SW requests auth token
          if (event.data.type === 'KWX_GET_AUTH') {
            const token = getAuthToken();
            if (token && event.source) {
              event.source.postMessage({ type: 'KWX_AUTH_TOKEN', token });
            }
          }

          // SW requests identifiers (tech ids)
          if (event.data.type === 'KWX_GET_IDENTIFIERS') {
            const techIds = getTechIds();
            const techId = techIds[0] || '';
            const techName = getTechName();
            if (event.source) {
              event.source.postMessage({ type: 'KWX_IDENTIFIERS', techId, techIds, techName });
            }
          }
        });
      } catch {
        // Service worker registration failed — not critical
      }
    };

    registerSW();

    // Re-send start polling + identifiers + token if the service worker activates later
    navigator.serviceWorker.ready
      .then((reg) => {
        if (registered && reg.active) {
          reg.active.postMessage({ type: 'KWX_START_POLLING' });
          sendIdentifiers(reg.active);
          sendAuthToken(reg.active);
        }
      })
      .catch(() => {});

    // Periodically send identifiers + token to the SW in case they change
    const interval = setInterval(() => {
      navigator.serviceWorker.ready
        .then((reg) => {
          sendIdentifiers(reg.active);
          sendAuthToken(reg.active);
        })
        .catch(() => {});
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  return null;
}
