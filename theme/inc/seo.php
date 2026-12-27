<?php
/** داده‌های ساخت‌یافته Schema.org (همتای server/lib/seo.js). */
defined('ABSPATH') || exit;

function smr_abs($p = '/') {
    $p = (string) $p;
    if (preg_match('#^https?://#', $p)) return $p;
    if (str_starts_with($p, '/images/') || $p === '/favicon.svg') return smr_asset($p);
    return smr_url($p);
}

function smr_schema_org($s) {
    return [
        '@context' => 'https://schema.org', '@type' => 'FurnitureStore', '@id' => smr_url('/#organization'),
        'name' => $s['fullName'] ?: $s['name'], 'alternateName' => $s['name'], 'description' => $s['description'],
        'url' => smr_url('/'), 'logo' => smr_asset('/images/logo.png'), 'image' => smr_asset('/images/og-image.jpg'),
        'telephone' => $s['phoneIntl'] ?: $s['phone'], 'email' => $s['email'], 'priceRange' => '$$', 'currenciesAccepted' => 'IRR',
        'address' => [
            '@type' => 'PostalAddress', 'streetAddress' => $s['address']['full'], 'addressLocality' => $s['address']['city'],
            'addressRegion' => $s['address']['region'], 'postalCode' => $s['address']['postalCode'], 'addressCountry' => $s['address']['country'] ?? 'IR',
        ],
        'geo' => ['@type' => 'GeoCoordinates', 'latitude' => $s['address']['lat'], 'longitude' => $s['address']['lng']],
        'openingHours' => $s['openingHoursSchema'] ?? [],
        'sameAs' => array_values(array_filter(array_values((array) $s['social']))),
    ];
}

function smr_schema_website($s) {
    return [
        '@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => smr_url('/#website'),
        'name' => $s['fullName'] ?: $s['name'], 'url' => smr_url('/'), 'inLanguage' => 'fa-IR',
        'publisher' => ['@id' => smr_url('/#organization')],
        'potentialAction' => ['@type' => 'SearchAction', 'target' => smr_url('/products?q={search_term_string}'), 'query-input' => 'required name=search_term_string'],
    ];
}

function smr_schema_breadcrumb($items) {
    $list = [];
    foreach (array_values($items) as $i => $it) $list[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $it['name'], 'item' => smr_url($it['path'])];
    return ['@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => $list];
}

function smr_schema_product($p, $cat, $s) {
    $d = $p['dimensions'];
    $out = [
        '@context' => 'https://schema.org', '@type' => 'Product', '@id' => smr_url('/products/' . $p['slug'] . '#product'),
        'name' => $p['name'], 'description' => $p['description'], 'sku' => $p['id'],
        'image' => array_map('smr_abs', $p['images']),
        'brand' => ['@type' => 'Brand', 'name' => $s['name']],
    ];
    if ($cat) $out['category'] = $cat['name'];
    if ($p['material']) $out['material'] = $p['material'];
    if ($p['colors']) $out['color'] = implode('، ', array_column($p['colors'], 'name'));
    if ($d) foreach (['width', 'depth', 'height'] as $k) $out[$k] = ['@type' => 'QuantitativeValue', 'value' => $d[$k], 'unitCode' => 'CMT'];
    if ($p['price'] > 0) $out['offers'] = [
        '@type' => 'Offer', 'url' => smr_url('/products/' . $p['slug']), 'priceCurrency' => 'IRR', 'price' => $p['price'] * 10,
        'availability' => $p['inStock'] ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        'itemCondition' => 'https://schema.org/NewCondition', 'seller' => ['@id' => smr_url('/#organization')],
    ];
    return $out;
}

function smr_schema_itemlist($products, $name) {
    $list = [];
    foreach (array_values($products) as $i => $p) $list[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => smr_url('/products/' . $p['slug']), 'name' => $p['name']];
    return ['@context' => 'https://schema.org', '@type' => 'ItemList', 'name' => $name, 'itemListElement' => $list];
}
