const CACHE = 'starbrush-v7.10';
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  './three.module.min.js',
  './vision_bundle.mjs',
];
const HEAVY = [
  './face_landmarker.task',
  './hand_landmarker.task',
  './vision_wasm_internal.js',
  './vision_wasm_internal.wasm',
  './vision_wasm_nosimd_internal.js',
  './vision_wasm_nosimd_internal.wasm',
  './masks/helmet.webp',
  './masks/golden.webp',
  './masks/alien.webp',
  './masks/orbit.webp',
  './masks/ufo.webp',
  './masks/comet.webp',
  './masks/planet.webp',
  './masks/cat.webp',
  './masks/bunny.webp',
  './masks/bear.webp',
  './masks/owl.webp',
  './masks/fox.webp',
  './masks/dino.webp',
  './masks/visor.webp',
  './masks/scope.webp',
  './masks/cyber.webp',
  './masks/robot.webp',
  './masks/crown.webp',
  './masks/wizard.webp',
  './masks/unicorn.webp',
  './masks/party.webp',
  './masks/football.webp',
  './masks/galaxy.webp',
  './masks/phoenix.webp',
  './masks/shark.webp',
  './masks/dragon.webp',
  './masks/mech.webp',
  './masks/knight.webp',
  './masks/fairy.webp',
  './masks/chef.webp',
  './masks/viking.webp',
  './masks/supernova.webp',
  './masks/tiara.webp',
  './masks/rose.webp',
  './masks/butterfly.webp',
  './masks/mermaid.webp',
  './masks/pmoon.webp',
  './masks/pcandy.webp',
  './masks/pjungle.webp',
  './masks/pocean.webp',
  './masks/plava.webp',
  './masks/pice.webp',
  './masks/pcrystal.webp',
  './masks/prainbow.webp',
  './monsters/moon.webp',
  './monsters/candy.webp',
  './monsters/jungle.webp',
  './monsters/ocean.webp',
  './monsters/lava.webp',
  './monsters/ice.webp',
  './monsters/crystal.webp',
  './monsters/rainbow.webp',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE);
    await Promise.allSettled(HEAVY.map(u => c.add(u)));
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
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isDoc = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isDoc) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
        return res;
      } catch (_) {
        return (await c.match(req)) || (await c.match('./index.html')) || (await c.match('./'));
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
    return res;
  })());
});
