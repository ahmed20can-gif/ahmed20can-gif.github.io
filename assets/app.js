/* السبتية ستيل — سكربت الموقع */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header ---------- */
  var hdr = $('.hdr');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 12); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    var burger = $('.burger'), nav = $('.nav');
    if (burger && nav) burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- reveal ---------- */
  var revs = $$('.reveal');
  if (revs.length) {
    if (reduced || !('IntersectionObserver' in window)) revs.forEach(function (e) { e.classList.add('in'); });
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -40px 0px' });
      revs.forEach(function (e) { io.observe(e); });
    }
  }

  /* ---------- hero slider ---------- */
  var hero = $('.hero');
  if (hero) {
    var slides = $$('.slide', hero), dots = $$('.dots button', hero), cur = 0, timer = null;
    var go = function (n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); });
      dots.forEach(function (d, i) { d.classList.toggle('on', i === cur); d.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    };
    var play = function () { if (reduced) return; stop(); timer = setInterval(function () { go(cur + 1); }, 6000); };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); play(); }); });
    var pv = $('.arrow.prev', hero), nx = $('.arrow.next', hero);
    if (pv) pv.addEventListener('click', function () { go(cur - 1); play(); });
    if (nx) nx.addEventListener('click', function () { go(cur + 1); play(); });
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', play);
    var x0 = null;
    hero.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) go(cur + (dx > 0 ? 1 : -1));
      x0 = null; play();
    });
    go(0); play();
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : play(); });
  }

  /* ---------- assistant ---------- */
  var bot = $('#bot'), botBtn = $('#botbtn'), botPanel = $('#botpanel'), botCtx = null;
  var botPoses = $$('.bot-pose');
  var botCur = 1, botPoint = false, botSit = false, botSwing = false, botIdleT = null, botIdleAt = 0;
  function botPose() {
    var want = (botPoint || botSwing) ? 2 : (botSit ? 5 : 1);
    if (want !== botCur) {
      botCur = want;
      botPoses.forEach(function (im) { im.classList.toggle('on', im.getAttribute('data-pose') === String(want)); });
    }
    if (botBtn) botBtn.classList.toggle('is-point', want === 2);
  }
  function botSwingOnce() {
    if (!bot || reduced || botPoint || botSit) return;
    botSwing = true; botPose();
    setTimeout(function () { botSwing = false; botPose(); }, 1200);
  }
  function botIdleReset() {
    var now = Date.now();
    if (now - botIdleAt < 900) return;
    botIdleAt = now;
    if (botSit) { botSit = false; botPose(); }
    if (botIdleT) clearTimeout(botIdleT);
    botIdleT = setTimeout(function () {
      if (!botPoint && !reduced && botPanel && botPanel.hidden) { botSit = true; botPose(); }
    }, 45000);
  }
  function botOpen(open) {
    if (!botPanel) return;
    botPoint = open; botPose(); botIdleReset();
    botPanel.hidden = !open;
    var tz = $('#teaser'); if (tz) tz.hidden = true;
    if (botBtn) botBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var bl = $('#botlaunch'); if (bl) bl.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (bot) {
    if (botBtn) botBtn.addEventListener('click', function (e) { e.preventDefault(); botOpen(botPanel.hidden); });
    var botLaunch = $('#botlaunch');
    if (botLaunch) botLaunch.addEventListener('click', function (e) { e.preventDefault(); botOpen(botPanel.hidden); });
    var teaserEl = $('#teaser'), teaserX = $('#teaserx'), teaserT = $('#teasert');
    if (teaserEl) {
      var tSeen = false;
      try { tSeen = sessionStorage.getItem('esTeaser') === '1'; } catch (err) {}
      var tTimer = null;
      var tHide = function () { teaserEl.hidden = true; if (tTimer) { clearTimeout(tTimer); tTimer = null; } };
      var tPath = (location.pathname || '/').replace(/\/index\.html$/, '/');
      var tAllowed = tPath === '/' || /\/(about|contact)\.html$/.test(tPath);
      if (!tSeen && tAllowed) {
        setTimeout(function () {
          if (!botPanel || !botPanel.hidden) return;
          teaserEl.hidden = false;
          try { sessionStorage.setItem('esTeaser', '1'); } catch (err) {}
          tTimer = setTimeout(tHide, 7000);
        }, 2000);
        var onFirstScroll = function () { tHide(); window.removeEventListener('scroll', onFirstScroll); };
        window.addEventListener('scroll', onFirstScroll, { passive: true });
      }
      if (teaserX) teaserX.addEventListener('click', function (e) { e.stopPropagation(); tHide(); });
      if (teaserT) teaserT.addEventListener('click', function () { tHide(); botOpen(true); });
    }
    var bx = $('#botx');
    if (bx) bx.addEventListener('click', function (e) { e.preventDefault(); botOpen(false); });
    document.addEventListener('click', function (e) {
      if (!botPanel || botPanel.hidden) return;
      if (!bot.contains(e.target) && !(botBtn && botBtn.contains(e.target))) botOpen(false);
    });
    botPose();
    if (!reduced) {
      setInterval(botSwingOnce, 7000);
      botIdleReset();
      ['mousemove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) {
        document.addEventListener(ev, botIdleReset, { passive: true });
      });
      if (botBtn) {
        var over = function () { botPoint = true; botPose(); };
        var out = function () { if (botPanel.hidden) { botPoint = false; botPose(); } };
        botBtn.addEventListener('mouseenter', over);
        botBtn.addEventListener('mouseleave', out);
        botBtn.addEventListener('focus', over);
        botBtn.addEventListener('blur', out);
      }
    }
    /* ---- answering engine (client-side, site data only) ---- */
    var WA = '201000560528';
    var CATS = [['stainless','استانلس ستيل'],['iron','حديد'],['aluminium','ألومنيوم'],['misc','صنفرة وتلميع'],['carbon','صلب وهاردوكس'],['tools','أدوات ولحام'],['brass','نحاس أصفر'],['copper','نحاس أحمر'],['titanium','تيتانيوم'],['services','خدمات']];
    var ADDRS = [
      ['المكتب الإداري','١٣ ش ورشة القطن، متفرع من ش السبتية، الدور الأول، شقة ١، جنب بنك القاهرة','13 شارع ورشة القطن السبتية القاهرة'],
      ['مخزن السبتية','١٥١ ش السبتية','151 شارع السبتية القاهرة'],
      ['مخزن قليوب','شارع البيبسي، أول حارة يمين، أمام طيبة لليزر','شارع البيبسي قليوب القليوبية']
    ];
    var HOURS = 'السبت – الخميس: ٩:٣٠ ص – ٦:٠٠ م. الجمعة إجازة.';
    function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function norm(s) {
      return String(s || '').toLowerCase()
        .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
        .replace(/[^\w\u0600-\u06FF ]+/g, ' ').replace(/\s+/g, ' ').trim();
    }
    function waLink(text, num) { return 'https://wa.me/' + (num || WA) + '?text=' + encodeURIComponent(text); }
    function hasAny(n, list) { for (var i = 0; i < list.length; i++) { if (n.indexOf(norm(list[i])) >= 0) return true; } return false; }
    function route(txt) {
      var n = ' ' + norm(txt) + ' ';
      if (hasAny(n, ['محبس', 'محابس', 'صمام', 'valve', 'حنفية', 'حنفيه', 'tap'])) return ['201000561264', 'سوزان'];
      if (hasAny(n, ['فلنجة', 'فلنجه', 'فلنجات', 'فلانشة', 'فلانشات', 'flange'])) return ['2010034413519', 'سامح'];
      if (hasAny(n, ['مسمار', 'مسامير', 'برغي', 'صامولة', 'bolt', 'screw', 'nut'])) return ['2010034413519', 'سامح'];
      if (hasAny(n, ['كربون', 'carbon', 'هاردوكس', 'hardox', 'صلب'])) return ['2010034413519', 'سامح'];
      if (hasAny(n, ['حديد', 'iron', 'a36'])) return ['20100549535', 'أمنية'];
      if (hasAny(n, ['نحاس', 'copper', 'brass'])) return ['20100561264', 'سوزان'];
      return ['201000560528', 'أحمد'];
    }
    function routeCat(i) {
      if (i === 1) return ['20100549535', 'أمنية'];
      if (i === 4) return ['2010034413519', 'سامح'];
      if (i === 6 || i === 7) return ['20100561264', 'سوزان'];
      return ['201000560528', 'أحمد'];
    }
    function mapsLink(a) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a); }
    var log = $('#botlog');
    function push(html, who) {
      if (!log) return null;
      var d = document.createElement('div');
      d.className = 'bp-m ' + (who || 'b');
      d.innerHTML = html;
      log.appendChild(d);
      log.scrollTop = log.scrollHeight;
      return d;
    }
    function ask(text) { push(esc(text), 'u'); answer(text); }
    var DATA = null, DATAP = null;
    function loadData() {
      if (DATAP) return DATAP;
      DATAP = fetch('/data/index.json').then(function (r) { return r.json(); }).then(function (d) { DATA = d || []; return DATA; })
        .catch(function () { DATA = []; return DATA; });
      return DATAP;
    }
    function search(q) {
      if (!DATA) return [];
      var toks = norm(q).split(' ').filter(function (t) { return t.length > 1; });
      if (!toks.length) return [];
      var out = [];
      for (var i = 0; i < DATA.length; i++) {
        var it = DATA[i], hay = norm((it[0] || '') + ' ' + (it[1] || ''));
        var code = String(it[2] || '').toLowerCase(), code2 = String(it[3] || '').toLowerCase();
        var s = 0, hit = 0;
        for (var j = 0; j < toks.length; j++) {
          if (hay.indexOf(toks[j]) >= 0) { s += 2; hit++; }
          else if (code.indexOf(toks[j]) >= 0 || code2.indexOf(toks[j]) >= 0) { s += 3; hit++; }
        }
        if (hit && hit === toks.length) s += 4;
        if (hit) out.push([s, i]);
      }
      out.sort(function (a, b) { return b[0] - a[0]; });
      return out.slice(0, 6).map(function (x) { return DATA[x[1]]; });
    }
    function priceAns(q) {
      var r = route(q || '');
      var what = q ? ('عرض سعر: ' + q) : 'عرض سعر';
      push('السعر عندنا <strong>بعرض سعر رسمي</strong> حسب الكمية والمقاس وسوق اليوم — مفيش أسعار ثابتة على الموقع.' +
        '<br><a class="bp-wa" target="_blank" rel="noopener" data-wa="' + r[0] + '" href="' + waLink('السلام عليكم، محتاج ' + what, r[0]) + '">اطلب عرض سعر على واتساب — ' + esc(r[1]) + '</a>');
    }
    function locAns() {
      var h = 'العناوين:';
      ADDRS.forEach(function (a) {
        h += '<span class="bp-loc"><b>' + esc(a[0]) + '</b><span class="bp-ad">' + esc(a[1]) + '</span><a target="_blank" rel="noopener" href="' + mapsLink(a[2]) + '">افتح على خرائط جوجل</a></span>';
      });
      h += '<a class="bp-wa" target="_blank" rel="noopener" href="' + waLink('السلام عليكم، محتاج اللوكيشن: ' + ADDRS[0][0] + ' — ' + ADDRS[0][1]) + '">ابعتلي اللوكيشن على واتساب</a>';
      push(h);
    }
    function phoneAns() {
      push('<span class="bp-row"><strong>أحمد</strong><a href="tel:+201000560528" dir="ltr">01000560528</a>' +
        '<a target="_blank" rel="noopener" class="bp-mini" href="' + waLink('السلام عليكم') + '">واتساب</a></span>' +
        '<span class="bp-row"><strong>الخط الثاني</strong><a href="tel:+201000561264" dir="ltr">01000561264</a>' +
        '<a target="_blank" rel="noopener" class="bp-mini" href="https://wa.me/201000561264?text=' + encodeURIComponent('السلام عليكم') + '">واتساب</a></span>' +
        '<span class="bp-hours">' + esc(HOURS) + '</span>');
    }
    function catsAns() {
      var chips = CATS.map(function (c) { return '<a href="/c/' + c[0] + '.html">' + esc(c[1]) + '</a>'; }).join('');
      push('بنشتغل في: <div class="bp-cats">' + chips + '</div>اكتب اسم الصنف أو الكود وأنا أطلعلك اللي عندنا.');
    }
    function searchAns(q) {
      var last = push('بشوف الكتالوج…');
      loadData().then(function () {
        var res = search(q);
        if (last && last.parentNode) last.parentNode.removeChild(last);
        if (!res.length) {
          push('مفيش نتيجة للكلمة دي في الكتالوج. جرّب اسم الخامة أو المقاس أو الكود، أو اسألنا على واتساب.' +
            '<br><a class="bp-wa" target="_blank" rel="noopener" href="' + waLink('السلام عليكم، بدور على: ' + q, route(q)[0]) + '" data-wa="' + route(q)[0] + '">اسأل على واتساب — ' + esc(route(q)[1]) + '</a>');
          return;
        }
        var h = 'لقيت <strong>' + res.length + '</strong> صنف قريب من طلبك:';
        h += '<div class="bp-res">';
        res.forEach(function (it) {
          var nm = it[1] ? (it[0] + ' — ' + it[1]) : it[0];
          var dir = /[\u0600-\u06FF]/.test(nm) ? 'auto' : 'ltr';
          h += '<a dir="' + dir + '" href="/p.html?c=' + encodeURIComponent(it[2]) + '">' + esc(nm) + (it[2] ? '<span dir="ltr">' + esc(it[2]) + '</span>' : '') + '</a>';
        });
        var top = res[0], r = routeCat(top[4]);
        var tname = (top[0] || '') + (top[1] ? ' — ' + top[1] : '') + (top[2] ? ' (كود: ' + top[2] + ')' : '');
        h += '</div><a class="bp-wa" target="_blank" rel="noopener" data-wa="' + r[0] + '" href="' + waLink('السلام عليكم، محتاج عرض سعر: ' + tname, r[0]) + '">اطلب سعر ' + esc(top[0] || 'الصنف') + ' — ' + esc(r[1]) + '</a>' +
          '<span style="display:block;font-size:11px;color:#7d8b97;margin-top:6px">السعر بعرض سعر — اضغط على الصنف تفاصيله كاملة.</span>';
        push(h);
      });
    }
    function answer(text) {
      var n = ' ' + norm(text) + ' ';
      var has = function () { for (var i = 0; i < arguments.length; i++) { if (n.indexOf(norm(arguments[i])) >= 0) return true; } return false; };
      if (has('سعر', 'بكام', 'كام', 'ثمن', 'تسعير', 'عرض سعر', 'اسعار', 'price')) return priceAns(text);
      if (has('لوكيشن', 'عنوان', 'مكان', 'فين', 'فرع', 'مخزن', 'خريطة', 'خرايط', 'maps', 'location')) return locAns();
      if (has('رقم', 'تليفون', 'موبايل', 'اتصل', 'كلمني', 'واتساب', 'وتساب', 'phone')) return phoneAns();
      if (has('مواعيد', 'مفتوح', 'امتي', 'وقت العمل', 'hours')) { push(esc(HOURS)); return; }
      if (has('منتجات', 'اقسام', 'بتعملو', 'بتشتغلو', 'خامات')) return catsAns();
      return searchAns(text);
    }
    $$('.bp-q button', bot).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-q');
        if (k === 'quote') { push(esc('محتاج عرض سعر'), 'u'); priceAns(''); }
        else if (k === 'loc') { push(esc('محتاج أعرف اللوكيشن'), 'u'); locAns(); }
        else if (k === 'phone') { push(esc('محتاج رقم للتواصل'), 'u'); phoneAns(); }
        else { push(esc('محتاج أعرف عن منتجاتكم'), 'u'); catsAns(); }
      });
    });
    var bs = $('#botsend'), btxt = $('#bottext');
    var freeSend = function () {
      var v = (btxt.value || '').trim();
      if (!v) { btxt.focus(); return; }
      btxt.value = '';
      ask(v);
    };
    if (bs) bs.addEventListener('click', freeSend);
    if (btxt) btxt.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); freeSend(); } });
  }
  function botCtxSet(name, code) { botCtx = { name: name, code: code }; }

  /* ---------- hero parallax ---------- */
  (function () {
    if (reduced) return;
    var root = document.documentElement;
    var tx = 0, ty = 0, raf = null;
    function apply() { raf = null; root.style.setProperty('--tx', tx.toFixed(3)); root.style.setProperty('--ty', ty.toFixed(3)); }
    function set(nx, ny) {
      nx = Math.max(-1, Math.min(1, nx)); ny = Math.max(-1, Math.min(1, ny));
      if (Math.abs(nx - tx) < .004 && Math.abs(ny - ty) < .004) return;
      tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(apply);
    }
    window.addEventListener('pointermove', function (e) {
      set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
    }, { passive: true });
    document.addEventListener('pointerleave', function () { set(0, 0); });
    window.addEventListener('deviceorientation', function (e) {
      if (e.gamma === null || e.gamma === undefined) return;
      set(e.gamma / 28, -((e.beta || 45) - 45) / 40);
    }, { passive: true });
  })();

  /* ---------- helpers ---------- */
  function norm(s) {
    return (s || '').toString().toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647')
      .replace(/[\u0660-\u0669]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 1632); })
      .replace(/[^\u0621-\u064Aa-z0-9]+/g, ' ').trim();
  }
  function wa(name, code) {
    var t = 'السلام عليكم، عايز أعرف سعر: ' + name + (code ? ' — كود: ' + code : '');
    return 'https://wa.me/201000560528?text=' + encodeURIComponent(t);
  }
  function esc(s) {
    return (s || '').toString().replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function itemCard(it) {
    var art = (window.ART && window.ART[it.a]) || '';
    var nm = it.ar || it.en || '';
    var href = '/p.html?c=' + encodeURIComponent(it.id || it.code || '');
    return '<article class="item">' +
      '<a href="' + href + '" aria-label="' + esc(nm) + '">' + art + '</a>' +
      '<h3 class="nm"><a href="' + href + '">' + esc(nm) + '</a></h3>' +
      (it.en && it.en !== nm ? '<div class="en">' + esc(it.en) + '</div>' : '') +
      (it.code ? '<div class="code mono">' + esc(it.code) + '</div>' : '') +
      '<a class="go wa" href="' + wa(nm, it.code) + '" target="_blank" rel="noopener">اطلب سعر واتساب</a>' +
      '</article>';
  }
  window.__site = { norm: norm, wa: wa, esc: esc, itemCard: itemCard };

  /* ---------- home search ---------- */
  var hq = $('#q'), hres = $('#res');
  if (hq && hres) {
    var idx = null, T = null, loading = false;
    var load = function (cb) {
      if (idx) return cb();
      if (loading) return;
      loading = true;
      Promise.all([
        fetch('/data/tables.json').then(function (r) { return r.json(); }),
        fetch('/data/index.json').then(function (r) { return r.json(); })
      ]).then(function (a) {
        T = a[0];
        idx = a[1].map(function (row) {
          var ci = row[4], si = row[5];
          return { ar: row[0], en: row[1], id: row[2], code: row[3], cat: T.c[ci],
                   s: (T.s[T.c[ci]] || [])[si], a: (T.k[T.c[ci]] || [])[si] };
        });
        loading = false; cb();
      }).catch(function () { loading = false; });
    };
    var render = function (q) {
      var t = norm(q);
      if (t.length < 2) { hres.innerHTML = ''; hres.hidden = true; return; }
      var out = [], seen = 0;
      for (var i = 0; i < idx.length && out.length < 24; i++) {
        var it = idx[i];
        var hay = norm(it.ar + ' ' + it.en + ' ' + it.code);
        if (hay.indexOf(t) > -1) { out.push(it); }
      }
      hres.hidden = false;
      hres.innerHTML = out.length
        ? out.map(function (it) { return itemCard(it); }).join('')
        : '<p class="empty">مفيش نتائج للبحث ده. جرّب كلمة تانية أو <a href="contact.html" style="color:var(--accent);font-weight:700">كلمنا على واتساب</a>.</p>';
    };
    var deb;
    hq.addEventListener('input', function () {
      var v = hq.value;
      clearTimeout(deb);
      deb = setTimeout(function () { load(function () { render(v); }); }, 180);
    });
    hq.addEventListener('focus', function () { load(function () { if (hq.value) render(hq.value); }); });
  }

  /* ---------- category page ---------- */
  var catRoot = $('#catroot');
  if (catRoot) {
    var slug = catRoot.getAttribute('data-cat');
    var SUBS = window.SUBS || [], ARTK = window.ARTK || [];
    var mk = function (row) {
      var si = row[4] || 0, su = SUBS[si] || ['', ''];
      return { ar: row[0], en: row[1], id: row[2], code: row[3], cat: slug, s: su[0], subAr: su[1], a: ARTK[si] };
    };
    var first = (window.FIRST || []).map(mk);
    var all = null, sub = '', q = '';
    var grid = $('#grid'), more = $('#more'), cnt = $('#count');
    var items = first.slice();
    var draw = function () {
      var list = items.filter(function (it) {
        if (sub && it.s !== sub) return false;
        if (q) {
          var hay = norm((it.ar || '') + ' ' + (it.en || '') + ' ' + (it.code || ''));
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
      grid.innerHTML = list.length ? list.map(function (it) { return itemCard(it); }).join('')
        : '<p class="empty">مفيش منتجات مطابقة هنا.</p>';
      if (cnt) cnt.textContent = list.length + ' منتج' + (q || sub ? '' : ' من إجمالي ' + (window.TOTAL || list.length));
      if (more) more.hidden = !!(q || sub) || items.length >= (window.TOTAL || 0);
    };
    var fetchAll = function (cb) {
      if (all) return cb();
      fetch('/data/' + slug + '.json').then(function (r) { return r.json(); }).then(function (d) {
        all = d.map(mk); items = all; cb();
      }).catch(function () { cb(); });
    };
    if (more) more.addEventListener('click', function () {
      fetchAll(function () { if (more) more.hidden = true; draw(); });
    });
    $$('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        $$('.chip').forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on');
        sub = c.getAttribute('data-sub') || '';
        fetchAll(draw);
        if (!all) draw();
      });
    });
    var cq = $('#cq');
    if (cq) {
      var d2;
      cq.addEventListener('input', function () {
        clearTimeout(d2);
        d2 = setTimeout(function () {
          q = norm(cq.value);
          if (q && !all) { fetchAll(draw); return; }
          draw();
        }, 200);
      });
    }
    draw();
  }

  /* ---------- product page ---------- */
  var pdp = $('#pdp');
  if (pdp) {
    var params = new URLSearchParams(location.search);
    var code = params.get('c') || '';
    var box = $('#pd-body');
    var shard = function (s) {
      var h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 64;
      return h;
    };
    fetch('/data/p/' + shard(code) + '.json').then(function (r) { return r.json(); }).then(function (d) {
      var it = null;
      for (var i = 0; i < d.length; i++) if (d[i].id === code) { it = d[i]; break; }
      if (!it) {
        box.innerHTML = '<h1>المنتج مش موجود</h1><p>يمكن الكود اتغير. <a href="/index.html" style="color:var(--accent);font-weight:700">ارجع للرئيسية</a> أو ابحث بالاسم.</p>';
        return;
      }
      document.title = it.ar + ' — السبتية استيل لتجارة المعادن';
      var desc = $('meta[name=description]');
      if (desc) desc.setAttribute('content', it.ar + ' — كود ' + it.code + '. اطلب السعر على واتساب.');
      var nm = it.ar || it.en;
      var html = '<div class="crumb" style="font-size:12.5px;color:var(--muted);margin-bottom:6px">' +
        '<a href="/index.html">الرئيسية</a> / <a href="c/' + it.cat + '.html">' + esc((window.SECN || {})[it.cat] || it.cat) + '</a> / ' + esc(it.subAr) + '</div>' +
        '<span class="tag">' + esc(it.subAr) + '</span>' +
        '<h1>' + esc(nm) + '</h1>' +
        (it.en && it.en !== nm ? '<div class="en2">' + esc(it.en) + '</div>' : '') +
        '<dl class="spec"><dt>الكود</dt><dd class="mono">' + esc(it.code) + '</dd>' +
        '<dt>القسم</dt><dd>' + esc((window.SECN || {})[it.cat] || it.cat) + '</dd>' +
        '<dt>النوع</dt><dd>' + esc(it.subAr) + '</dd>' +
        (it.type ? '<dt>التصنيف في الكتالوج</dt><dd>' + esc(it.type) + '</dd>' : '') +
        '</dl>' +
        '<a class="big-wa" href="' + wa(nm, it.code) + '" target="_blank" rel="noopener">' +
        '<span style="font-size:19px">✆</span> اطلب سعر على واتساب</a>' +
        '<p class="note">السعر بيتحدد على حسب سوق اليوم والكمية والمقاس. ابعت الكود على واتساب وهنرد عليك بالسعر والمتاح.</p>';
      box.innerHTML = html;
      var pa = $('#pd-art');
      if (pa) {
        pa.setAttribute('data-pid', it.id || it.code || '');
        pa.innerHTML = (window.ART && window.ART[it.a]) || '';
        if (window.__applyImages) window.__applyImages();
      }
      botCtxSet(nm, it.code);
      if (it.rel && it.rel.length) {
        $('#rel-wrap').hidden = false;
        $('#rel').innerHTML = it.rel.map(function (r) { return itemCard({ id: r[0], ar: r[1], a: it.a }); }).join('');
      }
    }).catch(function () {
      box.innerHTML = '<h1>حصل خطأ في التحميل</h1><p>حدّث الصفحة أو <a href="/index.html">ارجع للرئيسية</a>.</p>';
    });
  }
})();

/* v5: sticky WhatsApp CTA on every page */
(function(){
  try{
    if(document.querySelector('.wa-fab')) return;
    var a=document.createElement('a');
    a.className='wa-fab';
    a.href='https://wa.me/201000560528';
    a.target='_blank';
    a.rel='noopener';
    a.setAttribute('aria-label','اطلب سعر على واتساب');
    a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20z"/></svg><span>اطلب سعر واتساب</span>';
    document.body.appendChild(a);
  }catch(e){}
})();

/* product photos: /data/img.json maps product id -> image path (added by the admin panel) */
(function () {
  var map = null, fam = null, queued = false;
  function idOf(el) {
    var v = el.getAttribute('data-pid');
    if (v) return v;
    var a = el.querySelector('a[href*="c="]');
    if (!a) return '';
    var m = /[?&]c=([^&#]+)/.exec(a.getAttribute('href') || '');
    return m ? decodeURIComponent(m[1]) : '';
  }
  function apply() {
    queued = false;
    if (!map && !fam) return;
    try {
      var els = document.querySelectorAll('article.item, #pd-art');
      for (var i = 0; i < els.length; i++) {
        var el = els[i], id = idOf(el), src = id && ((map && map[id]) || (fam && fam[id]));
        if (!src) continue;
        var have = el.querySelector('img.art');
        if (have && have.getAttribute('data-src') === src) continue;
        var svg = el.querySelector('svg.art');
        var html = '<img class="art photo" data-src="' + src + '" src="' + src + '" alt="" loading="lazy"' +
          ' style="width:100%;height:auto;border-radius:12px;object-fit:cover;display:block">';
        if (svg) { svg.outerHTML = html; continue; }
        if (have) { have.outerHTML = html; continue; }
        if (el.id === 'pd-art') el.innerHTML = html;
      }
    } catch (e) {}
  }
  function schedule() { if (!queued) { queued = true; setTimeout(apply, 20); } }
  window.__applyImages = schedule;
  try {
    fetch('/data/img.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) {
      map = m || {};
      apply();
      try { new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    }).catch(function () {});
    fetch('/data/img-family.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) {
      fam = m || {};
      apply();
    }).catch(function () {});
  } catch (e) {}
})();
