// Tales of Tsaragor service worker: makes the game installable, works offline, updates itself.
// The game code is fetched fresh when online (network first); art and music are kept the first
// time they are shown (cache first), so the 70 MB of assets are never downloaded all at once.
const SHELL = 'tsaragor-shell-v6';
const ASSETS = 'tsaragor-assets-v1';
const CORE = ['./', './index.html', './css/styles.css', './js/data.js', './js/events.js', './js/storage.js', './js/game.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  './fonts/Cardo-Regular.woff', './fonts/CrimsonText-Italic.woff', './fonts/CrimsonText-SemiBold.woff', './fonts/CrimsonText-Regular.woff'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('tsaragor-shell-') && k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req)) || (await cache.match('./index.html')) || Response.error();
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  // Music is streamed with range requests; let the browser handle those directly.
  if (req.headers.has('range')) return;
  if (/\/(assets|icons)\//.test(url.pathname)) return e.respondWith(cacheFirst(req));
  return e.respondWith(networkFirst(req));
});
