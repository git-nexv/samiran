<?php
/**
 * قالب سامیران — نقطه ورود.
 * محصولات، سفارش‌ها و پیام‌ها نوع‌نوشته (CPT) هستند؛ اطلاعات فروشگاه و دستیار در «سامیران ← تنظیمات».
 * کلید Gemini فقط در دیتابیس (یا wp-config.php) نگه داشته می‌شود و هرگز به مرورگر نمی‌رسد.
 */
defined('ABSPATH') || exit;

define('SMR_VERSION', wp_get_theme(get_template())->get('Version') ?: '1.0.0');
define('SMR_DIR', get_template_directory());
define('SMR_URI', get_template_directory_uri());

foreach (['icons', 'helpers', 'data', 'post-types', 'settings', 'seo', 'gemini', 'prompts', 'api', 'router', 'updater', 'seed'] as $f) {
    require_once SMR_DIR . "/inc/$f.php";
}
foreach (['partials', 'layout', 'pages'] as $f) {
    require_once SMR_DIR . "/views/$f.php";
}
