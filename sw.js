// Starbrush offline copy.
// Every file updates itself: when the phone is online, each request asks the server whether the file changed
// (a small check; the full file downloads only when it changed). When the phone is offline, or the server
// does not answer within 3 seconds, the stored copy is used. So the cache name below never needs to change.
const CACHE = 'starbrush-files';
const FILES = [
  './', './index.html', './manifest.json', './icon.png', './three.module.min.js', './vision_bundle.mjs',
  './face_landmarker.task', './hand_landmarker.task',
  './vision_wasm_internal.js', './vision_wasm_internal.wasm',
  './vision_wasm_nosimd_internal.js', './vision_wasm_nosimd_internal.wasm',
];
const WAIT_MS = 3000;
// A file counts as changed when its ETag, date or size is different.
const stamp = r => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // Reuse copies from an older cache, so an update does not download the large model files again.
    await Promise.allSettled(FILES.map(async u => {
      if (await c.match(u)) return;
      const old = await caches.match(u);
      if (old) await c.put(u, old); else await c.add(u);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('starbrush-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const nav = req.mode === 'navigate';
    const key = nav ? './index.html' : req;
    const cached = await c.match(key, { ignoreSearch: true }) || (nav ? await c.match('./') : undefined);
    // A page request cannot be copied with new options, so it is fetched again by its address.
    const net = fetch(nav ? url.href : req, { cache: 'no-cache' }).then(async res => {
      if (res && res.ok && res.type === 'basic' && (!cached || stamp(cached) !== stamp(res))) await c.put(key, res.clone());
      return res;
    });
    e.waitUntil(net.then(() => {}, () => {}));   // keep updating the stored copy after the page has its answer
    if (!cached) return net;
    const late = new Promise(r => setTimeout(() => r(null), WAIT_MS));
    try { const res = await Promise.race([net, late]); if (res && res.ok) return res; } catch (_) {}
    return cached;
  })());
});
