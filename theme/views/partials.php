<?php
/** قطعه‌های تکراری HTML (همتای server/views/partials.js). */
defined('ABSPATH') || exit;

function smr_product_card($p, $category, $o = []) {
    $eager = !empty($o['eager']);
    $index = (int) ($o['index'] ?? 0);
    $h = 'h' . (int) ($o['headingLevel'] ?? 3);
    $off = smr_discount($p['price'], $p['oldPrice']);
    $e = 'smr_e';
    $slug = $e($p['slug']);
    $name = $e($p['name']);
    $html = '<article class="product-card reveal' . (!empty($p['whiteBg']) ? ' is-whitebg' : '') . '" data-product-card data-slug="' . $slug . '"'
        . ' data-name="' . $e($p['name'] . ' ' . $p['shortDescription'] . ' ' . ($category['name'] ?? '')) . '"'
        . ' data-category="' . $e($p['category']) . '" data-price="' . (int) $p['price'] . '" data-stock="' . ($p['inStock'] ? 1 : 0) . '"'
        . ' data-featured="' . ($p['featured'] ? 1 : 0) . '" data-index="' . $index . '">'
        . '<a class="product-card__media" href="/products/' . $slug . '" tabindex="-1" aria-hidden="true">'
        . '<img src="' . $e(smr_asset($p['images'][0])) . '" alt="' . $name . '" width="800" height="600" ' . ($eager ? 'fetchpriority="high"' : 'loading="lazy"') . ' decoding="async">'
        . (!empty($p['images'][1]) ? '<img class="product-card__alt" src="' . $e(smr_asset($p['images'][1])) . '" alt="" width="800" height="600" loading="lazy" decoding="async">' : '')
        . ($off ? '<span class="tag tag--sale">' . smr_fa_num($off) . '٪ تخفیف</span>' : '')
        . (!$p['inStock'] ? '<span class="tag tag--muted">ناموجود</span>' : '')
        . '</a><div class="product-card__body">'
        . ($category ? '<a class="product-card__cat" href="/categories/' . $e($category['slug']) . '">' . $e($category['name']) . '</a>' : '')
        . "<$h class=\"product-card__title\"><a href=\"/products/$slug\">$name</a></$h>"
        . '<p class="product-card__desc">' . $e($p['shortDescription']) . '</p>'
        . '<div class="product-card__foot"><p class="price"><span class="price__now">' . $e(smr_price($p['price'])) . '</span>'
        . ($p['oldPrice'] ? '<del class="price__old" aria-label="قیمت قبلی">' . $e(smr_price($p['oldPrice'])) . '</del>' : '')
        . '</p>'
        . ($p['inStock'] ? '<button class="icon-btn" type="button" data-add-to-cart="' . $slug . '" aria-label="افزودن ' . $name . ' به سبد خرید">' . smr_icon('plus') . '</button>' : '')
        . '</div></div></article>';
    return $html;
}

function smr_breadcrumb($items) {
    $out = '<nav class="breadcrumb" aria-label="مسیر صفحه"><ol>';
    $n = count($items);
    foreach (array_values($items) as $i => $it) {
        $out .= $i === $n - 1
            ? '<li><span aria-current="page">' . smr_e($it['name']) . '</span></li>'
            : '<li><a href="' . smr_e($it['path']) . '">' . smr_e($it['name']) . '</a></li>';
    }
    return $out . '</ol></nav>';
}

/** title خام HTML است (مثل نسخه JS)؛ بقیه escape می‌شوند. */
function smr_page_head($o) {
    return '<section class="page-head container">'
        . (!empty($o['crumbs']) ? smr_breadcrumb($o['crumbs']) : '')
        . (!empty($o['eyebrow']) ? '<p class="eyebrow">' . smr_e($o['eyebrow']) . '</p>' : '')
        . '<h1 class="page-head__title">' . $o['title'] . '</h1>'
        . (!empty($o['lead']) ? '<p class="page-head__lead">' . smr_e($o['lead']) . '</p>' : '')
        . '</section>';
}

function smr_category_card($c, $count, $large = false) {
    return '<a class="cat-card reveal' . ($large ? ' cat-card--lg' : '') . '" href="/categories/' . smr_e($c['slug']) . '">'
        . '<img src="' . smr_e(smr_asset($c['image'])) . '" alt="' . smr_e('دسته‌بندی ' . $c['name']) . '" width="800" height="600" loading="lazy" decoding="async">'
        . '<span class="cat-card__body"><span class="cat-card__title">' . smr_e($c['name']) . '</span>'
        . '<span class="cat-card__meta">' . smr_fa_num($count) . ' محصول ' . smr_icon('arrowLeft') . '</span></span></a>';
}

function smr_cat_map() {
    return array_column(smr_get_catalog()['categories'], null, 'slug');
}
