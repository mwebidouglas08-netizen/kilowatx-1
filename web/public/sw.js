const CACHE_NAME = 'kilowatx-v4';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.svg',
  '/icons/icon-512x512.svg',
];

// Supabase config — used for background polling of ringing calls
const SUPABASE_URL = 'https://azyycklgfzmyxpztqugw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6eXlja2xnZnpteXhwenRxdWd3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MjEzNjksImV4cCI6MjExMTA5NzM2OX0.qOU8TC_fkOvWmM4m2Vnk30kHFQDUkvF8rzNsaLCQ6SI';

let authToken = null;
let techId = null;
let techIds = [];
let techName = '';
let alertedCallIds = new Set();
let pollingActive = false;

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
  const url = data.url || '/';

  // If this is a call push notification, show a persistent call notification
  // and broadcast to any open pages so the in-app call UI shows immediately.
  if (data.callId) {
    const options = {
      body: data.body || 'Tap to open KilowattX and answer the live online voice call now.',
      icon: '/icons/icon-192x192.svg',
      badge: '/icons/icon-192x192.svg',
      tag: `kwx-call-${data.callId}`,
      data: { url: url },
      vibrate: [200, 100, 200, 100, 200, 100, 200],
      requireInteraction: true,
    };
    event.waitUntil(
      self.registration.showNotification(title, options).then(() => {
        // Broadcast to all open clients so the in-app call UI shows
        return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
          for (const client of clients) {
            client.postMessage({ type: 'KWX_INCOMING_CALL', data: { call: { id: data.callId, caller_name: data.callerName, status: 'ringing' } } });
          }
        });
      })
    );
    return;
  }

  const options = {
    body: data.body || data.message || 'You have a new update from KilowattX.',
    icon: data.icon || '/icons/icon-192x192.svg',
    badge: '/icons/icon-72x72.svg',
    data: { url: url },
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

  // Start background call polling
  if (event.data.type === 'KWX_START_POLLING') {
    startCallPolling();
  }

  // Receive auth token from the page
  if (event.data.type === 'KWX_AUTH_TOKEN') {
    authToken = event.data.token;
  }

  // Receive technician identifiers from the page
  if (event.data.type === 'KWX_IDENTIFIERS') {
    if (event.data.techId) {
      techId = event.data.techId;
    }
    if (Array.isArray(event.data.techIds) && event.data.techIds.length > 0) {
      techIds = event.data.techIds;
    }
    if (event.data.techName) {
      techName = event.data.techName;
    }
  }

  // Request identifiers from the page
  if (event.data.type === 'KWX_GET_IDENTIFIERS') {
    requestIdentifiersFromClients();
  }

  // Confirm push registration
  if (event.data.type === 'KWX_REGISTER_PUSH') {
    if (event.source) {
      event.source.postMessage({ type: 'KWX_PUSH_REGISTERED' });
    }
  }
});

/* ===================== BACKGROUND CALL POLLING =====================
   Uses setTimeout chaining (not setInterval) because browsers
   aggressively throttle setInterval in service workers.
   ======================================================================= */

async function fetchRingingCalls() {
  try {
    const headers = {
      'Content-Type': 'application/json',
      Prefer: 'representation',
    };
    if (authToken) {
      headers['apikey'] = SUPABASE_ANON_KEY;
      headers['Authorization'] = `Bearer ${authToken}`;
    } else {
      headers['apikey'] = SUPABASE_ANON_KEY;
      headers['Authorization'] = `Bearer ${SUPABASE_ANON_KEY}`;
    }

    const url = `${SUPABASE_URL}/rest/v1/call_sessions?select=*&status=eq.ringing&order=created_at,desc&limit=10`;
    const res = await fetch(url, { headers });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

async function requestIdentifiersFromClients() {
  try {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
      client.postMessage({ type: 'KWX_GET_IDENTIFIERS' });
    }
  } catch {
    // ignore
  }
}

async function startCallPolling() {
  if (pollingActive) return;
  pollingActive = true;

  // Request identifiers from the page on startup
  requestIdentifiersFromClients();

  const poll = async () => {
    if (!pollingActive) return;

    // Re-request identifiers periodically in case they changed
    if (Math.random() < 0.3) {
      requestIdentifiersFromClients();
    }

    const calls = await fetchRingingCalls();
    if (!calls || calls.length === 0) {
      setTimeout(poll, 3000);
      return;
    }

    for (const call of calls) {
      // Match by ANY of the technician's known ids (primary + full set from
      // localStorage) — a booking can be assigned to any of the technician's
      // application/tech ids. Fall back to a name match.
      const knownIds = Array.from(new Set([techId, ...techIds].filter(Boolean)));
      const calleeName = (call.callee_name || '').trim().toLowerCase();
      const nameMatch = techName && calleeName && techName.trim().toLowerCase() === calleeName;
      if ((knownIds.length > 0 && knownIds.includes(call.callee_id)) || nameMatch) {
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
    }

    // Clean up alerted IDs that are no longer ringing
    const activeCalls = await fetchRingingCalls();
    const activeIds = new Set(activeCalls.map((c) => c.id));
    for (const id of alertedCallIds) {
      if (!activeIds.has(id)) alertedCallIds.delete(id);
    }

    setTimeout(poll, 3000);
  };

  poll();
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
