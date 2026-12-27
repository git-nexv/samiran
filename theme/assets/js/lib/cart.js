/**
 * Shopping cart stored in localStorage as [{slug, color, qty, variant}].
 * Prices are never stored: they are always read from the catalog (and recalculated on the server).
 */
import { getData, findProduct } from './catalog.js';

const KEY = 'samiran-cart-v1';
const MAX_QTY = 10;

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(i => i && typeof i.slug === 'string') : [];
  } catch {
    return [];
  }
}

function write(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch { /* private mode / storage full: cart lives for this page only */ }
  document.dispatchEvent(new CustomEvent('cart:change', { detail: { items } }));
}

const clampQty = q => Math.min(MAX_QTY, Math.max(1, Number.parseInt(q, 10) || 1));

/** Items with their catalog product attached; unknown products are dropped. */
export function getItems() {
  return read()
    .map(i => {
      const p = findProduct(i.slug);
      if (!p?.variants?.length) return { ...i, qty: clampQty(i.qty), product: p };
      const v = p.variants.find(v => v.id === i.variant);
      if (!v) return { product: null };
      return { ...i, qty: clampQty(i.qty), product: { ...p, price: v.price, name: p.name + ' — ' + v.label } };
    })
    .filter(i => i.product);
}

export function count() {
  return getItems().reduce((s, i) => s + i.qty, 0);
}

export function add(slug, color = null, qty = 1, variant = null) {
  const product = findProduct(slug);
  if (!product || (product.variants?.length && !product.variants.some(v => v.id === variant))) return false;
  const colorName = product.colors.find(c => c.name === color)?.name || product.colors[0]?.name || null;
  const items = read();
  const existing = items.find(i => i.slug === slug && (i.variant ?? null) === variant && i.color === colorName);
  if (existing) existing.qty = clampQty((Number(existing.qty) || 0) + qty);
  else items.push({ slug, variant, color: colorName, qty: clampQty(qty) });
  write(items);
  return true;
}

export function setQty(slug, color, qty, variant = null) {
  const items = read();
  const it = items.find(i => i.slug === slug && (i.variant ?? null) === variant && i.color === color);
  if (it) it.qty = clampQty(qty);
  write(items);
}

export function remove(slug, color, variant = null) {
  write(read().filter(i => !(i.slug === slug && (i.variant ?? null) === variant && i.color === color)));
}

export function clear() {
  write([]);
}

/** Totals with the same rules the server uses. */
export function totals(items = getItems()) {
  const { store } = getData();
  if (items.some(i => !i.product.price)) return { subtotal: null, shipping: null, total: null, remainingForFree: null };
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const shipping = !items.length || subtotal >= store.freeShippingThreshold ? 0 : store.shippingCost;
  return { subtotal, shipping, total: subtotal + shipping, remainingForFree: Math.max(0, store.freeShippingThreshold - subtotal) };
}

// Keep several open tabs in sync.
window.addEventListener('storage', e => {
  if (e.key === KEY) document.dispatchEvent(new CustomEvent('cart:change', { detail: { items: read() } }));
});
