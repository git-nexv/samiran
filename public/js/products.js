/**
 * Live filtering on /products. Uses the exact same filter module as the server,
 * so the URL, the server-rendered result and the live result always agree.
 */
import { parseFilters, applyFilters } from '/js/shared/filter.js';
import { getData, faNum } from './lib/catalog.js';

const form = document.getElementById('filters');
const grid = document.getElementById('product-grid');
const countEl = document.getElementById('result-count');
const emptyEl = document.getElementById('empty-state');
const resetEl = document.getElementById('f-reset');

if (form && grid) {
  const { products, categories } = getData();
  const cards = new Map([...grid.querySelectorAll('[data-product-card]')].map(el => [el.dataset.slug, el]));

  const readForm = () => {
    const fd = new FormData(form);
    return parseFilters({
      q: fd.get('q') || '',
      category: fd.get('category') || '',
      price: fd.get('price') || '',
      sort: fd.get('sort') || '',
      stock: fd.get('stock') || '',
    });
  };

  const toQuery = f => {
    const p = new URLSearchParams();
    if (f.q.trim()) p.set('q', f.q.trim());
    if (f.category) p.set('category', f.category);
    if (f.price) p.set('price', f.price);
    if (f.sort !== 'featured') p.set('sort', f.sort);
    if (f.stock) p.set('stock', '1');
    return p.toString();
  };

  const render = () => {
    const f = readForm();
    const visible = applyFilters(products, f, categories);
    const visibleSlugs = new Set(visible.map(p => p.slug));

    // Re-order: matching cards first (in sorted order), the rest hidden at the end.
    const frag = document.createDocumentFragment();
    visible.forEach(p => cards.get(p.slug) && frag.append(cards.get(p.slug)));
    cards.forEach((el, slug) => { if (!visibleSlugs.has(slug)) frag.append(el); });
    grid.append(frag);
    cards.forEach((el, slug) => {
      el.hidden = !visibleSlugs.has(slug);
      if (!el.hidden) el.classList.add('is-visible'); // make sure re-shown cards are not stuck invisible
    });

    countEl.textContent = `${faNum(visible.length)} محصول`;
    emptyEl.hidden = visible.length > 0;
    const qs = toQuery(f);
    resetEl.hidden = !(f.q.trim() || f.category || f.price || f.stock);
    history.replaceState(null, '', qs ? `/products?${qs}` : '/products');
  };

  let t;
  form.addEventListener('input', e => {
    clearTimeout(t);
    t = setTimeout(render, e.target.type === 'search' ? 180 : 0);
  });
  form.addEventListener('change', render);
  form.addEventListener('submit', e => {
    e.preventDefault();
    render();
  });
  resetEl?.addEventListener('click', e => {
    e.preventDefault();
    form.reset();
    form.querySelectorAll('select').forEach(s => { s.selectedIndex = 0; });
    form.querySelector('#f-q').value = '';
    form.querySelector('[name=stock]').checked = false;
    render();
    form.querySelector('#f-q').focus();
  });
}
