const CACHE = 'xiaodou-shell-v4';
const ROOT = new URL('./', self.registration.scope);
const asset = path => new URL(path, ROOT).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    const response = await fetch(ROOT.pathname, {cache:'reload'});
    if (!response.ok) throw Error('Failed to load the app');
    const html = await response.clone().text();
    const paths = Array.from(html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g), m => new URL(m[1], ROOT))
      .filter(url=>url.origin===ROOT.origin && url.pathname.startsWith(ROOT.pathname)).map(url=>url.pathname);
    await cache.addAll([
    ...new Set(paths),
    asset('manifest.webmanifest'),
    asset('icon.svg'),
    asset('icon-192.png'),
    asset('icon-512.png'),
    asset('apple-touch-icon.png'),
    asset('XiaodouRounded-subset.woff'),
    ]);
    await cache.put(ROOT.pathname,response);
  }));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('xiaodou-shell-') && key !== CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith(asset('api/'))) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(ROOT.pathname, copy));
      }
      return response;
    }).catch(() => caches.match(ROOT.pathname)));
    return;
  }
  event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  })));
});
