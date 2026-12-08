/* ============================================================
   السبتية استيل لتجارة المعادن — offline app layer
   - registers the service worker (install + offline cache)
   - install banner (Android prompt / iPhone steps)
   - top status strip: offline notice + offline-cache progress
   - update toast
   - progressive image warm-up
   ============================================================ */
(function () {
  'use strict';
  var LS = { install: 'of-install-dismissed' };
  var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  var CSS = '' +
    /* top status strip */
    '.of-strip{position:fixed;top:0;left:0;right:0;z-index:9998;background:#0a1f31;color:#e9eff5;' +
    'font:600 12px/28px Tahoma,Arial,sans-serif;text-align:center;direction:rtl;padding:0 12px;' +
    'transform:translateY(-100%);transition:transform .25s ease}' +
    '.of-strip.on{transform:translateY(0)}' +
    '.of-strip.off{background:#8a3418}' +
    '.of-strip .of-line{position:absolute;left:0;bottom:0;height:2px;width:0;background:#f4701f;transition:width .3s ease}' +
    '.of-strip b{font-weight:700}' +
    /* bottom pills: install + update */
    '.of-msg{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9997;max-width:min(94vw,420px);' +
    'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;font:600 13px/1.45 Tahoma,Arial,sans-serif;' +
    'background:#0a1f31;color:#e9eff5;box-shadow:0 10px 30px rgba(5,15,25,.35);direction:rtl}' +
    '.of-msg[hidden]{display:none!important}' +
    '.of-msg small{display:block;font-weight:400;opacity:.8;font-size:11.5px;margin-top:2px}' +
    '.of-msg button{flex:0 0 auto;border:0;border-radius:9px;padding:7px 11px;font:700 12.5px Tahoma,Arial,sans-serif;' +
    'background:#f4701f;color:#fff;cursor:pointer}' +
    '.of-msg .of-x{border:0;background:transparent;color:#9fb3c6;font-size:16px;padding:2px 4px;cursor:pointer}' +
    /* iOS instructions sheet */
    '.of-sheet{position:fixed;inset:0;z-index:9999;background:rgba(6,18,30,.55);display:flex;align-items:flex-end;justify-content:center}' +
    '.of-sheet[hidden]{display:none!important}' +
    '.of-sheet .of-card{width:min(96vw,460px);background:#f7fafc;color:#12202c;border-radius:18px 18px 0 0;padding:18px 18px 24px;' +
    'direction:rtl;font:400 14px/1.7 Tahoma,Arial,sans-serif;box-shadow:0 -10px 40px rgba(5,15,25,.3)}' +
    '.of-sheet h3{margin:0 0 6px;font-size:16px;color:#0a1f31}' +
    '.of-sheet ol{margin:10px 0 14px;padding-inline-start:20px}' +
    '.of-sheet li{margin-bottom:8px}' +
    '.of-sheet .of-go{display:block;width:100%;border:0;border-radius:12px;padding:12px;background:#0a1f31;color:#fff;' +
    'font:700 14px Tahoma,Arial,sans-serif;cursor:pointer}' +
    '.of-sheet .of-skip{display:block;width:100%;border:0;background:transparent;color:#5a6b7a;font:600 13px Tahoma,Arial,sans-serif;padding:12px 0 0;cursor:pointer}' +
    '.of-share{display:inline-block;border:1px solid #c9d4de;border-radius:8px;padding:1px 7px;font-weight:700;background:#fff}' +
    '@media print{.of-strip,.of-msg,.of-sheet{display:none!important}}';

  function style() {
    if (document.getElementById('of-style')) return;
    var s = document.createElement('style');
    s.id = 'of-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function store(k, v) { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function dismissedRecently() {
    var t = parseInt(read(LS.install) || '0', 10);
    return t && (Date.now() - t) < 1000 * 60 * 60 * 24 * 14;
  }

  /* ---------------- top status strip ---------------- */
  var strip = null, stripKind = '', stripHideT = null;
  function stripEl() {
    if (strip) return strip;
    style();
    strip = el('<div class="of-strip" role="status"><span class="of-txt"></span><span class="of-line"></span></div>');
    document.body.appendChild(strip);
    return strip;
  }
  function stripSet(kind, text, pct) {
    var s = stripEl();
    s.className = 'of-strip' + (kind === 'off' ? ' off' : '') + ' on';
    s.querySelector('.of-txt').innerHTML = text;
    var line = s.querySelector('.of-line');
    if (typeof pct === 'number') { line.style.width = Math.max(0, Math.min(100, pct)) + '%'; line.style.display = 'block'; }
    else { line.style.display = 'none'; }
    document.body.style.paddingTop = '28px';
    stripKind = kind;
    if (stripHideT) { clearTimeout(stripHideT); stripHideT = null; }
  }
  function stripHide() {
    if (!strip) return;
    strip.className = 'of-strip' + (stripKind === 'off' ? ' off' : '');
    document.body.style.paddingTop = '';
    stripKind = '';
  }
  function stripAutoHide(ms) {
    if (stripHideT) clearTimeout(stripHideT);
    stripHideT = setTimeout(function () {
      if (navigator.onLine === false) return;   // keep the offline notice up
      stripHide();
    }, ms);
  }

  /* ---------------- offline notice ---------------- */
  var wasOffline = false;
  function paintOffline() {
    var off = navigator.onLine === false;
    if (off) {
      stripSet('off', 'مفيش نت — التطبيق شغال من الموبايل', null);
      wasOffline = true;
    } else if (wasOffline) {
      stripSet('info', 'النت رجع ✓', null);
      stripAutoHide(2500);
      wasOffline = false;
    } else if (stripKind === 'off') {
      stripHide();
    }
  }

  /* ---------------- update toast ---------------- */
  var waitingWorker = null, updateMsg = null;
  function showUpdate(worker) {
    waitingWorker = worker;
    if (updateMsg) return;
    style();
    updateMsg = el('<div class="of-msg" role="status"><span>فيه تحديث جديد للتطبيق<small>دوس تحديث ويفتح على آخر نسخة</small></span>' +
      '<button type="button" id="of-up">تحديث</button><button type="button" class="of-x" aria-label="إغلاق">✕</button></div>');
    document.body.appendChild(updateMsg);
    updateMsg.querySelector('#of-up').addEventListener('click', function () {
      if (waitingWorker) waitingWorker.postMessage({ type: 'skip' });
    });
    updateMsg.querySelector('.of-x').addEventListener('click', function () { updateMsg.hidden = true; });
  }

  /* ---------------- install banner ---------------- */
  var deferredPrompt = null, installShown = false;
  function installBanner() {
    if (isStandalone || installShown || dismissedRecently()) return;
    if (document.querySelector('.of-msg')) return;
    installShown = true;
    style();
    var m = el('<div class="of-msg" role="dialog"><span>ثبّت السبتية استيل على شاشتك<small>يفتح زي التطبيق ويشتغل بدون نت</small></span>' +
      '<button type="button" id="of-in">تثبيت</button><button type="button" class="of-x" aria-label="مش دلوقتي">✕</button></div>');
    document.body.appendChild(m);
    m.querySelector('.of-x').addEventListener('click', function () {
      store(LS.install, String(Date.now()));
      m.parentNode.removeChild(m);
    });
    m.querySelector('#of-in').addEventListener('click', function () {
      m.parentNode.removeChild(m);
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; }).catch(function () {});
      } else if (isIOS) {
        iosSheet();
      } else {
        store(LS.install, String(Date.now()));
      }
    });
    setTimeout(function () { if (m.parentNode) m.hidden = true; }, 25000);
  }
  function iosSheet() {
    style();
    var s = el('<div class="of-sheet"><div class="of-card">' +
      '<h3>تثبيت على الآيفون / الآيباد</h3><ol>' +
      '<li>افتح الصفحة على <b>Safari</b>.</li>' +
      '<li>دوس على زرار المشاركة <span class="of-share">↑</span> تحت.</li>' +
      '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> (Add to Home Screen).</li>' +
      '<li>دوس <b>إضافة</b> — هيظهر أيقونة السبتية استيل مع تطبيقاتك.</li>' +
      '</ol><button type="button" class="of-go">تمام</button>' +
      '<button type="button" class="of-skip">مش دلوقتي</button></div></div>');
    document.body.appendChild(s);
    s.querySelector('.of-go').addEventListener('click', function () { s.parentNode.removeChild(s); });
    s.querySelector('.of-skip').addEventListener('click', function () {
      store(LS.install, String(Date.now()));
      s.parentNode.removeChild(s);
    });
    s.addEventListener('click', function (e) { if (e.target === s) s.parentNode.removeChild(s); });
  }

  /* ---------------- progressive image warm-up ---------------- */
  var warmRunning = false, warmDone = 0, warmTotal = 0;
  function onlineOk() {
    if (navigator.onLine === false) return false;
    var c = navigator.connection || {};
    if (c.saveData) return false;
    if (c.effectiveType && /(^|-)2g$/.test(c.effectiveType)) return false;
    return true;
  }
  function cached(url) {
    return caches.match(url).then(function (r) { return !!r; }).catch(function () { return false; });
  }
  function warmPaint() {
    if (navigator.onLine === false) return;
    var pct = warmTotal ? Math.round((warmDone / warmTotal) * 100) : 0;
    stripSet('warm', 'تجهيز صور الأوفلاين <b>' + pct + '%</b>', pct);
  }
  function warm() {
    if (warmRunning || !('caches' in window) || !navigator.serviceWorker.controller) return;
    if (!onlineOk()) return;
    warmRunning = true;
    fetch('/data/warm.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        if (!list || !list.length) { warmRunning = false; return null; }
        return Promise.all(list.map(function (u) {
          return cached(u).then(function (yes) { return yes ? null : u; });
        })).then(function (res) {
          var missing = res.filter(Boolean);
          warmTotal = list.length;
          warmDone = list.length - missing.length;
          if (!missing.length) { warmRunning = false; return null; }
          warmPaint();
          var i = 0, active = 0, CONC = 3;
          return new Promise(function (resolve) {
            function next() {
              if (i >= missing.length && active === 0) return resolve();
              if (document.hidden) { setTimeout(next, 2000); return; }
              while (active < CONC && i < missing.length) {
                var u = missing[i++];
                active++;
                fetch(u, { credentials: 'same-origin' })
                  .catch(function () {})
                  .then(function () {
                    active--; warmDone++;
                    if (warmDone % 5 === 0) warmPaint();
                    next();
                  });
              }
            }
            next();
          });
        });
      })
      .then(function () {
        warmRunning = false;
        if (warmTotal && warmDone >= warmTotal) {
          stripSet('info', 'التطبيق جاهز للأوفلاين ✓', 100);
          stripAutoHide(2500);
        }
      })
      .catch(function () { warmRunning = false; });
  }

  /* ---------------- service worker registration ---------------- */
  function register() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', function () {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) showUpdate(sw);
        });
      });
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) {
          if (reg.update) reg.update().catch(function () {});
          warm();
        }
      });
      setTimeout(warm, 4000);
    }).catch(function () {});

    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (reloading) return;
      reloading = true;
      if (waitingWorker || updateMsg) location.reload();
    });
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type === 'precache' && d.total) {
        if (navigator.onLine === false) return;
        var pct = Math.round((d.done / d.total) * 100);
        stripSet('warm', 'جاري تجهيز التطبيق للأوفلاين <b>' + pct + '%</b>', pct);
      } else if (d.type === 'precached') {
        if (navigator.onLine === false) return;
        stripSet('info', 'التطبيق جاهز للأوفلاين ✓', 100);
        stripAutoHide(2200);
        warm();
      }
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    paintOffline();
    window.addEventListener('online', paintOffline);
    window.addEventListener('offline', paintOffline);
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      setTimeout(installBanner, 6000);
    });
    window.addEventListener('appinstalled', function () {
      store(LS.install, String(Date.now()));
      var m = document.querySelector('.of-msg'); if (m && m.parentNode) m.parentNode.removeChild(m);
    });
    if ('storage' in navigator && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    if (isIOS && !isStandalone) setTimeout(installBanner, 9000);
    else setTimeout(function () { if (deferredPrompt) installBanner(); }, 12000);
    if ('serviceWorker' in navigator) {
      if (document.readyState === 'complete') register();
      else window.addEventListener('load', function () { setTimeout(register, 800); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
