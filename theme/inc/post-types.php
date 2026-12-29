<?php
/** محصولات، دسته‌بندی‌ها، سفارش‌ها و پیام‌ها در پیشخوان وردپرس. */
defined('ABSPATH') || exit;

add_action('init', function () {
    register_post_type('smr_product', [
        'labels' => [
            'name' => 'محصولات', 'singular_name' => 'محصول', 'add_new' => 'افزودن محصول', 'add_new_item' => 'افزودن محصول تازه',
            'edit_item' => 'ویرایش محصول', 'new_item' => 'محصول تازه', 'view_item' => 'دیدن محصول', 'search_items' => 'جستجوی محصولات',
            'not_found' => 'محصولی پیدا نشد', 'all_items' => 'همه محصولات', 'menu_name' => 'محصولات',
            'featured_image' => 'عکس اصلی محصول', 'set_featured_image' => 'انتخاب عکس اصلی', 'excerpt' => 'توضیح کوتاه',
        ],
        'public' => true,
        'publicly_queryable' => false, // صفحه محصول را مسیریاب قالب در /products/{نامک} می‌سازد
        'exclude_from_search' => true,
        'show_in_rest' => false,
        'has_archive' => false,
        'rewrite' => false,
        'menu_icon' => 'dashicons-store',
        'menu_position' => 25,
        'supports' => ['title', 'editor', 'excerpt', 'thumbnail', 'page-attributes'],
    ]);

    register_taxonomy('smr_category', 'smr_product', [
        'labels' => [
            'name' => 'دسته‌بندی‌ها', 'singular_name' => 'دسته‌بندی', 'add_new_item' => 'افزودن دسته‌بندی', 'edit_item' => 'ویرایش دسته‌بندی',
            'search_items' => 'جستجوی دسته‌ها', 'all_items' => 'همه دسته‌ها', 'menu_name' => 'دسته‌بندی‌ها', 'not_found' => 'دسته‌ای پیدا نشد',
        ],
        'hierarchical' => true,
        'public' => true,
        'publicly_queryable' => false,
        'rewrite' => false,
        'show_admin_column' => true,
        'show_in_rest' => false,
    ]);

    $private = fn($name, $single, $icon) => [
        'labels' => ['name' => $name, 'singular_name' => $single, 'menu_name' => $name, 'all_items' => $name, 'edit_item' => $single, 'not_found' => 'موردی ثبت نشده است', 'search_items' => 'جستجو'],
        'public' => false,
        'show_ui' => true,
        'show_in_menu' => true,
        'menu_icon' => $icon,
        'capability_type' => 'post',
        'capabilities' => ['create_posts' => 'do_not_allow'],
        'map_meta_cap' => true,
        'supports' => ['title'],
    ];
    register_post_type('smr_order', $private('سفارش‌ها', 'سفارش', 'dashicons-cart') + ['menu_position' => 26]);
    register_post_type('smr_message', $private('پیام‌ها', 'پیام', 'dashicons-email-alt') + ['menu_position' => 27]);
});

/* لینک «نمایش» محصول در پیشخوان → /products/{نامک} */
add_filter('post_type_link', function ($link, $post) {
    if ($post->post_type === 'smr_product' && $post->post_name) return smr_url('/products/' . $post->post_name);
    return $link;
}, 10, 2);
add_filter('term_link', function ($link, $term, $tax) {
    return $tax === 'smr_category' ? smr_url('/categories/' . $term->slug) : $link;
}, 10, 3);

/* ---------- جعبه مشخصات محصول ---------- */
function smr_product_fields() {
    return [
        'price' => ['قیمت (تومان)', 'number'],
        'old_price' => ['قیمت قبل از تخفیف (اختیاری)', 'number'],
        'sku' => ['کد محصول', 'text'],
        'material' => ['جنس', 'text'],
        'warranty' => ['ضمانت (مثلاً: ۵ سال ضمانت اسکلت)', 'text'],
        'width' => ['عرض (سانتی‌متر)', 'number'],
        'depth' => ['عمق (سانتی‌متر)', 'number'],
        'height' => ['ارتفاع (سانتی‌متر)', 'number'],
        'colors' => ['رنگ‌ها — هر خط یک رنگ: نام|کد رنگ (مثال: کرم|#E8DCC6)', 'textarea'],
        'features' => ['ویژگی‌ها — هر خط یک ویژگی', 'textarea'],
        'images' => ['آدرس عکس‌های بیشتر — هر خط یک آدرس (اختیاری؛ عکس اصلی و گالری را می‌توانید از کتابخانه انتخاب کنید)', 'textarea'],
    ];
}

add_action('add_meta_boxes_smr_product', function () {
    add_meta_box('smr_product_box', 'مشخصات محصول', 'smr_product_box_html', 'smr_product', 'normal', 'high');
});

function smr_product_box_html($post) {
    wp_nonce_field('smr_product_save', 'smr_product_nonce');
    wp_enqueue_media();
    $g = fn($k) => get_post_meta($post->ID, '_smr_' . $k, true);
    echo '<style>.smr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px 18px}.smr-grid label{display:block;font-weight:600;margin-bottom:4px}.smr-grid input,.smr-grid textarea{width:100%}.smr-wide{grid-column:1/-1}.smr-gal{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.smr-gal img{width:72px;height:54px;object-fit:cover;border-radius:6px;border:1px solid #ddd}</style>';
    echo '<div class="smr-grid">';
    foreach (smr_product_fields() as $k => [$label, $type]) {
        $v = $g($k);
        echo '<p' . ($type === 'textarea' ? ' class="smr-wide"' : '') . '><label for="smr_' . esc_attr($k) . '">' . esc_html($label) . '</label>';
        if ($type === 'textarea') echo '<textarea id="smr_' . esc_attr($k) . '" name="smr[' . esc_attr($k) . ']" rows="3" dir="auto">' . esc_textarea($v) . '</textarea>';
        else echo '<input id="smr_' . esc_attr($k) . '" type="' . esc_attr($type) . '" name="smr[' . esc_attr($k) . ']" value="' . esc_attr($v) . '"' . ($type === 'number' ? ' min="0" step="1" dir="ltr"' : '') . '>';
        echo '</p>';
    }
    $variants = $g('variants') ?: [];
    ?>
    <div class="smr-wide">
        <h3>سایزها و قیمت هر گزینه</h3>
        <p>قیمت‌ها به تومان هستند. برای استعلام قیمت، مبلغ را خالی بگذارید. در صورت تعریف سایز، قیمت هر سایز جایگزین قیمت عمومی می‌شود. برای حذف گزینه، نام آن را پاک کنید.</p>
        <table class="widefat striped"><thead><tr><th>نام گزینه</th><th>قیمت (تومان)</th></tr></thead>
        <tbody id="smr-options">
        <?php foreach (array_merge($variants, [[]]) as $v): ?>
            <tr><td><input type="hidden" name="variant_id[]" value="<?php echo esc_attr($v['id'] ?? ''); ?>">
            <input aria-label="نام گزینه" name="variant_label[]" value="<?php echo esc_attr($v['label'] ?? ''); ?>"></td>
            <td><input aria-label="قیمت به تومان" name="variant_price[]" inputmode="numeric" dir="ltr" value="<?php echo esc_attr($v['price'] ?? ''); ?>"></td></tr>
        <?php endforeach; ?>
        </tbody></table>
        <button type="button" class="button" id="smr-more">افزودن گزینه</button>
    </div>
    <script>
    document.getElementById('smr-more').onclick = () => {
        const body = document.getElementById('smr-options');
        const row = body.lastElementChild.cloneNode(true);
        row.querySelectorAll('input').forEach(input => input.value = '');
        body.append(row);
        row.querySelector('input:not([type=hidden])').focus();
    };
    </script>
    <?php
    $gallery = (string) $g('gallery');
    echo '<div class="smr-wide"><label>گالری عکس‌ها</label><input type="hidden" id="smr_gallery" name="smr[gallery]" value="' . esc_attr($gallery) . '"><div class="smr-gal" id="smr_gallery_preview">';
    foreach (array_filter(array_map('intval', explode(',', $gallery))) as $id) echo wp_get_attachment_image($id, 'thumbnail');
    echo '</div><button type="button" class="button" id="smr_gallery_btn">انتخاب عکس‌های گالری</button> <button type="button" class="button-link" id="smr_gallery_clear">پاک کردن گالری</button></div>';
    echo '<p><label><input type="checkbox" name="smr[featured]" value="1"' . checked($g('featured'), '1', false) . '> محصول منتخب (در صفحه اصلی نمایش داده شود)</label></p>';
    echo '<p><label><input type="checkbox" name="smr[in_stock]" value="1"' . checked($g('in_stock') !== '0', true, false) . '> موجود در انبار</label></p>';
    echo '<p><label><input type="checkbox" name="smr[white_bg]" value="1"' . checked($g('white_bg'), '1', false) . '> عکس‌ها پس‌زمینه سفید دارند (کامل و بدون برش روی زمینه سفید نمایش داده شوند)</label></p>';
    echo '</div><p class="description">دسته‌بندی را از جعبه «دسته‌بندی‌ها» و توضیح کوتاه را از جعبه «توضیح کوتاه» انتخاب کنید. ترتیب نمایش: «ویژگی‌های برگه ← ترتیب».</p>';
    ?>
    <script>
    jQuery(function ($) {
      let frame;
      $('#smr_gallery_btn').on('click', function (e) {
        e.preventDefault();
        frame = frame || wp.media({ title: 'گالری محصول', button: { text: 'استفاده' }, multiple: 'add', library: { type: 'image' } });
        frame.off('select').on('select', function () {
          const items = frame.state().get('selection').toJSON();
          $('#smr_gallery').val(items.map(i => i.id).join(','));
          $('#smr_gallery_preview').html(items.map(i => '<img src="' + ((i.sizes && i.sizes.thumbnail) ? i.sizes.thumbnail.url : i.url) + '" alt="">').join(''));
        });
        frame.open();
      });
      $('#smr_gallery_clear').on('click', function () { $('#smr_gallery').val(''); $('#smr_gallery_preview').empty(); });
    });
    </script>
    <?php
}

add_action('save_post_smr_product', function ($post_id) {
    if (!isset($_POST['smr_product_nonce']) || !wp_verify_nonce($_POST['smr_product_nonce'], 'smr_product_save')) return;
    if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if (!current_user_can('edit_post', $post_id)) return;
    if (isset($_POST['variant_label']) && is_array($_POST['variant_label'])) {
        $variants = [];
        foreach (wp_unslash($_POST['variant_label']) as $i => $label) {
            $label = sanitize_text_field($label);
            if ($label === '' || in_array($label, array_column($variants, 'label'), true)) continue;
            $id = sanitize_key($_POST['variant_id'][$i] ?? '');
            if (!$id || in_array($id, array_column($variants, 'id'), true)) $id = wp_generate_uuid4();
            $raw = str_replace([',', '٬', ' '], '', smr_latin_digits((string) ($_POST['variant_price'][$i] ?? '')));
            $variants[] = ['id' => $id, 'label' => $label, 'price' => ctype_digit($raw) && (int) $raw > 0 ? (int) $raw : null];
        }
        update_post_meta($post_id, '_smr_variants', $variants);
    }
    $in = isset($_POST['smr']) && is_array($_POST['smr']) ? wp_unslash($_POST['smr']) : [];
    foreach (smr_product_fields() as $k => [, $type]) {
        $v = $in[$k] ?? '';
        if ($type === 'number') $v = $v === '' ? '' : (string) max(0, (int) smr_latin_digits($v));
        elseif ($type === 'textarea') $v = sanitize_textarea_field($v);
        else $v = sanitize_text_field($v);
        update_post_meta($post_id, '_smr_' . $k, $v);
    }
    update_post_meta($post_id, '_smr_gallery', implode(',', array_filter(array_map('intval', explode(',', (string) ($in['gallery'] ?? ''))))));
    update_post_meta($post_id, '_smr_featured', empty($in['featured']) ? '0' : '1');
    update_post_meta($post_id, '_smr_white_bg', empty($in['white_bg']) ? '0' : '1');
    update_post_meta($post_id, '_smr_in_stock', empty($in['in_stock']) ? '0' : '1');
    smr_flush_data_cache();
}, 20);

add_filter('manage_smr_product_posts_columns', function ($cols) {
    $new = [];
    foreach ($cols as $k => $v) {
        $new[$k] = $v;
        if ($k === 'title') { $new['smr_price'] = 'قیمت'; $new['smr_stock'] = 'موجودی'; }
    }
    return $new;
});
add_action('manage_smr_product_posts_custom_column', function ($col, $id) {
    if ($col === 'smr_price') {
        $sizes = get_post_meta($id, '_smr_variants', true);
        if (!$sizes) echo esc_html(smr_price((int) get_post_meta($id, '_smr_price', true)));
        else foreach ($sizes as $v) echo esc_html($v['label'] . ' — ' . smr_price($v['price'])) . '<br>';
    }
    if ($col === 'smr_stock') echo get_post_meta($id, '_smr_in_stock', true) === '0' ? '<span style="color:#b32d2e">ناموجود</span>' : 'موجود';
}, 10, 2);

/* ---------- عکس و ترتیب دسته‌بندی ---------- */
function smr_term_fields_html($term = null) {
    $img = $term ? (string) get_term_meta($term->term_id, 'smr_image', true) : '';
    $ord = $term ? (string) get_term_meta($term->term_id, 'smr_order', true) : '';
    $rows = [
        ['smr_image', 'آدرس عکس دسته', $img, 'text', 'آدرس کامل عکس (از کتابخانه پرونده‌ها کپی کنید) یا مسیر داخلی قالب مثل /images/categories/sofas.svg'],
        ['smr_order', 'ترتیب نمایش', $ord, 'number', 'عدد کوچک‌تر زودتر نمایش داده می‌شود.'],
    ];
    foreach ($rows as [$name, $label, $val, $type, $help]) {
        if ($term) {
            echo '<tr class="form-field"><th scope="row"><label for="' . $name . '">' . esc_html($label) . '</label></th><td><input type="' . $type . '" id="' . $name . '" name="' . $name . '" value="' . esc_attr($val) . '" dir="ltr"><p class="description">' . esc_html($help) . '</p></td></tr>';
        } else {
            echo '<div class="form-field"><label for="' . $name . '">' . esc_html($label) . '</label><input type="' . $type . '" id="' . $name . '" name="' . $name . '" value="" dir="ltr"><p>' . esc_html($help) . '</p></div>';
        }
    }
}
add_action('smr_category_add_form_fields', fn() => smr_term_fields_html());
add_action('smr_category_edit_form_fields', fn($term) => smr_term_fields_html($term));
$smr_save_term = function ($term_id) {
    if (!current_user_can('manage_categories')) return;
    if (isset($_POST['smr_image'])) update_term_meta($term_id, 'smr_image', esc_url_raw(wp_unslash($_POST['smr_image'])) ?: sanitize_text_field(wp_unslash($_POST['smr_image'])));
    if (isset($_POST['smr_order'])) update_term_meta($term_id, 'smr_order', (int) $_POST['smr_order']);
    smr_flush_data_cache();
};
add_action('created_smr_category', $smr_save_term);
add_action('edited_smr_category', $smr_save_term);

/* ---------- سفارش‌ها ---------- */
function smr_order_statuses() {
    return ['pending' => 'در انتظار تماس', 'confirmed' => 'تأیید شده', 'shipped' => 'ارسال شده', 'done' => 'تحویل شده', 'canceled' => 'لغو شده'];
}

add_action('add_meta_boxes_smr_order', function () {
    add_meta_box('smr_order_box', 'جزئیات سفارش', function ($post) {
        $o = get_post_meta($post->ID, '_smr_order', true);
        if (!is_array($o)) { echo '<p>اطلاعاتی ثبت نشده است.</p>'; return; }
        $c = $o['customer'];
        wp_nonce_field('smr_order_save', 'smr_order_nonce');
        echo '<table class="widefat striped"><tbody>';
        $rows = ['نام' => $c['name'], 'موبایل' => $c['phone'], 'شهر' => $c['city'], 'کد پستی' => $c['postalCode'] ?: '—', 'نشانی' => $c['address'], 'توضیحات' => $c['notes'] ?: '—', 'ایمیل' => $c['email'] ?? '—', 'روش پرداخت' => $c['payment'] === 'support' ? 'هماهنگی با پشتیبانی' : ($c['payment'] === 'cod' ? 'پرداخت در محل' : 'پرداخت آنلاین (نمایشی)'), 'تاریخ' => get_date_from_gmt($o['createdAt'], 'Y/m/d H:i')];
        foreach ($rows as $k => $v) echo '<tr><th style="width:140px">' . esc_html($k) . '</th><td>' . esc_html($v) . '</td></tr>';
        echo '</tbody></table><h3>اقلام</h3><table class="widefat striped"><thead><tr><th>محصول</th><th>رنگ</th><th>تعداد</th><th>قیمت واحد</th><th>جمع</th></tr></thead><tbody>';
        foreach ($o['items'] as $i) echo '<tr><td><a href="' . esc_url(smr_url('/products/' . $i['slug'])) . '" target="_blank">' . esc_html($i['name']) . '</a></td><td>' . esc_html($i['color'] ?: '—') . '</td><td>' . esc_html(smr_fa_num($i['qty'])) . '</td><td>' . esc_html(smr_price($i['unitPrice'])) . '</td><td>' . esc_html(smr_price($i['lineTotal'])) . '</td></tr>';
        echo '</tbody><tfoot><tr><th colspan="4">جمع کالاها</th><td>' . esc_html(smr_price($o['subtotal'])) . '</td></tr><tr><th colspan="4">ارسال</th><td>' . esc_html($o['shipping'] === null ? 'استعلام' : ($o['shipping'] ? smr_price($o['shipping']) : 'رایگان')) . '</td></tr><tr><th colspan="4">مبلغ کل</th><td><strong>' . esc_html(smr_price($o['total'])) . '</strong></td></tr></tfoot></table>';
        $st = get_post_meta($post->ID, '_smr_status', true) ?: 'pending';
        echo '<p><label><strong>وضعیت سفارش:</strong> <select name="smr_status">';
        foreach (smr_order_statuses() as $k => $v) echo '<option value="' . esc_attr($k) . '"' . selected($st, $k, false) . '>' . esc_html($v) . '</option>';
        echo '</select></label> (برای ذخیره، «به‌روزرسانی» را بزنید)</p>';
    }, 'smr_order', 'normal', 'high');
    remove_meta_box('slugdiv', 'smr_order', 'normal');
});
add_action('save_post_smr_order', function ($id) {
    if (!isset($_POST['smr_order_nonce']) || !wp_verify_nonce($_POST['smr_order_nonce'], 'smr_order_save') || !current_user_can('edit_post', $id)) return;
    $st = sanitize_key($_POST['smr_status'] ?? 'pending');
    if (isset(smr_order_statuses()[$st])) update_post_meta($id, '_smr_status', $st);
});
add_filter('manage_smr_order_posts_columns', fn($c) => ['cb' => $c['cb'], 'title' => 'شماره سفارش', 'smr_customer' => 'مشتری', 'smr_total' => 'مبلغ', 'smr_status' => 'وضعیت', 'date' => 'تاریخ']);
add_action('manage_smr_order_posts_custom_column', function ($col, $id) {
    $o = get_post_meta($id, '_smr_order', true);
    if (!is_array($o)) return;
    if ($col === 'smr_customer') echo esc_html($o['customer']['name'] . ' — ' . $o['customer']['phone']);
    if ($col === 'smr_total') echo esc_html(smr_price($o['total']));
    if ($col === 'smr_status') echo esc_html(smr_order_statuses()[get_post_meta($id, '_smr_status', true) ?: 'pending'] ?? '');
}, 10, 2);

/* ---------- پیام‌ها ---------- */
add_action('add_meta_boxes_smr_message', function () {
    add_meta_box('smr_message_box', 'متن پیام', function ($post) {
        $m = get_post_meta($post->ID, '_smr_message', true);
        if (!is_array($m)) return;
        echo '<table class="widefat striped"><tbody>';
        foreach (['نام' => $m['name'], 'موبایل' => $m['phone'], 'موضوع' => $m['subject'], 'تاریخ' => get_date_from_gmt($m['createdAt'], 'Y/m/d H:i')] as $k => $v) {
            echo '<tr><th style="width:140px">' . esc_html($k) . '</th><td>' . esc_html($v) . '</td></tr>';
        }
        echo '<tr><th>پیام</th><td>' . nl2br(esc_html($m['message'])) . '</td></tr></tbody></table>';
        echo '<p><a class="button" href="' . esc_url(smr_tel_href($m['phone'])) . '">تماس با ' . esc_html($m['name']) . '</a></p>';
    }, 'smr_message', 'normal', 'high');
    remove_meta_box('slugdiv', 'smr_message', 'normal');
});
add_filter('manage_smr_message_posts_columns', fn($c) => ['cb' => $c['cb'], 'title' => 'فرستنده', 'smr_phone' => 'موبایل', 'smr_subject' => 'موضوع', 'date' => 'تاریخ']);
add_action('manage_smr_message_posts_custom_column', function ($col, $id) {
    $m = get_post_meta($id, '_smr_message', true);
    if (!is_array($m)) return;
    if ($col === 'smr_phone') echo esc_html($m['phone']);
    if ($col === 'smr_subject') echo esc_html($m['subject']);
}, 10, 2);

/* شمار سفارش‌های تازه کنار منو */
add_action('admin_menu', function () {
    global $menu;
    $n = (new WP_Query(['post_type' => 'smr_order', 'post_status' => 'publish', 'meta_key' => '_smr_status', 'meta_value' => 'pending', 'fields' => 'ids', 'posts_per_page' => 1]))->found_posts;
    if (!$n) return;
    foreach ($menu as &$item) {
        if (($item[2] ?? '') === 'edit.php?post_type=smr_order') $item[0] .= ' <span class="awaiting-mod">' . (int) $n . '</span>';
    }
}, 99);
