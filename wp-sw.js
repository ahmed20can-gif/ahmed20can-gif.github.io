/* ============================================================
   السبتية استيل لتجارة المعادن — service worker (elsabtiya.com)
   DRAFT for review. Served by a WPCode PHP snippet, not a file.

   Design:
   - precaches the offline shell + /offline-catalog.json (one request,
     built server-side from WooCommerce) so a fresh install browses offline
   - never touches WordPress admin, cart, checkout, account or wp-json
   - images: cache-first, warmed progressively from the page (priority list),
     with a size ceiling enforced on the page side
   - BUILD constant is bumped per deploy; old caches are dropped on activate
   ============================================================ */
const BUILD = '202612092105';
const PREFIX = 'esb2-';
const SHELL = PREFIX + 'shell-' + BUILD;
const DATA = PREFIX + 'data-' + BUILD;
const IMG = PREFIX + 'img-' + BUILD;

/* Bypass list: WordPress-owned routes we must never cache or intercept. */
const BYPASS = /(\/wp-admin|\/wp-login\.php|\/wp-json|\/wp-cron\.php|\/cart|\/checkout|\/my-account|\/wp-comments-post\.php|\/xmlrpc\.php|\?add-to-cart=)/;

const PRECACHE = [
  '/',
  '/shop/',
  '/offline.html',
  '/offline-quote.html',
  '/manifest.webmanifest',
  '/offline-catalog.json'
];

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(SHELL);
    for (const u of PRECACHE) {
      try {
        const res = await fetch(new Request(u, { cache: 'reload', credentials: 'same-origin' }));
        if (res && res.ok) await cache.put(u, res.clone());
      } catch (e) { /* one missing file must not fail the install */ }
    }
    // catalogue goes in its own cache so a rebuild does not wipe the shell
    try {
      const res = await fetch(new Request('/offline-catalog.json', { cache: 'reload', credentials: 'same-origin' }));
      if (res && res.ok) {
        const data = await caches.open(DATA);
        await data.put('/offline-catalog.json', res.clone());
      }
    } catch (e) {}
    self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then(function (list) {
      list.forEach(function (c) { try { c.postMessage({ type: 'precached', build: BUILD }); } catch (e) {} });
    }).catch(function () {});
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const keep = [SHELL, DATA, IMG];
    const keys = await caches.keys();
    await Promise.all(keys.map(function (k) {
      if (k.indexOf(PREFIX) === 0 && keep.indexOf(k) === -1) return caches.delete(k);
      return null;
    }));
    try { await self.clients.claim(); } catch (e) {}
  })());
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (BYPASS.test(url.pathname + url.search)) return;   // let WordPress handle it

  const bg = [];
  let response;

  if (url.pathname === '/offline-catalog.json') {
    response = staleWhileRevalidate(req, DATA, bg);
  } else if (req.mode === 'navigate') {
    response = navigation(req, bg);
  } else if (req.destination === 'image' || /\.(jpe?g|png|webp|gif|avif)$/i.test(url.pathname)) {
    response = cacheFirst(req, IMG, bg);
  } else {
    response = staleWhileRevalidate(req, SHELL, bg);
  }
  event.respondWith(response);
  if (bg.length) event.waitUntil(Promise.all(bg.map(function (p) { return p.catch(function () {}); })));
});

/* Pages: network first (WordPress stays authoritative), cached copy when offline,
   and the offline product shell when the visitor asked for a product we have cached. */
function navigation(req, bg) {
  return (async function () {
    try {
      const res = await fetch(req);
      if (res && res.status >= 500) throw new Error('server error');
      if (res && res.ok && res.type === 'basic') {
        const cache = await caches.open(SHELL);
        const key = new URL(req.url).pathname;
        if (key === '/' || key === '/shop/' || /\.html$/.test(key)) {
          bg.push(cache.put(key, res.clone()).catch(function () {}));
        }
      }
      return res;
    } catch (e) {
      const cache = await caches.open(SHELL);
      const hit = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
      if (hit) return hit;
      // product URL offline -> offline shell, which renders from the cached catalogue
      const u = new URL(req.url);
      if (/^\/(product|product-category)\//.test(u.pathname)) {
        const shell = await cache.match('/offline.html');
        if (shell) return shell;
      }
      const home = await cache.match('/');
      if (home) return home;
      return new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })();
}

function staleWhileRevalidate(req, cacheName, bg) {
  return (async function () {
    const cache = await caches.open(cacheName);
    const cached = (await cache.match(req)) || (await cache.match(req, { ignoreSearch: true }));
    const net = fetch(req).then(function (res) {
      if (res && res.ok && res.status === 200) bg.push(cache.put(req, res.clone()).catch(function () {}));
      return res;
    }).catch(function () { return null; });
    if (cached) { bg.push(net); return cached; }
    const fresh = await net;
    if (fresh) return fresh;
    return new Response('', { status: 504 });
  })();
}

function cacheFirst(req, cacheName, bg) {
  return (async function () {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok && res.status === 200) bg.push(cache.put(req, res.clone()).catch(function () {}));
      return res;
    } catch (e) {
      return new Response('', { status: 504, headers: { 'Content-Type': 'image/gif' } });
    }
  })();
}

self.addEventListener('message', function (event) {
  const d = event.data || {};
  if (d.type === 'skip') {
    self.skipWaiting();
  } else if (d.type === 'stats') {
    event.waitUntil((async function () {
      const out = { build: BUILD, shell: 0, data: 0, img: 0, bytes: 0 };
      for (const k of await caches.keys()) {
        const c = await caches.open(k);
        const keys = await c.keys();
        if (k === SHELL) out.shell = keys.length;
        else if (k === DATA) out.data = keys.length;
        else if (k === IMG) out.img = keys.length;
      }
      const port = event.ports && event.ports[0];
      if (port) { try { port.postMessage(out); } catch (e) {} }
    })());
  }
});
