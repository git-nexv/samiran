/** Product page: gallery, colour swatches, quantity stepper, add to cart, try-on link. */
import * as cart from './lib/cart.js';
import { findProduct, formatPrice } from './lib/catalog.js';
import { toast } from './lib/ui.js';

/* ---------- Gallery ---------- */
const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const imgs = [...gallery.querySelectorAll('.gallery__img')];
  const thumbs = [...gallery.querySelectorAll('[data-gallery-thumb]')];
  let current = 0;

  const show = i => {
    current = (i + imgs.length) % imgs.length;
    imgs.forEach((img, k) => {
      img.hidden = k !== current;
      img.classList.toggle('is-active', k === current);
      if (k === current) img.loading = 'eager';
    });
    thumbs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === current)));
  };

  thumbs.forEach(t => t.addEventListener('click', () => show(Number(t.dataset.galleryThumb))));

  // Keyboard: arrows (RTL — the right arrow goes to the previous image).
  const stage = gallery.querySelector('.gallery__stage');
  if (imgs.length > 1 && stage) {
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'گالری تصاویر');
    stage.setAttribute('aria-label', 'تصاویر محصول — با کلیدهای جهت‌دار جابه‌جا شوید');
    stage.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(current + 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(current - 1); }
    });
    // Swipe on touch screens.
    let start = null;
    stage.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    stage.addEventListener('touchcancel', () => { start = null; });
    stage.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) show(current + (dx > 0 ? 1 : -1));
    }, { passive: true });
  }
}

/* ---------- Buy form ---------- */
const form = document.querySelector('[data-buy-form]');
if (form) {
  const product = findProduct(form.dataset.slug);
  const label = form.querySelector('[data-color-label]');
  const qtyInput = form.querySelector('.qty__input');
  const tryLink = form.querySelector('[data-try-link]');

  const selectedSize = () => product?.variants?.find(v => v.id === form.elements.variant?.value);
  const price = document.querySelector('.price--lg .price__now');
  if (price && product?.variants?.length) {
    price.setAttribute('aria-live', 'polite');
    const syncPrice = () => { price.textContent = formatPrice(selectedSize()?.price); };
    form.addEventListener('change', syncPrice);
    syncPrice();
  }
  const selectedColor = () => form.querySelector('input[name=color]:checked')?.value || null;
  const syncTryLink = () => {
    if (!tryLink) return;
    const url = new URL(tryLink.href, location.origin);
    const c = selectedColor();
    if (c) url.searchParams.set('color', c);
    tryLink.href = url.pathname + url.search + url.hash;
  };

  form.addEventListener('change', e => {
    if (e.target.name === 'color') {
      if (label) label.textContent = e.target.value;
      syncTryLink();
    }
  });

  const clamp = v => Math.min(10, Math.max(1, Number.parseInt(v, 10) || 1));
  form.querySelector('[data-qty-inc]')?.addEventListener('click', () => { qtyInput.value = clamp(+qtyInput.value + 1); });
  form.querySelector('[data-qty-dec]')?.addEventListener('click', () => { qtyInput.value = clamp(+qtyInput.value - 1); });
  qtyInput?.addEventListener('change', () => { qtyInput.value = clamp(qtyInput.value); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!product) return;
    if (!product.inStock) {
      toast('این محصول فعلاً ناموجود است.', { type: 'error' });
      return;
    }
    const qty = clamp(qtyInput?.value);
    if (!cart.add(product.slug, selectedColor(), qty, selectedSize()?.id)) return;
    const size = selectedSize()?.label;
    toast(`«${product.name}»${size ? ` · ${size}` : ''}${selectedColor() ? ` (${selectedColor()})` : ''} به سبد اضافه شد.`, { link: { href: '/cart', text: 'مشاهده سبد' } });
  });
  syncTryLink();
}
