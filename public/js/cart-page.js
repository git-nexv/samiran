/** /cart — renders the cart from localStorage. */
import * as cart from './lib/cart.js';
import { escapeHtml, formatPrice, faNum, categoryName } from './lib/catalog.js';
import { renderSummary } from './lib/summary.js';

const list = document.getElementById('cart-list');
const empty = document.getElementById('cart-empty');
const checkoutBtn = document.querySelector('[data-checkout-btn]');

const icons = {
  minus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  plus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',
};

function render() {
  const items = cart.getItems();
  empty.hidden = items.length > 0;
  list.hidden = !items.length;
  const hasUnavailable = items.some(i => !i.product.inStock);
  list.innerHTML = items.map(({ product: p, color, qty, variant }) => `
    <li class="cart-item${p.inStock ? '' : ' is-unavailable'}" data-variant="${escapeHtml(variant || '')}" data-slug="${escapeHtml(p.slug)}" data-color="${escapeHtml(color ?? '')}">
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" width="96" height="72" loading="lazy">
      <div>
        <a class="cart-item__title" href="/products/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a>
        <p class="cart-item__meta">${escapeHtml(categoryName(p.category))}${color ? ` · رنگ: ${escapeHtml(color)}` : ''}${p.inStock ? '' : ' · <strong>ناموجود</strong>'}</p>
        <div class="cart-item__row">
          <div class="qty qty--sm" role="group" aria-label="تعداد ${escapeHtml(p.name)}">
            <button type="button" class="qty__btn" data-act="inc" aria-label="افزایش تعداد"${qty >= 10 ? ' disabled' : ''}>${icons.plus}</button>
            <span class="qty__input" aria-live="polite">${faNum(qty)}</span>
            <button type="button" class="qty__btn" data-act="dec" aria-label="کاهش تعداد"${qty <= 1 ? ' disabled' : ''}>${icons.minus}</button>
          </div>
          <strong>${escapeHtml(formatPrice(p.price * qty))}</strong>
          <button type="button" class="cart-item__remove" data-act="remove" aria-label="حذف ${escapeHtml(p.name)} از سبد">${icons.trash}<span>حذف</span></button>
        </div>
      </div>
    </li>`).join('');
  renderSummary(items, hasUnavailable ? 'یک یا چند کالا ناموجود است؛ برای ادامه آن را از سبد حذف کنید.' : '');
  if (checkoutBtn) {
    const disabled = !items.length || hasUnavailable;
    checkoutBtn.setAttribute('aria-disabled', String(disabled));
    if (disabled) checkoutBtn.setAttribute('tabindex', '-1'); else checkoutBtn.removeAttribute('tabindex');
  }
}

list.addEventListener('click', e => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const li = btn.closest('.cart-item');
  const { slug } = li.dataset;
  const variant = li.dataset.variant || null;
  const color = li.dataset.color || null;
  const item = cart.getItems().find(i => i.slug === slug && (i.variant ?? null) === variant && (i.color ?? null) === color);
  if (!item) return;
  const act = btn.dataset.act;
  if (act === 'remove') cart.remove(slug, item.color, variant);
  else cart.setQty(slug, item.color, item.qty + (act === 'inc' ? 1 : -1), variant);
  // keep keyboard focus on the same control after re-render
  requestAnimationFrame(() => {
    const sel = `.cart-item[data-variant="${CSS.escape(variant || '')}"][data-slug="${CSS.escape(slug)}"][data-color="${CSS.escape(color ?? '')}"] [data-act="${act}"]`;
    const again = list.querySelector(sel);
    if (again && !again.disabled) again.focus();
    else list.querySelector('[data-act]')?.focus() ?? document.querySelector('#cart-empty a')?.focus();
  });
});

document.addEventListener('cart:change', render);
render();
