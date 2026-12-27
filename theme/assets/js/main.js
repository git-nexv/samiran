/**
 * Site-wide behaviour: Dynamic-Island header, address dialog, cart badge,
 * "add to cart" buttons, reveal-on-scroll and dock tap feedback.
 */
import * as cart from './lib/cart.js';
import { findProduct, faNum } from './lib/catalog.js';
import { toast } from './lib/ui.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Dynamic Island ---------- */
function initIsland() {
  const island = document.getElementById('island');
  const toggle = island?.querySelector('.island__toggle');
  if (!island || !toggle) return;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let hoverTimer = null;

  const setExpanded = open => {
    island.dataset.expanded = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
  };
  const isOpen = () => island.dataset.expanded === 'true';

  toggle.addEventListener('click', () => setExpanded(!isOpen()));

  // Desktop: expand on hover (with a small delay so passing the cursor over it doesn't trigger it).
  island.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse' || !finePointer.matches) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => setExpanded(true), 180);
  });
  island.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (!island.contains(document.activeElement) || document.activeElement === toggle) setExpanded(false);
    }, 280);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) {
      setExpanded(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (isOpen() && !island.contains(e.target)) setExpanded(false);
  });
  island.addEventListener('focusout', e => {
    if (isOpen() && e.relatedTarget && !island.contains(e.relatedTarget)) setExpanded(false);
  });

  // Shrink while scrolling down, grow back near the top.
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    island.classList.toggle('is-compact', y > 40);
    if (Math.abs(y - lastY) > 6 && isOpen() && y > 120) setExpanded(false);
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();
}

/* ---------- Address dialog ---------- */
function initAddressDialog() {
  const dialog = document.getElementById('address-dialog');
  if (!dialog) return;
  document.addEventListener('click', e => {
    const opener = e.target.closest('[data-open-address]');
    if (opener) {
      e.preventDefault();
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      return;
    }
    if (e.target.closest('[data-close-dialog]') || e.target === dialog) {
      // a click on the backdrop targets the <dialog> element itself
      dialog.close?.() ?? dialog.removeAttribute('open');
    }
  });

  document.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.dataset.copy;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // Fallback for older browsers / insecure contexts.
      const ta = Object.assign(document.createElement('textarea'), { value: text });
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      (btn.closest('dialog') || document.body).append(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    toast(ok ? 'آدرس کپی شد.' : 'کپی انجام نشد؛ لطفاً آدرس را دستی انتخاب کنید.', { type: ok ? 'info' : 'error' });
  });
}

/* ---------- Cart badge ---------- */
function updateBadge(bump = false) {
  const n = cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = faNum(n);
    el.hidden = n === 0;
    if (bump && n > 0 && !reduceMotion) {
      el.classList.remove('is-bump');
      void el.offsetWidth; // restart animation
      el.classList.add('is-bump');
    }
  });
  document.querySelectorAll('.island__icon-btn[href$="/cart"], .dock-item[data-key="cart"]').forEach(l => l.setAttribute('aria-label', n ? `سبد خرید (${faNum(n)} کالا)` : 'سبد خرید'));
}

function initCart() {
  updateBadge();
  document.addEventListener('cart:change', () => updateBadge(true));

  // Quick-add buttons on product cards.
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-add-to-cart]');
    if (!btn) return;
    e.preventDefault();
    const product = findProduct(btn.dataset.addToCart);
    if (!product) return;
    if (!product.inStock) {
      toast(`«${product.name}» فعلاً ناموجود است.`, { type: 'error' });
      return;
    }
    if (product.variants?.length > 1) {
      location.assign('/products/' + encodeURIComponent(product.slug) + '#sizes');
      return;
    }
    cart.add(product.slug, null, 1, product.variants?.[0]?.id);
    toast(`«${product.name}» به سبد اضافه شد.`, { link: { href: '/cart', text: 'مشاهده سبد' } });
  });
}

/* ---------- Reveal on scroll ---------- */
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  // Small stagger for siblings in the same grid.
  els.forEach(el => {
    const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    const i = siblings.indexOf(el);
    if (i > 0) el.style.setProperty('--d', `${Math.min(i, 6) * 70}ms`);
    io.observe(el);
  });
}

/* ---------- Dynamic dock: liquid lens you can press and drag (ported from site-apple) ---------- */
function initDock() {
  const dock = document.getElementById('nexvDock');
  if (!dock) return;
  const pill = document.getElementById('dockPill');
  const thumb = document.getElementById('dockThumb');
  const items = [...pill.querySelectorAll('.dock-item')];
  const mini = document.getElementById('dockMini');
  const form = document.getElementById('dockSearch');
  const sBtn = document.getElementById('dockSearchBtn');
  const sClose = document.getElementById('dockSearchClose');
  const sInput = document.getElementById('dockSearchInput');
  if (/Android/i.test(navigator.userAgent)) dock.classList.add('dock-lite');

  let activeIdx = items.findIndex(el => el.hasAttribute('aria-current'));
  let slotCache = null, originCache = null;
  const slot = i => slotCache ? slotCache[i] : { x: items[i].offsetLeft, w: items[i].offsetWidth, c: items[i].offsetLeft + items[i].offsetWidth / 2 };
  const cacheGeometry = () => {
    slotCache = null;
    slotCache = items.map((_, i) => slot(i));
    originCache = items[0].getBoundingClientRect().left - items[0].offsetLeft;
  };
  const toLocal = x => x - (originCache ?? (items[0].getBoundingClientRect().left - items[0].offsetLeft));
  const putThumb = (x, w) => {
    thumb.style.setProperty('--x', x.toFixed(2) + 'px');
    if (w != null) thumb.style.setProperty('--w', w.toFixed(2) + 'px');
  };
  const setActive = i => {
    activeIdx = i;
    items.forEach((el, k) => el.classList.toggle('active', k === i));
    if (i < 0) { thumb.classList.remove('on'); return; }
    const s = slot(i);
    putThumb(s.x, s.w);
    thumb.classList.add('on');
  };
  const nearestIndex = x => {
    let best = 0, dist = Infinity;
    items.forEach((_, i) => { const d = Math.abs(slot(i).c - x); if (d < dist) { dist = d; best = i; } });
    return best;
  };
  const go = i => {
    const a = items[i];
    if (!a) return;
    if (a.hasAttribute('aria-current') && a.dataset.key === 'home') window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    else if (!a.hasAttribute('aria-current')) location.href = a.href;
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  let pressing = false, dragging = false, pointerId = null;
  let startX = 0, targetX = 0, curX = 0, lastX = 0, lensW = 0, raf = 0, lastUnder = -1;
  const frame = () => {
    curX += (targetX - curX) * 0.32;
    const v = curX - lastX; lastX = curX;
    const stretch = Math.min(0.24, Math.abs(v) * 0.018);
    thumb.style.setProperty('--sx', (1 + stretch).toFixed(3));
    thumb.style.setProperty('--sy', (1 - stretch * 0.55).toFixed(3));
    putThumb(curX);
    const under = nearestIndex(curX + lensW / 2);
    if (under !== lastUnder) { lastUnder = under; items.forEach((el, k) => el.classList.toggle('under', k === under)); }
    if (pressing) raf = requestAnimationFrame(frame);
  };

  pill.addEventListener('pointerdown', e => {
    if (dock.classList.contains('searching')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const btn = e.target.closest('.dock-item');
    if (!btn) return;
    pressing = true; dragging = false; pointerId = e.pointerId; lastUnder = -1;
    try { pill.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    cacheGeometry();
    const i = items.indexOf(btn);
    const s = slot(i);
    lensW = s.w * 1.32;
    const lensX = s.c - lensW / 2;
    startX = e.clientX;
    thumb.classList.remove('release', 'dragging');
    if (activeIdx < 0) putThumb(s.x, s.w);
    requestAnimationFrame(() => { thumb.classList.add('on', 'lifted'); putThumb(lensX, lensW); });
    curX = lastX = targetX = lensX;
    items.forEach((el, k) => el.classList.toggle('under', k === i));
  });
  pill.addEventListener('pointermove', e => {
    if (!pressing || e.pointerId !== pointerId) return;
    if (!dragging && Math.abs(e.clientX - startX) > 6) {
      dragging = true;
      try { curX = lastX = new DOMMatrixReadOnly(getComputedStyle(thumb).transform).m41; } catch { /* ignore */ }
      thumb.classList.add('dragging');
      cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    }
    if (dragging) {
      const lo = Math.min(slot(0).c, slot(items.length - 1).c), hi = Math.max(slot(0).c, slot(items.length - 1).c);
      targetX = Math.max(lo, Math.min(hi, toLocal(e.clientX))) - lensW / 2;
      e.preventDefault();
    }
  });
  const endPress = (e, cancelled) => {
    if (!pressing || (e && e.pointerId !== pointerId)) return;
    pressing = false;
    cancelAnimationFrame(raf);
    const i = dragging ? nearestIndex(curX + lensW / 2)
      : items.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest('.dock-item') || null);
    items.forEach(el => el.classList.remove('under'));
    thumb.classList.remove('lifted', 'dragging');
    thumb.style.setProperty('--sx', 1); thumb.style.setProperty('--sy', 1);
    slotCache = null; originCache = null;
    const wasDrag = dragging; dragging = false;
    if (cancelled || i < 0) { setActive(activeIdx); return; }
    setActive(i);
    thumb.classList.remove('release'); void thumb.offsetWidth; thumb.classList.add('release');
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch { /* ignore */ } }
    setTimeout(() => go(i), wasDrag ? 160 : 110);
  };
  pill.addEventListener('pointerup', e => endPress(e, false));
  pill.addEventListener('pointercancel', e => endPress(e, true));
  pill.addEventListener('lostpointercapture', e => { if (pressing) endPress(e, false); });
  pill.addEventListener('contextmenu', e => e.preventDefault());
  // Pointer handling navigates itself; plain clicks only for keyboard (detail === 0).
  items.forEach((el, i) => el.addEventListener('click', e => {
    e.preventDefault();
    if (e.detail === 0) { setActive(i); go(i); }
  }));
  window.addEventListener('resize', () => setActive(activeIdx));
  // Fonts change item widths; place the lens once they are ready.
  requestAnimationFrame(() => setActive(activeIdx));
  document.fonts?.ready.then(() => setActive(activeIdx));

  /* search */
  const openSearch = () => {
    const ic = (items[activeIdx] || items[0]).querySelector('svg');
    mini.innerHTML = ic.outerHTML;
    dock.classList.add('searching');
    sInput.tabIndex = 0; sClose.tabIndex = 0;
    sInput.focus({ preventScroll: true });
  };
  const closeSearch = clear => {
    dock.classList.remove('searching');
    sInput.blur();
    sInput.tabIndex = -1; sClose.tabIndex = -1;
    if (clear) sInput.value = '';
  };
  sBtn.addEventListener('click', () => { if (!dock.classList.contains('searching')) openSearch(); });
  sClose.addEventListener('click', () => closeSearch(true));
  mini.addEventListener('click', () => closeSearch(false));
  form.addEventListener('submit', e => { if (!sInput.value.trim()) { e.preventDefault(); return; } sInput.blur(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dock.classList.contains('searching')) closeSearch(false); });

  /* lift the dock above the mobile keyboard while typing */
  if (window.visualViewport) {
    const vv = window.visualViewport;
    // Put the dock 8px above the keyboard: measure where its bottom would be without the lift.
    const onVV = () => {
      const typing = document.activeElement === sInput;
      const kbTop = vv.offsetTop + vv.height;
      const keyboard = window.innerHeight - kbTop > 120;
      if (!typing || !keyboard) { dock.style.setProperty('--kb', '0px'); return; }
      const restBottom = window.innerHeight - parseFloat(getComputedStyle(dock).bottom || '0');
      dock.style.setProperty('--kb', Math.min(0, kbTop - 8 - restBottom) + 'px');
    };
    vv.addEventListener('resize', onVV);
    vv.addEventListener('scroll', onVV);
    sInput.addEventListener('blur', () => setTimeout(onVV, 50));
    sInput.addEventListener('focus', () => setTimeout(onVV, 300));
  }

  /* pause the background blobs while scrolling (saves battery on phones) */
  let st = 0;
  window.addEventListener('scroll', () => {
    document.documentElement.classList.add('is-scrolling');
    clearTimeout(st);
    st = setTimeout(() => document.documentElement.classList.remove('is-scrolling'), 160);
  }, { passive: true });
  /* top bars get a deeper shadow once the page scrolls under them */
  const top = document.getElementById('nexvStickyTop');
  if (top) {
    const onTop = () => top.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onTop, { passive: true }); onTop();
  }
}

initIsland();
initAddressDialog();
initCart();
initReveal();
initDock();
