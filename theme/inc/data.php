<?php
/**
 * داده‌های فروشگاه (همتای server/lib/data.js):
 *  - اطلاعات فروشگاه و دستیار: گزینه وردپرس «smr_store» (ویرایش از «سامیران ← تنظیمات فروشگاه»)
 *  - دسته‌بندی‌ها: طبقه‌بندی smr_category
 *  - محصولات: نوع‌نوشته smr_product
 */
defined('ABSPATH') || exit;

function smr_seed_json($file) {
    $path = SMR_DIR . '/data/' . $file;
    if (!is_readable($path)) return [];
    $data = json_decode((string) file_get_contents($path), true);
    return is_array($data) ? $data : [];
}

function smr_store_defaults() {
    static $d = null;
    if ($d === null) {
        $d = smr_seed_json('store.json');
        $point = smr_seed_json('location.json');
        if (isset($point['lat'], $point['lng'])) {
            $d['address'] = array_replace($d['address'], $point);
            $d['mapUrl'] = 'https://www.google.com/maps/dir/?api=1&destination=' . $point['lat'] . ',' . $point['lng'];
        }
    }
    return $d;
}

function smr_get_store() {
    static $store = null;
    if ($store !== null) return $store;
    $saved = get_option('smr_store');
    $def = smr_store_defaults();
    $store = is_array($saved) ? array_replace($def, $saved) : $def;
    foreach (['address', 'social', 'assistant'] as $k) {
        $store[$k] = array_replace((array) ($def[$k] ?? []), (array) ($store[$k] ?? []));
    }
    // Upgrade bundled defaults without replacing merchant-specific contact information.
    if (array_column((array) ($store['hours'] ?? []), 'time') === ['۱۰ تا ۲۰', '۱۰ تا ۱۸', 'تعطیل']) {
        $store['hours'] = $def['hours'];
        $store['openingHoursSchema'] = $def['openingHoursSchema'];
    }
    $number = preg_replace('/[^0-9]/', '', $store['phoneIntl']);
    if ($number) {
        $store['social']['telegram'] = 'https://t.me/+' . $number;
        $store['social']['whatsapp'] = 'https://wa.me/' . $number;
    }
    if (($store['social']['instagram'] ?? '') === 'https://instagram.com/') $store['social']['instagram'] = $def['social']['instagram'];
    foreach (($store['assistant']['policies'] ?? []) as $i => $policy) {
        if ($policy === 'روش‌های پرداخت در سایت: پرداخت آنلاین (به‌زودی) و پرداخت در محل (فقط تهران).') $store['assistant']['policies'][$i] = $def['assistant']['policies'][1];
    }
    if (empty($store['hours'])) $store['hours'] = $def['hours'] ?? [['days' => '', 'time' => '']];
    $store['freeShippingThreshold'] = (int) ($store['freeShippingThreshold'] ?? 0);
    $store['shippingCost'] = (int) ($store['shippingCost'] ?? 0);
    $store['currency'] = $store['currency'] ?? 'تومان';
    return $store;
}

function smr_flush_data_cache() {
    delete_transient('smr_catalog_v3');
}
add_action('save_post_smr_product', 'smr_flush_data_cache');
add_action('deleted_post', 'smr_flush_data_cache');
add_action('trashed_post', 'smr_flush_data_cache');
add_action('untrashed_post', 'smr_flush_data_cache');
add_action('created_smr_category', 'smr_flush_data_cache');
add_action('edited_smr_category', 'smr_flush_data_cache');
add_action('delete_smr_category', 'smr_flush_data_cache');

/** خطوط «متن» در متادیتا → آرایه */
function smr_lines($text) {
    return array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', (string) $text)), 'strlen'));
}

function smr_product_from_post(WP_Post $post) {
    $m = fn($k) => get_post_meta($post->ID, '_smr_' . $k, true);
    $images = smr_lines($m('images'));
    $thumb = get_the_post_thumbnail_url($post, 'large');
    if ($thumb) array_unshift($images, $thumb);
    $gallery = array_filter(array_map('intval', explode(',', (string) $m('gallery'))));
    foreach ($gallery as $id) {
        $u = wp_get_attachment_image_url($id, 'large');
        if ($u) $images[] = $u;
    }
    if ($post->post_name === 'square-cushion') {
        $images = array_values(array_filter($images, fn($src) => !in_array($src, ['/images/catalog/no-photo.svg', '/images/catalog/square-cushion.svg'], true)));
        if (!$images) $images[] = '/images/catalog/square-cushion.svg';
    }
    $colors = [];
    foreach (smr_lines($m('colors')) as $line) {
        [$name, $hex] = array_pad(array_map('trim', explode('|', $line, 2)), 2, '');
        if ($name !== '') $colors[] = ['name' => $name, 'hex' => preg_match('/^#[0-9a-f]{3,8}$/i', $hex) ? $hex : '#C9B8A3'];
    }
    $w = (int) $m('width'); $d = (int) $m('depth'); $h = (int) $m('height');
    $terms = get_the_terms($post, 'smr_category');
    $variants = $m('variants') ?: [];
    $price = $variants ? $variants[0]['price'] : ((int) $m('price') ?: null);
    $old = (int) $m('old_price');
    $short = (string) $post->post_excerpt;
    $desc = trim(wp_strip_all_tags((string) $post->post_content));
    return [
        'id' => (string) ($m('sku') ?: $post->ID),
        'slug' => urldecode($post->post_name),
        'name' => $post->post_title ?: 'محصول',
        'category' => ($terms && !is_wp_error($terms)) ? urldecode($terms[0]->slug) : '',
        'variants' => $variants, 'price' => $price,
        'oldPrice' => !$variants && $old > $price ? $old : null,
        'shortDescription' => $short,
        'description' => $desc !== '' ? $desc : $short,
        'images' => $images ?: ['/images/hero.svg'],
        'colors' => $colors,
        'features' => smr_lines($m('features')),
        'dimensions' => ($w && $d && $h) ? ['width' => $w, 'depth' => $d, 'height' => $h] : null,
        'material' => (string) $m('material'),
        'warranty' => (string) $m('warranty'),
        'featured' => (bool) $m('featured'),
        'whiteBg' => $m('white_bg') === '1',
        'inStock' => $m('in_stock') !== '0',
        'postId' => $post->ID,
    ];
}

function smr_get_catalog() {
    static $cat = null;
    if ($cat !== null) return $cat;
    $cached = get_transient('smr_catalog_v3');
    if (is_array($cached)) return $cat = $cached;

    $categories = [];
    $terms = get_terms(['taxonomy' => 'smr_category', 'hide_empty' => false, 'orderby' => 'meta_value_num', 'meta_key' => 'smr_order', 'order' => 'ASC']);
    if (is_wp_error($terms) || !$terms) $terms = get_terms(['taxonomy' => 'smr_category', 'hide_empty' => false]);
    foreach ((is_wp_error($terms) ? [] : $terms) as $t) {
        $img = (string) get_term_meta($t->term_id, 'smr_image', true);
        $categories[] = [
            'slug' => urldecode($t->slug),
            'name' => $t->name,
            'description' => $t->description,
            'image' => $img ?: '/images/hero.svg',
        ];
    }
    $posts = get_posts(['post_type' => 'smr_product', 'post_status' => 'publish', 'numberposts' => -1, 'orderby' => ['menu_order' => 'ASC', 'date' => 'ASC']]);
    $products = array_map('smr_product_from_post', $posts);
    $cat = ['categories' => $categories, 'products' => $products];
    set_transient('smr_catalog_v3', $cat, HOUR_IN_SECONDS);
    return $cat;
}

function smr_get_category($slug) {
    foreach (smr_get_catalog()['categories'] as $c) if ($c['slug'] === $slug) return $c;
    return null;
}

function smr_get_product($slug) {
    foreach (smr_get_catalog()['products'] as $p) if ($p['slug'] === $slug) return $p;
    return null;
}

function smr_products_by_category($slug) {
    return array_values(array_filter(smr_get_catalog()['products'], fn($p) => $p['category'] === $slug));
}

/** فهرست سبک برای مرورگر (سبد، فیلتر، دستیار) — آدرس عکس‌ها کامل می‌شوند. */
function smr_public_catalog() {
    $c = smr_get_catalog();
    return [
        'categories' => array_map(fn($x) => ['slug' => $x['slug'], 'name' => $x['name']], $c['categories']),
        'products' => array_map(fn($p) => [
            'id' => $p['id'], 'slug' => $p['slug'], 'name' => $p['name'], 'category' => $p['category'], 'variants' => $p['variants'], 'price' => $p['price'],
            'oldPrice' => $p['oldPrice'], 'image' => smr_asset($p['images'][0]), 'whiteBg' => !empty($p['whiteBg']), 'colors' => $p['colors'], 'inStock' => $p['inStock'],
            'featured' => $p['featured'], 'shortDescription' => $p['shortDescription'], 'material' => $p['material'],
        ], $c['products']),
    ];
}

/* ---------- فیلتر و مرتب‌سازی (همتای server/lib/filter.js برای رندر بدون JS) ---------- */
function smr_sorts() {
    return [
        ['value' => 'featured', 'label' => 'پیشنهاد سامیران'],
        ['value' => 'price-asc', 'label' => 'ارزان‌ترین'],
        ['value' => 'price-desc', 'label' => 'گران‌ترین'],
        ['value' => 'newest', 'label' => 'جدیدترین'],
        ['value' => 'name', 'label' => 'نام (الفبا)'],
    ];
}
function smr_price_ranges() {
    return [
        ['value' => '', 'label' => 'همه قیمت‌ها'],
        ['value' => '0-10000000', 'label' => 'تا ۱۰ میلیون تومان'],
        ['value' => '10000000-30000000', 'label' => '۱۰ تا ۳۰ میلیون'],
        ['value' => '30000000-60000000', 'label' => '۳۰ تا ۶۰ میلیون'],
        ['value' => '60000000-', 'label' => 'بیش از ۶۰ میلیون'],
    ];
}

function smr_normalize_text($s) {
    $s = mb_strtolower((string) $s);
    $s = strtr($s, ['ي' => 'ی', 'ى' => 'ی', 'ك' => 'ک', 'ۀ' => 'ه', 'ة' => 'ه', "\u{200C}" => ' ', "\u{200F}" => ' ', "\u{200E}" => ' ']);
    $s = smr_latin_digits($s);
    return trim(preg_replace('/\s+/u', ' ', $s));
}

function smr_parse_filters($q) {
    $pick = fn($k) => isset($q[$k]) && is_scalar($q[$k]) ? (string) wp_unslash($q[$k]) : '';
    $sort = $pick('sort');
    $price = $pick('price');
    return [
        'q' => mb_substr($pick('q'), 0, 80),
        'category' => mb_substr($pick('category'), 0, 40),
        'sort' => in_array($sort, array_column(smr_sorts(), 'value'), true) ? $sort : 'featured',
        'price' => in_array($price, array_column(smr_price_ranges(), 'value'), true) ? $price : '',
        'stock' => $pick('stock') === '1',
    ];
}

function smr_apply_filters($products, $f, $categories) {
    $catName = array_column($categories, 'name', 'slug');
    $terms = array_values(array_filter(explode(' ', smr_normalize_text($f['q'])), 'strlen'));
    [$min, $max] = $f['price'] !== '' ? array_map(fn($n) => $n === '' ? null : (float) $n, explode('-', $f['price'])) : [null, null];
    $list = [];
    foreach (array_values($products) as $i => $p) {
        if ($f['category'] && $p['category'] !== $f['category']) continue;
        if ($f['stock'] && !$p['inStock']) continue;
        if ($min !== null && $p['price'] < $min) continue;
        if ($max !== null && $p['price'] > $max) continue;
        if ($terms) {
            $hay = smr_normalize_text($p['name'] . ' ' . $p['shortDescription'] . ' ' . ($catName[$p['category']] ?? '') . ' ' . $p['material']);
            foreach ($terms as $t) if (mb_strpos($hay, $t) === false) continue 2;
        }
        $list[] = ['p' => $p, 'i' => $i];
    }
    $cmp = [
        'featured' => fn($a, $b) => ($b['p']['featured'] <=> $a['p']['featured']) ?: ($b['p']['inStock'] <=> $a['p']['inStock']) ?: $a['i'] <=> $b['i'],
        'price-asc' => fn($a, $b) => ($a['p']['price'] <=> $b['p']['price']) ?: $a['i'] <=> $b['i'],
        'price-desc' => fn($a, $b) => ($b['p']['price'] <=> $a['p']['price']) ?: $a['i'] <=> $b['i'],
        'newest' => fn($a, $b) => $b['i'] <=> $a['i'],
        'name' => fn($a, $b) => strcmp($a['p']['name'], $b['p']['name']),
    ][$f['sort']];
    usort($list, $cmp);
    return array_map(fn($x) => $x['p'], $list);
}

/* یک‌بار: نشانی و تلفن تازه فروشگاه (۱۴۰۵) را روی تنظیمات ذخیره‌شده قبلی می‌نشاند. */
add_action('init', function () {
    if (get_option('smr_contact_v2')) return;
    $saved = get_option('smr_store');
    if (is_array($saved)) {
        $d = smr_store_defaults();
        foreach (['phone', 'phoneIntl', 'mobile', 'mapUrl', 'neshanUrl'] as $k) $saved[$k] = $d[$k];
        $saved['address'] = array_replace((array) ($saved['address'] ?? []), $d['address']);
        $saved['social'] = array_replace((array) ($saved['social'] ?? []), ['whatsapp' => $d['social']['whatsapp']]);
        update_option('smr_store', $saved);
    }
    update_option('smr_contact_v2', 1, false);
});

/** Set the new destination once, preserving later edits in the dashboard. */
add_action('init', function () {
    if (get_option('smr_destination_v1')) return;
    $saved = get_option('smr_store');
    $point = smr_seed_json('location.json');
    if (!isset($point['lat'], $point['lng'])) return;
    if (is_array($saved)) {
        $saved['address'] = array_replace((array) ($saved['address'] ?? []), $point);
        $saved['mapUrl'] = smr_store_defaults()['mapUrl'];
        update_option('smr_store', $saved);
    }
    update_option('smr_destination_v1', 1, false);
}, 12);
