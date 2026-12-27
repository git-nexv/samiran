/** Catalog data embedded in every page (#catalog-data) + formatting helpers. */
let cache = null;

export function getData() {
  if (cache) return cache;
  try {
    cache = JSON.parse(document.getElementById('catalog-data')?.textContent || '{}');
  } catch {
    cache = {};
  }
  cache.categories ||= [];
  cache.products ||= [];
  cache.store ||= { currency: 'تومان', freeShippingThreshold: 0, shippingCost: 0 };
  return cache;
}

export const findProduct = slug => getData().products.find(p => p.slug === slug) || null;
export const categoryName = slug => getData().categories.find(c => c.slug === slug)?.name || '';

const nf = new Intl.NumberFormat('fa-IR');
export const faNum = n => nf.format(n);
export const formatPrice = n => !n ? 'استعلام قیمت' : `${nf.format(n)} ${getData().store.currency || 'تومان'}`;

/** Escape text for safe insertion into HTML strings. */
export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
