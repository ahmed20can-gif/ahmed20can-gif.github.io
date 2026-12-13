/* ============================================================
   السبتية استيل لتجارة المعادن — service worker
   Offline catalogue: shell + catalogue data + product images.
   BUILD is injected by the build script; bumping it ships a new
   cache generation and drops the old one on activate.
   ============================================================ */
const BUILD = 'occ1-2c022ed8';
const PREFIX = 'elsab-';
const SHELL_CACHE = PREFIX + 'shell-' + BUILD;
const DATA_CACHE = PREFIX + 'data-' + BUILD;
const IMG_CACHE = PREFIX + 'img-' + BUILD;

/* Everything needed to open the app and browse with no network. */
const SHELL = [
  '/',
  '/index.html',
  '/p.html',
  '/about.html',
  '/contact.html',
  '/photos.html',
  '/offline.html',
  '/manifest.webmanifest',
  '/assets/style.css',
  '/assets/app.js',
  '/assets/art.js',
  '/assets/offline.js',
  '/assets/occasions.js',
  '/img/icon-32.png',
  '/img/icon-64.png',
  '/img/icon-180.png',
  '/img/icon-192.png',
  '/img/icon-512.png',
  '/img/icon-512-maskable.png',
  '/img/apple-touch-icon.png',
  '/img/header-mark.png',
  '/img/warrior-poster.jpg',
  '/img/bot-p1.png',
  '/img/bot-p2.png',
  '/img/bot-p5.png',
  '/c/stainless.html',
  '/c/iron.html',
  '/c/aluminium.html',
  '/c/misc.html',
  '/c/carbon.html',
  '/c/tools.html',
  '/c/brass.html',
  '/c/copper.html',
  '/c/titanium.html',
  '/c/services.html'
];

/* Catalogue data: category lists, search index, image maps, product shards. */
const DATA = [
  '/data/index.json',
  '/data/tables.json',
  '/data/img.json',
  '/data/img-family.json',
  '/data/aluminium.json',
  '/data/brass.json',
  '/data/carbon.json',
  '/data/copper.json',
  '/data/iron.json',
  '/data/misc.json',
  '/data/services.json',
  '/data/stainless.json',
  '/data/titanium.json',
  '/data/tools.json'
].concat([
  '/data/p/0.json',
  '/data/p/1.json',
  '/data/p/2.json',
  '/data/p/3.json',
  '/data/p/4.json',
  '/data/p/5.json',
  '/data/p/6.json',
  '/data/p/7.json',
  '/data/p/8.json',
  '/data/p/9.json',
  '/data/p/10.json',
  '/data/p/11.json',
  '/data/p/12.json',
  '/data/p/13.json',
  '/data/p/14.json',
  '/data/p/15.json',
  '/data/p/16.json',
  '/data/p/17.json',
  '/data/p/18.json',
  '/data/p/19.json',
  '/data/p/20.json',
  '/data/p/21.json',
  '/data/p/22.json',
  '/data/p/23.json',
  '/data/p/24.json',
  '/data/p/25.json',
  '/data/p/26.json',
  '/data/p/27.json',
  '/data/p/28.json',
  '/data/p/29.json',
  '/data/p/30.json',
  '/data/p/31.json',
  '/data/p/32.json',
  '/data/p/33.json',
  '/data/p/34.json',
  '/data/p/35.json',
  '/data/p/36.json',
  '/data/p/37.json',
  '/data/p/38.json',
  '/data/p/39.json',
  '/data/p/40.json',
  '/data/p/41.json',
  '/data/p/42.json',
  '/data/p/43.json',
  '/data/p/44.json',
  '/data/p/45.json',
  '/data/p/46.json',
  '/data/p/47.json',
  '/data/p/48.json',
  '/data/p/49.json',
  '/data/p/50.json',
  '/data/p/51.json',
  '/data/p/52.json',
  '/data/p/53.json',
  '/data/p/54.json',
  '/data/p/55.json',
  '/data/p/56.json',
  '/data/p/57.json',
  '/data/p/58.json',
  '/data/p/59.json',
  '/data/p/60.json',
  '/data/p/61.json',
  '/data/p/62.json',
  '/data/p/63.json'
]);

const TRANSPARENT = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/* ---------------- install: precache ---------------- */
self.addEventListener('install', function (event) {
  event.waitUntil(precache());
});

function put(cache, url) {
  return fetch(new Request(url, { cache: 'reload', credentials: 'same-origin' }))
    .then(function (res) {
      if (res && res.ok && res.status === 200) return cache.put(url, res);
      return null;
    })
    .catch(function () { return null; });
}

function notify(msg) {
  return self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
    .then(function (list) { list.forEach(function (c) { try { c.postMessage(msg); } catch (e) {} }); })
    .catch(function () {});
}

async function precache() {
  const total = SHELL.length + DATA.length;
  let done = 0;
  const shell = await caches.open(SHELL_CACHE);
  await Promise.all(SHELL.map(function (u) {
    return put(shell, u).then(function () { done++; });
  }));
  notify({ type: 'precache', phase: 'shell', done: done, total: total });

  const data = await caches.open(DATA_CACHE);
  const BATCH = 6;
  for (let i = 0; i < DATA.length; i += BATCH) {
    await Promise.all(DATA.slice(i, i + BATCH).map(function (u) {
      return put(data, u).then(function () { done++; });
    }));
    notify({ type: 'precache', phase: 'data', done: done, total: total });
  }
  notify({ type: 'precached', done: done, total: total });
}

/* ---------------- activate: drop old generations ---------------- */
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keep = [SHELL_CACHE, DATA_CACHE, IMG_CACHE];
    const keys = await caches.keys();
    await Promise.all(keys.map(function (k) {
      if (k.indexOf(PREFIX) === 0 && keep.indexOf(k) === -1) return caches.delete(k);
      return null;
    }));
    try { await self.clients.claim(); } catch (e) {}
    notify({ type: 'activated', build: BUILD });
  })());
});

/* ---------------- fetch routing ---------------- */
self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const bg = [];
  let response;
  if (req.mode === 'navigate') {
    response = navResponse(req, bg);
  } else if (url.pathname.indexOf('/data/') === 0) {
    response = staleWhileRevalidate(req, DATA_CACHE, bg);
  } else if (url.pathname.indexOf('/assets/img/') === 0 || url.pathname.indexOf('/img/') === 0) {
    response = cacheFirst(req, IMG_CACHE, bg);
  } else {
    response = staleWhileRevalidate(req, SHELL_CACHE, bg);
  }
  event.respondWith(response);
  if (bg.length) event.waitUntil(Promise.all(bg.map(function (p) { return p.catch(function () {}); })));
});

/* Pages: serve from cache instantly, refresh in the background when online. */
function navResponse(req, bg) {
  return (async function () {
    const cache = await caches.open(SHELL_CACHE);
    const cached = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    const net = fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        const path = new URL(req.url).pathname;
        if (path === '/' || /\.html$/.test(path)) {
          bg.push(cache.put(path, res.clone()).catch(function () {}));
        }
      }
      return res;
    }).catch(function () { return null; });

    if (cached) { bg.push(net); return cached; }
    const fresh = await net;
    if (fresh && fresh.ok) return fresh;
    const off = await caches.match('/offline.html');
    if (off) return off;
    return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })();
}

/* Data and assets: cached copy first, quietly refreshed. */
function staleWhileRevalidate(req, cacheName, bg) {
  return (async function () {
    const cache = await caches.open(cacheName);
    const cached = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    const net = fetch(req).then(function (res) {
      if (res && res.ok && res.status === 200) {
        bg.push(cache.put(req, res.clone()).catch(function () {}));
      }
      return res;
    }).catch(function () { return null; });

    if (cached) { bg.push(net); return cached; }
    const fresh = await net;
    if (fresh) return fresh;
    return new Response('{"offline":true}', {
      status: 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  })();
}

/* Images: cache first; a missing image offline shows a blank slot, not a broken icon. */
function cacheFirst(req, cacheName, bg) {
  return (async function () {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.status === 200) {
        bg.push(cache.put(req, res.clone()).catch(function () {}));
      }
      return res;
    } catch (e) {
      return new Response(TRANSPARENT, { status: 200, headers: { 'Content-Type': 'image/gif' } });
    }
  })();
}

/* ---------------- messages from the page ---------------- */
self.addEventListener('message', function (event) {
  const data = event.data || {};
  if (data.type === 'skip') {
    self.skipWaiting();
  } else if (data.type === 'stats') {
    event.waitUntil((async function () {
      const out = { build: BUILD, shell: 0, data: 0, img: 0 };
      try {
        const keys = await caches.keys();
        for (const k of keys) {
          const c = await caches.open(k);
          const n = (await c.keys()).length;
          if (k === SHELL_CACHE) out.shell = n;
          else if (k === DATA_CACHE) out.data = n;
          else if (k === IMG_CACHE) out.img = n;
        }
      } catch (e) {}
      const port = event.ports && event.ports[0];
      if (port) { try { port.postMessage(out); } catch (e) {} }
      else notify({ type: 'stats', stats: out });
    })());
  }
});
