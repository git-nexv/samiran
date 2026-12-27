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
  <div class="chat" id="chat" data-max-bytes="${config.upload.maxBytes}" data-product="${esc(query.product && preselect?.slug === query.product ? preselect.slug : '')}" data-color="${esc(String(query.color || ''))}">
    <div class="chat__log" id="chat-log" role="log" aria-live="polite" aria-label="گفتگو با دستیار">
      <div class="msg msg--bot">
        <span class="msg__avatar" aria-hidden="true">${icon('sparkles')}</span>
        <div class="msg__bubble"><p>سلام! من دستیار سامیران هستم 🌿 درباره انتخاب مبل، تخت، رنگ و چیدمان سؤال بپرسید.</p><p>می‌خواهید محصول را <strong>داخل خانه خودتان</strong> ببینید؟ با دکمه <b>+</b> کنار جای نوشتن، عکس اتاقتان را بفرستید تا برایتان بچینم.</p></div>
      </div>
    </div>
    <div class="chat__suggest" id="chat-suggest">
      <button type="button" class="chip chip--accent" data-attach>${icon('image')}<span>امتحان در خانه من</span></button>
      <button type="button" class="chip" data-suggest="برای نشیمن ۲۰ متری چه مبلی پیشنهاد می‌کنی؟">نشیمن ۲۰ متری</button>
      <button type="button" class="chip" data-suggest="یک تخت دونفره با جای وسایل می‌خواهم. کدام را پیشنهاد می‌دهی؟">تخت با باکس</button>
      <button type="button" class="chip" data-suggest="برای مبل تخت‌خواب‌شو با نشیمن ۱۴۰ چه مدل‌هایی دارید؟">نشیمن ۱۴۰ سانتی‌متری</button>
      <button type="button" class="chip" data-suggest="کدام رنگ مبل با دیوار کرم و کف پارکت قهوه‌ای هماهنگ است؟">هماهنگی رنگ</button>
    </div>
    <form class="chat__form" id="chat-form">
      <button class="chat__send" type="submit" aria-label="ارسال پیام">${icon('send')}</button>
      <div class="chat__field">
        <div class="chat__attach-preview" id="attach-preview" hidden>
          <img id="attach-img" alt="عکس اتاق شما" width="52" height="52">
          <button type="button" class="chat__attach-remove" id="attach-remove" aria-label="حذف عکس">${icon('close')}</button>
        </div>
        <label for="chat-input" class="visually-hidden">پیام شما</label>
        <textarea id="chat-input" rows="1" maxlength="1000" placeholder="سؤالتان را بنویسید…"></textarea>
      </div>
      <button type="button" class="chat__attach" id="chat-attach" aria-label="افزودن عکس اتاق" title="افزودن عکس اتاق">${icon('plus')}</button>
      <input class="visually-hidden" type="file" id="chat-file" accept="image/jpeg,image/png,image/webp" tabindex="-1">
    </form>
    <p class="muted small chat__hint">پاسخ‌ها و تصویرها با هوش مصنوعی ساخته می‌شوند و عکس شما ذخیره نمی‌شود. برای قیمت و موجودی قطعی با فروشگاه تماس بگیرید.</p>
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
