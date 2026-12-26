<?php
/**
 * قالب سامیران — نقطه ورود.
 * محصولات، سفارش‌ها و پیام‌ها نوع‌نوشته (CPT) هستند؛ اطلاعات فروشگاه و دستیار در «سامیران ← تنظیمات».
 * کلید OpenAI فقط در دیتابیس (یا wp-config.php) نگه داشته می‌شود و هرگز به مرورگر نمی‌رسد.
 */
defined('ABSPATH') || exit;

define('SMR_VERSION', wp_get_theme(get_template())->get('Version') ?: '1.0.0');
define('SMR_DIR', get_template_directory());
define('SMR_URI', get_template_directory_uri());
/* نسخه فایل‌های CSS/JS از محتوای خودشان ساخته می‌شود تا بعد از هر به‌روزرسانی، مرورگر و افزونه‌های کش نسخه قدیمی را نگه ندارند. */
define('SMR_ASSET_V', substr(md5(SMR_VERSION . '|' . implode('|', array_map(fn($f) => (string) @md5_file(SMR_DIR . '/assets/' . $f), ['css/main.css', 'js/main.js', 'js/boot.js', 'js/i18n.js', 'js/fx3d.js']))), 0, 10));

foreach (['icons', 'helpers', 'data', 'post-types', 'settings', 'seo', 'relay', 'ai', 'account', 'prompts', 'sms', 'otp', 'api', 'router', 'updater', 'seed'] as $f) {
    require_once SMR_DIR . "/inc/$f.php";
}
foreach (['partials', 'layout', 'pages'] as $f) {
    require_once SMR_DIR . "/views/$f.php";
}
