/**
 * Product search / filter / sort — shared logic.
 * This file has no Node-only imports: the server uses it to render /products?q=…&category=…
 * (works without JavaScript and for SEO), and the very same file is served to the browser at
 * /js/shared/filter.js for instant client-side filtering.
 */

export const SORTS = [
  { value: 'featured', label: 'پیشنهاد سامیران' },
  { value: 'price-asc', label: 'ارزان‌ترین' },
  { value: 'price-desc', label: 'گران‌ترین' },
  { value: 'newest', label: 'جدیدترین' },
  { value: 'name', label: 'نام (الفبا)' },
];

export const PRICE_RANGES = [
  { value: '', label: 'همه قیمت‌ها' },
  { value: '0-10000000', label: 'تا ۱۰ میلیون تومان' },
  { value: '10000000-30000000', label: '۱۰ تا ۳۰ میلیون' },
  { value: '30000000-60000000', label: '۳۰ تا ۶۰ میلیون' },
  { value: '60000000-', label: 'بیش از ۶۰ میلیون' },
];

/** Normalise Persian/Arabic text so «ي/ی»، «ك/ک»، digits and half-spaces don't break search. */
export function normalizeText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه')
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[‌‏‎]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseFilters(query = {}) {
  const pick = v => (Array.isArray(v) ? v[0] : v) || '';
  const sort = pick(query.sort);
  const price = pick(query.price);
  return {
    q: String(pick(query.q)).slice(0, 80),
    category: String(pick(query.category)).slice(0, 40),
    sort: SORTS.some(s => s.value === sort) ? sort : 'featured',
    price: PRICE_RANGES.some(r => r.value === price) ? price : '',
    stock: pick(query.stock) === '1',
  };
}

export function applyFilters(products, f, categories = []) {
  const catName = Object.fromEntries(categories.map(c => [c.slug, c.name]));
  const terms = normalizeText(f.q).split(' ').filter(Boolean);
  const [min, max] = f.price ? f.price.split('-').map(n => (n === '' ? null : Number(n))) : [null, null];

  const list = products
    .map((p, index) => ({ p, index }))
    .filter(({ p }) => {
      if (f.category && p.category !== f.category) return false;
      if (f.stock && !p.inStock) return false;
      if (min != null && p.price < min) return false;
      if (max != null && p.price > max) return false;
      if (terms.length) {
        const hay = normalizeText(`${p.name} ${p.shortDescription} ${catName[p.category] || ''} ${p.material}`);
        if (!terms.every(t => hay.includes(t))) return false;
      }
      return true;
    });

  const cmp = {
    featured: (a, b) => (b.p.featured - a.p.featured) || (b.p.inStock - a.p.inStock) || a.index - b.index,
    'price-asc': (a, b) => a.p.price - b.p.price,
    'price-desc': (a, b) => b.p.price - a.p.price,
    newest: (a, b) => b.index - a.index,
    name: (a, b) => a.p.name.localeCompare(b.p.name, 'fa'),
  }[f.sort];
  return list.sort(cmp).map(x => x.p);
}
