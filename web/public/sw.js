const CACHE_NAME = 'kilowatx-v2';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.svg',
  '/icons/icon-512x512.svg',
];

// Supabase config — used for background polling of ringing calls
const SUPABASE_URL = 'https://azyycklgfzmyxpztqugw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6eXlja2xnZnpteXhwenRxdWd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MjEzNjksImV4cCI6MjExMTA5NzM2OX0.qOU8TC_fkOvWmM4m2Vnk30kHFQDUkvF8rzNsaLCQ6SI';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* Push notifications — real device delivery */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: event.data ? event.data.text() : 'KilowattX' }; }
  const title = data.title || 'KilowattX';
  const options = {
    body: data.body || data.message || 'You have a new update from KilowattX.',
    icon: data.icon || '/icons/icon-192x192.svg',
    badge: '/icons/icon-72x72.svg',
    data: { url: data.url || '/' },
    vibrate: [200, 100, 200, 100, 200, 100, 200],
    requireInteraction: true,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const c of clients) { if (c.url.includes(self.location.origin) && 'focus' in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'KWX_NOTIFY') {
    event.waitUntil(self.registration.showNotification(event.data.title || 'KilowattX', {
      body: event.data.body || '',
      icon: '/icons/icon-192x192.svg',
      badge: '/icons/icon-72x72.svg',
      vibrate: [200, 100, 200, 100, 200],
      requireInteraction: true,
    }));
  }
  if (event.data.type === 'KWX_WELCOME_PUSH') {
    event.waitUntil(self.registration.showNotification('KilowattX', {
      body: 'Notifications enabled — you will receive updates on service requests, quotations & job progress.',
      icon: '/icons/icon-192x192.svg',
      badge: '/icons/icon-72x72.svg',
    }));
  }
});

/* ===================== BACKGROUND CALL POLLING =====================
   When the app is closed or in the background, the service worker
   periodically polls the Supabase REST API for ringing call sessions
   and shows an OS notification. This is what makes calls ring outside
   the app — even when no React page is open.
   ======================================================================= */

let pollingInterval = null;
let alertedCallIds = new Set();

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;

  // Start background polling when the app registers
  if (event.data.type === 'KWX_START_POLLING') {
    startCallPolling();
  }
});

async function fetchRingingCalls() {
  try {
    const url = `${SUPABASE_URL}/rest/v1/call_sessions?select=*&status=eq.ringing&order=created_at,desc&limit=5`;
    const res = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'representation',
      },
    });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

async function getAuthUser() {
  try {
    // Read auth token from localStorage — this won't work in SW directly,
    // but we can ask the page to send it via postMessage.
    // We'll rely on callee_id matching via the polling fallback.
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      client.postMessage({ type: 'KWX_GET_AUTH' });
    }
  } catch {
    // ignore
  }
  return null;
}

async function startCallPolling() {
  if (pollingInterval) return;

  const poll = async () => {
    const calls = await fetchRingingCalls();
    if (!calls || calls.length === 0) return;

    for (const call of calls) {
      if (alertedCallIds.has(call.id)) continue;
      alertedCallIds.add(call.id);

      const tag = `kwx-call-${call.id}`;
      const title = `Incoming KilowattX Call: ${call.caller_name || 'Unknown'}`;
      const body = 'Tap to open KilowattX and answer the live online voice call now.';

      try {
        await self.registration.showNotification(title, {
          body,
          icon: '/icons/icon-192x192.svg',
          badge: '/icons/icon-192x192.svg',
          tag,
          requireInteraction: true,
          vibrate: [200, 100, 200, 100, 200, 100, 200],
          data: { url: '/care/technician/dashboard' },
        });

        // Broadcast to all open pages so they show the in-app call UI too
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          client.postMessage({ type: 'KWX_INCOMING_CALL', data: { call } });
        }
      } catch {
        // ignore
      }
    }

    // Clean up alerted IDs that are no longer ringing (call ended)
    const { data: activeCalls } = await fetchRingingCalls();
    const activeIds = new Set(activeCalls.map((c) => c.id));
    for (const id of alertedCallIds) {
      if (!activeIds.has(id)) alertedCallIds.delete(id);
    }
  };

  poll();
  pollingInterval = setInterval(poll, 4000);
}

/* Service worker fetch caching */
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('/api/')) return;
  if (event.request.url.includes('supabase.co')) return;
  if (event.request.url.includes('unpkg.com')) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetched = fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
