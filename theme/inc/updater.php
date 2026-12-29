<?php
/**
 * به‌روزرسانی قالب از GitHub — «سامیران ← به‌روزرسانی قالب» و دکمه «⟳ به‌روزرسانی سایت» در نوار مدیریت.
 * آخرین نسخه شاخه main مخزن را دانلود می‌کند و پوشه theme/ آن را روی پوشه همین قالب می‌نویسد.
 * کلید OpenAI و تنظیمات در پایگاه‌داده‌اند، پس با به‌روزرسانی از بین نمی‌روند.
 */
defined('ABSPATH') || exit;

if (!defined('SMR_UPDATE_REPO')) define('SMR_UPDATE_REPO', 'git-nexv/samiran');
if (!defined('SMR_UPDATE_BRANCH')) define('SMR_UPDATE_BRANCH', 'main');
const SMR_UPDATE_SUBDIR = 'theme';

function smr_upd_headers($accept = 'application/vnd.github+json') {
    $h = ['Accept' => $accept, 'User-Agent' => 'samiran-theme-updater'];
    $token = defined('SMR_GITHUB_TOKEN') ? SMR_GITHUB_TOKEN : (string) get_option('smr_github_token', '');
    if ($token !== '') $h['Authorization'] = 'Bearer ' . $token;
    return $h;
}

/** آخرین commit شاخه؛ ['sha','date','message'] یا WP_Error */
function smr_upd_latest($force = false) {
    $cached = get_transient('smr_upd_latest');
    if (!$force && is_array($cached)) return $cached;
    $res = wp_remote_get('https://api.github.com/repos/' . SMR_UPDATE_REPO . '/commits/' . rawurlencode(SMR_UPDATE_BRANCH), ['timeout' => 15, 'headers' => smr_upd_headers()]);
    if (is_wp_error($res)) return $res;
    $code = wp_remote_retrieve_response_code($res);
    $body = json_decode(wp_remote_retrieve_body($res), true);
    if ($code !== 200 || empty($body['sha'])) {
        $msg = $code === 404 ? 'مخزن یا شاخه پیدا نشد (اگر مخزن خصوصی است، توکن GitHub را وارد کنید).' : ($code === 409 ? 'مخزن GitHub هنوز خالی است؛ ابتدا کد را push کنید.' : ($code === 403 ? 'محدودیت درخواست GitHub؛ چند دقیقه بعد دوباره امتحان کنید یا توکن وارد کنید.' : 'پاسخ نامعتبر از GitHub (کد ' . $code . ').'));
        return new WP_Error('smr_upd', $msg);
    }
    $out = ['sha' => $body['sha'], 'date' => $body['commit']['committer']['date'] ?? '', 'message' => strtok((string) ($body['commit']['message'] ?? ''), "\n")];
    set_transient('smr_upd_latest', $out, 10 * MINUTE_IN_SECONDS);
    return $out;
}

function smr_upd_installed() {
    return (string) get_option('smr_theme_sha', '');
}

/** دانلود، بررسی و جایگزینی. true یا WP_Error */
function smr_upd_run($automatic = false) {
    if (!current_user_can('update_themes') && !wp_doing_cron()) return new WP_Error('smr_upd', 'اجازه به‌روزرسانی ندارید.');
    require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';
    if (!WP_Upgrader::create_lock('smr_install', 900)) {
        return new WP_Error('smr_busy', 'به‌روزرسانی دیگری در حال اجراست.');
    }
    try {
        $latest = smr_upd_latest(true);
        if (is_wp_error($latest)) return $latest;
        if ($automatic && $latest['sha'] === smr_upd_installed()) return 'current';
        return smr_upd_install($latest);
    } finally {
        WP_Upgrader::release_lock('smr_install');
    }
}

function smr_upd_install($latest) {
    @set_time_limit(300);
    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/misc.php';
    if (!WP_Filesystem()) return new WP_Error('smr_upd', 'دسترسی نوشتن روی فایل‌ها وجود ندارد (FS_METHOD را بررسی کنید).');
    global $wp_filesystem;

    $url = 'https://api.github.com/repos/' . SMR_UPDATE_REPO . '/zipball/' . $latest['sha'];
    $tmp = download_url($url, 300);
    if (is_wp_error($tmp)) {
        // download_url هدر توکن نمی‌فرستد؛ برای مخزن خصوصی دستی دانلود می‌کنیم.
        $tmp = wp_tempnam('samiran.zip');
        $res = wp_remote_get($url, ['timeout' => 300, 'stream' => true, 'filename' => $tmp, 'headers' => smr_upd_headers('application/octet-stream')]);
        if (is_wp_error($res) || wp_remote_retrieve_response_code($res) !== 200) {
            @unlink($tmp);
            return new WP_Error('smr_upd', 'دانلود بسته از GitHub ناموفق بود.');
        }
    }

    $work = trailingslashit(get_temp_dir()) . 'smr-upd-' . wp_generate_password(8, false);
    $unz = unzip_file($tmp, $work);
    @unlink($tmp);
    if (is_wp_error($unz)) { $wp_filesystem->delete($work, true); return $unz; }

    $roots = glob($work . '/*', GLOB_ONLYDIR);
    $src = $roots ? $roots[0] . '/' . SMR_UPDATE_SUBDIR : '';
    foreach (['style.css', 'functions.php', 'index.php'] as $must) {
        if (!$src || !is_file("$src/$must")) {
            $wp_filesystem->delete($work, true);
            return new WP_Error('smr_upd', 'بسته دانلودشده قالب معتبر ندارد (پوشه theme/ یا فایل ' . $must . ' پیدا نشد).');
        }
    }

    $dest = get_template_directory();
    $backup = $work . '/previous-theme';
    $saved = copy_dir($dest, $backup);
    if ($saved !== true) {
        $wp_filesystem->delete($work, true);
        return new WP_Error('smr_backup', 'پشتیبان‌گیری ناموفق بود. قالب تغییر نکرد.');
    }
    // فایل‌های قدیمی حذف‌شده هم پاک شوند؛ سپس نسخه تازه کپی می‌شود.
    foreach ((array) $wp_filesystem->dirlist($dest) as $name => $info) $wp_filesystem->delete("$dest/$name", true);
    $copied = copy_dir($src, $dest);
    if ($copied !== true) {
        if (copy_dir($backup, $dest) !== true) {
            return new WP_Error('smr_restore', 'بازیابی ناموفق بود. مسیر پشتیبان موقت ' . $backup);
        }
        $wp_filesystem->delete($work, true);
        return new WP_Error('smr_copy', 'نصب ناموفق بود. قالب قبلی بازیابی شد.');
    }
    $wp_filesystem->delete($work, true);

    update_option('smr_theme_sha', $latest['sha'], false);
    update_option('smr_theme_updated_at', time(), false);
    delete_option('smr_rewrite_version'); // مسیرها در بارگذاری بعدی دوباره ساخته شوند
    smr_flush_data_cache();
    if (function_exists('opcache_reset')) @opcache_reset();
    wp_clean_themes_cache();
    return true;
}

/* ---------- صفحه مدیریت ---------- */
add_action('admin_menu', function () {
    add_submenu_page('samiran', 'به‌روزرسانی قالب', 'به‌روزرسانی قالب', 'update_themes', 'samiran-update', 'smr_upd_page');
}, 20);

function smr_upd_page() {
    $latest = smr_upd_latest(isset($_GET['check']));
    $inst = smr_upd_installed();
    $short = fn($s) => $s ? substr($s, 0, 7) : '—';
    $hasUpdate = !is_wp_error($latest) && $latest['sha'] !== $inst;
    $msg = sanitize_text_field(wp_unslash($_GET['smr_msg'] ?? ''));
    $ok = ($_GET['smr_ok'] ?? '') === '1';
    $minutes = smr_upd_minutes();
    $status = get_option('smr_upd_result', []);
    $next = wp_next_scheduled('smr_upd_cron');
    $hasToken = defined('SMR_GITHUB_TOKEN') || get_option('smr_github_token', '') !== '';
    ?>
    <div class="wrap" dir="rtl">
      <h1>به‌روزرسانی قالب سامیران</h1>
      <?php if ($msg): ?><div class="notice notice-<?php echo $ok ? 'success' : 'error'; ?>"><p><?php echo esc_html($msg); ?></p></div><?php endif; ?>
      <table class="form-table" role="presentation">
        <tr><th>مخزن</th><td><code dir="ltr"><?php echo esc_html(SMR_UPDATE_REPO . ' @ ' . SMR_UPDATE_BRANCH); ?></code></td></tr>
        <tr><th>نسخه نصب‌شده</th><td><code dir="ltr"><?php echo esc_html($short($inst)); ?></code> — نسخه قالب <?php echo esc_html(SMR_VERSION); ?>
          <?php $at = (int) get_option('smr_theme_updated_at'); if ($at) echo '<br><span class="description">آخرین به‌روزرسانی: ' . esc_html(wp_date('Y/m/d H:i', $at)) . '</span>'; ?></td></tr>
        <tr><th>آخرین نسخه GitHub</th><td>
          <?php if (is_wp_error($latest)): ?><span style="color:#b32d2e"><?php echo esc_html($latest->get_error_message()); ?></span>
          <?php else: ?><code dir="ltr"><?php echo esc_html($short($latest['sha'])); ?></code> — <?php echo esc_html($latest['message']); ?>
            <?php echo $hasUpdate ? ' <strong style="color:#d63638">(نسخه تازه موجود است)</strong>' : ' <strong style="color:#008a20">(به‌روز است)</strong>'; ?>
          <?php endif; ?></td></tr>
      </table>
      <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="display:inline-block">
        <?php wp_nonce_field('smr_upd_run'); ?><input type="hidden" name="action" value="smr_upd_run">
        <button class="button button-primary button-hero"><?php echo $hasUpdate ? '⟳ به‌روزرسانی الان' : '⟳ نصب دوباره آخرین نسخه'; ?></button>
      </form>
      <a class="button button-hero" href="<?php echo esc_url(admin_url('admin.php?page=samiran-update&check=1')); ?>">بررسی دوباره</a>

      <h2 style="margin-top:2em">تنظیمات</h2>
      <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
        <?php wp_nonce_field('smr_upd_settings'); ?><input type="hidden" name="action" value="smr_upd_settings">
        <table class="form-table" role="presentation">
          <tr><th><label for="smr-interval">به‌روزرسانی خودکار</label></th><td>
            <select id="smr-interval" name="minutes">
              <?php foreach ([5 => 'هر ۵ دقیقه', 10 => 'هر ۱۰ دقیقه', 0 => 'خاموش'] as $m => $label): ?>
                <option value="<?php echo (int) $m; ?>" <?php selected($minutes, $m); ?>><?php echo esc_html($label); ?></option>
              <?php endforeach; ?>
            </select>
            <p class="description">فقط در صورت تغییر نسخه در گیت‌هاب، قالب نصب می‌شود. در سایت کم‌ترافیک، برای اجرای منظم کرون وردپرس را از هاست اجرا کنید.</p>
            <?php if ($minutes && $next && $next < time() - MINUTE_IN_SECONDS): ?>
              <p style="color:#b32d2e">زمان بررسی گذشته و وردپرس هنوز آن را اجرا نکرده است. زمان‌بندی هاست را بررسی کنید.</p>
            <?php endif; ?>
            <?php if ($minutes): ?>
              <details><summary>اجرای منظم حتی بدون بازدید سایت</summary>
                <p>در بخش Cron Jobs هاست، دستور زیر را هر پنج دقیقه اجرا کنید. در صورت نیاز مسیر PHP را از هاست بگیرید.</p>
                <code dir="ltr"><?php echo esc_html(function_exists('escapeshellarg')
                    ? 'php ' . escapeshellarg(ABSPATH . 'wp-cron.php')
                    : ABSPATH . 'wp-cron.php'); ?></code>
              </details>
            <?php endif; ?>
            <?php if ($status) echo '<p>آخرین بررسی خودکار در ' . esc_html(wp_date('Y/m/d H:i', $status['at'])) . ' — ' . esc_html($status['message']) . '</p>'; ?>
            <?php if ($minutes) echo '<p>' . ($next ? 'زمان بررسی بعدی ' . esc_html(wp_date('Y/m/d H:i', $next)) : 'زمان‌بندی ثبت نشده است.') . '</p>'; ?>
          </td></tr>
          <tr><th><label for="smr-gh-token">توکن GitHub (اختیاری)</label></th><td>
            <input type="password" id="smr-gh-token" name="token" class="regular-text" dir="ltr" autocomplete="off" placeholder="<?php echo $hasToken ? '•••••••• (ذخیره شده)' : 'ghp_…'; ?>">
            <?php if ($hasToken && !defined('SMR_GITHUB_TOKEN')): ?><label><input type="checkbox" name="token_clear" value="1"> حذف توکن</label><?php endif; ?>
            <p class="description">فقط اگر مخزن خصوصی شد یا خطای محدودیت GitHub دیدید لازم است (دسترسی فقط‌خواندنی Contents کافی است).</p></td></tr>
        </table>
        <?php submit_button('ذخیره تنظیمات'); ?>
      </form>
      <p class="description">قبل از جایگزینی، یک نسخه پشتیبان موقت ساخته می‌شود و اگر کپی شکست بخورد، نسخه قبلی برمی‌گردد. تنظیمات، محصولات و کلید هوش مصنوعی در پایگاه‌داده‌اند و دست نمی‌خورند.</p>
    </div>
    <?php
}

add_action('admin_post_smr_upd_run', function () {
    if (!current_user_can('update_themes')) wp_die('اجازه ندارید.', 403);
    check_admin_referer('smr_upd_run');
    $r = smr_upd_run();
    $args = is_wp_error($r) ? ['smr_msg' => $r->get_error_message(), 'smr_ok' => '0'] : ['smr_msg' => 'قالب با موفقیت به‌روز شد.', 'smr_ok' => '1'];
    $back = wp_get_referer();
    if (!$back || !str_contains($back, 'page=samiran-update')) $back = admin_url('admin.php?page=samiran-update');
    wp_safe_redirect(add_query_arg(array_map('rawurlencode', $args), remove_query_arg(['smr_msg', 'smr_ok', 'check'], $back)));
    exit;
});

add_action('admin_post_smr_upd_settings', function () {
    if (!current_user_can('update_themes')) wp_die('اجازه ندارید.', 403);
    check_admin_referer('smr_upd_settings');
    $minutes = (int) ($_POST['minutes'] ?? -1);
    if (!in_array($minutes, [0, 5, 10], true)) wp_die('بازه نامعتبر است.');
    update_option('smr_upd_minutes', $minutes, false);
    smr_upd_schedule();
    $token = trim((string) wp_unslash($_POST['token'] ?? ''));
    if (!empty($_POST['token_clear'])) delete_option('smr_github_token');
    elseif ($token !== '') update_option('smr_github_token', sanitize_text_field($token), false);
    delete_transient('smr_upd_latest');
    wp_safe_redirect(admin_url('admin.php?page=samiran-update&smr_ok=1&smr_msg=' . rawurlencode('تنظیمات ذخیره شد.')));
    exit;
});

/* ---------- دکمه نوار مدیریت ---------- */
add_action('admin_bar_menu', function ($bar) {
    if (!current_user_can('update_themes')) return;
    $bar->add_node(['id' => 'smr-update', 'title' => '⟳ به‌روزرسانی سایت', 'href' => admin_url('admin.php?page=samiran-update')]);
    $bar->add_node(['parent' => 'smr-update', 'id' => 'smr-update-now', 'title' => 'به‌روزرسانی الان از GitHub',
        'href' => wp_nonce_url(admin_url('admin-post.php?action=smr_upd_quick'), 'smr_upd_quick')]);
}, 90);

add_action('admin_post_smr_upd_quick', function () {
    if (!current_user_can('update_themes')) wp_die('اجازه ندارید.', 403);
    check_admin_referer('smr_upd_quick');
    $r = smr_upd_run();
    $args = is_wp_error($r) ? ['smr_msg' => $r->get_error_message(), 'smr_ok' => '0'] : ['smr_msg' => 'قالب با موفقیت به‌روز شد.', 'smr_ok' => '1'];
    wp_safe_redirect(add_query_arg(array_map('rawurlencode', $args), admin_url('admin.php?page=samiran-update')));
    exit;
});


// Apply the requested five-minute interval once. Later dashboard changes still take precedence.
function smr_upd_enable_five_minutes() {
    if (get_option('smr_upd_five_minute_setup')) return;
    update_option('smr_upd_minutes', 5, false);
    if (smr_upd_minutes() === 5) update_option('smr_upd_five_minute_setup', 1, false);
}
add_action('init', 'smr_upd_enable_five_minutes', 9);

function smr_upd_minutes() {
    $minutes = (int) get_option('smr_upd_minutes', 5);
    return in_array($minutes, [0, 5, 10], true) ? $minutes : 5;
}

add_filter('cron_schedules', function ($schedules) {
    foreach ([5, 10] as $minutes) {
        $schedules['smr_every_' . $minutes] = [
            'interval' => $minutes * MINUTE_IN_SECONDS,
            'display' => $minutes === 5 ? 'هر ۵ دقیقه' : 'هر ۱۰ دقیقه',
        ];
    }
    return $schedules;
});

function smr_upd_schedule() {
    $minutes = smr_upd_minutes();
    $hook = 'smr_upd_cron';
    $schedule = 'smr_every_' . $minutes;
    $event = wp_get_scheduled_event($hook);
    if ($event && $minutes && $event->schedule === $schedule
        && (int) $event->interval === $minutes * MINUTE_IN_SECONDS) return;
    if ($event && wp_clear_scheduled_hook($hook) === false) return;
    if ($minutes) wp_schedule_event(time() + $minutes * MINUTE_IN_SECONDS, $schedule, $hook);
}
add_action('init', 'smr_upd_schedule');
add_action('switch_theme', fn() => wp_clear_scheduled_hook('smr_upd_cron'));

add_action('smr_upd_cron', function () {
    if (!smr_upd_minutes() || !wp_doing_cron()) return;
    $result = smr_upd_run(true);
    $message = is_wp_error($result) ? $result->get_error_message()
        : ($result === 'current' ? 'قالب به‌روز است.' : 'نسخه جدید نصب شد.');
    update_option('smr_upd_result', ['at' => time(), 'message' => $message], false);
});
