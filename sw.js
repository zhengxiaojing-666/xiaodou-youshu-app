const CACHE = 'xiaodou-shell-v3';
const ROOT = new URL('./', self.registration.scope);
const asset = path => new URL(path, ROOT).pathname;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([
    ROOT.pathname,
    asset('manifest.webmanifest'),
    asset('icon.svg'),
    asset('icon-192.png'),
    asset('icon-512.png'),
    asset('apple-touch-icon.png'),
    asset('XiaodouRounded-subset.woff'),
  ])));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))));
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
