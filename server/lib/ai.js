/**
 * Minimal OpenAI REST client (no SDK dependency). Runs on the server only —
 * the API key is read from .env and never reaches the browser.
 */
import { config } from '../config.js';

export class AiError extends Error {
  /** @param {string} message user-facing Persian message  @param {number} status HTTP status for our API */
  constructor(message, status = 502, detail = '', retryable = false) {
    super(message);
    this.status = status;
    this.detail = detail;
    this.retryable = retryable; // overload/timeout on OpenAI's side: worth trying a backup model
  }
}

export const isAiConfigured = () => Boolean(config.openai.apiKey);

/** Turn an OpenAI error response into a Persian AiError. */
function toAiError(status, json, text) {
  const err = json?.error || {};
  const msg = err.message || String(text).slice(0, 300);
  const code = `${err.code || ''} ${err.type || ''}`;
  if (status === 401) return new AiError('کلید API دستیار هوشمند نامعتبر است. مدیر سایت باید آن را بررسی کند.', 503, msg);
  if (/insufficient_quota|billing|no credits/i.test(code + msg)) {
    return new AiError('دستیار هوشمند موقتاً در دسترس نیست. لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, `اعتبار حساب OpenAI تمام شده است (Billing): ${msg}`);
  }
  if (/unsupported_country|country, region/i.test(code + msg)) return new AiError('سرویس OpenAI از محل سرور در دسترس نیست. سرور باید خارج از مناطق محدودشده باشد.', 503, msg);
  if (/moderation|safety|content_policy/i.test(code + msg)) return new AiError('این درخواست به دلیل قوانین ایمنی سرویس پردازش نشد. لطفاً عکس یا متن دیگری امتحان کنید (بدون چهره افراد).', 422, msg);
  if (status === 429) return new AiError('ظرفیت دستیار هوشمند موقتاً پر شده است. چند لحظه دیگر دوباره امتحان کنید.', 429, msg, true);
  if (status === 404 || /model_not_found|does not exist/i.test(code + msg)) return new AiError('مدل هوش مصنوعی تنظیم‌شده پیدا نشد. مدیر سایت باید نام مدل را بررسی کند.', 503, msg, true);
  if (status === 400) return new AiError('درخواست توسط سرویس هوش مصنوعی پذیرفته نشد. اگر عکس فرستاده‌اید، عکس دیگری امتحان کنید.', 400, msg);
  if (status >= 500) return new AiError('سرویس هوش مصنوعی در این لحظه شلوغ است. لطفاً چند لحظه دیگر دوباره امتحان کنید.', 503, msg, true);
  return new AiError('سرویس هوش مصنوعی با خطا مواجه شد. لطفاً دوباره تلاش کنید.', 502, msg);
}

/** POST to OpenAI. `body` is a plain object (sent as JSON) or FormData (multipart). */
async function callOpenAI(endpoint, body, timeoutMs = config.openai.timeoutMs) {
  if (!isAiConfigured()) {
    throw new AiError('دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً دوباره امتحان کنید یا با فروشگاه تماس بگیرید.', 503, 'OPENAI_API_KEY missing');
  }
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${config.openai.apiBase}${endpoint}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.openai.apiKey}`, ...(isForm ? {} : { 'Content-Type': 'application/json' }) },
      body: isForm ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new AiError('پاسخ سرویس هوش مصنوعی بیش از حد طول کشید. لطفاً دوباره تلاش کنید.', 504, 'timeout', true);
    throw new AiError('ارتباط با سرویس هوش مصنوعی برقرار نشد. اتصال سرور به اینترنت را بررسی کنید.', 502, err.message);
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-JSON error page */ }
  if (!res.ok) {
    const e = toAiError(res.status, json, text);
    console.warn(`[openai] ${endpoint} HTTP ${res.status}: ${e.detail}`);
    throw e;
  }
  if (!json) throw new AiError('پاسخ نامعتبر از سرویس هوش مصنوعی دریافت شد.', 502, 'invalid json');
  return json;
}

/** @param {{role:'user'|'model', text:string}[]} messages */
export async function chat(systemPrompt, messages) {
  const body = {
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages.map(m => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text })),
    ],
    temperature: 0.7,
    max_tokens: 1200,
  };
  const models = [...new Set([config.openai.chatModel, ...config.openai.chatFallbackModels])];
  let json;
  for (let i = 0; i < models.length; i++) {
    try {
      json = await callOpenAI('/chat/completions', { ...body, model: models[i] }, config.openai.chatTimeoutMs);
      break;
    } catch (err) {
      if (!(err instanceof AiError) || !err.retryable || i === models.length - 1) throw err;
      console.warn(`[openai] ${models[i]} busy → trying ${models[i + 1]}`);
    }
  }
  const choice = json?.choices?.[0];
  const reply = String(choice?.message?.content || '').trim();
  if (!reply) {
    if (choice?.finish_reason === 'content_filter' || choice?.message?.refusal) throw new AiError('این پرسش به دلیل قوانین ایمنی پاسخ داده نشد. لطفاً سؤال دیگری بپرسید.', 422, 'content_filter');
    throw new AiError('دستیار پاسخی تولید نکرد. لطفاً سؤال را کمی متفاوت بپرسید.', 502, choice?.finish_reason || 'empty');
  }
  return reply;
}

/**
 * Edit the customer's room photo with the product placed in it (OpenAI images/edits).
 * @param {string} prompt
 * @param {{mimeType:string, data:Buffer}[]} images first = room photo, optional second = product reference
 * @returns {{mimeType:string, base64:string, note:string}}
 */
export async function generateRoomImage(prompt, images) {
  const fd = new FormData();
  fd.append('model', config.openai.imageModel);
  fd.append('prompt', prompt);
  fd.append('quality', config.openai.imageQuality);
  fd.append('size', 'auto');
  images.forEach((img, i) => {
    const ext = img.mimeType.split('/')[1].replace('jpeg', 'jpg');
    fd.append('image[]', new Blob([img.data], { type: img.mimeType }), `${i ? 'product' : 'room'}.${ext}`);
  });
  const json = await callOpenAI('/images/edits', fd);
  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) throw new AiError('سرویس هوش مصنوعی تصویری برنگرداند. لطفاً دوباره تلاش کنید یا عکس واضح‌تری بفرستید.', 502, 'no image');
  const fmt = json.output_format || 'png';
  return { mimeType: `image/${fmt === 'jpg' ? 'jpeg' : fmt}`, base64: b64, note: '' };
}
