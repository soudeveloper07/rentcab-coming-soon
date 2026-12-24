/* RentCab admin service worker.
   - Makes the leads panel installable as an app (Chrome "Install app" / "Add to Home Screen").
   - Shows a phone notification when the server pushes "new lead" (works even when the app is closed).
   Scope: /adminbooking/ only — it never touches the public website. */

const ICON = new URL('../assets/images/icons/icon-192.png', self.location).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

/* ---------- New lead pushed from Supabase ---------- */
self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch { d = { body: event.data ? event.data.text() : '' }; }

  const title = d.title || 'New booking lead';
  const options = {
    body: d.body || 'A new enquiry just came in. Tap to open.',
    icon: ICON,
    tag: d.tag || 'rc-lead',          // one notification per lead
    renotify: true,
    requireInteraction: !!d.sticky,   // desktop: stay until clicked
    vibrate: [200, 100, 200, 100, 300],
    timestamp: d.ts || Date.now(),
    data: { url: d.url || 'booking-leads.html?view=new', wa: d.wa || '' },
    actions: d.wa ? [{ action: 'open', title: 'Open lead' }, { action: 'wa', title: 'WhatsApp' }] : []
  };

  const jobs = [
    self.registration.showNotification(title, options),
    // If the panel is open, refresh its list right away
    self.clients.matchAll({ type: 'window' }).then((wins) => wins.forEach((w) => w.postMessage({ type: 'new-lead' })))
  ];
  // Number on the app icon (installed app, where supported)
  if (typeof d.badge === 'number' && self.navigator.setAppBadge) {
    jobs.push((d.badge ? self.navigator.setAppBadge(d.badge) : self.navigator.clearAppBadge()).catch(() => {}));
  }
  event.waitUntil(Promise.all(jobs));
});

/* ---------- Tap on the notification ---------- */
self.addEventListener('notificationclick', (event) => {
  const n = event.notification;
  const data = n.data || {};
  n.close();

  if (event.action === 'wa' && data.wa) {
    event.waitUntil(self.clients.openWindow(data.wa));
    return;
  }

  const url = new URL(data.url || 'booking-leads.html?view=new', self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (open) {
      await open.focus();
      open.postMessage({ type: 'open-leads', url });   // the page switches to the lead without reloading
      return;
    }
    await self.clients.openWindow(url);
  })());
});
