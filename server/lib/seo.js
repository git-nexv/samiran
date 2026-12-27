/**
 * SEO helpers: absolute URLs and Schema.org structured data (JSON-LD).
 */
import { config } from '../config.js';

export const absUrl = (p = '/') => (/^https?:\/\//.test(p) ? p : config.siteUrl + (p.startsWith('/') ? p : '/' + p));

/** FurnitureStore is a Schema.org LocalBusiness subtype — also counts as an Organization. */
export function organizationSchema(store) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    '@id': absUrl('/#organization'),
    name: store.fullName || store.name,
    alternateName: store.name,
    description: store.description,
    url: absUrl('/'),
    logo: absUrl('/images/logo.png'),
    image: absUrl('/images/og-image.jpg'),
    telephone: store.phoneIntl || store.phone,
    email: store.email,
    priceRange: '$$',
    currenciesAccepted: 'IRR',
    address: {
      '@type': 'PostalAddress',
      streetAddress: store.address.full,
      addressLocality: store.address.city,
      addressRegion: store.address.region,
      postalCode: store.address.postalCode,
      addressCountry: store.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: store.address.lat, longitude: store.address.lng },
    openingHours: store.openingHoursSchema,
    sameAs: Object.values(store.social || {}).filter(Boolean),
  };
}

export function websiteSchema(store) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absUrl('/#website'),
    name: store.fullName || store.name,
    url: absUrl('/'),
    inLanguage: 'fa-IR',
    publisher: { '@id': absUrl('/#organization') },
    potentialAction: {
      '@type': 'SearchAction',
      target: absUrl('/products?q={search_term_string}'),
      'query-input': 'required name=search_term_string',
    },
  };
}

/** items: [{ name, path }] — the last item is the current page. */
export function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absUrl(it.path),
    })),
  };
}

/** Prices in the data file are in Toman; Schema.org expects ISO currency → IRR (1 Toman = 10 Rial). */
export function productSchema(product, category, store) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': absUrl(`/products/${product.slug}#product`),
    name: product.name,
    description: product.description,
    sku: product.id,
    image: product.images.map(absUrl),
    category: category ? category.name : undefined,
    brand: { '@type': 'Brand', name: store.name },
    material: product.material || undefined,
    color: product.colors.map(c => c.name).join('، ') || undefined,
    ...(product.dimensions ? {
      width: { '@type': 'QuantitativeValue', value: product.dimensions.width, unitCode: 'CMT' },
      depth: { '@type': 'QuantitativeValue', value: product.dimensions.depth, unitCode: 'CMT' },
      height: { '@type': 'QuantitativeValue', value: product.dimensions.height, unitCode: 'CMT' },
    } : {}),
    offers: product.price > 0 ? {
      '@type': 'Offer',
      url: absUrl(`/products/${product.slug}`),
      priceCurrency: 'IRR',
      price: product.price * 10,
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': absUrl('/#organization') },
    } : undefined,
  };
}

export function itemListSchema(products, name) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem', position: i + 1, url: absUrl(`/products/${p.slug}`), name: p.name,
    })),
  };
}
