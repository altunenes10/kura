const CACHE_NAME = 'cs16-kura-v4';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './bombpl.wav.mp3',
  './ctwin.wav.mp3',
  './gogogo.wav.mp3',
  './locknload.wav.mp3',
  './negative.wav.mp3',
  './terwin.wav.mp3'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        CORE_ASSETS.map(function (url) {
          return fetch(new Request(url, { cache: 'reload' }))
            .then(function (res) {
              if (res && res.status === 200) {
                return cache.put(url, res);
              }
            })
            .catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') > -1) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) {
            c.put(req, copy).catch(function () {});
          });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (m) {
          return m || caches.match('./') || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* Range isteklerinde (ör. audio HTTP 206) Cache API'ye 206 yazmayı engelle */
  if (req.headers.has('range')) {
    event.respondWith(
      fetch(req).catch(function () {
        return caches.match(url.pathname, { ignoreSearch: true }) || caches.match(req);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function (c) {
            c.put(req, copy).catch(function () {});
          });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});
