/**
 * 3D effects + colour-theme picker (classic deferred script, shared by the Node site and the WordPress theme).
 * - Pointer tilt with glare on product / category cards and the hero photo
 * - A draggable, auto-rotating 3D ring of the home page's featured products ([data-ring3d])
 * - Theme picker (#smrThemeBtn) — saved in localStorage "smr-theme", applied early by boot.js
 * Everything respects prefers-reduced-motion and only uses pointer tilt on devices with a fine pointer.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var T = function (s) { return window.smrI18n ? window.smrI18n.t(s) : s; };

  /* ---------- Themes ---------- */
  var THEMES = [
    { id: 'cream', name: 'کرم کلاسیک', c: '#F7F0E6' },
    { id: 'olive', name: 'زیتونی', c: '#7D7B52' },
    { id: 'rose', name: 'گلبهی', c: '#C98A86' },
    { id: 'night', name: 'شب', c: '#1E1712' }
  ];
  function current() { return root.getAttribute('data-theme') || 'cream'; }
  function applyTheme(id) {
    if (id === 'cream') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', id);
    try { localStorage.setItem('smr-theme', id); } catch (e) { /* ignore */ }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', id === 'night' ? '#1A1410' : getComputedStyle(root).getPropertyValue('--cream').trim() || '#F7F0E6');
  }
  function themePicker() {
    var btn = document.getElementById('smrThemeBtn');
    if (!btn) return;
    var pop = document.createElement('div');
    pop.className = 'smr-theme-pop'; pop.id = 'smrThemePop'; pop.hidden = true;
    pop.setAttribute('role', 'menu'); pop.setAttribute('aria-label', 'تم رنگی');
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.dataset.theme = t.id;
      b.innerHTML = '<i style="background:' + t.c + '"></i><span>' + t.name + '</span>';
      b.addEventListener('click', function () {
        applyTheme(t.id); sync(); close(); btn.focus();
        if (window.smrToast) window.smrToast(T('تم «' + t.name + '» فعال شد.'));
      });
      pop.appendChild(b);
    });
    document.body.appendChild(pop);
    btn.setAttribute('aria-controls', pop.id);
    function sync() { pop.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.theme === current())); }); }
    function place() {
      var r = btn.getBoundingClientRect(), w = pop.offsetWidth || 190;
      pop.style.top = (r.bottom + 10) + 'px';
      pop.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
    }
    function open() { sync(); pop.hidden = false; place(); btn.setAttribute('aria-expanded', 'true'); var c = pop.querySelector('[aria-checked="true"]'); (c || pop.firstChild).focus(); }
    function close() { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); pop.hidden ? open() : close(); });
    document.addEventListener('click', function (e) { if (!pop.hidden && !pop.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) {
      if (pop.hidden) return;
      if (e.key === 'Escape') { close(); btn.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var items = [].slice.call(pop.querySelectorAll('button')), i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      }
    });
    addEventListener('resize', function () { if (!pop.hidden) place(); });
    addEventListener('scroll', function () { if (!pop.hidden) place(); }, { passive: true });
  }

  /* ---------- Tilt ---------- */
  function tilt(el, max) {
    if (el.dataset.fxTilt) return;
    el.dataset.fxTilt = '1';
    el.classList.add('fx-tilt');
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var g = document.createElement('span'); g.className = 'fx-glare'; g.setAttribute('aria-hidden', 'true'); el.appendChild(g);
    var raf = 0;
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        el.classList.add('is-tilting');
        el.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * max).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * max).toFixed(2) + 'deg) translateZ(6px)';
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
    });
    el.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); el.classList.remove('is-tilting'); el.style.transform = ''; });
  }
  function tilts(scope) {
    if (reduce || !fine) return;
    (scope || document).querySelectorAll('.product-grid .product-card, .cat-card, .hero__media').forEach(function (el) {
      tilt(el, el.classList.contains('hero__media') ? 7 : 10);
    });
  }

  /* ---------- 3D ring ---------- */
  function ring() {
    var sec = document.querySelector('[data-ring3d]');
    if (!sec) return;
    var src = [].slice.call(document.querySelectorAll('.product-grid .product-card')).slice(0, 8);
    var ringEl = sec.querySelector('.ring3d__ring'), stage = sec.querySelector('.ring3d__stage');
    if (src.length < 3) { sec.hidden = true; return; }
    var n = src.length, step = 360 / n, items = [];
    src.forEach(function (card, i) {
      var c = card.cloneNode(true);
      c.classList.remove('reveal', 'is-visible', 'fx-tilt', 'is-tilting'); c.removeAttribute('data-fx-tilt'); c.style.transform = '';
      c.querySelectorAll('.fx-glare,[data-add-to-cart]').forEach(function (x) { x.remove(); });
      c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
      c.removeAttribute('data-product-card');
      var w = document.createElement('div'); w.className = 'ring3d__item'; w.appendChild(c);
      ringEl.appendChild(w); items.push(w);
    });
    var angle = 0, vel = 0, drag = null, moved = 0, last = performance.now(), visible = true;
    function radius() { var cw = Math.min(220, Math.max(150, stage.clientWidth * 0.42)); sec.style.setProperty('--card-w', cw + 'px'); return Math.max(cw * 1.05, (cw + 26) / (2 * Math.tan(Math.PI / n))); }
    var R = radius();
    addEventListener('resize', function () { R = radius(); render(); });
    function render() {
      items.forEach(function (w, i) {
        var a = i * step + angle, rad = a * Math.PI / 180, front = Math.cos(rad);
        w.style.transform = 'rotateY(' + a + 'deg) translateZ(' + R + 'px)';
        w.style.opacity = (0.35 + 0.65 * Math.max(0, (front + 1) / 2)).toFixed(3);
        w.style.zIndex = Math.round(front * 100) + 100;
        w.style.pointerEvents = front > 0.6 ? 'auto' : 'none';
        w.setAttribute('aria-hidden', String(front <= 0.6));
        w.querySelectorAll('a,button').forEach(function (a) { a.tabIndex = front > 0.6 ? 0 : -1; });
      });
      ringEl.style.transform = 'translateZ(' + (-R) + 'px)';
    }
    function tick(now) {
      var dt = Math.min(50, now - last); last = now;
      if (!drag && visible) {
        if (Math.abs(vel) > 0.002) { angle += vel * dt; vel *= Math.pow(0.94, dt / 16); }
        else if (!reduce && !sec.matches(':hover') && !sec.contains(document.activeElement)) angle -= 0.006 * dt;
        render();
      }
      requestAnimationFrame(tick);
    }
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, a: angle, t: performance.now() }; moved = 0; vel = 0; });
    addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx));
      var na = drag.a + dx * 0.35, now = performance.now();
      vel = (na - angle) / Math.max(1, now - drag.t); drag.t = now; angle = na; render();
    });
    addEventListener('pointerup', function () { drag = null; });
    addEventListener('pointercancel', function () { drag = null; });
    stage.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
    function snap(dir) { vel = 0; var target = Math.round(angle / step) * step + dir * step; var from = angle, t0 = performance.now();
      (function an(now) { var k = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - k, 3); angle = from + (target - from) * e; render(); if (k < 1) requestAnimationFrame(an); })(t0); }
    sec.querySelector('[data-ring-next]').addEventListener('click', function () { snap(-1); });
    sec.querySelector('[data-ring-prev]').addEventListener('click', function () { snap(1); });
    stage.tabIndex = 0;
    stage.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') snap(-1); if (e.key === 'ArrowRight') snap(1); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(sec);
    render(); requestAnimationFrame(tick);
    sec.dataset.ready = '1';
  }

  function start() {
    themePicker();
    ring();
    tilts();
    // Product list re-renders cards after filtering → tilt new ones.
    new MutationObserver(function (m) { m.forEach(function (x) { x.addedNodes.forEach(function (n) { if (n.nodeType === 1) tilts(n.parentNode || n); }); }); })
      .observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
