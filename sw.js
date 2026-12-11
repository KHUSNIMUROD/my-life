/* MY LIFE service worker: oflayn ishlash + bildirishnomalar. */
const VERSION = 'mylife-v2';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/config.js', 'js/icons.js', 'js/core.js', 'js/views.js', 'js/xlsx.js', 'js/main.js',
  'vendor/supabase.js', 'vendor/chart.umd.js', 'fonts/inter-latin-wght-normal.woff2', 'fonts/inter-latin-ext-wght-normal.woff2', 'fonts/inter-cyrillic-wght-normal.woff2',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/badge-72.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;     // Supabase va boshqalar — to‘g‘ridan-to‘g‘ri tarmoq
  // tarmoq birinchi (yangilanishlar tez yetib boradi), bo‘lmasa kesh
  e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '#home';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ url }); return c.focus(); } }
    return self.clients.openWindow('./' + url);
  }));
});
/* Server push (ixtiyoriy): agar kelajakda Web Push server ulansa */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'MY LIFE', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'MY LIFE', { body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/badge-72.png', data: { url: d.url || '#home' } }));
});
