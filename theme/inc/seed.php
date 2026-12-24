<?php
/** اولین فعال‌سازی: پیوند یکتا، اطلاعات فروشگاه، دسته‌ها و محصولات نمونه (فقط اگر هنوز محصولی نیست). */
defined('ABSPATH') || exit;

function smr_seed_product($p, $k) {
            $id = wp_insert_post([
                'post_type' => 'smr_product', 'post_status' => 'publish', 'post_title' => $p['name'], 'post_name' => $p['slug'],
                'post_excerpt' => $p['shortDescription'] ?? '', 'post_content' => $p['description'] ?? '', 'menu_order' => $k,
            ], true);
            if (is_wp_error($id)) return;
            $meta = [
                'sku' => $p['id'] ?? '', 'price' => $p['price'] ?? 0, 'old_price' => $p['oldPrice'] ?? '',
                'material' => $p['material'] ?? '', 'warranty' => $p['warranty'] ?? '',
                'width' => $p['dimensions']['width'] ?? '', 'depth' => $p['dimensions']['depth'] ?? '', 'height' => $p['dimensions']['height'] ?? '',
                'colors' => implode("\n", array_map(fn($c) => $c['name'] . '|' . $c['hex'], $p['colors'] ?? [])),
                'features' => implode("\n", $p['features'] ?? []), 'images' => implode("\n", $p['images'] ?? []),
                'featured' => empty($p['featured']) ? '' : '1', 'in_stock' => ($p['inStock'] ?? true) ? '1' : '0', 'white_bg' => empty($p['whiteBg']) ? '' : '1',
            ];
            foreach ($meta as $key => $v) update_post_meta($id, '_smr_' . $key, $v);
            if (!empty($p['category'])) wp_set_object_terms($id, $p['category'], 'smr_category');
        }

function smr_seed() {
    if (!get_option('permalink_structure')) update_option('permalink_structure', '/%postname%/');
    if (!is_array(get_option('smr_store'))) add_option('smr_store', smr_store_defaults(), '', false);

    $data = smr_seed_json('products.json');
    $has = get_posts(['post_type' => 'smr_product', 'post_status' => 'any', 'numberposts' => 1, 'fields' => 'ids']);
    if (!$has && !empty($data['products'])) {
        foreach (($data['categories'] ?? []) as $k => $c) {
            $t = term_exists($c['slug'], 'smr_category') ?: wp_insert_term($c['name'], 'smr_category', ['slug' => $c['slug'], 'description' => $c['description'] ?? '']);
            if (is_wp_error($t)) continue;
            $tid = (int) (is_array($t) ? $t['term_id'] : $t);
            update_term_meta($tid, 'smr_image', $c['image'] ?? '');
            update_term_meta($tid, 'smr_order', $k + 1);
        }
        foreach ($data['products'] as $k => $p) smr_seed_product($p, $k);
    }
    delete_option('smr_rewrite_version');
    smr_flush_data_cache();
}

add_action('after_switch_theme', function () {
    // نوع‌نوشته‌ها روی init ثبت شده‌اند؛ after_switch_theme بعد از init اجرا می‌شود.
    smr_seed();
    flush_rewrite_rules(false);
});

/** نسخه ۱.۲: عکس‌های نمونهٔ SVG محصولات/دسته‌های نمونه را با عکس واقعی جایگزین می‌کند (فقط اگر کاربر عوضشان نکرده). */
add_action('init', function () {
    if (get_option('smr_photos_v') === '2') return;
    $data = smr_seed_json('products.json');
    $isPlaceholder = fn($s) => $s === '' || preg_match('#^/images/(products|categories)/[a-z0-9-]+\.svg$#', $s);
    foreach (($data['products'] ?? []) as $p) {
        $post = get_page_by_path($p['slug'], OBJECT, 'smr_product');
        if (!$post) continue;
        $cur = array_filter(array_map('trim', explode("\n", (string) get_post_meta($post->ID, '_smr_images', true))));
        if ($cur && count(array_filter($cur, $isPlaceholder)) !== count($cur)) continue;
        update_post_meta($post->ID, '_smr_images', implode("\n", $p['images'] ?? []));
    }
    foreach (($data['categories'] ?? []) as $c) {
        $t = get_term_by('slug', $c['slug'], 'smr_category');
        if ($t && $isPlaceholder((string) get_term_meta($t->term_id, 'smr_image', true))) update_term_meta($t->term_id, 'smr_image', $c['image'] ?? '');
    }
    update_option('smr_photos_v', '2', false);
    if (function_exists('smr_flush_data_cache')) smr_flush_data_cache();
}, 20);

/** نسخه ۱.۶.۱۲: محصولات نمونهٔ تازه (مثل الدورا) را به سایت‌های موجود اضافه می‌کند؛ محصولی که قبلاً هست یا حذف شده دست نمی‌خورد. */
add_action('init', function () {
    if (get_option('smr_seed_v') === '3') return;
    $data = smr_seed_json('products.json');
    foreach (($data['products'] ?? []) as $k => $p) {
        if (empty($p['whiteBg']) || get_page_by_path($p['slug'], OBJECT, 'smr_product')) continue;
        if (!term_exists($p['category'], 'smr_category')) continue;
        smr_seed_product($p, $k);
    }
    update_option('smr_seed_v', '3', false);
    if (function_exists('smr_flush_data_cache')) smr_flush_data_cache();
}, 21);
