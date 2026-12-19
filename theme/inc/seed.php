<?php
/** اولین فعال‌سازی: پیوند یکتا، اطلاعات فروشگاه، دسته‌ها و محصولات نمونه (فقط اگر هنوز محصولی نیست). */
defined('ABSPATH') || exit;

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
        foreach ($data['products'] as $k => $p) {
            $id = wp_insert_post([
                'post_type' => 'smr_product', 'post_status' => 'publish', 'post_title' => $p['name'], 'post_name' => $p['slug'],
                'post_excerpt' => $p['shortDescription'] ?? '', 'post_content' => $p['description'] ?? '', 'menu_order' => $k,
            ], true);
            if (is_wp_error($id)) continue;
            $meta = [
                'sku' => $p['id'] ?? '', 'price' => $p['price'] ?? 0, 'old_price' => $p['oldPrice'] ?? '',
                'material' => $p['material'] ?? '', 'warranty' => $p['warranty'] ?? '',
                'width' => $p['dimensions']['width'] ?? '', 'depth' => $p['dimensions']['depth'] ?? '', 'height' => $p['dimensions']['height'] ?? '',
                'colors' => implode("\n", array_map(fn($c) => $c['name'] . '|' . $c['hex'], $p['colors'] ?? [])),
                'features' => implode("\n", $p['features'] ?? []), 'images' => implode("\n", $p['images'] ?? []),
                'featured' => empty($p['featured']) ? '' : '1', 'in_stock' => ($p['inStock'] ?? true) ? '1' : '0',
            ];
            foreach ($meta as $key => $v) update_post_meta($id, '_smr_' . $key, $v);
            if (!empty($p['category'])) wp_set_object_terms($id, $p['category'], 'smr_category');
        }
    }
    delete_option('smr_rewrite_version');
    smr_flush_data_cache();
}

add_action('after_switch_theme', function () {
    // نوع‌نوشته‌ها روی init ثبت شده‌اند؛ after_switch_theme بعد از init اجرا می‌شود.
    smr_seed();
    flush_rewrite_rules(false);
});
