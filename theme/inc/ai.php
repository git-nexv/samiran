<?php
/** کلاینت REST اوپن‌ای‌آی (OpenAI) — فقط سمت سرور (همتای server/lib/ai.js). */
defined('ABSPATH') || exit;

class SMR_AI_Error extends Exception {
    public $status; public $detail; public $retryable;
    public function __construct($message, $status = 502, $detail = '', $retryable = false) {
        parent::__construct($message);
        $this->status = $status; $this->detail = (string) $detail; $this->retryable = $retryable;
    }
}

function smr_ai_configured() {
    return smr_openai_key() !== '';
}

/** خطای OpenAI را به پیام فارسی تبدیل می‌کند. */
function smr_openai_error($code, $json, $text) {
    $msg = $json['error']['message'] ?? mb_substr((string) $text, 0, 300);
    $kind = ($json['error']['code'] ?? '') . ' ' . ($json['error']['type'] ?? '') . ' ' . $msg;
    if ($code === 401) return new SMR_AI_Error('کلید API دستیار هوشمند نامعتبر است. مدیر سایت باید آن را بررسی کند.', 503, $msg);
    if (preg_match('/insufficient_quota|billing|no credits/i', $kind)) return new SMR_AI_Error('دستیار هوشمند موقتاً در دسترس نیست. لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, 'اعتبار حساب OpenAI تمام شده است (Billing): ' . $msg);
    if (preg_match('/unsupported_country|country, region/i', $kind)) return new SMR_AI_Error('سرویس OpenAI از محل سرور در دسترس نیست. سرور باید خارج از مناطق محدودشده باشد یا از پل Cloudflare استفاده کنید.', 503, $msg);
    if (preg_match('/moderation|safety|content_policy/i', $kind)) return new SMR_AI_Error('این درخواست به دلیل قوانین ایمنی سرویس پردازش نشد. لطفاً عکس یا متن دیگری امتحان کنید (بدون چهره افراد).', 422, $msg);
    if ($code === 429) return new SMR_AI_Error('ظرفیت دستیار هوشمند موقتاً پر شده است. چند لحظه دیگر دوباره امتحان کنید.', 429, $msg, true);
    if ($code === 404 || preg_match('/model_not_found|does not exist/i', $kind)) return new SMR_AI_Error('مدل هوش مصنوعی تنظیم‌شده پیدا نشد. مدیر سایت باید نام مدل را در «سامیران ← دستیار هوشمند» بررسی کند.', 503, $msg, true);
    if ($code === 400) return new SMR_AI_Error('درخواست توسط سرویس هوش مصنوعی پذیرفته نشد. اگر عکس فرستاده‌اید، عکس دیگری امتحان کنید.', 400, $msg);
    if ($code >= 500) return new SMR_AI_Error('سرویس هوش مصنوعی در این لحظه شلوغ است. لطفاً چند لحظه دیگر دوباره امتحان کنید.', 503, $msg, true);
    return new SMR_AI_Error('سرویس هوش مصنوعی با خطا مواجه شد. لطفاً دوباره تلاش کنید.', 502, $msg);
}

/**
 * @param string $endpoint مثل /chat/completions
 * @param string $body بدنه آماده (JSON یا multipart)
 * @param string $type Content-Type
 */
function smr_openai_call($endpoint, $body, $type, $timeout = 90) {
    if (!smr_ai_configured()) {
        throw new SMR_AI_Error('دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, 'OpenAI key missing');
    }
    $res = wp_remote_post('https://api.openai.com/v1' . $endpoint, [
        'timeout' => $timeout,
        'headers' => ['Content-Type' => $type, 'Authorization' => 'Bearer ' . smr_openai_key()],
        'body' => $body,
    ]);
    if (is_wp_error($res)) {
        $msg = $res->get_error_message();
        if (stripos($msg, 'timed out') !== false || stripos($msg, 'timeout') !== false) {
            throw new SMR_AI_Error('پاسخ سرویس هوش مصنوعی بیش از حد طول کشید. لطفاً دوباره تلاش کنید.', 504, 'timeout', true);
        }
        throw new SMR_AI_Error((smr_relay_url() ? 'ارتباط با سرویس هوش مصنوعی از طریق پل برقرار نشد. مدیر سایت باید پل را در «دستیار هوشمند» آزمایش کند.' : 'ارتباط با سرویس هوش مصنوعی برقرار نشد. اگر سرور در ایران است، مدیر سایت باید «پل Cloudflare» را در «دستیار هوشمند» راه بیندازد.'), 502, $msg);
    }
    $code = (int) wp_remote_retrieve_response_code($res);
    $text = (string) wp_remote_retrieve_body($res);
    $json = json_decode($text, true);
    if ($code < 200 || $code >= 300) {
        $e = smr_openai_error($code, is_array($json) ? $json : [], $text);
        error_log("[samiran openai] $endpoint HTTP $code: " . $e->detail);
        throw $e;
    }
    if (!is_array($json)) throw new SMR_AI_Error('پاسخ نامعتبر از سرویس هوش مصنوعی دریافت شد.', 502, 'invalid json');
    return $json;
}

/** @param array $messages [['role'=>'user'|'model','text'=>...]] */
function smr_ai_chat($system, $messages) {
    $ai = smr_ai_settings();
    $msgs = [['role' => 'system', 'content' => $system]];
    foreach ($messages as $m) $msgs[] = ['role' => $m['role'] === 'model' ? 'assistant' : 'user', 'content' => $m['text']];
    $models = array_values(array_unique(array_filter(array_map('trim', array_merge([$ai['chat_model']], explode(',', $ai['fallback_models']))))));
    $json = null;
    foreach ($models as $i => $model) {
        try {
            $body = wp_json_encode(['model' => $model, 'messages' => $msgs, 'temperature' => 0.7, 'max_tokens' => 1200], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $json = smr_openai_call('/chat/completions', $body, 'application/json', 25);
            break;
        } catch (SMR_AI_Error $e) {
            if (!$e->retryable || $i === count($models) - 1) throw $e;
            error_log("[samiran openai] $model busy → trying " . $models[$i + 1]);
        }
    }
    $choice = $json['choices'][0] ?? [];
    $reply = trim((string) ($choice['message']['content'] ?? ''));
    if ($reply === '') {
        if (($choice['finish_reason'] ?? '') === 'content_filter' || !empty($choice['message']['refusal'])) throw new SMR_AI_Error('این پرسش به دلیل قوانین ایمنی پاسخ داده نشد. لطفاً سؤال دیگری بپرسید.', 422, 'content_filter');
        throw new SMR_AI_Error('دستیار پاسخی تولید نکرد. لطفاً سؤال را کمی متفاوت بپرسید.', 502, $choice['finish_reason'] ?? 'empty');
    }
    return $reply;
}

/** @param array $images [['mimeType'=>..., 'data'=>bytes]] اولی عکس اتاق، دومی (اختیاری) عکس محصول */
function smr_ai_room_image($prompt, $images) {
    $ai = smr_ai_settings();
    $b = 'smr' . bin2hex(random_bytes(12));
    $field = fn($name, $value) => "--$b\r\nContent-Disposition: form-data; name=\"$name\"\r\n\r\n$value\r\n";
    $body = $field('model', $ai['image_model']) . $field('prompt', $prompt) . $field('quality', $ai['image_quality']) . $field('size', 'auto');
    foreach ($images as $n => $img) {
        $ext = str_replace('jpeg', 'jpg', explode('/', $img['mimeType'])[1] ?? 'png');
        $body .= "--$b\r\nContent-Disposition: form-data; name=\"image[]\"; filename=\"" . ($n ? 'product' : 'room') . ".$ext\"\r\nContent-Type: {$img['mimeType']}\r\n\r\n{$img['data']}\r\n";
    }
    $body .= "--$b--\r\n";
    $json = smr_openai_call('/images/edits', $body, 'multipart/form-data; boundary=' . $b, 150);
    $b64 = $json['data'][0]['b64_json'] ?? '';
    if ($b64 === '') throw new SMR_AI_Error('سرویس هوش مصنوعی تصویری برنگرداند. لطفاً دوباره تلاش کنید یا عکس واضح‌تری بفرستید.', 502, 'no image');
    $fmt = $json['output_format'] ?? 'png';
    return ['mimeType' => 'image/' . ($fmt === 'jpg' ? 'jpeg' : $fmt), 'base64' => $b64, 'note' => ''];
}
