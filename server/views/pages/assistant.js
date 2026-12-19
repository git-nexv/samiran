import { esc, formatPrice } from '../../lib/utils.js';
import { breadcrumbSchema } from '../../lib/seo.js';
import { getCatalog } from '../../lib/data.js';
import { config } from '../../config.js';
import { layout } from '../layout.js';
import { pageHead } from '../partials.js';
import { icon } from '../icons.js';

export const POSITIONS = [
  { value: 'center', label: 'وسط تصویر' },
  { value: 'right', label: 'سمت راست' },
  { value: 'left', label: 'سمت چپ' },
  { value: 'wall', label: 'چسبیده به دیوار روبه‌رو' },
  { value: 'corner', label: 'گوشه اتاق' },
  { value: 'auto', label: 'بهترین جا را خودت انتخاب کن' },
];

export function assistantPage(query = {}) {
  const { categories, products } = getCatalog();
  const preselect = products.find(p => p.slug === query.product) || products.find(p => p.featured) || products[0];
  const maxMb = Math.round(config.upload.maxBytes / 1024 / 1024);
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'دستیار هوشمند', path: '/assistant' }];

  const content = `
${pageHead({ eyebrow: 'دستیار هوشمند سامیران', title: '<strong>مشاور</strong> همیشه در دسترس', lead: 'محصول را در عکس خانه خودتان ببینید، یا درباره انتخاب مبل و چیدمان سؤال بپرسید.', crumbs })}

<section class="container assistant" aria-label="دستیار هوشمند">
  <div class="tabs" role="tablist" aria-label="بخش‌های دستیار">
    <button class="tabs__tab" role="tab" id="tab-try-on" aria-controls="try-on" aria-selected="true" tabindex="0" type="button">${icon('image')}<span>امتحان در خانه من</span></button>
    <button class="tabs__tab" role="tab" id="tab-chat" aria-controls="chat" aria-selected="false" tabindex="-1" type="button">${icon('chat')}<span>گفتگو با مشاور</span></button>
  </div>

  <!-- ───────── Try it in my home ───────── -->
  <div class="tabs__panel" role="tabpanel" id="try-on" aria-labelledby="tab-try-on" tabindex="0">
    <form class="studio" id="tryon-form" novalidate data-max-bytes="${config.upload.maxBytes}" data-color="${esc(String(query.color || ""))}">
      <div class="studio__col">
        <h2 class="studio__step"><span>۱</span>عکس اتاقتان را بارگذاری کنید</h2>
        <label class="dropzone" id="dropzone" for="tryon-file">
          <input class="visually-hidden" type="file" id="tryon-file" name="photo" accept="image/jpeg,image/png,image/webp" aria-describedby="upload-hint privacy-note">
          <span class="dropzone__empty">
            <span class="dropzone__icon">${icon('upload')}</span>
            <strong>عکس را اینجا رها کنید یا کلیک کنید</strong>
            <span id="upload-hint">JPG، PNG یا WebP — حداکثر ${esc(maxMb.toLocaleString('fa-IR'))} مگابایت</span>
          </span>
          <img class="dropzone__preview" id="tryon-preview" alt="پیش‌نمایش عکس اتاق شما" hidden>
        </label>
        <div class="dropzone__bar" id="dropzone-bar" hidden>
          <span id="file-name" class="dropzone__name"></span>
          <button type="button" class="btn btn--ghost btn--sm" id="file-clear">${icon('trash')}<span>حذف عکس</span></button>
        </div>
        <p class="privacy" id="privacy-note">${icon('shield')}<span><strong>حریم خصوصی:</strong> عکس شما فقط برای ساخت همین تصویر به سرویس هوش مصنوعی Gemini ارسال می‌شود و روی سرور ما ذخیره نمی‌شود. لطفاً از عکس‌هایی که چهره افراد یا اطلاعات شخصی در آن‌هاست استفاده نکنید.</span></p>
      </div>

      <div class="studio__col">
        <h2 class="studio__step"><span>۲</span>محصول و جزئیات را انتخاب کنید</h2>
        <div class="field">
          <label for="tryon-cat">دسته‌بندی</label>
          <select id="tryon-cat">
            <option value="">همه</option>
            ${categories.map(c => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <fieldset class="picker" aria-describedby="picker-hint">
          <legend>محصول</legend>
          <p id="picker-hint" class="visually-hidden">یکی از محصولات را انتخاب کنید.</p>
          <div class="picker__list" id="product-picker">
            ${products.map(p => `<label class="picker__item" data-category="${esc(p.category)}">
              <input type="radio" name="product" value="${esc(p.slug)}"${p.slug === preselect?.slug ? ' checked' : ''}>
              <img src="${esc(p.images[0])}" alt="" width="120" height="90" loading="lazy" decoding="async">
              <span class="picker__name">${esc(p.name)}</span>
              <span class="picker__price">${esc(formatPrice(p.price))}</span>
            </label>`).join('')}
          </div>
        </fieldset>
        <fieldset class="swatches" id="tryon-colors">
          <legend>رنگ: <span data-color-label></span></legend>
          <div class="swatches__list"></div>
        </fieldset>
        <div class="field">
          <label for="tryon-position">موقعیت قرارگیری</label>
          <select id="tryon-position" name="position">
            ${POSITIONS.map(p => `<option value="${p.value}"${p.value === 'auto' ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="tryon-notes">توضیح اضافه (اختیاری)</label>
          <textarea id="tryon-notes" name="notes" rows="2" maxlength="300" placeholder="مثلاً: مبل را کمی دورتر از پنجره بگذار"></textarea>
        </div>
        <button class="btn btn--primary btn--lg btn--block" type="submit" id="tryon-submit">${icon('sparkles')}<span>بچین در اتاق من</span></button>
        <p class="form-msg" id="tryon-msg" role="alert" aria-live="assertive"></p>
        <p class="tryon-quota" id="tryon-quota" aria-live="polite">هر نفر روزانه تا ${config.tryOnDailyLimit.toLocaleString('fa-IR')} تصویر می‌تواند بسازد.</p>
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
          <a class="btn btn--ghost" id="result-download" download="samiran-room.png">${icon('download')}<span>دانلود تصویر</span></a>
          <button class="btn btn--ghost" type="button" id="result-retry">${icon('refresh')}<span>دوباره بساز</span></button>
          <button class="btn btn--ghost" type="button" id="result-change">${icon('sofa')}<span>تغییر محصول، رنگ یا موقعیت</span></button>
          <button class="btn btn--primary" type="button" id="result-cart">${icon('cart')}<span>افزودن به سبد</span></button>
        </div>
        <p class="muted small">تصویر ساخته‌شده توسط هوش مصنوعی است و ممکن است با ابعاد و رنگ واقعی کمی تفاوت داشته باشد.</p>
      </div>
    </section>
  </div>

  <!-- ───────── Chat ───────── -->
  <div class="tabs__panel" role="tabpanel" id="chat" aria-labelledby="tab-chat" tabindex="0" hidden>
    <div class="chat">
      <div class="chat__log" id="chat-log" role="log" aria-live="polite" aria-label="گفتگو با دستیار">
        <div class="msg msg--bot">
          <span class="msg__avatar" aria-hidden="true">${icon('sparkles')}</span>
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
        <button class="btn btn--primary chat__send" type="submit" aria-label="ارسال پیام">${icon('send')}</button>
      </form>
      <p class="muted small chat__hint">پاسخ‌ها توسط هوش مصنوعی تولید می‌شوند؛ برای اطلاعات قطعی قیمت و موجودی با فروشگاه تماس بگیرید.</p>
    </div>
  </div>
</section>`;

  return layout({
    title: 'دستیار هوشمند — مبل را در خانه خودتان ببینید',
    description: 'دستیار هوشمند سامیران: عکس اتاقتان را بفرستید تا مبل و تخت‌خواب انتخابی را در همان فضا ببینید، و درباره انتخاب مبلمان و چیدمان مشاوره رایگان بگیرید.',
    path: '/assistant',
    nav: 'assistant',
    content,
    scripts: ['/js/assistant.js'],
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}
