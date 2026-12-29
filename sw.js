// Speichert die ganze App beim ersten Öffnen. Bei Änderungen VERSION erhöhen.
const VERSION = 'signet-1';
const FILES = ['./', 'app.css', 'logic.js', 'seal.js', 'app.js', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png', 'icons/512.png'];
const FONTS = ['https://cdn.jsdelivr.net/npm/@fontsource/marcellus@5/files/marcellus-latin-400-normal.woff2',
  'https://cdn.jsdelivr.net/npm/@fontsource-variable/instrument-sans@5/files/instrument-sans-latin-wght-normal.woff2'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await Promise.allSettled(FONTS.map(f => c.add(f))); // ohne Schriften läuft die App trotzdem
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('signet-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok && FONTS.includes(e.request.url)) c.put(e.request, r.clone());
    return r;
  })());
});
