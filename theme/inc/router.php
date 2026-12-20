<?php
/**
 * مسیرهای سایت (همان آدرس‌های نسخه Node):
 *   /  /products  /products/{slug}  /categories  /categories/{slug}  /assistant  /about  /contact  /cart  /checkout
 *   /api/*  /sitemap.xml  /robots.txt  /site.webmanifest
 */
defined('ABSPATH') || exit;

const SMR_REWRITE_VERSION = '4';

function smr_pages() {
    return ['products', 'categories', 'assistant', 'about', 'contact', 'cart', 'checkout', 'account'];
}

add_action('init', function () {
    foreach (smr_pages() as $p) add_rewrite_rule('^' . $p . '/?$', 'index.php?smr_route=' . $p, 'top');
    add_rewrite_rule('^products/([^/]+)/?$', 'index.php?smr_route=product&smr_slug=$matches[1]', 'top');
    add_rewrite_rule('^categories/([^/]+)/?$', 'index.php?smr_route=category&smr_slug=$matches[1]', 'top');
    add_rewrite_rule('^api/(.+?)/?$', 'index.php?smr_route=api&smr_slug=$matches[1]', 'top');
    add_rewrite_rule('^sitemap\.xml$', 'index.php?smr_route=sitemap', 'top');
    add_rewrite_rule('^site\.webmanifest$', 'index.php?smr_route=manifest', 'top');
    if (get_option('smr_rewrite_version') !== SMR_REWRITE_VERSION) {
        flush_rewrite_rules(false);
        update_option('smr_rewrite_version', SMR_REWRITE_VERSION);
    }
}, 20);

add_filter('query_vars', function ($v) {
    $v[] = 'smr_route';
    $v[] = 'smr_slug';
    return $v;
});

add_filter('wp_sitemaps_enabled', '__return_false');
add_filter('redirect_canonical', function ($url) {
    return get_query_var('smr_route') ? false : $url;
});

/* API باید پیش از هر خروجی دیگری جواب بدهد. */
add_action('parse_request', function ($wp) {
    // بعضی سرورها/هسته وردپرس /sitemap.xml را پیش از قوانین ما می‌گیرند؛ مستقیم از مسیر تشخیص می‌دهیم.
    $path = smr_request_path();
    if ($path === '/sitemap.xml') smr_sitemap();
    if ($path === '/site.webmanifest') smr_manifest();
    if (($wp->query_vars['smr_route'] ?? '') !== 'api') return;
    smr_api_dispatch(trim((string) ($wp->query_vars['smr_slug'] ?? ''), '/'));
}, 1);

/* مسیر درخواست نسبت به ریشه سایت، مثل /products/ */
function smr_request_path() {
    $path = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
    $base = (string) parse_url(home_url('/'), PHP_URL_PATH);
    if ($base !== '/' && str_starts_with($path, rtrim($base, '/'))) $path = substr($path, strlen(rtrim($base, '/')));
    return $path === '' ? '/' : $path;
}

add_action('template_redirect', function () {
    $route = get_query_var('smr_route');
    if (!$route) return;
    // یک آدرس برای هر صفحه: /products/ → /products
    $path = smr_request_path();
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && strlen($path) > 1 && str_ends_with($path, '/')) {
        $qs = isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? '?' . $_SERVER['QUERY_STRING'] : '';
        wp_redirect(smr_url(rtrim($path, '/')) . $qs, 301);
        exit;
    }
    if ($route === 'sitemap') smr_sitemap();
    if ($route === 'manifest') smr_manifest();
}, 1);

/** نقطه رندر (از index.php صدا زده می‌شود). */
function smr_render_request() {
    $route = get_query_var('smr_route');
    $slug = urldecode((string) get_query_var('smr_slug'));
    $q = $_GET;
    switch ($route) {
        case 'products': smr_output(smr_page_products($q)); return;
        case 'categories': smr_output(smr_page_categories()); return;
        case 'assistant': smr_output(smr_page_assistant($q)); return;
        case 'about': smr_output(smr_page_about()); return;
        case 'contact': smr_output(smr_page_contact($q)); return;
        case 'cart': smr_output(smr_page_cart()); return;
        case 'checkout': smr_output(smr_page_checkout()); return;
        case 'account': smr_output(smr_page_account()); return;
        case 'product':
            $p = smr_get_product($slug);
            if ($p) { smr_output(smr_page_product($p)); return; }
            break;
        case 'category':
            $c = smr_get_category($slug);
            if ($c) { smr_output(smr_page_category($c)); return; }
            break;
        case '':
            if ((is_front_page() || is_home()) && smr_request_path() === '/') { smr_output(smr_page_home()); return; }
            if (is_singular() && !is_404()) { smr_output(smr_page_wp_content()); return; }
            if (is_search()) { wp_safe_redirect(smr_url('/products?q=' . rawurlencode(get_search_query())), 302); exit; }
            if (is_home() || is_archive()) { smr_output(smr_page_wp_content()); return; }
    }
    smr_output(smr_page_404(), 404);
}

function smr_output($html, $status = 200) {
    status_header($status);
    if ($status === 404) nocache_headers();
    header('Content-Type: text/html; charset=utf-8');
    echo $html;
}

/* ---------- هدرهای امنیتی و تمیزکاری <head> ---------- */
add_action('send_headers', function () {
    if (is_admin()) return;
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Frame-Options: SAMEORIGIN');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
});

add_action('after_setup_theme', function () {
    add_theme_support('post-thumbnails');
    remove_action('wp_head', 'rsd_link');
    remove_action('wp_head', 'wlwmanifest_link');
    remove_action('wp_head', 'wp_generator');
    remove_action('wp_head', 'feed_links', 2);
    remove_action('wp_head', 'feed_links_extra', 3);
    remove_action('wp_head', 'rest_output_link_wp_head');
    remove_action('wp_head', 'wp_oembed_add_discovery_links');
    remove_action('wp_head', 'wp_shortlink_wp_head');
    remove_action('wp_head', 'rel_canonical');
    remove_action('wp_head', 'wp_robots', 1);
    remove_action('wp_head', 'print_emoji_detection_script', 7);
    remove_action('wp_print_styles', 'print_emoji_styles');
    remove_action('wp_head', 'wp_site_icon', 99);
});
add_action('wp_enqueue_scripts', function () {
    if (get_query_var('smr_route') || is_front_page() || is_home() || is_404()) {
        foreach (['wp-block-library', 'wp-block-library-theme', 'global-styles', 'classic-theme-styles'] as $h) wp_dequeue_style($h);
    }
}, 100);
remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
remove_action('wp_body_open', 'wp_global_styles_render_svg_filters');

/* ---------- robots.txt، نقشه سایت، manifest ---------- */
add_filter('robots_txt', function ($out, $public) {
    if (!$public) return $out;
    return "User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /cart\nDisallow: /checkout\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\n\nSitemap: " . smr_url('/sitemap.xml') . "\n";
}, 10, 2);

function smr_sitemap() {
    $c = smr_get_catalog();
    $today = gmdate('Y-m-d');
    $urls = [['/', '1.0', 'weekly', []], ['/products', '0.9', 'daily', []], ['/categories', '0.8', 'weekly', []]];
    foreach ($c['categories'] as $x) $urls[] = ['/categories/' . $x['slug'], '0.8', 'weekly', []];
    foreach ($c['products'] as $p) $urls[] = ['/products/' . $p['slug'], '0.7', 'weekly', $p['images']];
    $urls[] = ['/assistant', '0.6', 'monthly', []];
    $urls[] = ['/about', '0.5', 'yearly', []];
    $urls[] = ['/contact', '0.5', 'yearly', []];
    foreach (get_posts(['post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 200]) as $pg) {
        $urls[] = [get_permalink($pg), '0.4', 'monthly', []];
    }
    status_header(200);
    header('Content-Type: application/xml; charset=utf-8');
    $x = fn($s) => htmlspecialchars((string) $s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
    foreach ($urls as [$loc, $prio, $freq, $imgs]) {
        echo "  <url>\n    <loc>" . $x(smr_url($loc)) . "</loc>\n    <lastmod>$today</lastmod>\n    <changefreq>$freq</changefreq>\n    <priority>$prio</priority>";
        foreach ($imgs as $i) echo "\n    <image:image><image:loc>" . $x(smr_abs($i)) . '</image:loc></image:image>';
        echo "\n  </url>\n";
    }
    echo '</urlset>';
    exit;
}

function smr_manifest() {
    $s = smr_get_store();
    status_header(200);
    header('Content-Type: application/manifest+json; charset=utf-8');
    echo wp_json_encode([
        'name' => $s['fullName'], 'short_name' => $s['name'], 'lang' => 'fa', 'dir' => 'rtl', 'start_url' => smr_url('/'),
        'display' => 'standalone', 'background_color' => '#F6EFE4', 'theme_color' => '#F6EFE4',
        'icons' => [['src' => smr_asset('/images/logo.png'), 'sizes' => '512x512', 'type' => 'image/png'], ['src' => smr_asset('/images/apple-touch-icon.png'), 'sizes' => '180x180', 'type' => 'image/png']],
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
