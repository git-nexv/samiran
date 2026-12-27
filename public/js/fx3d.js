/**
 * 3D effects + colour-theme picker (classic deferred script, shared by the Node site and the WordPress theme).
 * - Pointer tilt with glare on product / category cards
 * - A swipeable 3D gallery of the home page's featured products ([data-ring3d])
 * - Light/dark toggle (#smrMode) — saved in localStorage "smr-theme", applied early by boot.js
 * Everything respects prefers-reduced-motion and only uses pointer tilt on devices with a fine pointer.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Light / dark toggle (#smrMode in the footer) ---------- */
  function isDark() { return root.getAttribute('data-theme') === 'night'; }
  function applyMode(dark) {
    if (dark) root.setAttribute('data-theme', 'night'); else root.removeAttribute('data-theme');
    try { localStorage.setItem('smr-theme', dark ? 'night' : 'cream'); } catch (e) { /* ignore */ }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0B2124' : '#FFFFFF');
  }
  function themePicker() {
    var box = document.getElementById('smrMode');
    if (!box) return;
    var btns = box.querySelectorAll('button[data-mode]');
    function sync() { btns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.mode === 'dark') === isDark())); }); }
    btns.forEach(function (b) { b.addEventListener('click', function () { applyMode(b.dataset.mode === 'dark'); sync(); }); });
    sync();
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
    (scope || document).querySelectorAll('.product-grid .product-card, .cat-card').forEach(function (el) {
      tilt(el, 4);
    });
  }

  // Each gallery owns its timer. Vertical gestures always belong to the page.
  function controls(box, surface, nav, count, draw, autoplay) {
    let index = 0, timer, start, swiped = false, visible = false;
    let playing = autoplay && !reduce;
    const button = (label, action) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', label);
      el.addEventListener('click', action);
      nav.append(el);
      return el;
    };
    const left = button('مدل سمت چپ', () => move(1));
    left.className = 'turn-left';
    const right = button('مدل سمت راست', () => move(-1));
    right.className = 'turn-right';
    function refresh() {
      clearTimeout(timer);
      if (playing && visible && !document.hidden && !start) {
        timer = setTimeout(() => move(1, true), 5500);
      }
    }
    function move(delta, automatic) {
      if (!automatic) playing = false;
      index = (index + delta + count) % count;
      draw(index, delta);
      refresh();
    }
    box.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      move(e.key === 'ArrowLeft' ? 1 : -1);
    });
    surface.addEventListener('focusin', e => { if (!nav.contains(e.target)) { playing = false; refresh(); } });
    surface.addEventListener('dragstart', e => e.preventDefault());
    surface.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || nav.contains(e.target)) return;
      swiped = false;
      start = { x:e.clientX, y:e.clientY, id:e.pointerId };
      clearTimeout(timer);
    });
    window.addEventListener('pointerup', e => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      start = null;
      swiped = Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.5;
      if (swiped) move(dx > 0 ? 1 : -1);
      else refresh();
    });
    window.addEventListener('pointercancel', () => { start = null; refresh(); });
    surface.addEventListener('click', e => {
      if (swiped && e.detail && !nav.contains(e.target)) { e.preventDefault(); swiped = false; }
    }, true);
    document.addEventListener('visibilitychange', refresh);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.35;
        refresh();
      }, { threshold: [0, 0.35] }).observe(surface);
    } else visible = true;
    draw(0, 0);
    refresh();
  }

  function showroom(cards) {
    const hero = document.querySelector('.hero-showroom');
    const link = hero?.querySelector('.hero__card a');
    if (!link) return;
    const img = hero.querySelector('img');
    const slides = [{ img, url:link.href, name:img.alt }];
    for (const card of cards) {
      const source = card.querySelector('.product-card__media img');
      const target = card.querySelector('.product-card__title a');
      if (!source || !target || target.href === link.href) continue;
      const photo = source.cloneNode(false);
      photo.setAttribute('aria-hidden', 'true');
      hero.insertBefore(photo, link.parentNode);
      slides.push({img:photo, url:target.href, name:target.textContent.trim()});
      if (slides.length === 4) break;
    }
    if (slides.length < 2) return;
    const nav = document.createElement('div');
    nav.className = 'showroom-nav';
    hero.append(nav);
    const label = document.createElement('span');
    link.replaceChildren(label, link.querySelector('svg') || '');
    controls(hero, hero, nav, slides.length, index => {
      slides.forEach((s,i) => {
        s.img.classList.toggle('is-current', i === index);
        s.img.setAttribute('aria-hidden', String(i !== index));
      });
      link.href = slides[index].url;
      label.textContent = slides[index].name;
    }, true);
    hero.classList.add('is-rotating');
  }

  function ring() {
    const sec = document.querySelector('[data-ring3d]');
    if (!sec) return;
    const stage = sec.querySelector('.ring3d__stage');
    const track = sec.querySelector('.ring3d__ring');
    const cards = [...sec.querySelector('template[data-ring-src]').content.querySelectorAll('.product-card')];
    showroom(cards);
    if (cards.length < 3) { sec.hidden = true; return; }
    const mobile = matchMedia('(max-width: 760px)');
    const step = 360 / cards.length;
    let rotation = 0;
    cards.forEach((card, i) => {
      card.style.setProperty('--slot', (-i * step) + 'deg');
      card.classList.remove('reveal', 'is-visible');
      card.removeAttribute('data-product-card');
      card.querySelectorAll('[data-add-to-cart],.product-card__alt').forEach(el => el.remove());
      track.append(card);
    });
    controls(sec, stage, sec.querySelector('.ring3d__nav'), cards.length, (current, delta) => {
      rotation += delta * step;
      track.style.setProperty('--rotation', rotation + 'deg');
      cards.forEach((card, i) => {
        const offset = (i - current + cards.length) % cards.length;
        const pos = offset === 0 ? 'center' : offset === 1 ? 'left' : offset === cards.length - 1 ? 'right' : 'back';
        card.dataset.position = pos;
        card.inert = offset !== 0;
        card.setAttribute('aria-hidden', String(offset !== 0));
      });
    }, mobile.matches);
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
