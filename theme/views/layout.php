<?php
/** پوسته صفحه (همتای server/views/layout.js) + wp_head/wp_footer برای نوار مدیریت و افزونه‌ها. */
defined('ABSPATH') || exit;

function smr_nav() {
    return [
        ['key' => 'home', 'href' => '/', 'label' => 'خانه', 'icon' => 'home'],
        ['key' => 'products', 'href' => '/products', 'label' => 'محصولات', 'icon' => 'sofa'],
        ['key' => 'categories', 'href' => '/categories', 'label' => 'دسته‌بندی‌ها', 'icon' => 'grid'],
        ['key' => 'assistant', 'href' => '/assistant', 'label' => 'دستیار هوشمند', 'icon' => 'sparkles'],
        ['key' => 'contact', 'href' => '/contact', 'label' => 'تماس', 'icon' => 'phone'],
    ];
}

function smr_capture($fn) {
    ob_start();
    $fn();
    return ob_get_clean();
}

function smr_layout($o) {
    $s = smr_get_store();
    $e = 'smr_e';
    $title = $o['title'] ?? $s['fullName'];
    $fullTitle = $o['titleFull'] ?? ($title . ' | ' . $s['fullName']);
    $canonical = smr_abs($o['path'] ?? '/');
    $ogImage = smr_abs($o['ogImage'] ?? '/images/og-image.jpg');
    $desc = $o['description'] ?? $s['description'];
    $jsonLd = array_merge([smr_schema_org($s)], $o['jsonLd'] ?? []);
    $scripts = array_merge(['/js/main.js'], $o['scripts'] ?? []);
    $nav = $o['nav'] ?? '';
    $catalog = smr_public_catalog();
    $catalog['store'] = ['name' => $s['name'], 'phone' => $s['phone'], 'currency' => $s['currency'], 'freeShippingThreshold' => $s['freeShippingThreshold'], 'shippingCost' => $s['shippingCost']];
    $wpHead = smr_capture('wp_head');
    $wpFooter = smr_capture('wp_footer');
    $bodyClass = trim(($o['bodyClass'] ?? '') . (is_admin_bar_showing() ? ' admin-bar' : ''));

    $h = '<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>' . $e($fullTitle) . '</title>
<meta name="description" content="' . $e($desc) . '">
<link rel="canonical" href="' . $e($canonical) . '">
' . (!empty($o['noindex']) ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">') . '
<meta name="theme-color" content="#FFFFFF">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="سامیران">
<meta property="og:site_name" content="' . $e($s['fullName']) . '">
<meta property="og:locale" content="fa_IR">
<meta property="og:type" content="' . $e($o['ogType'] ?? 'website') . '">
<meta property="og:title" content="' . $e($title) . '">
<meta property="og:description" content="' . $e($desc) . '">
<meta property="og:url" content="' . $e($canonical) . '">
<meta property="og:image" content="' . $e($ogImage) . '">
<meta property="og:image:alt" content="' . $e($o['ogImageAlt'] ?? $s['fullName']) . '">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="' . $e($title) . '">
<meta name="twitter:description" content="' . $e($desc) . '">
<meta name="twitter:image" content="' . $e($ogImage) . '">
<link rel="icon" href="' . $e(smr_asset('/images/favicon-64.png')) . '" type="image/png" sizes="64x64">
<link rel="apple-touch-icon" href="' . $e(smr_asset('/images/apple-touch-icon.png')) . '">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="' . $e(smr_asset('/fonts/vazirmatn-arabic-400-normal.woff2')) . '" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="' . $e(smr_asset('/fonts/noto-naskh-arabic-arabic-700-normal.woff2')) . '" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="' . $e(smr_asset('/css/main.css') . '?v=' . SMR_ASSET_V) . '">
<script src="' . $e(smr_asset('/js/boot.js') . '?v=' . SMR_ASSET_V) . '"></script>
<script src="' . $e(smr_asset('/js/i18n.js') . '?v=' . SMR_ASSET_V) . '" defer></script>
<script src="' . $e(smr_asset('/js/fx3d.js') . '?v=' . SMR_ASSET_V) . '" defer></script>
';
    foreach ($jsonLd as $d) $h .= '<script type="application/ld+json">' . smr_json($d) . "</script>\n";
    $h .= $wpHead;
    if (is_admin_bar_showing()) {
        // Reserve space inside the fixed chat viewport so the composer stays above the dock.
        $h .= <<<'CSS'
<style id="smr-admin-offset">
body.admin-bar { --smr-admin-height: var(--wp-admin--admin-bar--height, 32px); }
@media (max-width: 782px) {
    body.admin-bar { --smr-admin-height: var(--wp-admin--admin-bar--height, 46px); }
    body.admin-bar #wpadminbar { position: fixed; }
}
.admin-bar #nexvStickyTop { top: var(--smr-admin-height); }
.admin-bar #main .assistant { padding-top: max(env(safe-area-inset-top, 0px), var(--smr-admin-height)); }
.admin-bar .skip-link:focus { top: calc(var(--smr-admin-height) + 12px); }
.admin-bar .summary { top: calc(var(--smr-admin-height) + 90px); }
@media (min-width: 900px) {
    .admin-bar .pdp .gallery { top: calc(var(--smr-admin-height) + 90px); }
}
</style>
CSS;
    }
    $h .= '</head>
<body class="' . $e($bodyClass) . '">
<a class="skip-link" href="#main">پرش به محتوای اصلی</a>
' . smr_header($s, $nav) . '
<main id="main" tabindex="-1">
' . $o['content'] . '
</main>
' . smr_footer($s) . smr_dock($nav) . smr_address_dialog($s) . '
<div class="toast-region" id="toast-region" role="status" aria-live="polite" aria-atomic="true"></div>
<script type="application/json" id="catalog-data">' . smr_json($catalog) . "</script>\n";
    foreach ($scripts as $src) $h .= '<script type="module" src="' . $e(smr_asset($src) . '?v=' . SMR_ASSET_V) . "\"></script>\n";
    return $h . $wpFooter . "</body>\n</html>";
}

function smr_header($s, $active) {
    $e = 'smr_e';
    $tel = $e(smr_tel_href($s['phoneIntl'] ?? $s['phone']));
    $links = '';
    foreach (smr_nav() as $n) $links .= '<li><a href="' . $n['href'] . '"' . ($n['key'] === $active ? ' aria-current="page"' : '') . '>' . smr_icon($n['icon']) . '<span>' . $n['label'] . '</span></a></li>';
    $links .= '<li><a href="/about"' . ($active === 'about' ? ' aria-current="page"' : '') . '>' . smr_icon('award') . '<span>درباره ما</span></a></li>';
    $links .= '<li><a href="/cart"' . ($active === 'cart' ? ' aria-current="page"' : '') . '>' . smr_icon('cart') . '<span>سبد خرید</span></a></li>';
    $h0 = $s['hours'][0] ?? ['days' => '', 'time' => ''];
    $so = (array) ($s['social'] ?? []);
    return '<div id="nexvStickyTop"><div id="nexvTopRow"><div id="nexvTopbar"><div class="nexv-topbar-inner">'
        . '<a class="nexv-topbar-item" href="' . $tel . '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z"/></svg><span><span class="nexv-tb-label">تماس با ما: </span><span dir="ltr">' . $e(smr_fa_digits($s['phone'])) . '</span></span></a>'
        . (!empty($so['whatsapp']) ? '<a class="nexv-topbar-item" href="' . $e($so['whatsapp']) . '" target="_blank" rel="noopener"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.23.6 4.320 1.65 6.12L4 29l8.02-1.6a12 12 0 0 0 4.02.7c6.640 0 12.04-5.4 12.04-12.06C28.08 8.4 22.68 3 16.04 3zm0 21.86c-1.9 0-3.68-.5-5.23-1.4l-.37-.22-4.76.95.95-4.64-.24-.38a9.86 9.86 0 0 1-1.5-5.13c0-5.46 4.44-9.9 9.9-9.9a9.86 9.86 0 0 1 6.99 2.9 9.83 9.83 0 0 1 2.9 6.99c0 5.46-4.44 9.830-9.64 9.83zm5.42-7.4c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.650-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.6-.91-2.2-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47s1.06 2.86 1.21 3.06c.15.2 2.09 3.2 5.08 4.48.7.3 1.26.49 1.68.62.7.22 1.35.19 1.85.12.57-.09 1.75-.71 2-1.4.24-.68.24-1.27.17-1.4-.08-.13-.28-.2-.58-.35z"/></svg><span>واتساپ</span></a>' : '')
        . (!empty($so['telegram']) ? '<a class="nexv-topbar-item" href="' . $e($so['telegram']) . '" target="_blank" rel="noopener" aria-label="تلگرام">' . smr_icon('telegram') . '<span>تلگرام</span></a>' : '')
        . (!empty($so['instagram']) ? '<a class="nexv-topbar-item" href="' . $e($so['instagram']) . '" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/></svg><span>اینستاگرام</span></a>' : '')
        . '</div></div><button type="button" id="nexvLangBtn" class="nexv-lang-btn nexv-round-btn" lang="en" aria-label="تغییر زبان به انگلیسی" aria-pressed="false">EN</button></div>' . smr_ticker($s) . '</div>';
}

function smr_ticker($s) {
    $e = 'smr_e';
    $hours = implode(' — ', array_map(fn($x) => $e($x['days']) . ': ' . $e($x['time']), $s['hours']));
    $items = [
        smr_icon('pin') . '<span>' . $e($s['address']['full']) . '</span>',
        smr_icon('clock') . '<span>' . $hours . '</span>',
    ];
    $run = implode('', array_map(fn($i) => '<span class="ticker__item">' . $i . '</span>', $items));
    return '<div class="ticker">
  <button class="ticker__btn" type="button" data-open-address aria-haspopup="dialog" aria-label="نمایش آدرس کامل فروشگاه: ' . $e($s['address']['full']) . '">
    <span class="ticker__label">' . smr_icon('pin') . '<span>آدرس ما</span></span>
    <span class="ticker__viewport" aria-hidden="true">
      <span class="ticker__track"><span class="ticker__run">' . $run . '</span><span class="ticker__run">' . $run . '</span></span>
    </span>
  </button>
</div>
';
}

function smr_address_dialog($s) {
    $e = 'smr_e';
    $hours = implode('', array_map(fn($x) => '<li><span>' . $e($x['days']) . '</span><span>' . $e($x['time']) . '</span></li>', $s['hours']));
    return '<dialog class="sheet" id="address-dialog" aria-labelledby="address-dialog-title">
  <div class="sheet__inner">
    <button class="sheet__close" type="button" data-close-dialog aria-label="بستن">' . smr_icon('close') . '</button>
    <span class="sheet__badge">' . smr_icon('pin') . '</span>
    <h2 class="sheet__title" id="address-dialog-title">نشانی گالری ' . $e($s['name']) . '</h2>
    <p class="sheet__address" id="address-text">' . $e($s['address']['full']) . '</p>
    <ul class="sheet__meta">' . $hours . '</ul>
    <div class="sheet__actions">
      <a class="btn btn--primary" href="' . $e($s['mapUrl'] ?? '') . '" target="_blank" rel="noopener">' . smr_icon('route') . '<span>مسیریابی</span></a>
      <button class="btn btn--ghost" type="button" data-copy="' . $e($s['address']['full']) . '">' . smr_icon('copy') . '<span>کپی آدرس</span></button>
    </div>
    ' . (!empty($s['neshanUrl']) ? '<a class="sheet__alt" href="' . $e($s['neshanUrl']) . '" target="_blank" rel="noopener">مسیریابی با نشان</a>' : '') . '
  </div>
</dialog>
';
}

function smr_dock($active) {
    $nav = [
        ['home', '/', 'خانه', 'home'], ['categories', '/categories', 'دسته‌ها', 'grid'], ['assistant', '/assistant', 'دستیار', 'sparkles'],
        ['cart', '/cart', 'سبد', 'cart'], ['account', '/account', 'حساب', 'user'],
    ];
    $items = '';
    foreach ($nav as [$k, $href, $label, $ic]) {
        $items .= '<a class="dock-item" data-key="' . $k . '" href="' . smr_e(smr_url($href)) . '"' . ($k === $active ? ' aria-current="page"' : '') . ' draggable="false">'
            . smr_icon($ic) . '<span>' . $label . '</span>' . ($k === 'cart' ? '<b class="dock-badge" data-cart-count hidden>0</b>' : '') . '</a>';
    }
    return '<div class="nexv-dock" id="nexvDock">
  <nav class="dock-pill dock-glass" id="dockPill" aria-label="ناوبری اصلی"><span class="dock-thumb" id="dockThumb" aria-hidden="true"></span>' . $items . '<button type="button" class="dock-mini" id="dockMini" aria-label="بستن جستجو"></button></nav>
  <form class="dock-search dock-glass" id="dockSearch" action="' . smr_e(smr_url('/products')) . '" method="get" role="search">
    <button type="button" class="dock-search-btn" id="dockSearchBtn" aria-label="جستجو"></button>' . smr_icon('search', 'dock-search-ic') . '
    <input type="search" name="q" id="dockSearchInput" placeholder="جستجوی مبل، تخت، رنگ…" autocomplete="off" enterkeyhint="search" aria-label="جستجوی محصول" tabindex="-1">
  </form>
  <button type="button" class="dock-close dock-glass" id="dockSearchClose" aria-label="بستن جستجو" tabindex="-1">' . smr_icon('close') . '</button>
</div>
<div id="smrBg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span><span class="blob b4"></span></div>
';
}

function smr_footer($s) {
    $e = 'smr_e';
    $soc = (array) ($s['social'] ?? []);
    $social = '';
    foreach (['instagram' => 'اینستاگرام', 'telegram' => 'تلگرام', 'whatsapp' => 'واتس‌اپ'] as $k => $label) {
        if (!empty($soc[$k])) $social .= '<a href="' . $e($soc[$k]) . '" target="_blank" rel="noopener" aria-label="' . $label . '">' . smr_icon($k) . '</a>';
    }
    $menu = '';
    if (has_nav_menu('footer')) {
        $menu = wp_nav_menu(['theme_location' => 'footer', 'container' => false, 'echo' => false, 'depth' => 1, 'fallback_cb' => false]);
    }
    return '<footer class="site-footer">
  <div class="container site-footer__grid">
    <div class="site-footer__brand">
      <a class="site-footer__logo" href="/"><img class="site-logo" src="' . $e(smr_asset('/images/logo.png')) . '" alt="" width="56" height="56" loading="lazy">' . $e($s['fullName']) . '</a>
      <p>' . $e($s['tagline'] ?? '') . '</p>
      <div class="site-footer__social">' . $social . '</div>
    </div>
    <div>
      <h2 class="site-footer__title">فروشگاه</h2>
      <ul>
        <li><a href="/products">همه محصولات</a></li>
        <li><a href="/categories">دسته‌بندی‌ها</a></li>
        <li><a href="/assistant">دستیار هوشمند</a></li>
        <li><a href="/cart">سبد خرید</a></li>
      </ul>
    </div>
    <div>
      <h2 class="site-footer__title">سامیران</h2>
      <ul>
        <li><a href="/about">درباره ما</a></li>
        <li><a href="/contact">تماس با ما</a></li>
      </ul>' . $menu . '
    </div>
    <div>
      <h2 class="site-footer__title">ارتباط</h2>
      <address>
        <a href="' . $e(smr_tel_href($s['phoneIntl'] ?? $s['phone'])) . '" dir="ltr">' . $e(smr_fa_digits($s['phone'])) . '</a><br>
        ' . (!empty($s['email']) && !str_ends_with($s['email'], '.example') ? '<a href="mailto:' . $e($s['email']) . '">' . $e($s['email']) . '</a><br>' : '') . '
        <button type="button" class="link-btn" data-open-address>' . $e($s['address']['short'] ?? '') . '</button>
      </address>
    </div>
  </div>
  <div class="container site-footer__bottom">
    <p>© ' . smr_fa_digits(smr_jalali_year()) . ' ' . $e($s['fullName']) . ' — همه حقوق محفوظ است.</p><p><a href="' . $e(SMR_URI . '/assets/images/photos/credits.html') . '">اعتبار عکس‌ها</a></p><div class="smr-mode" id="smrMode" role="group" aria-label="حالت نمایش"><button type="button" data-mode="light" aria-pressed="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><span>روشن</span></button><button type="button" data-mode="dark" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg><span>تیره</span></button></div>
  </div>
</footer>
';
}

add_action('after_setup_theme', function () {
    register_nav_menus(['footer' => 'لینک‌های پانویس']);
});
