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
<meta name="theme-color" content="#F6EFE4">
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
<link rel="icon" href="' . $e(smr_asset('/favicon.svg')) . '" type="image/svg+xml">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="' . $e(smr_asset('/fonts/vazirmatn-arabic-400-normal.woff2')) . '" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="' . $e(smr_asset('/fonts/noto-naskh-arabic-arabic-700-normal.woff2')) . '" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="' . $e(smr_asset('/css/main.css') . '?v=' . SMR_VERSION) . '">
<script src="' . $e(smr_asset('/js/boot.js')) . '"></script>
';
    foreach ($jsonLd as $d) $h .= '<script type="application/ld+json">' . smr_json($d) . "</script>\n";
    if (is_admin_bar_showing()) $h .= '<style>.admin-bar .island-wrap{top:calc(var(--island-top) + 32px)}@media (max-width:782px){.admin-bar .island-wrap{top:calc(var(--island-top) + 46px)}#wpadminbar{position:fixed}}</style>' . "\n";
    $h .= $wpHead . '</head>
<body class="' . $e($bodyClass) . '">
<a class="skip-link" href="#main">پرش به محتوای اصلی</a>
' . smr_header($s, $nav) . smr_ticker($s) . '
<main id="main" tabindex="-1">
' . $o['content'] . '
</main>
' . smr_footer($s) . smr_dock($nav) . smr_address_dialog($s) . '
<div class="toast-region" id="toast-region" role="status" aria-live="polite" aria-atomic="true"></div>
<script type="application/json" id="catalog-data">' . smr_json($catalog) . "</script>\n";
    foreach ($scripts as $src) $h .= '<script type="module" src="' . $e(smr_asset($src) . '?v=' . SMR_VERSION) . "\"></script>\n";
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
    return '<header class="island-wrap">
  <div class="island" id="island" data-expanded="false">
    <div class="island__bar">
      <a class="island__brand" href="/" aria-label="' . $e($s['fullName']) . ' — صفحه اصلی">
        <span class="island__logo" aria-hidden="true">س</span>
        <span class="island__name"><b>' . $e($s['name']) . '</b><i dir="ltr">SAMIRAN</i></span>
      </a>
      <a class="island__phone" href="' . $tel . '" aria-label="تماس تلفنی با فروشگاه: ' . $e(smr_fa_digits($s['phone'])) . '">
        <span class="island__pulse" aria-hidden="true">' . smr_icon('phone') . '</span>
        <span class="island__phone-num" dir="ltr">' . $e(smr_fa_digits($s['phone'])) . '</span>
      </a>
      <a class="island__icon-btn" href="/cart" aria-label="سبد خرید">' . smr_icon('cart') . '<span class="cart-badge" data-cart-count hidden>۰</span></a>
      <button class="island__icon-btn island__toggle" type="button" aria-expanded="false" aria-controls="island-panel" aria-label="باز کردن منو">
        <span class="island__toggle-open">' . smr_icon('menu') . '</span><span class="island__toggle-close">' . smr_icon('close') . '</span>
      </button>
    </div>
    <div class="island__panel" id="island-panel">
      <div class="island__panel-inner">
      <nav aria-label="منوی سایت"><ul class="island__links">' . $links . '</ul></nav>
      <div class="island__panel-foot">
        <a class="island__ai" href="/assistant">' . smr_icon('sparkles') . '<span>مبل را در خانه خودت ببین</span></a>
        <span class="island__hours">' . smr_icon('clock') . ' ' . $e($h0['days']) . ': ' . $e($h0['time']) . '</span>
      </div>
      </div>
    </div>
  </div>
</header>
';
}

function smr_ticker($s) {
    $e = 'smr_e';
    $hours = implode(' — ', array_map(fn($x) => $e($x['days']) . ': ' . $e($x['time']), $s['hours']));
    $items = [
        smr_icon('pin') . '<span>' . $e($s['address']['full']) . '</span>',
        smr_icon('clock') . '<span>' . $hours . '</span>',
        smr_icon('phone') . '<span dir="ltr">' . $e(smr_fa_digits($s['phone'])) . '</span>',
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
        ['home', '/', 'خانه', 'home'], ['products', '/products', 'محصولات', 'sofa'], ['assistant', '/assistant', 'دستیار', 'sparkles'],
        ['categories', '/categories', 'دسته‌ها', 'grid'], ['cart', '/cart', 'سبد', 'cart'],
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
      <a class="site-footer__logo" href="/"><span class="island__logo" aria-hidden="true">س</span>' . $e($s['fullName']) . '</a>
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
        <a href="mailto:' . $e($s['email']) . '">' . $e($s['email']) . '</a><br>
        <button type="button" class="link-btn" data-open-address>' . $e($s['address']['short'] ?? '') . '</button>
      </address>
    </div>
  </div>
  <div class="container site-footer__bottom">
    <p>© ' . smr_fa_digits(smr_jalali_year()) . ' ' . $e($s['fullName']) . ' — همه حقوق محفوظ است.</p>
  </div>
</footer>
';
}

add_action('after_setup_theme', function () {
    register_nav_menus(['footer' => 'لینک‌های پانویس']);
});
