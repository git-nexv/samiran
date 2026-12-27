<?php
/** نصب و به‌روزرسانی کاتالوگ سامیران */
defined('ABSPATH') || exit;

function smr_seed_product($p, $k) {
    $id = wp_insert_post([
        'post_type' => 'smr_product', 'post_status' => 'publish', 'post_title' => $p['name'], 'post_name' => $p['slug'],
        'post_excerpt' => $p['shortDescription'] ?? '', 'post_content' => $p['description'] ?? '', 'menu_order' => $k,
    ], true);
    if (is_wp_error($id)) return false;
    $meta = [
        'variants' => $p['variants'] ?? [], 'sku' => $p['id'] ?? '', 'price' => $p['price'] ?? '', 'old_price' => $p['oldPrice'] ?? '',
        'material' => $p['material'] ?? '', 'warranty' => $p['warranty'] ?? '',
        'width' => $p['dimensions']['width'] ?? '', 'depth' => $p['dimensions']['depth'] ?? '', 'height' => $p['dimensions']['height'] ?? '',
        'colors' => implode("\n", array_map(fn($c) => $c['name'] . '|' . $c['hex'], $p['colors'] ?? [])),
        'features' => implode("\n", $p['features'] ?? []), 'images' => implode("\n", $p['images'] ?? []),
        'featured' => empty($p['featured']) ? '' : '1', 'in_stock' => ($p['inStock'] ?? true) ? '1' : '0', 'white_bg' => empty($p['whiteBg']) ? '' : '1',
    ];
    foreach ($meta as $key => $v) update_post_meta($id, '_smr_' . $key, $v);
    return $id;
}

function smr_seed() {
    if (!get_option('permalink_structure')) update_option('permalink_structure', '/%postname%/');
    if (!is_array(get_option('smr_store'))) add_option('smr_store', smr_store_defaults(), '', false);

    smr_import_catalog();
    delete_option('smr_rewrite_version');
    smr_flush_data_cache();
}

add_action('after_switch_theme', function () {
    smr_seed();
    flush_rewrite_rules();
});

// Only retire known demo records, after every replacement has been saved.
function smr_import_catalog() {
    if (get_option('smr_seed_v') === '4') return;
    $data = smr_seed_json('products.json');
    if (empty($data['categories']) || empty($data['products'])) return;
    if ((int) get_option('smr_catalog_lock') < time() - 300) delete_option('smr_catalog_lock');
    if (!add_option('smr_catalog_lock', time(), '', false)) return;
    try {
        $terms = [];
        foreach ($data['categories'] as $k => $c) {
            $term = get_term_by('slug', $c['slug'], 'smr_category');
            $result = $term ? ['term_id' => $term->term_id] : wp_insert_term($c['name'], 'smr_category',
                ['slug' => $c['slug'], 'description' => $c['description']]);
            if (is_wp_error($result)) return;
            $tid = (int) $result['term_id'];
            $terms[$c['slug']] = $tid;
            update_term_meta($tid, 'smr_image', $c['image']);
            update_term_meta($tid, 'smr_order', $k + 1);
        }
        foreach ($data['products'] as $k => $p) {
            $existing = get_page_by_path($p['slug'], OBJECT, 'smr_product');
            if ($existing && get_post_meta($existing->ID, '_smr_sku', true) !== $p['id']) return;
            $id = $existing ? $existing->ID : smr_seed_product($p, $k);
            if (!$id || is_wp_error(wp_set_object_terms($id, [$terms[$p['category']]], 'smr_category'))) return;
        }
        $demo = [
            'sofa-aram-3-seater' => 'p101',
            'sofa-mahtab-l-shape' => 'p102',
            'sofabed-eldora' => 'p103',
            'bed-roya-double' => 'p201',
            'bed-shabnam-wooden' => 'p202',
            'table-sarv-dining' => 'p301',
            'table-nilufar-coffee' => 'p302',
            'armchair-golnar' => 'p401',
            'chair-bahar-dining' => 'p402',
            'console-kahroba' => 'p501',
            'tv-stand-dena' => 'p502',
            'lamp-shamim-floor' => 'p601',
            'mirror-ayeh-arched' => 'p602',
        ];
        foreach ($demo as $slug => $sku) {
            $post = get_page_by_path($slug, OBJECT, 'smr_product');
            if ($post && get_post_meta($post->ID, '_smr_sku', true) === $sku && !wp_trash_post($post->ID)) return;
        }
        foreach (['sofas', 'beds', 'tables', 'chairs', 'storage', 'decor'] as $slug) {
            $term = get_term_by('slug', $slug, 'smr_category');
            if (!$term) continue;
            $objects = get_objects_in_term($term->term_id, 'smr_category');
            if (is_wp_error($objects)) return;
            foreach ($objects as $id) {
                if (get_post_status($id) !== 'trash') continue 2;
            }
            if (is_wp_error(wp_delete_term($term->term_id, 'smr_category'))) return;
        }
        update_option('smr_seed_v', '4', false);
    } finally {
        smr_flush_data_cache();
        delete_option('smr_catalog_lock');
    }
}
add_action('init', 'smr_import_catalog', 21);

/** Upgrade the existing catalog without replacing edited prices or galleries. */
add_action('init', function () {
    if (get_option('smr_variants_v') || get_option('smr_seed_v') !== '4') return;
    $catalog = smr_seed_json('products.json');
    if (empty($catalog['products'][0]['variants'])) return;
    foreach ($catalog['products'] as $p) {
        $post = get_page_by_path($p['slug'], OBJECT, 'smr_product');
        if (!$post || get_post_meta($post->ID, '_smr_sku', true) !== $p['id']) continue;
        add_post_meta($post->ID, '_smr_variants', $p['variants'], true);
        if ($p['slug'] === 'extra-bed') {
            $old = implode("\n", array_reverse($p['images']));
            update_post_meta($post->ID, '_smr_images', implode("\n", $p['images']), $old);
            $term = get_term_by('slug', 'guest-beds', 'smr_category');
            if ($term) update_term_meta($term->term_id, 'smr_image', $p['images'][0], $p['images'][2]);
        }
    }
    smr_flush_data_cache();
    update_option('smr_variants_v', '1', false);
}, 22);
