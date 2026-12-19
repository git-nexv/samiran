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
  const cartLink = document.querySelector('.island__icon-btn[href="/cart"]');
  cartLink?.setAttribute('aria-label', n ? `سبد خرید (${faNum(n)} کالا)` : 'سبد خرید');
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
    cart.add(product.slug);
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

/* ---------- Dock tap feedback ---------- */
function initDock() {
  document.querySelectorAll('.dock__item').forEach(a => {
    a.addEventListener('pointerdown', () => a.classList.add('is-pressed'));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => a.addEventListener(t, () => a.classList.remove('is-pressed')));
  });
}

initIsland();
initAddressDialog();
initCart();
initReveal();
initDock();
