/* Makes the scoreboard open without a connection. Online, the newest files always win; offline or on a very slow
   connection, the saved copy is used. Scores are not here: they live in localStorage. */
const CACHE = 'flip7-v1';
const FILES = [
  '/', '/app.js', '/board.js', '/style.css', '/manifest.webmanifest', '/icon.svg', '/icon-180.png', '/icon-192.png', '/icon-512.png',
  '/icon-maskable.png', '/fonts/lilita-one.woff2', '/fonts/outfit-400.woff2', '/fonts/outfit-600.woff2', '/fonts/outfit-700.woff2',
];

addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting()));
});
addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim()));
});

addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !FILES.includes(url.pathname)) return;
  e.respondWith(answer(e, url.pathname));
});

async function answer(e, path) {
  const cache = await caches.open(CACHE), saved = await cache.match(path);
  if (saved && path.startsWith('/fonts/')) return saved;
  const fresh = fetch(e.request).then(async r => { if (r.ok && !r.redirected) await cache.put(path, r.clone()); return r; });
  if (!saved) return fresh;
  e.waitUntil(fresh.catch(() => {}));
  return Promise.race([fresh.then(r => r.ok ? r : saved, () => saved), new Promise(done => setTimeout(done, 3000, saved))]);
}
