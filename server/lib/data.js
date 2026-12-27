/**
 * Loads data/products.json and data/store.json.
 * Files are re-read automatically when they change on disk (checked by mtime),
 * so you can edit products without restarting the server.
 */
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const cache = new Map();

function readJson(name) {
  const file = path.join(config.dataDir, name);
  const { mtimeMs } = fs.statSync(file);
  const hit = cache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.value;
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'));
    cache.set(file, { mtimeMs, value });
    return value;
  } catch (err) {
    // Keep serving the last good version if a manual edit broke the JSON.
    console.error(`[data] Could not parse ${name}: ${err.message}`);
    if (hit) return hit.value;
    throw err;
  }
}

export function getStore() {
  const store = readJson('store.json');
  const point = readJson('location.json');
  return { ...store, address: { ...store.address, ...point },
    mapUrl: `https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}` };

}

export function getCatalog() {
  const raw = readJson('products.json');
  const categories = Array.isArray(raw.categories) ? raw.categories : [];
  const products = (Array.isArray(raw.products) ? raw.products : []).map(normalizeProduct);
  return { categories, products };
}

/** Fill safe defaults so a product with missing optional fields never breaks a page. */
function normalizeProduct(p) {
  return {
    id: String(p.id ?? p.slug),
    slug: String(p.slug),
    name: p.name || 'محصول',
    category: p.category || '',
    variants: p.variants || [],
    whiteBg: !!p.whiteBg,
    price: p.variants?.length ? p.variants[0].price : Number(p.price) || null,
    oldPrice: Number(p.oldPrice) > Number(p.price) ? Number(p.oldPrice) : null,
    shortDescription: p.shortDescription || '',
    description: p.description || p.shortDescription || '',
    images: Array.isArray(p.images) && p.images.length ? p.images : ['/images/hero.svg'],
    colors: Array.isArray(p.colors) ? p.colors.filter(c => c && c.name) : [],
    features: Array.isArray(p.features) ? p.features : [],
    dimensions: p.dimensions || null,
    material: p.material || '',
    warranty: p.warranty || '',
    featured: Boolean(p.featured),
    inStock: p.inStock !== false,
  };
}

export function getCategory(slug) {
  return getCatalog().categories.find(c => c.slug === slug) || null;
}

export function getProduct(slug) {
  return getCatalog().products.find(p => p.slug === slug) || null;
}

export function getProductsByCategory(slug) {
  return getCatalog().products.filter(p => p.category === slug);
}

/** Lightweight public catalog (used by the browser for cart, filters and the assistant). */
export function getPublicCatalog() {
  const { categories, products } = getCatalog();
  return {
    categories: categories.map(({ slug, name }) => ({ slug, name })),
    products: products.map(p => ({
      id: p.id, slug: p.slug, name: p.name, category: p.category, price: p.price,
      variants: p.variants, oldPrice: p.oldPrice, image: p.images[0], whiteBg: Boolean(p.whiteBg), colors: p.colors, inStock: p.inStock,
      featured: p.featured, shortDescription: p.shortDescription, material: p.material,
    })),
  };
}
