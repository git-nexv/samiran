<?php
/** صفحه‌های سایت (همتای server/views/pages/*.js). */
defined('ABSPATH') || exit;

function smr_crumbs(...$items) {
    return array_merge([['name' => 'خانه', 'path' => '/']], $items);
}

/* ---------- خانه ---------- */
function smr_page_home() {
    $s = smr_get_store();
    $c = smr_get_catalog();
    $e = 'smr_e'; $i = 'smr_icon'; $a = 'smr_asset';
    $catMap = smr_cat_map();
    $feat = array_values(array_filter($c['products'], fn($p) => $p['featured']));
    $featured = array_slice($feat ?: $c['products'], 0, 8);
    $cats = '';
    foreach ($c['categories'] as $k => $cat) $cats .= smr_category_card($cat, count(smr_products_by_category($cat['slug'])), $k === 0 || $k === 3);
    $cards = '';
    foreach ($featured as $k => $p) $cards .= smr_product_card($p, $catMap[$p['category']] ?? null, ['index' => $k]);
    $cards4 = '';
    foreach (array_slice($featured, 0, 4) as $k => $p) $cards4 .= smr_product_card($p, $catMap[$p['category']] ?? null, ['index' => $k]);
    $f0 = $featured[0] ?? null;
    $heroCard = $f0 ? '<figcaption class="hero__card"><span class="hero__card-eyebrow">پیشنهاد فصل</span><a href="/products/' . $e($f0['slug']) . '">' . $e($f0['name']) . ' ' . $i('arrowLeft') . '</a></figcaption>' : '';
    $after = $f0 ? '<div class="band__frame band__frame--after"><img src="' . $e($a($f0['images'][0])) . '" alt="" width="800" height="600" loading="lazy"><span>با ' . $e($f0['name']) . '</span></div>' : '';
    $tel = $e(smr_tel_href($s['phoneIntl'] ?? $s['phone']));
    $phone = $e(smr_fa_digits($s['phone']));
    $wa = $e($s['social']['whatsapp'] ?? '' ?: '/contact');
    $desc = $e($s['description']);
    $addr = $e($s['address']['full']);
    $hero = $e($a('/images/photos/hero.jpg'));
    $sofas = $e($a('/images/photos/sofa-aram-3-seater-2.jpg'));

    $content = <<<HTML
<section class="hero container">
  <div class="hero__text">
    <p class="eyebrow reveal">مبلمان و تخت‌خواب · ساخت ایران</p>
    <h1 class="hero__title reveal">خانه‌ای <em>گرم</em>،<br>با مبلمانی که <em>می‌ماند</em></h1>
    <p class="hero__lead reveal">$desc</p>
    <div class="hero__actions reveal">
      <a class="btn btn--primary btn--lg" href="/products">{$i('sofa')}<span>دیدن محصولات</span></a>
      <a class="btn btn--ghost btn--lg" href="/assistant">{$i('sparkles')}<span>امتحان در خانه من</span></a>
    </div>
    <ul class="hero__trust reveal">
      <li>{$i('truck')}<span>ارسال به سراسر ایران</span></li>
      <li>{$i('shield')}<span>تا ۵ سال ضمانت</span></li>
      <li>{$i('leaf')}<span>چوب و پارچه مرغوب</span></li>
    </ul>
  </div>
  <figure class="hero__media reveal">
    <img src="$hero" alt="نشیمن با مبل ال تیره، کوسن‌های قرمز و میز جلومبلی چوبی" width="800" height="600" fetchpriority="high">
    $heroCard
  </figure>
</section>

<section class="section container" aria-labelledby="cats-title">
  <div class="section__head">
    <div>
      <p class="eyebrow">دسته‌بندی‌ها</p>
      <h2 class="section__title" id="cats-title"><strong>برای هر گوشه</strong> از خانه</h2>
    </div>
    <a class="link-arrow" href="/categories">همه دسته‌ها {$i('arrowLeft')}</a>
  </div>
  <div class="cat-mosaic">$cats</div>
</section>

<section class="section container" aria-labelledby="featured-title">
  <div class="section__head">
    <div>
      <p class="eyebrow">منتخب سامیران</p>
      <h2 class="section__title" id="featured-title"><strong>محبوب‌ترین</strong> محصولات</h2>
    </div>
    <a class="link-arrow" href="/products">همه محصولات {$i('arrowLeft')}</a>
  </div>
  <div class="product-grid">$cards4</div>
</section>

<section class="band" aria-labelledby="tryon-title">
  <div class="container band__grid">
    <div class="band__text reveal">
      <p class="eyebrow eyebrow--light">قبل از خرید، ببین</p>
      <h2 class="band__title" id="tryon-title">مبل را <em>داخل خانه خودت</em> ببین</h2>
      <p>یک عکس از اتاقت بفرست، محصول را انتخاب کن و دستیار هوشمند سامیران آن را با نور و زاویه درست در همان فضا می‌چیند. رنگ و جای مبل را عوض کن، تصویر را دانلود کن و از همان‌جا سفارش بده.</p>
      <ol class="band__steps">
        <li><span>۱</span>عکس اتاق را آپلود کن</li>
        <li><span>۲</span>محصول و رنگ را انتخاب کن</li>
        <li><span>۳</span>نتیجه را ببین و سفارش بده</li>
      </ol>
      <a class="btn btn--light btn--lg" href="/assistant">{$i('sparkles')}<span>شروع کن</span></a>
    </div>
    <div class="band__visual reveal" aria-hidden="true">
      <div class="band__frame band__frame--before"><img src="$sofas" alt="" width="800" height="600" loading="lazy"><span>عکس شما</span></div>
      $after
    </div>
  </div>
</section>

<section class="ring3d" data-ring3d aria-labelledby="ring-title">
  <div class="container ring3d__head">
    <p class="eyebrow">نمایش سه‌بعدی</p>
    <h2 class="section__title" id="ring-title">محصولات را بچرخانید</h2>
    <p class="muted">بکشید تا بچرخد؛ روی هر محصول بزنید تا باز شود.</p>
  </div>
  <div class="ring3d__stage" role="region" aria-label="گالری سه‌بعدی محصولات"><div class="ring3d__ring"></div><template data-ring-src>$cards</template><div class="ring3d__floor"></div></div>
  <div class="ring3d__nav"><button type="button" data-ring-prev aria-label="چرخش به راست">›</button><button type="button" data-ring-next aria-label="چرخش به چپ">‹</button></div>
</section>

<section class="section container" aria-labelledby="values-title">
  <div class="section__head section__head--center">
    <p class="eyebrow">چرا سامیران</p>
    <h2 class="section__title" id="values-title"><strong>ساده، گرم</strong> و ماندگار</h2>
  </div>
  <div class="values">
    <article class="value reveal"><span class="value__icon">{$i('award')}</span><h3>ساخت دقیق</h3><p>اسکلت از چوب خشک‌شده و دوخت‌های دستی؛ هر قطعه پیش از ارسال بازبینی می‌شود.</p></article>
    <article class="value reveal"><span class="value__icon">{$i('shield')}</span><h3>ضمانت واقعی</h3><p>تا پنج سال ضمانت اسکلت و خدمات پس از فروش در تمام شهرها.</p></article>
    <article class="value reveal"><span class="value__icon">{$i('truck')}</span><h3>ارسال و نصب</h3><p>ارسال ایمن و نصب رایگان در تهران؛ ارسال به سراسر ایران با بسته‌بندی چندلایه.</p></article>
  </div>
</section>

<section class="section container" aria-labelledby="visit-title">
  <div class="visit reveal">
    <div class="visit__text">
      <p class="eyebrow">گالری ما</p>
      <h2 class="section__title" id="visit-title"><strong>از نزدیک</strong> ببینید و لمس کنید</h2>
      <p>$addr</p>
    </div>
    <div class="visit__actions">
      <a class="btn btn--primary" href="$tel">{$i('phone')}<span dir="ltr">$phone</span></a>
      <a class="btn btn--ghost" href="$wa" target="_blank" rel="noopener">{$i('whatsapp')}<span>واتس‌اپ</span></a>
      <button class="btn btn--ghost" type="button" data-open-address>{$i('route')}<span>مسیریابی</span></button>
    </div>
  </div>
</section>
HTML;
    return smr_layout([
        'titleFull' => $s['fullName'] . ' | خرید آنلاین مبل راحتی و تخت‌خواب',
        'title' => $s['fullName'] . ' — خرید آنلاین مبل و تخت‌خواب',
        'description' => $s['description'], 'path' => '/', 'nav' => 'home', 'content' => $content,
        'jsonLd' => [smr_schema_website($s), smr_schema_itemlist($featured, 'محصولات منتخب')],
    ]);
}

/* ---------- محصولات ---------- */
function smr_page_products($q) {
    $c = smr_get_catalog();
    $e = 'smr_e'; $i = 'smr_icon';
    $catMap = smr_cat_map();
    $f = smr_parse_filters($q);
    $visible = smr_apply_filters($c['products'], $f, $c['categories']);
    $vis = array_flip(array_column($visible, 'slug'));
    $ordered = array_merge($visible, array_values(array_filter($c['products'], fn($p) => !isset($vis[$p['slug']]))));
    $idx = array_flip(array_column($c['products'], 'slug'));
    $hasFilters = $f['q'] !== '' || $f['category'] !== '' || $f['price'] !== '' || $f['stock'];
    $crumbs = smr_crumbs(['name' => 'محصولات', 'path' => '/products']);
    $catOpts = '';
    foreach ($c['categories'] as $x) $catOpts .= '<option value="' . $e($x['slug']) . '"' . ($x['slug'] === $f['category'] ? ' selected' : '') . '>' . $e($x['name']) . '</option>';
    $priceOpts = '';
    foreach (smr_price_ranges() as $r) $priceOpts .= '<option value="' . $e($r['value']) . '"' . ($r['value'] === $f['price'] ? ' selected' : '') . '>' . $e($r['label']) . '</option>';
    $sortOpts = '';
    foreach (smr_sorts() as $r) $sortOpts .= '<option value="' . $e($r['value']) . '"' . ($r['value'] === $f['sort'] ? ' selected' : '') . '>' . $e($r['label']) . '</option>';
    $grid = '';
    foreach ($ordered as $k => $p) {
        $card = smr_product_card($p, $catMap[$p['category']] ?? null, ['eager' => $k < 2, 'index' => $idx[$p['slug']], 'headingLevel' => 2]);
        $grid .= isset($vis[$p['slug']]) ? $card : preg_replace('/^<article /', '<article hidden ', $card);
    }
    $head = smr_page_head(['eyebrow' => 'فروشگاه', 'title' => '<strong>همه</strong> محصولات', 'lead' => 'مبل، تخت‌خواب، میز و دکور؛ جستجو کنید، فیلتر بزنید و محصول دلخواهتان را پیدا کنید.', 'crumbs' => $crumbs]);
    $qv = $e($f['q']);
    $checked = $f['stock'] ? ' checked' : '';
    $resetHidden = $hasFilters ? '' : ' hidden';
    $count = smr_fa_num(count($visible));
    $emptyHidden = $visible ? ' hidden' : '';
    $content = <<<HTML
$head
<section class="container shop" aria-label="فهرست محصولات">
  <form class="filters" id="filters" action="/products" method="get" role="search" aria-label="جستجو و فیلتر محصولات">
    <div class="field field--search">
      <label for="f-q" class="visually-hidden">جستجو در محصولات</label>
      {$i('search')}
      <input id="f-q" name="q" type="search" value="$qv" placeholder="جستجو: مبل ال، تخت چوبی…" autocomplete="off" maxlength="80">
    </div>
    <div class="field">
      <label for="f-category">دسته‌بندی</label>
      <select id="f-category" name="category"><option value="">همه دسته‌ها</option>$catOpts</select>
    </div>
    <div class="field">
      <label for="f-price">محدوده قیمت</label>
      <select id="f-price" name="price">$priceOpts</select>
    </div>
    <div class="field">
      <label for="f-sort">مرتب‌سازی</label>
      <select id="f-sort" name="sort">$sortOpts</select>
    </div>
    <label class="check"><input type="checkbox" name="stock" value="1"$checked><span>فقط موجود</span></label>
    <div class="filters__actions">
      <button class="btn btn--primary btn--sm js-hide" type="submit">{$i('filter')}<span>اعمال</span></button>
      <a class="btn btn--ghost btn--sm" href="/products" id="f-reset"$resetHidden>پاک کردن فیلترها</a>
    </div>
  </form>

  <p class="shop__count" id="result-count" aria-live="polite">$count محصول</p>
  <div class="product-grid" id="product-grid">$grid</div>

  <div class="empty" id="empty-state"$emptyHidden>
    <span class="empty__icon">{$i('search')}</span>
    <h2>محصولی با این مشخصات پیدا نشد</h2>
    <p>عبارت دیگری جستجو کنید یا فیلترها را پاک کنید. می‌توانید از دستیار هوشمند هم کمک بگیرید.</p>
    <div class="empty__actions">
      <a class="btn btn--ghost" href="/products">نمایش همه محصولات</a>
      <a class="btn btn--primary" href="/assistant#chat">{$i('sparkles')}<span>پرسیدن از دستیار</span></a>
    </div>
  </div>
</section>
HTML;
    return smr_layout([
        'title' => $hasFilters && $f['q'] !== '' ? 'جستجوی «' . $f['q'] . '» در محصولات' : 'محصولات — خرید مبل، تخت‌خواب، میز و دکور',
        'description' => 'فهرست کامل محصولات گالری سامیران: مبل راحتی، مبل ال، تخت‌خواب دونفره، میز ناهارخوری، صندلی، کنسول و آباژور با بهترین قیمت و ضمانت.',
        'path' => '/products', 'nav' => 'products', 'noindex' => $hasFilters, 'content' => $content,
        'scripts' => ['/js/products.js'],
        'jsonLd' => [smr_schema_breadcrumb($crumbs), smr_schema_itemlist($visible, 'محصولات سامیران')],
    ]);
}

/* ---------- دسته‌بندی‌ها ---------- */
function smr_page_categories() {
    $c = smr_get_catalog();
    $crumbs = smr_crumbs(['name' => 'دسته‌بندی‌ها', 'path' => '/categories']);
    $grid = '';
    foreach ($c['categories'] as $x) {
        $grid .= '<div class="cat-grid__item">' . smr_category_card($x, count(smr_products_by_category($x['slug']))) . '<p class="cat-grid__desc">' . smr_e($x['description']) . '</p></div>';
    }
    $content = smr_page_head(['eyebrow' => 'دسته‌بندی‌ها', 'title' => '<strong>هر فضا</strong>، یک انتخاب', 'lead' => 'از نشیمن تا اتاق خواب؛ دسته مورد نظرتان را انتخاب کنید.', 'crumbs' => $crumbs])
        . '<section class="container section section--tight" aria-label="فهرست دسته‌بندی‌ها"><div class="cat-grid">' . $grid . '</div></section>';
    return smr_layout([
        'title' => 'دسته‌بندی محصولات — مبل، تخت‌خواب، میز، صندلی و دکور',
        'description' => 'دسته‌بندی‌های گالری سامیران: مبل راحتی، تخت‌خواب، میز، صندلی و مبل تک، کمد و کنسول، روشنایی و دکور. محصول مناسب هر فضای خانه را پیدا کنید.',
        'path' => '/categories', 'nav' => 'categories', 'content' => $content,
        'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

function smr_page_category($cat) {
    $c = smr_get_catalog();
    $e = 'smr_e';
    $items = smr_products_by_category($cat['slug']);
    $crumbs = smr_crumbs(['name' => 'دسته‌بندی‌ها', 'path' => '/categories'], ['name' => $cat['name'], 'path' => '/categories/' . $cat['slug']]);
    $chips = '';
    foreach ($c['categories'] as $x) $chips .= '<a class="chip" href="/categories/' . $e($x['slug']) . '"' . ($x['slug'] === $cat['slug'] ? ' aria-current="page"' : '') . '>' . $e($x['name']) . '</a>';
    if ($items) {
        $body = '<div class="product-grid">';
        foreach ($items as $k => $p) $body .= smr_product_card($p, $cat, ['eager' => $k < 2, 'index' => $k, 'headingLevel' => 2]);
        $body .= '</div>';
    } else {
        $body = '<div class="empty"><span class="empty__icon">' . smr_icon('grid') . '</span><h2>به‌زودی محصولات این دسته اضافه می‌شوند</h2><p>تا آن زمان، سایر محصولات را ببینید.</p><a class="btn btn--primary" href="/products">همه محصولات</a></div>';
    }
    $content = smr_page_head(['eyebrow' => 'دسته‌بندی', 'title' => $e($cat['name']), 'lead' => $cat['description'], 'crumbs' => $crumbs])
        . '<section class="container section section--tight" aria-label="محصولات ' . $e($cat['name']) . '"><nav class="chips" aria-label="دسته‌های دیگر">' . $chips . '</nav>' . $body . '</section>';
    return smr_layout([
        'title' => 'خرید ' . $cat['name'],
        'description' => trim(($cat['description'] ?: '') . ' مشاهده و خرید آنلاین ' . $cat['name'] . ' از گالری سامیران با ضمانت کیفیت و ارسال به سراسر ایران.'),
        'path' => '/categories/' . $cat['slug'], 'nav' => 'categories',
        'ogImage' => str_ends_with($cat['image'], '.svg') ? null : $cat['image'],
        'content' => $content,
        'jsonLd' => [smr_schema_breadcrumb($crumbs), smr_schema_itemlist($items, $cat['name'])],
    ]);
}

/* ---------- محصول ---------- */
function smr_page_product($p) {
    $s = smr_get_store();
    $c = smr_get_catalog();
    $e = 'smr_e'; $i = 'smr_icon'; $a = 'smr_asset'; $fa = 'smr_fa_digits';
    $catMap = smr_cat_map();
    $cat = $catMap[$p['category']] ?? null;
    $off = smr_discount($p['price'], $p['oldPrice']);
    $related = array_slice(array_merge(
        array_filter($c['products'], fn($x) => $x['category'] === $p['category'] && $x['slug'] !== $p['slug']),
        array_filter($c['products'], fn($x) => $x['category'] !== $p['category'] && $x['featured'])
    ), 0, 4);
    $crumbs = smr_crumbs(['name' => 'محصولات', 'path' => '/products']);
    if ($cat) $crumbs[] = ['name' => $cat['name'], 'path' => '/categories/' . $cat['slug']];
    $crumbs[] = ['name' => $p['name'], 'path' => '/products/' . $p['slug']];
    $d = $p['dimensions'];
    $n = count($p['images']);

    $imgs = '';
    $thumbs = '';
    foreach ($p['images'] as $k => $src) {
        $imgs .= '<img class="gallery__img' . ($k === 0 ? ' is-active' : '') . '" src="' . $e($a($src)) . '" alt="' . $e($p['name'] . ' — تصویر ' . $fa($k + 1)) . '" width="800" height="600" '
            . ($k === 0 ? 'fetchpriority="high"' : 'loading="lazy"') . ' decoding="async"' . ($k === 0 ? '' : ' hidden') . '>';
        $thumbs .= '<button type="button" class="gallery__thumb" data-gallery-thumb="' . $k . '" aria-label="نمایش تصویر ' . $fa($k + 1) . '" aria-pressed="' . ($k === 0 ? 'true' : 'false') . '">'
            . '<img src="' . $e($a($src)) . '" alt="" width="160" height="120" loading="lazy" decoding="async"></button>';
    }
    $navBtns = $n > 1 ? '<button class="gallery__nav gallery__nav--prev" type="button" data-gallery-prev aria-label="تصویر قبلی">' . $i('arrowRight') . '</button><button class="gallery__nav gallery__nav--next" type="button" data-gallery-next aria-label="تصویر بعدی">' . $i('arrowLeft') . '</button>' : '';
    $thumbs = $n > 1 ? '<div class="gallery__thumbs" role="group" aria-label="تصاویر محصول">' . $thumbs . '</div>' : '';
    $offTag = $off ? '<span class="tag tag--sale">' . smr_fa_num($off) . '٪ تخفیف</span>' : '';
    $catLink = $cat ? '<a class="eyebrow" href="/categories/' . $e($cat['slug']) . '">' . $e($cat['name']) . '</a>' : '';
    $price = $e(smr_price($p['price'], $s['currency']));
    $old = $p['oldPrice'] ? '<del class="price__old" aria-label="قیمت قبلی">' . $e(smr_price($p['oldPrice'], $s['currency'])) . '</del>' : '';
    $stock = $p['inStock'] ? '<p class="stock stock--in">' . $i('check') . ' موجود در انبار — آماده ارسال</p>' : '<p class="stock stock--out">فعلاً ناموجود؛ برای سفارش تماس بگیرید</p>';
    $swatches = '';
    if ($p['colors']) {
        $list = '';
        foreach ($p['colors'] as $k => $col) {
            $list .= '<label class="swatch" style="--c:' . $e($col['hex']) . '"><input type="radio" name="color" value="' . $e($col['name']) . '"' . ($k === 0 ? ' checked' : '') . '>'
                . '<span class="swatch__dot" aria-hidden="true"></span><span class="visually-hidden">' . $e($col['name']) . '</span></label>';
        }
        $swatches = '<fieldset class="swatches"><legend>رنگ: <span data-color-label>' . $e($p['colors'][0]['name']) . '</span></legend><div class="swatches__list">' . $list . '</div></fieldset>';
    }
    $disabled = $p['inStock'] ? '' : ' disabled';
    $addLabel = $p['inStock'] ? 'افزودن به سبد خرید' : 'ناموجود';
    $tryHref = $e('/assistant?product=' . rawurlencode($p['slug']) . '#try-on');
    $warranty = $e($p['warranty'] ?: 'ضمانت کیفیت');
    $tel = $e(smr_tel_href($s['phoneIntl'] ?? $s['phone']));
    $phone = $e($fa($s['phone']));
    $features = $p['features'] ? '<h3>ویژگی‌ها</h3><ul class="ticks">' . implode('', array_map(fn($x) => '<li>' . $i('check') . '<span>' . $e($x) . '</span></li>', $p['features'])) . '</ul>' : '';
    $dims = $d ? '<div class="dims" aria-hidden="true"><span class="dims__w">عرض ' . $fa($d['width']) . '</span><span class="dims__h">ارتفاع ' . $fa($d['height']) . '</span><span class="dims__d">عمق ' . $fa($d['depth']) . '</span>' . $i('ruler') . '</div>' : '';
    $rows = ($d ? '<tr><th scope="row">ابعاد (عرض × عمق × ارتفاع)</th><td>' . $fa("{$d['width']} × {$d['depth']} × {$d['height']}") . ' سانتی‌متر</td></tr>' : '')
        . ($p['material'] ? '<tr><th scope="row">جنس</th><td>' . $e($p['material']) . '</td></tr>' : '')
        . ($p['colors'] ? '<tr><th scope="row">رنگ‌های موجود</th><td>' . $e(implode('، ', array_column($p['colors'], 'name'))) . '</td></tr>' : '')
        . ($p['warranty'] ? '<tr><th scope="row">ضمانت</th><td>' . $e($p['warranty']) . '</td></tr>' : '')
        . '<tr><th scope="row">کد محصول</th><td dir="ltr">' . $e($p['id']) . '</td></tr>';
    $rel = '';
    if ($related) {
        $cards = '';
        foreach (array_values($related) as $k => $x) $cards .= smr_product_card($x, $catMap[$x['category']] ?? null, ['index' => $k]);
        $rel = '<section class="container section" aria-labelledby="related-title"><div class="section__head"><h2 class="section__title" id="related-title"><strong>شاید</strong> این‌ها را هم بپسندید</h2></div><div class="product-grid">' . $cards . '</div></section>';
    }
    $bc = smr_breadcrumb($crumbs);
    $name = $e($p['name']);
    $short = $e($p['shortDescription']);
    $desc = $e($p['description']);
    $slug = $e($p['slug']);

    $content = <<<HTML
<div class="container">$bc</div>
<section class="container pdp" aria-labelledby="product-title">
  <div class="gallery" data-gallery>
    <div class="gallery__stage">$imgs $navBtns $offTag</div>
    $thumbs
  </div>
  <div class="pdp__info">
    $catLink
    <h1 class="pdp__title" id="product-title">$name</h1>
    <p class="pdp__short">$short</p>
    <p class="price price--lg"><span class="price__now">$price</span> $old</p>
    $stock
    <form class="buy" data-buy-form data-slug="$slug">
      $swatches
      <div class="buy__row">
        <div class="qty" role="group" aria-label="تعداد">
          <button type="button" class="qty__btn" data-qty-inc aria-label="افزایش تعداد">{$i('plus')}</button>
          <input class="qty__input" type="number" name="qty" value="1" min="1" max="10" inputmode="numeric" aria-label="تعداد">
          <button type="button" class="qty__btn" data-qty-dec aria-label="کاهش تعداد">{$i('minus')}</button>
        </div>
        <button class="btn btn--primary btn--lg buy__add" type="submit"$disabled>{$i('cart')}<span>$addLabel</span></button>
      </div>
      <a class="btn btn--try btn--lg" href="$tryHref" data-try-link>{$i('sparkles')}<span>امتحان کن در خونه من</span></a>
    </form>
    <ul class="pdp__perks">
      <li>{$i('truck')}<span>ارسال ایمن به سراسر ایران</span></li>
      <li>{$i('shield')}<span>$warranty</span></li>
      <li>{$i('phone')}<span>مشاوره خرید: <a href="$tel" dir="ltr">$phone</a></span></li>
    </ul>
  </div>
</section>

<section class="container pdp-details" aria-label="جزئیات محصول">
  <div class="pdp-details__grid">
    <article class="detail-card">
      <h2>درباره این محصول</h2>
      <p>$desc</p>
      $features
    </article>
    <article class="detail-card">
      <h2>مشخصات و ابعاد</h2>
      $dims
      <table class="spec"><caption class="visually-hidden">مشخصات فنی $name</caption><tbody>$rows</tbody></table>
    </article>
  </div>
</section>
$rel
HTML;
    $raster = null;
    foreach ($p['images'] as $src) if (!str_ends_with($src, '.svg')) { $raster = $src; break; }
    return smr_layout([
        'title' => $p['name'] . ($cat ? ' | ' . $cat['name'] : ''),
        'description' => $p['shortDescription'] . ' قیمت ' . smr_price($p['price'], $s['currency']) . ($p['material'] ? '، جنس: ' . $p['material'] : '') . '. خرید آنلاین از گالری سامیران.',
        'path' => '/products/' . $p['slug'], 'nav' => 'products', 'ogType' => 'product',
        'ogImage' => $raster, 'ogImageAlt' => $p['name'], 'content' => $content,
        'scripts' => ['/js/product.js'],
        'jsonLd' => [smr_schema_breadcrumb($crumbs), smr_schema_product($p, $cat, $s)],
    ]);
}

/* ---------- سبد خرید و تسویه‌حساب (محتوا در مرورگر از localStorage ساخته می‌شود) ---------- */
function smr_cart_summary($withButton) {
    $btn = $withButton ? '<a class="btn btn--primary btn--lg btn--block" href="/checkout" data-checkout-btn>' . smr_icon('check') . '<span>ادامه و تسویه‌حساب</span></a>' : '';
    return '<aside class="summary" aria-labelledby="summary-title"><h2 id="summary-title">خلاصه سفارش</h2><dl>'
        . '<div><dt>جمع کالاها</dt><dd data-sum-subtotal>—</dd></div>'
        . '<div><dt>هزینه ارسال</dt><dd data-sum-shipping>—</dd></div>'
        . '<div class="summary__total"><dt>مبلغ قابل پرداخت</dt><dd data-sum-total>—</dd></div>'
        . '</dl><p class="summary__note" data-sum-note></p>' . $btn . '</aside>';
}

function smr_page_cart() {
    $i = 'smr_icon';
    $crumbs = smr_crumbs(['name' => 'سبد خرید', 'path' => '/cart']);
    $head = smr_page_head(['title' => '<strong>سبد</strong> خرید', 'crumbs' => $crumbs]);
    $sum = smr_cart_summary(true);
    $content = <<<HTML
$head
<section class="container cart" aria-label="سبد خرید" data-cart-page>
  <div class="cart__items">
    <ul class="cart-list" id="cart-list" aria-live="polite"></ul>
    <div class="empty" id="cart-empty" hidden>
      <span class="empty__icon">{$i('cart')}</span>
      <h2>سبد خرید شما خالی است</h2>
      <p>محصولات را ببینید یا با دستیار هوشمند، مبل را در خانه خودتان امتحان کنید.</p>
      <div class="empty__actions">
        <a class="btn btn--primary" href="/products">{$i('sofa')}<span>دیدن محصولات</span></a>
        <a class="btn btn--ghost" href="/assistant">{$i('sparkles')}<span>دستیار هوشمند</span></a>
      </div>
    </div>
  </div>
  $sum
</section>
HTML;
    return smr_layout([
        'title' => 'سبد خرید', 'description' => 'سبد خرید شما در گالری سامیران؛ بررسی محصولات، تعداد و مبلغ نهایی پیش از تسویه‌حساب.',
        'path' => '/cart', 'nav' => 'cart', 'noindex' => true, 'content' => $content,
        'scripts' => ['/js/cart-page.js'], 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

function smr_page_checkout() {
    $i = 'smr_icon';
    $crumbs = smr_crumbs(['name' => 'سبد خرید', 'path' => '/cart'], ['name' => 'تسویه‌حساب', 'path' => '/checkout']);
    $head = smr_page_head(['title' => '<strong>تسویه</strong>‌حساب', 'lead' => 'اطلاعات ارسال را وارد کنید. این صفحه نمایشی است و درگاه پرداخت هنوز متصل نشده است.', 'crumbs' => $crumbs]);
    $sum = smr_cart_summary(false);
    $content = <<<HTML
$head
<section class="container checkout" aria-label="تسویه‌حساب" data-checkout-page>
  <form class="card-form" id="checkout-form" novalidate>
    <h2>اطلاعات گیرنده</h2>
    <div class="form-grid">
      <div class="field">
        <label for="o-name">نام و نام خانوادگی <span aria-hidden="true">*</span></label>
        <input id="o-name" name="name" required minlength="2" maxlength="80" autocomplete="name">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-phone">شماره موبایل <span aria-hidden="true">*</span></label>
        <input id="o-phone" name="phone" required inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-city">شهر <span aria-hidden="true">*</span></label>
        <input id="o-city" name="city" required minlength="2" maxlength="40" autocomplete="address-level2">
        <p class="field__error"></p>
      </div>
      <div class="field">
        <label for="o-postal">کد پستی</label>
        <input id="o-postal" name="postalCode" inputmode="numeric" dir="ltr" maxlength="10" placeholder="۱۰ رقم" autocomplete="postal-code">
        <p class="field__error"></p>
      </div>
      <div class="field field--full">
        <label for="o-address">نشانی کامل <span aria-hidden="true">*</span></label>
        <textarea id="o-address" name="address" rows="3" required minlength="10" maxlength="400" autocomplete="street-address"></textarea>
        <p class="field__error"></p>
      </div>
      <div class="field field--full">
        <label for="o-notes">توضیحات سفارش</label>
        <textarea id="o-notes" name="notes" rows="2" maxlength="500" placeholder="مثلاً: طبقه سوم، آسانسور دارد"></textarea>
      </div>
      <fieldset class="field field--full radio-cards">
        <legend>روش پرداخت</legend>
        <label class="radio-card"><input type="radio" name="payment" value="online" checked><span><strong>پرداخت آنلاین</strong><small>به‌زودی (نمایشی)</small></span></label>
        <label class="radio-card"><input type="radio" name="payment" value="cod"><span><strong>پرداخت در محل</strong><small>فقط تهران</small></span></label>
      </fieldset>
    </div>
    <button class="btn btn--primary btn--lg btn--block" type="submit" id="checkout-submit">{$i('check')}<span>ثبت سفارش</span></button>
    <p class="form-msg" id="checkout-msg" role="alert"></p>
  </form>
  <div class="checkout__side">
    <ul class="mini-list" id="checkout-items"></ul>
    $sum
  </div>
  <div class="success" id="checkout-success" hidden tabindex="-1">
    <span class="success__icon">{$i('check')}</span>
    <h2>سفارش شما ثبت شد</h2>
    <p>شماره سفارش: <strong id="order-id" dir="ltr"></strong></p>
    <p>همکاران ما به‌زودی برای هماهنگی ارسال با شما تماس می‌گیرند.</p>
    <a class="btn btn--primary" href="/products">ادامه خرید</a>
  </div>
</section>
HTML;
    return smr_layout([
        'title' => 'تسویه‌حساب', 'description' => 'ثبت اطلاعات ارسال و نهایی کردن سفارش در گالری سامیران.',
        'path' => '/checkout', 'nav' => 'cart', 'noindex' => true, 'content' => $content,
        'scripts' => ['/js/checkout.js'], 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

/* ---------- حساب کاربری ---------- */
function smr_page_account() {
    $i = 'smr_icon';
    $crumbs = smr_crumbs(['name' => 'حساب کاربری', 'path' => '/account']);
    $head = smr_page_head(['title' => '<strong>حساب</strong> کاربری', 'crumbs' => $crumbs]);
    $content = <<<HTML
$head
<section class="container account" aria-label="حساب کاربری" data-account-page>
  <div class="account__hello card-form" id="acc-head">
    <span class="account__avatar" id="acc-avatar" aria-hidden="true">{$i('user')}</span>
    <div class="account__who">
      <h2 id="acc-hello">سلام، خوش آمدید</h2>
      <p class="muted" id="acc-sub">برای پیگیری سفارش‌ها و ذخیره نشانی روی همه دستگاه‌ها، با گوگل وارد شوید.</p>
    </div>
    <button class="btn btn--ghost btn--sm account__logout" type="button" id="acc-logout" hidden>{$i('logout')}<span>خروج</span></button>
  </div>

  <div class="account__login card-form" id="acc-login">
    <div class="account__login-text">
      <h2>ورود یا ثبت‌نام با یک کلیک</h2>
      <ul class="account__perks">
        <li>{$i('truck')}<span>پیگیری وضعیت سفارش‌ها</span></li>
        <li>{$i('pin')}<span>نشانی ذخیره‌شده برای خرید سریع‌تر</span></li>
        <li>{$i('shield')}<span>دسترسی از هر دستگاه، بدون رمز عبور</span></li>
      </ul>
    </div>
    <div class="account__login-action">
      <div id="g-btn" class="account__gbtn"></div>
      <p class="muted account__gnote" id="g-note" hidden></p>
    </div>
  </div>

  <div class="account__stats" id="acc-stats" hidden>
    <div class="stat"><b id="st-orders">۰</b><span>سفارش</span></div>
    <div class="stat"><b id="st-open">۰</b><span>در جریان</span></div>
    <div class="stat"><b id="st-total">۰</b><span>مجموع خرید (تومان)</span></div>
  </div>

  <div class="account__grid">
    <form class="card-form" id="account-form" novalidate>
      <h2>{$i('pin')}<span>اطلاعات ارسال</span></h2>
      <div class="form-grid">
        <div class="field"><label for="a-name">نام و نام خانوادگی</label><input id="a-name" name="name" maxlength="80" autocomplete="name"></div>
        <div class="field"><label for="a-phone">شماره موبایل</label><input id="a-phone" name="phone" inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel"><small class="field__error" data-error-for="phone"></small></div>
        <div class="field"><label for="a-city">شهر</label><input id="a-city" name="city" maxlength="40" autocomplete="address-level2"></div>
        <div class="field"><label for="a-postal">کد پستی</label><input id="a-postal" name="postalCode" inputmode="numeric" dir="ltr" maxlength="10" autocomplete="postal-code"><small class="field__error" data-error-for="postalCode"></small></div>
        <div class="field field--full"><label for="a-address">نشانی کامل</label><textarea id="a-address" name="address" rows="3" maxlength="400" autocomplete="street-address"></textarea></div>
      </div>
      <div class="account__actions">
        <button class="btn btn--primary" type="submit">{$i('check')}<span>ذخیره اطلاعات</span></button>
        <button class="btn btn--ghost" type="button" id="account-clear">{$i('trash')}<span>پاک کردن از این دستگاه</span></button>
      </div>
      <p class="form-msg" id="account-msg" role="status"></p>
    </form>
    <div class="account__side">
      <div class="card-form">
        <h2>{$i('cart')}<span>سفارش‌های من</span></h2>
        <ul class="order-list" id="order-list"></ul>
        <div class="account__empty" id="order-empty">
          <p class="muted">هنوز سفارشی ثبت نکرده‌اید.</p>
          <a class="btn btn--primary btn--sm" href="/products">{$i('sofa')}<span>دیدن محصولات</span></a>
        </div>
      </div>
      <nav class="card-form account__links" aria-label="میانبرهای حساب">
        <a href="/cart">{$i('cart')}<span>سبد خرید</span><b class="dock-badge" data-cart-count hidden>0</b></a>
        <a href="/products">{$i('sofa')}<span>همه محصولات</span></a>
        <a href="/assistant">{$i('sparkles')}<span>دستیار هوشمند</span></a>
        <a href="/contact">{$i('phone')}<span>پیگیری سفارش و پشتیبانی</span></a>
      </nav>
    </div>
  </div>
</section>
HTML;
    return smr_layout([
        'title' => 'حساب کاربری', 'description' => 'اطلاعات ارسال و سفارش‌های شما در گالری سامیران.',
        'path' => '/account', 'nav' => 'account', 'noindex' => true, 'content' => $content,
        'scripts' => ['/js/account.js'], 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

/* ---------- دستیار هوشمند ---------- */
function smr_positions() {
    return [
        ['value' => 'center', 'label' => 'وسط تصویر'],
        ['value' => 'right', 'label' => 'سمت راست'],
        ['value' => 'left', 'label' => 'سمت چپ'],
        ['value' => 'wall', 'label' => 'چسبیده به دیوار روبه‌رو'],
        ['value' => 'corner', 'label' => 'گوشه اتاق'],
        ['value' => 'auto', 'label' => 'بهترین جا را خودت انتخاب کن'],
    ];
}

function smr_page_assistant($q) {
    $c = smr_get_catalog();
    $ai = smr_ai_settings();
    $e = 'smr_e'; $i = 'smr_icon';
    $want = isset($q['product']) && is_scalar($q['product']) ? (string) $q['product'] : '';
    $pre = null;
    foreach ($c['products'] as $p) if ($p['slug'] === $want) { $pre = $p; break; }
    if (!$pre) foreach ($c['products'] as $p) if ($p['featured']) { $pre = $p; break; }
    if (!$pre) $pre = $c['products'][0] ?? null;
    $maxMb = (int) $ai['max_mb'];
    $maxBytes = $maxMb * 1024 * 1024;
    $daily = smr_fa_num($ai['tryon_daily']);
    $color = $e(isset($q['color']) && is_scalar($q['color']) ? (string) $q['color'] : '');
    $crumbs = smr_crumbs(['name' => 'دستیار هوشمند', 'path' => '/assistant']);
    $head = smr_page_head(['eyebrow' => 'دستیار هوشمند سامیران', 'title' => '<strong>مشاور</strong> همیشه در دسترس', 'lead' => 'محصول را در عکس خانه خودتان ببینید، یا درباره انتخاب مبل و چیدمان سؤال بپرسید.', 'crumbs' => $crumbs]);
    $catOpts = implode('', array_map(fn($x) => '<option value="' . $e($x['slug']) . '">' . $e($x['name']) . '</option>', $c['categories']));
    $picker = '';
    foreach ($c['products'] as $p) {
        $picker .= '<label class="picker__item" data-category="' . $e($p['category']) . '"><input type="radio" name="product" value="' . $e($p['slug']) . '"' . ($pre && $p['slug'] === $pre['slug'] ? ' checked' : '') . '>'
            . '<img src="' . $e(smr_asset($p['images'][0])) . '" alt="" width="120" height="90" loading="lazy" decoding="async">'
            . '<span class="picker__name">' . $e($p['name']) . '</span><span class="picker__price">' . $e(smr_price($p['price'])) . '</span></label>';
    }
    $pos = implode('', array_map(fn($x) => '<option value="' . $x['value'] . '"' . ($x['value'] === 'auto' ? ' selected' : '') . '>' . $e($x['label']) . '</option>', smr_positions()));
    $maxMbFa = smr_fa_num($maxMb);

    $content = <<<HTML
$head
<section class="container assistant" aria-label="دستیار هوشمند">
  <div class="tabs" role="tablist" aria-label="بخش‌های دستیار">
    <button class="tabs__tab" role="tab" id="tab-try-on" aria-controls="try-on" aria-selected="true" tabindex="0" type="button">{$i('image')}<span>امتحان در خانه من</span></button>
    <button class="tabs__tab" role="tab" id="tab-chat" aria-controls="chat" aria-selected="false" tabindex="-1" type="button">{$i('chat')}<span>گفتگو با مشاور</span></button>
  </div>

  <div class="tabs__panel" role="tabpanel" id="try-on" aria-labelledby="tab-try-on" tabindex="0">
    <form class="studio" id="tryon-form" novalidate data-max-bytes="$maxBytes" data-color="$color">
      <div class="studio__col">
        <h2 class="studio__step"><span>۱</span>عکس اتاقتان را بارگذاری کنید</h2>
        <label class="dropzone" id="dropzone" for="tryon-file">
          <input class="visually-hidden" type="file" id="tryon-file" name="photo" accept="image/jpeg,image/png,image/webp" aria-describedby="upload-hint privacy-note">
          <span class="dropzone__empty">
            <span class="dropzone__icon">{$i('upload')}</span>
            <strong>عکس را اینجا رها کنید یا کلیک کنید</strong>
            <span id="upload-hint">JPG، PNG یا WebP — حداکثر $maxMbFa مگابایت</span>
          </span>
          <img class="dropzone__preview" id="tryon-preview" alt="پیش‌نمایش عکس اتاق شما" hidden>
        </label>
        <div class="dropzone__bar" id="dropzone-bar" hidden>
          <span id="file-name" class="dropzone__name"></span>
          <button type="button" class="btn btn--ghost btn--sm" id="file-clear">{$i('trash')}<span>حذف عکس</span></button>
        </div>
        <p class="privacy" id="privacy-note">{$i('shield')}<span><strong>حریم خصوصی:</strong> عکس شما فقط برای ساخت همین تصویر به سرویس هوش مصنوعی Gemini ارسال می‌شود و روی سرور ما ذخیره نمی‌شود. لطفاً از عکس‌هایی که چهره افراد یا اطلاعات شخصی در آن‌هاست استفاده نکنید.</span></p>
      </div>

      <div class="studio__col">
        <h2 class="studio__step"><span>۲</span>محصول و جزئیات را انتخاب کنید</h2>
        <div class="field">
          <label for="tryon-cat">دسته‌بندی</label>
          <select id="tryon-cat"><option value="">همه</option>$catOpts</select>
        </div>
        <fieldset class="picker" aria-describedby="picker-hint">
          <legend>محصول</legend>
          <p id="picker-hint" class="visually-hidden">یکی از محصولات را انتخاب کنید.</p>
          <div class="picker__list" id="product-picker">$picker</div>
        </fieldset>
        <fieldset class="swatches" id="tryon-colors">
          <legend>رنگ: <span data-color-label></span></legend>
          <div class="swatches__list"></div>
        </fieldset>
        <div class="field">
          <label for="tryon-position">موقعیت قرارگیری</label>
          <select id="tryon-position" name="position">$pos</select>
        </div>
        <div class="field">
          <label for="tryon-notes">توضیح اضافه (اختیاری)</label>
          <textarea id="tryon-notes" name="notes" rows="2" maxlength="300" placeholder="مثلاً: مبل را کمی دورتر از پنجره بگذار"></textarea>
        </div>
        <button class="btn btn--primary btn--lg btn--block" type="submit" id="tryon-submit">{$i('sparkles')}<span>بچین در اتاق من</span></button>
        <p class="form-msg" id="tryon-msg" role="alert" aria-live="assertive"></p>
        <p class="tryon-quota" id="tryon-quota" aria-live="polite">هر نفر روزانه تا $daily تصویر می‌تواند بسازد.</p>
      </div>
    </form>

    <section class="result" id="tryon-result" aria-labelledby="result-title" hidden>
      <h2 class="studio__step" id="result-title" tabindex="-1"><span>۳</span>نتیجه</h2>
      <div class="result__loading" id="tryon-loading" hidden>
        <span class="spinner" aria-hidden="true"></span>
        <p id="tryon-loading-text">در حال چیدن محصول در اتاق شما…</p>
        <p class="muted">این کار معمولاً ۱۰ تا ۳۰ ثانیه طول می‌کشد.</p>
      </div>
      <div class="result__body" id="tryon-output" hidden>
        <div class="compare">
          <figure><img id="result-before" alt="عکس اصلی اتاق شما" width="800" height="600"><figcaption>قبل</figcaption></figure>
          <figure><img id="result-after" alt="اتاق شما با محصول انتخاب‌شده" width="800" height="600"><figcaption id="result-caption">بعد</figcaption></figure>
        </div>
        <p class="muted result__note" id="result-note"></p>
        <div class="result__actions">
          <a class="btn btn--ghost" id="result-download" download="samiran-room.png">{$i('download')}<span>دانلود تصویر</span></a>
          <button class="btn btn--ghost" type="button" id="result-retry">{$i('refresh')}<span>دوباره بساز</span></button>
          <button class="btn btn--ghost" type="button" id="result-change">{$i('sofa')}<span>تغییر محصول، رنگ یا موقعیت</span></button>
          <button class="btn btn--primary" type="button" id="result-cart">{$i('cart')}<span>افزودن به سبد</span></button>
        </div>
        <p class="muted small">تصویر ساخته‌شده توسط هوش مصنوعی است و ممکن است با ابعاد و رنگ واقعی کمی تفاوت داشته باشد.</p>
      </div>
    </section>
  </div>

  <div class="tabs__panel" role="tabpanel" id="chat" aria-labelledby="tab-chat" tabindex="0" hidden>
    <div class="chat">
      <div class="chat__log" id="chat-log" role="log" aria-live="polite" aria-label="گفتگو با دستیار">
        <div class="msg msg--bot">
          <span class="msg__avatar" aria-hidden="true">{$i('sparkles')}</span>
          <div class="msg__bubble"><p>سلام! من دستیار سامیران هستم 🌿 درباره انتخاب مبل، تخت، رنگ‌ها و چیدمان خانه کمکتان می‌کنم. اندازه اتاق، سبک دلخواه و بودجه‌تان را بگویید تا بهترین گزینه‌ها را پیشنهاد بدهم.</p></div>
        </div>
      </div>
      <div class="chat__suggest" id="chat-suggest">
        <button type="button" class="chip" data-suggest="برای نشیمن ۲۰ متری چه مبلی پیشنهاد می‌کنی؟">نشیمن ۲۰ متری</button>
        <button type="button" class="chip" data-suggest="یک تخت دونفره با جای وسایل می‌خواهم. کدام را پیشنهاد می‌دهی؟">تخت با باکس</button>
        <button type="button" class="chip" data-suggest="با بودجه ۵۰ میلیون تومان چه چیزهایی برای پذیرایی بخرم؟">بودجه ۵۰ میلیون</button>
        <button type="button" class="chip" data-suggest="کدام رنگ مبل با دیوار کرم و کف پارکت قهوه‌ای هماهنگ است؟">هماهنگی رنگ</button>
      </div>
      <form class="chat__form" id="chat-form">
        <label for="chat-input" class="visually-hidden">پیام شما</label>
        <textarea id="chat-input" rows="1" maxlength="1000" placeholder="سؤالتان را بنویسید…" required></textarea>
        <button class="btn btn--primary chat__send" type="submit" aria-label="ارسال پیام">{$i('send')}</button>
      </form>
      <p class="muted small chat__hint">پاسخ‌ها توسط هوش مصنوعی تولید می‌شوند؛ برای اطلاعات قطعی قیمت و موجودی با فروشگاه تماس بگیرید.</p>
    </div>
  </div>
</section>
HTML;
    return smr_layout([
        'title' => 'دستیار هوشمند — مبل را در خانه خودتان ببینید',
        'description' => 'دستیار هوشمند سامیران: عکس اتاقتان را بفرستید تا مبل و تخت‌خواب انتخابی را در همان فضا ببینید، و درباره انتخاب مبلمان و چیدمان مشاوره رایگان بگیرید.',
        'path' => '/assistant', 'nav' => 'assistant', 'content' => $content,
        'scripts' => ['/js/assistant.js'], 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

/* ---------- درباره ما ---------- */
function smr_page_about() {
    $s = smr_get_store();
    $i = 'smr_icon';
    $crumbs = smr_crumbs(['name' => 'درباره ما', 'path' => '/about']);
    $head = smr_page_head(['eyebrow' => 'درباره ما', 'title' => '<strong>داستان</strong> سامیران', 'lead' => $s['tagline'] ?? '', 'crumbs' => $crumbs]);
    $img = smr_e(smr_asset('/images/photos/sofa-aram-3-seater-2.jpg'));
    $content = <<<HTML
$head
<section class="container about" aria-labelledby="story-title">
  <figure class="about__media reveal">
    <img src="$img" alt="نشیمن روشن با مبل خاکستری و میز جلومبلی" width="800" height="600" loading="lazy" decoding="async">
  </figure>
  <div class="about__text reveal">
    <h2 class="section__title" id="story-title"><strong>از یک کارگاه کوچک</strong> تا خانه‌های شما</h2>
    <p>سامیران از یک کارگاه کوچک نجاری شروع شد؛ با این باور که مبلمان خوب باید سال‌ها بماند، راحت باشد و خانه را گرم‌تر کند. امروز هم همان دقت را در انتخاب چوب، فوم و پارچه حفظ کرده‌ایم.</p>
    <p>طراحی‌های ما ترکیبی از اصالت کلاسیک و سادگی مدرن است: خطوط آرام، رنگ‌های گرم و جزئیاتی که از نزدیک دیده می‌شوند.</p>
  </div>
</section>

<section class="container section" aria-labelledby="timeline-title">
  <div class="section__head section__head--center">
    <p class="eyebrow">مسیر ما</p>
    <h2 class="section__title" id="timeline-title"><strong>سال‌ها</strong> تجربه</h2>
  </div>
  <ol class="timeline">
    <li class="reveal"><span class="timeline__year">۱۳۸۸</span><h3>شروع در کارگاه</h3><p>ساخت اولین مبل‌های سفارشی برای خانواده و دوستان.</p></li>
    <li class="reveal"><span class="timeline__year">۱۳۹۶</span><h3>افتتاح گالری</h3><p>گالری سامیران در تهران درهای خود را به روی مشتریان باز کرد.</p></li>
    <li class="reveal"><span class="timeline__year">۱۴۰۵</span><h3>فروشگاه آنلاین</h3><p>خرید آنلاین با دستیار هوشمند و ارسال به سراسر ایران.</p></li>
  </ol>
</section>

<section class="container section" aria-labelledby="about-values">
  <h2 class="visually-hidden" id="about-values">ارزش‌های ما</h2>
  <div class="values">
    <article class="value reveal"><span class="value__icon">{$i('leaf')}</span><h3>مواد مرغوب</h3><p>چوب خشک‌شده، فوم سرد و پارچه‌های بادوام و ضدلک.</p></article>
    <article class="value reveal"><span class="value__icon">{$i('award')}</span><h3>ساخت دست</h3><p>دوخت و مونتاژ به دست استادکاران باتجربه.</p></article>
    <article class="value reveal"><span class="value__icon">{$i('chat')}</span><h3>مشاوره صادقانه</h3><p>کمک می‌کنیم چیزی را بخرید که واقعاً به خانه‌تان می‌آید.</p></article>
  </div>
  <div class="center-cta"><a class="btn btn--primary btn--lg" href="/contact">{$i('phone')}<span>با ما در تماس باشید</span></a></div>
</section>
HTML;
    return smr_layout([
        'title' => 'درباره ما — داستان گالری مبلمان سامیران',
        'description' => 'آشنایی با گالری سامیران: از کارگاه کوچک نجاری تا فروشگاه آنلاین مبلمان و تخت‌خواب با طراحی کلاسیک گرم و مینیمال، مواد مرغوب و ساخت دست.',
        'path' => '/about', 'nav' => 'about', 'content' => $content, 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

/* ---------- تماس ---------- */
function smr_page_contact($q) {
    $s = smr_get_store();
    $e = 'smr_e'; $i = 'smr_icon';
    $sent = ($q['sent'] ?? '') === '1';
    $err = ($q['error'] ?? '') === '1';
    $notice = $sent ? 'پیام شما دریافت شد. به‌زودی با شما تماس می‌گیریم.' : ($err ? 'لطفاً همه فیلدهای ستاره‌دار را درست پر کنید.' : '');
    $msgCls = $sent ? ' is-success' : ($err ? ' is-error' : '');
    $lat = (float) $s['address']['lat']; $lng = (float) $s['address']['lng']; $d = 0.006;
    $osm = $e('https://www.openstreetmap.org/export/embed.html?bbox=' . ($lng - $d) . '%2C' . ($lat - $d) . '%2C' . ($lng + $d) . '%2C' . ($lat + $d) . '&layer=mapnik&marker=' . $lat . '%2C' . $lng);
    $crumbs = smr_crumbs(['name' => 'تماس با ما', 'path' => '/contact']);
    $head = smr_page_head(['eyebrow' => 'تماس با ما', 'title' => '<strong>خوشحال می‌شویم</strong> صدایتان را بشنویم', 'lead' => 'برای مشاوره خرید، سفارش اختصاصی یا پیگیری سفارش با ما در ارتباط باشید.', 'crumbs' => $crumbs]);
    $tel = $e(smr_tel_href($s['phoneIntl'] ?? $s['phone']));
    $phone = $e(smr_fa_digits($s['phone']));
    $wa = !empty($s['social']['whatsapp']) ? '<a class="info-card reveal" href="' . $e($s['social']['whatsapp']) . '" target="_blank" rel="noopener"><span class="info-card__icon">' . $i('whatsapp') . '</span><span class="info-card__title">واتس‌اپ</span><span class="info-card__value" dir="ltr">' . $e(smr_fa_digits($s['mobile'] ?? '')) . '</span></a>' : '';
    $email = $e($s['email']);
    $short = $e($s['address']['short'] ?? '');
    $full = $e($s['address']['full']);
    $name = $e($s['name']);
    $map = $e($s['mapUrl'] ?? '');
    $hours = implode('', array_map(fn($h) => '<li><span>' . $e($h['days']) . '</span><span>' . $e($h['time']) . '</span></li>', $s['hours']));
    $notice = $e($notice);
    $content = <<<HTML
$head
<section class="container contact" aria-label="راه‌های ارتباطی">
  <div class="contact__cards">
    <a class="info-card reveal" href="$tel"><span class="info-card__icon">{$i('phone')}</span><span class="info-card__title">تماس تلفنی</span><span class="info-card__value" dir="ltr">$phone</span></a>
    $wa
    <a class="info-card reveal" href="mailto:$email"><span class="info-card__icon">{$i('mail')}</span><span class="info-card__title">ایمیل</span><span class="info-card__value">$email</span></a>
    <button class="info-card reveal" type="button" data-open-address><span class="info-card__icon">{$i('pin')}</span><span class="info-card__title">آدرس گالری</span><span class="info-card__value">$short</span></button>
  </div>

  <div class="contact__grid">
    <form class="card-form reveal" id="contact-form" action="/api/contact" method="post" novalidate>
      <h2>ارسال پیام</h2>
      <div class="form-grid">
        <div class="field">
          <label for="c-name">نام و نام خانوادگی <span aria-hidden="true">*</span></label>
          <input id="c-name" name="name" required minlength="2" maxlength="80" autocomplete="name">
          <p class="field__error" id="c-name-err"></p>
        </div>
        <div class="field">
          <label for="c-phone">شماره موبایل <span aria-hidden="true">*</span></label>
          <input id="c-phone" name="phone" required inputmode="tel" dir="ltr" maxlength="14" placeholder="09xxxxxxxxx" autocomplete="tel">
          <p class="field__error" id="c-phone-err"></p>
        </div>
        <div class="field field--full">
          <label for="c-subject">موضوع</label>
          <select id="c-subject" name="subject">
            <option>مشاوره خرید</option><option>سفارش اختصاصی</option><option>پیگیری سفارش</option><option>خدمات پس از فروش</option><option>سایر</option>
          </select>
        </div>
        <div class="field field--full">
          <label for="c-message">پیام <span aria-hidden="true">*</span></label>
          <textarea id="c-message" name="message" rows="5" required minlength="5" maxlength="2000"></textarea>
          <p class="field__error" id="c-message-err"></p>
        </div>
        <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      </div>
      <button class="btn btn--primary btn--lg" type="submit">{$i('send')}<span>ارسال پیام</span></button>
      <p class="form-msg$msgCls" id="contact-msg" role="status" aria-live="polite">$notice</p>
    </form>

    <div class="contact__side reveal">
      <div class="map-frame"><iframe title="نقشه موقعیت گالری $name" src="$osm" loading="lazy" referrerpolicy="no-referrer"></iframe></div>
      <div class="hours-card">
        <h2>{$i('clock')} ساعات کاری</h2>
        <ul>$hours</ul>
        <address>$full</address>
        <a class="btn btn--ghost btn--sm" href="$map" target="_blank" rel="noopener">{$i('route')}<span>مسیریابی</span></a>
      </div>
    </div>
  </div>
</section>
HTML;
    return smr_layout([
        'title' => 'تماس با ما — آدرس، تلفن و ساعات کاری',
        'description' => 'راه‌های تماس با گالری سامیران: تلفن ' . $s['phone'] . '، واتس‌اپ، ایمیل و آدرس گالری در ' . ($s['address']['city'] ?? '') . '. فرم تماس برای مشاوره خرید و سفارش اختصاصی.',
        'path' => '/contact', 'nav' => 'contact', 'content' => $content,
        'scripts' => ['/js/contact.js'], 'jsonLd' => [smr_schema_breadcrumb($crumbs)],
    ]);
}

/* ---------- ۴۰۴ ---------- */
function smr_page_404() {
    $i = 'smr_icon';
    $chips = implode('', array_map(fn($c) => '<a class="chip" href="/categories/' . smr_e($c['slug']) . '">' . smr_e($c['name']) . '</a>', smr_get_catalog()['categories']));
    $content = <<<HTML
<section class="container notfound">
  <p class="notfound__code" aria-hidden="true">۴۰۴</p>
  <h1 class="page-head__title"><strong>این صفحه</strong> پیدا نشد</h1>
  <p class="page-head__lead">شاید آدرس اشتباه تایپ شده یا این محصول دیگر موجود نیست. از اینجا ادامه دهید:</p>
  <form class="notfound__search" action="/products" method="get" role="search">
    <label for="nf-q" class="visually-hidden">جستجو در محصولات</label>
    <input id="nf-q" name="q" type="search" placeholder="جستجو در محصولات…">
    <button class="btn btn--primary" type="submit">{$i('search')}<span>جستجو</span></button>
  </form>
  <nav class="chips chips--center" aria-label="دسته‌بندی‌ها">$chips</nav>
  <a class="btn btn--ghost" href="/">{$i('home')}<span>بازگشت به خانه</span></a>
</section>
HTML;
    return smr_layout(['title' => 'صفحه پیدا نشد (۴۰۴)', 'description' => 'صفحه مورد نظر پیدا نشد. از جستجو یا دسته‌بندی‌های گالری سامیران استفاده کنید.', 'path' => '/404', 'noindex' => true, 'content' => $content]);
}

/* ---------- برگه‌ها و نوشته‌های معمولی وردپرس (مثلاً «قوانین» یا «بلاگ») ---------- */
function smr_page_wp_content() {
    $out = '';
    $title = '';
    $desc = '';
    if (is_singular()) {
        the_post();
        $title = get_the_title();
        $desc = wp_trim_words(wp_strip_all_tags(get_the_excerpt()), 30, '…');
        $path = wp_make_link_relative(get_permalink());
        $crumbs = smr_crumbs(['name' => $title, 'path' => $path]);
        $out = smr_page_head(['title' => smr_e($title), 'crumbs' => $crumbs])
            . '<section class="container section section--tight"><article class="detail-card wp-content">' . apply_filters('the_content', get_the_content()) . '</article></section>';
    } else {
        $title = is_home() ? 'نوشته‌ها' : wp_strip_all_tags(get_the_archive_title());
        $path = wp_make_link_relative(home_url(add_query_arg([])));
        $crumbs = smr_crumbs(['name' => $title, 'path' => $path]);
        $list = '';
        while (have_posts()) {
            the_post();
            $list .= '<article class="detail-card"><h2><a href="' . esc_url(get_permalink()) . '">' . smr_e(get_the_title()) . '</a></h2><p>' . smr_e(wp_trim_words(get_the_excerpt(), 40, '…')) . '</p></article>';
        }
        $out = smr_page_head(['title' => smr_e($title), 'crumbs' => $crumbs])
            . '<section class="container section section--tight"><div class="pdp-details__grid">' . ($list ?: '<p>مطلبی پیدا نشد.</p>') . '</div>'
            . '<nav class="chips chips--center">' . paginate_links(['type' => 'plain', 'prev_text' => 'قبلی', 'next_text' => 'بعدی']) . '</nav></section>';
    }
    return smr_layout(['title' => $title, 'description' => $desc ?: smr_get_store()['description'], 'path' => $path, 'content' => $out]);
}
