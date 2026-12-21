<?php
/**
 * پل Cloudflare برای سرورهای داخل ایران که مستقیم به گوگل وصل نمی‌شوند.
 * یک Cloudflare Worker درخواست‌های سمت سرور به گوگل (Gemini و بررسی ورود با گوگل) را جابه‌جا می‌کند.
 * هیچ برنامه‌ای روی هاست اجرا نمی‌شود (نیازی به exec نیست). کلید Gemini فقط روی سرور سایت می‌ماند.
 */
defined('ABSPATH') || exit;

function smr_relay_url() { return rtrim((string) get_option('smr_relay_url', ''), '/'); }
function smr_relay_secret() {
    $s = (string) get_option('smr_relay_secret', '');
    if (strlen($s) < 32) { $s = bin2hex(random_bytes(24)); update_option('smr_relay_secret', $s, false); }
    return $s;
}
function smr_relay_map() { return ['generativelanguage.googleapis.com' => 'gl', 'oauth2.googleapis.com' => 'oauth']; }

/** درخواست‌های وردپرس به گوگل را بی‌صدا به پل می‌فرستد. */
add_filter('pre_http_request', function ($pre, $args, $url) {
    $relay = smr_relay_url();
    if ($pre !== false || !$relay || !empty($args['_smr_relayed'])) return $pre;
    $host = strtolower((string) wp_parse_url($url, PHP_URL_HOST));
    $map = smr_relay_map();
    if (!isset($map[$host])) return $pre;
    $path = (string) wp_parse_url($url, PHP_URL_PATH);
    $q = (string) wp_parse_url($url, PHP_URL_QUERY);
    $args['_smr_relayed'] = 1;
    // Expect خالی: curl برای بدنه‌های بزرگ منتظر «100-continue» نماند (بعضی فایروال‌ها آن را خراب می‌کنند).
    $args['headers'] = array_merge((array) ($args['headers'] ?? []), ['x-smr-relay' => smr_relay_secret(), 'Expect' => '']);
    $body = (string) ($args['body'] ?? '');
    $raw = strlen($body);
    // فشرده‌سازی بدنه (فقط اگر Worker نسخه ۲ به بعد باشد): درخواست‌های بزرگ در مسیر ایران قطع می‌شوند.
    if ($raw > 1500 && function_exists('gzencode') && (int) get_option('smr_relay_v', 1) >= 2) {
        $args['body'] = gzencode($body, 9);
        $args['headers']['Content-Encoding'] = 'gzip';
    }
    $t = microtime(true);
    $target = $relay . '/' . $map[$host] . $path . ($q !== '' ? '?' . $q : '');
    // اگر اتصال وسط راه قطع شد (reset)، تا دو بار دیگر امتحان می‌کنیم.
    for ($try = 0; $try < 3; $try++) {
        $res = wp_remote_request($target, $args);
        if (!is_wp_error($res) || !preg_match('/reset|error (35|52|55|56)\b|SSL_ERROR_SYSCALL|Empty reply/i', $res->get_error_message())) break;
        usleep(400000);
    }
    if (!is_wp_error($res)) {
        $v = (int) wp_remote_retrieve_header($res, 'x-smr-relay-v');
        if ($v !== (int) get_option('smr_relay_v', 1)) update_option('smr_relay_v', max(1, $v), false);
    }
    $sec = round(microtime(true) - $t, 1);
    $kb = round(strlen((string) $args['body']) / 1024, 1) . ($raw !== strlen((string) $args['body']) ? ' (فشرده از ' . round($raw / 1024, 1) . 'KB)' : '') . ($try ? " — $try بار تلاش دوباره" : '');
    set_transient('smr_relay_last', ['ok' => !is_wp_error($res), 'msg' => (is_wp_error($res) ? $res->get_error_message() : 'HTTP ' . wp_remote_retrieve_response_code($res)) . " — حجم درخواست {$kb}KB", 'sec' => $sec, 'at' => time()], DAY_IN_SECONDS);
    return $res;
}, 10, 3);

/* اتصال سریع‌تر به پل: فقط IPv4 (IPv6 روی بسیاری از هاست‌های ایران خراب است و هر درخواست را دقیقه‌ها معطل می‌کند)،
   سقف زمان برقراری اتصال، و نگه داشتن نتیجه DNS. */
add_action('http_api_curl', function ($h, $args, $url) {
    $relay = smr_relay_url();
    if (!$relay || empty($args['_smr_relayed']) || strpos((string) $url, $relay) !== 0) return;
    curl_setopt($h, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
    curl_setopt($h, CURLOPT_CONNECTTIMEOUT, 12);
    curl_setopt($h, CURLOPT_DNS_CACHE_TIMEOUT, 3600);
}, 10, 3);

function smr_relay_test() {
    $t0 = microtime(true);
    $g = wp_remote_get('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', ['timeout' => 20, 'headers' => ['x-goog-api-key' => smr_gemini_key()]]);
    if (is_wp_error($g)) throw new RuntimeException('سرور به پل وصل نشد: ' . $g->get_error_message() . ' — اگر آدرس workers.dev است، در ایران معمولاً بسته است؛ یک دامنه خودتان روی Cloudflare به Worker وصل کنید.');
    $code = (int) wp_remote_retrieve_response_code($g);
    $body = (string) wp_remote_retrieve_body($g);
    if ($code === 403 && str_contains($body, 'forbidden-relay')) throw new RuntimeException('پل درخواست را رد کرد: رمز پل با کد Worker یکی نیست. کد Worker را دوباره از همین صفحه کپی و منتشر کنید.');
    if ($code === 200) return 'پل کار می‌کند و Gemini پاسخ داد (HTTP 200) در ' . round(microtime(true) - $t0, 1) . ' ثانیه. ✅';
    if (str_contains($body, 'location is not supported')) throw new RuntimeException('پل وصل است ولی گوگل موقعیت سرور پل را نمی‌پذیرد (User location is not supported).');
    if ($code === 400 || $code === 403) return "پل وصل است و Gemini پاسخ داد (HTTP $code) — کلید API را بررسی کنید.";
    throw new RuntimeException("پل پاسخ غیرمنتظره داد (HTTP $code): " . mb_substr(wp_strip_all_tags($body), 0, 200));
}

/** کد آماده Cloudflare Worker با رمز همین سایت. */
function smr_relay_worker_code() {
    $secret = smr_relay_secret();
    return <<<JS
// Samiran relay v2 — forwards only Gemini and the Google sign-in check
const SECRET = '$secret';
const HOSTS = { gl: 'generativelanguage.googleapis.com', oauth: 'oauth2.googleapis.com' };
export default {
  async fetch(req) {
    if (req.headers.get('x-smr-relay') !== SECRET) return new Response('forbidden-relay', { status: 403 });
    const u = new URL(req.url);
    const m = u.pathname.match(/^\/(gl|oauth)(\/.*)$/);
    if (!m) return new Response('not found', { status: 404 });
    const h = new Headers();
    for (const k of ['content-type', 'x-goog-api-key', 'accept']) if (req.headers.get(k)) h.set(k, req.headers.get(k));
    let body;
    if (!['GET', 'HEAD'].includes(req.method)) {
      const gz = (req.headers.get('content-encoding') || '').includes('gzip');
      body = gz ? await new Response(req.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : await req.arrayBuffer();
    }
    const r = await fetch('https://' + HOSTS[m[1]] + m[2] + u.search, { method: req.method, headers: h, body });
    const out = new Response(r.body, r);
    out.headers.set('x-smr-relay-v', '2');
    return out;
  },
};
JS;
}


/* پاک‌سازی یک‌باره باقی‌مانده‌های روش قدیمی VPN (نسخه 1.4 تا 1.5.1). */
add_action('admin_init', function () {
    if (get_option('smr_vpn_cleaned')) return;
    $tag = get_option('smr_vpn_dirtag');
    $pid = (int) get_option('smr_vpn_pid', 0);
    if ($tag) {
        $dir = trailingslashit(wp_upload_dir()['basedir']) . 'samiran-vpn-' . $tag;
        if ($pid > 1 && function_exists('posix_kill')) {
            $cmd = @file_get_contents("/proc/$pid/cmdline");
            if ($cmd !== false && str_contains($cmd, $dir)) @posix_kill($pid, 15);
        }
        foreach (['xray', 'config.json', 'xray.log', '.htaccess', 'index.php'] as $f) @unlink("$dir/$f");
        @rmdir($dir);
    }
    foreach (['smr_vpn_link', 'smr_vpn_on', 'smr_vpn_port', 'smr_vpn_pid', 'smr_vpn_dirtag'] as $o) delete_option($o);
    update_option('smr_vpn_cleaned', 1, false);
});

/* ---------- تنظیمات و باکس مدیریت ---------- */
function smr_relay_back($msg, $ok) {
    set_transient('smr_relay_msg', [$ok, $msg], 120);
    wp_safe_redirect(admin_url('admin.php?page=samiran-ai#smr-relay-box'));
    exit;
}

/** از فرم ذخیره دستیار (smr_save_ai) صدا زده می‌شود. */
function smr_relay_save_from_post($p) {
    $relay = trim((string) ($p['relay_url'] ?? ''));
    if ($relay === '') { delete_option('smr_relay_url'); return; }
    if (!preg_match('#^https://[a-z0-9.-]+(/[\w./-]*)?$#i', $relay)) throw new RuntimeException('آدرس پل باید با https:// شروع شود، مثل https://relay.example.com');
    update_option('smr_relay_url', rtrim($relay, '/'), false);
}

/** آزمایش واقعی: همان مسیر چت سایت (پرامپت کامل، مدل چت و مدل‌های جایگزین). */
add_action('admin_post_smr_chat_test', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_chat_test');
    @set_time_limit(120);
    $t = microtime(true);
    try {
        $reply = smr_gemini_chat(smr_chat_system_prompt(smr_get_store(), smr_get_catalog()), [['role' => 'user', 'text' => 'سلام، در یک جمله بگو چه محصولاتی دارید؟']]);
        delete_transient('smr_ai_last_error');
        smr_relay_back('چت سایت کار می‌کند (' . round(microtime(true) - $t, 1) . ' ثانیه). پاسخ: ' . mb_substr($reply, 0, 160), true);
    } catch (SMR_AI_Error $e) {
        smr_relay_back('چت سایت کار نکرد (' . round(microtime(true) - $t, 1) . ' ثانیه): ' . $e->getMessage() . ' — جزئیات: ' . mb_substr((string) $e->detail, 0, 300), false);
    } catch (Throwable $e) {
        smr_relay_back('چت سایت کار نکرد: ' . $e->getMessage(), false);
    }
});

add_action('admin_post_smr_relay_test', function () {
    if (!current_user_can('manage_options')) wp_die('دسترسی غیرمجاز.');
    check_admin_referer('smr_relay_test');
    try { smr_relay_back(smr_relay_test(), true); } catch (Throwable $e) { smr_relay_back($e->getMessage(), false); }
});

/** فیلد آدرس پل داخل فرم اصلی تنظیمات دستیار. */
function smr_relay_fields_html() {
    ?>
    <tr><th scope="row"><label for="relay_url">آدرس پل Cloudflare</label></th><td>
        <input class="regular-text" type="url" id="relay_url" name="relay_url" value="<?php echo esc_attr(smr_relay_url()); ?>" placeholder="https://relay.your-domain.ir" dir="ltr">
        <p class="description">اگر سرور سایت داخل ایران است و به Gemini یا ورود با گوگل وصل نمی‌شود، آدرس پل را اینجا بگذارید (راهنما در باکس «پل Cloudflare» پایین همین صفحه). خالی بگذارید تا سرور مستقیم به گوگل وصل شود.</p>
    </td></tr>
    <?php
}

/** باکس پل در صفحه «دستیار هوشمند». */
function smr_relay_box_html() {
    $url = smr_relay_url();
    $msg = get_transient('smr_relay_msg'); if ($msg) delete_transient('smr_relay_msg');
    $dot = fn($ok) => '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;margin-inline-end:6px;background:' . ($ok ? '#1f9d55' : '#d63638') . '"></span>';
    ?>
    <div id="smr-relay-box" style="max-width:820px;margin:24px 0;padding:20px 22px;border:1px solid #c3c4c7;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.05)">
        <h2 style="margin-top:0">🌉 پل Cloudflare برای اتصال به گوگل</h2>
        <p style="margin-top:0;color:#50575e">سرورهای داخل ایران به Gemini و ورود با گوگل وصل نمی‌شوند. این پل رایگان روی Cloudflare فقط درخواست‌های سرور به گوگل را جابه‌جا می‌کند؛ هیچ برنامه‌ای روی هاست نصب نمی‌شود و کلید API روی سرور شما می‌ماند.</p>
        <?php if ($msg): ?><div class="notice notice-<?php echo $msg[0] ? 'success' : 'error'; ?> inline"><p><?php echo esc_html($msg[1]); ?></p></div><?php endif; ?>
        <p><b>وضعیت:</b> <?php echo $dot((bool) $url) . ($url ? 'فعال — <code dir="ltr">' . esc_html($url) . '</code>' : 'تنظیم نشده (سرور مستقیم به گوگل وصل می‌شود)'); ?></p>
        <?php $last = get_transient('smr_relay_last'); if ($url && is_array($last)): ?>
            <p><b>آخرین درخواست سایت از پل:</b> <?php echo $dot($last['ok']) . esc_html(($last['ok'] ? 'موفق — ' : 'ناموفق — ') . $last['msg'] . ' — ' . $last['sec'] . ' ثانیه — ' . human_time_diff($last['at']) . ' پیش'); ?></p>
        <?php endif; ?>
        <?php if ($url && (int) get_option('smr_relay_v', 1) < 2): ?>
            <div class="notice notice-warning inline"><p><b>کد Worker قدیمی است.</b> کد تازه را از «راهنمای ساخت پل» پایین همین باکس کپی کنید، در Cloudflare جایگزین و Deploy کنید، بعد «آزمایش پل» را بزنید. نسخه تازه درخواست‌ها را فشرده می‌کند تا در مسیر قطع نشوند.</p></div>
        <?php endif; ?>
        <?php if ($url): ?>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <input type="hidden" name="action" value="smr_relay_test">
            <?php wp_nonce_field('smr_relay_test'); ?>
            <button class="button button-primary">آزمایش پل و Gemini</button>
        </form>
        <?php endif; ?>
        <?php $le = get_transient('smr_ai_last_error'); if (is_array($le)): ?>
            <p><b>آخرین خطای چت سایت:</b> <?php echo $dot(false) . esc_html($le['msg'] . ($le['detail'] ? ' — ' . $le['detail'] : '') . ' — ' . human_time_diff($le['at']) . ' پیش'); ?></p>
        <?php endif; ?>
        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" style="margin-top:8px">
            <input type="hidden" name="action" value="smr_chat_test">
            <?php wp_nonce_field('smr_chat_test'); ?>
            <button class="button">آزمایش واقعی چت سایت</button>
            <span class="description">همان درخواستی که مشتری می‌فرستد؛ اگر خطا بدهد، علت دقیق را نشان می‌دهد.</span>
        </form>
        <?php if ($url): ?><p class="description">اگر هاست سایت خارج از ایران است، به پل نیازی نیست: فیلد «آدرس پل» را خالی کنید و ذخیره کنید.</p><?php endif; ?>
        <details id="smr-relay" <?php echo smr_relay_url() ? '' : 'open'; ?> style="margin-top:16px;padding:14px 16px;border-radius:12px;background:#f6f7f7">
            <summary style="cursor:pointer;font-weight:600">راهنمای ساخت پل (حدود ۵ دقیقه)</summary>
            <ol style="line-height:2">
                <li>در <a href="https://dash.cloudflare.com" target="_blank" rel="noopener">dash.cloudflare.com</a> (با فیلترشکن) وارد شوید → <b>Workers &amp; Pages</b> → <b>Create</b> → <b>Create Worker</b> → Deploy.</li>
                <li><b>Edit code</b> را بزنید، همه کد را پاک کنید، کد زیر را بگذارید و <b>Deploy</b> کنید.</li>
                <li>چون آدرس‌های <code>workers.dev</code> از ایران معمولاً بسته‌اند: در <b>Settings → Domains &amp; Routes → Add → Custom domain</b> یک زیردامنه از دامنه خودتان (مثلاً <code dir="ltr">relay.samiran.ir</code>) بدهید. دامنه باید روی Cloudflare باشد.</li>
                <li>آن آدرس را در فیلد «آدرس پل» بالای همین صفحه بگذارید، ذخیره کنید و «آزمایش پل و Gemini» را بزنید.</li>
            </ol>
            <textarea readonly class="large-text code" rows="18" dir="ltr" onclick="this.select()"><?php echo esc_textarea(smr_relay_worker_code()); ?></textarea>
            <p class="description">رمز داخل کد مخصوص سایت شماست و فقط مدیر آن را می‌بیند؛ بدون آن، پل به کسی جواب نمی‌دهد. کلید Gemini روی سرور شما می‌ماند و فقط از پل عبور می‌کند.</p>
        </details>
    </div>
    <?php
}
