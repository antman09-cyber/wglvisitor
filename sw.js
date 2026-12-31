const CACHE = 'frontdesk';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-512.png'];
const fresh = url => fetch(url, {cache: 'no-cache'});
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(
    FILES.map(f => fresh(f).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Newest version when online; the saved copy if offline or slow (3 seconds)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = await c.match(e.request, {ignoreSearch: true});
    const net = fresh(e.request.url).then(async r => { if (r.ok) await c.put(e.request, r.clone()); return r; });
    if (!saved) return net;
    e.waitUntil(net.catch(() => {}));
    const slow = new Promise(res => setTimeout(() => res(saved), 3000));
    return Promise.race([net.then(r => r.ok ? r : saved, () => saved), slow]);
  }));
});
