const SHELL = 'sabay-tayo-shell-v11';
const ASSETS = 'sabay-tayo-assets';
const APP_SHELL = ['/', '/index.html', '/styles.css', '/game-data.js', '/app.js',
  '/manifest.json', '/assets/fonts/bitcount-prop-single.woff2', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await cache.addAll(APP_SHELL.map(path => new Request(path, { cache: 'reload' })));
    const assets = await caches.open(ASSETS);
    await assets.addAll(['/assets/BACKGROUNDS/bg_main_menu.webp', '/assets/BACKGROUNDS/logo_sabay_tayo2.webp']);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const assets = await caches.open(ASSETS);
    for (const name of await caches.keys()) {
      if (name === SHELL || !/^sabay-tayo-(?:shell-)?v\d+$/.test(name)) continue;
      const old = await caches.open(name);
      for (const key of await old.keys()) {
        if (new URL(key.url).pathname.startsWith('/assets/') && !await assets.match(key)) {
          const response = await old.match(key);
          if (response?.status === 200) await assets.put(key, response);
        }
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// Media players request byte ranges even for files already available offline.
async function serveAsset(request) {
  const cache = await caches.open(ASSETS);
  const range = request.headers.get('range');
  let response = await cache.match(request.url);
  if (!response) {
    response = await fetch(request.url);
    if (response.status !== 200) return response;
    try { await cache.put(request.url, response.clone()); } catch { /* Storage can be full. */ }
  }
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  return new Response(blob.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': blob.type, 'Accept-Ranges': 'bytes',
    'Content-Length': String(end - start + 1),
    'Content-Range': `bytes ${start}-${end}/${blob.size}`
  } });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate' || APP_SHELL.includes(url.pathname)) {
    const path = request.mode === 'navigate' ? '/index.html' : url.pathname;
    event.respondWith(caches.open(SHELL).then(async cache => await cache.match(path) || fetch(request)));
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(serveAsset(request));
  }
});
