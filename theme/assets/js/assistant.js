/**
 * AI assistant page — one chat for everything:
 *  - text questions → /api/chat
 *  - "+" attaches a room photo; the assistant asks which product to place and shows the
 *    AI image (/api/try-on) right inside the conversation.
 * The OpenAI API key never reaches the browser; everything goes through our server.
 */
import { roomSelection } from './lib/room-selection.js';
import { viewRoom } from './lib/image-viewer.js';
import * as cart from './lib/cart.js';
import { getData, findProduct, escapeHtml, formatPrice, faNum } from './lib/catalog.js';
import { toast, postJson } from './lib/ui.js';

const { products, categories } = getData();
const root = document.getElementById('chat');
if (root) init();

/** Minimal, safe Markdown: escape everything first, then allow **bold**, lists and internal links. */
function renderMarkdown(text) {
  const inline = s => escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((\/[a-z0-9\-/#?=&;]*)\)/gi, '<a href="$2">$1</a>');
  const blocks = String(text).replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map(block => {
    const lines = block.split('\n').filter(l => l.trim());
    if (lines.length && lines.every(l => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
      const tag = /^\s*\d/.test(lines[0]) ? 'ol' : 'ul';
      return `<${tag}>${lines.map(l => `<li>${inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>`).join('')}</${tag}>`;
    }
    return `<p>${lines.map(l => inline(l.replace(/^#+\s*/, ''))).join('<br>')}</p>`;
  }).join('');
}

/**
 * Resize large photos in the browser (max 1600px) before upload: faster upload,
 * fixes phone orientation and strips EXIF metadata such as GPS location.
 */
async function downscale(file) {
  if (!('createImageBitmap' in window)) return file;
  const bmp = await createImageBitmap(file);
  const MAX = 1600;
  const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024) { bmp.close?.(); return file; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

// Keep the native chooser on iOS. Android photo pickers can omit the camera.
function createPhotoPicker(field) {
  const android = navigator.userAgentData?.platform === 'Android' || /Android/i.test(navigator.userAgent);
  if (!android || !window.HTMLDialogElement?.prototype.showModal) return () => field.click();

  const dialog = document.createElement('dialog');
  dialog.className = 'sheet photo-source';
  dialog.setAttribute('aria-labelledby', 'photo-source-title');
  dialog.innerHTML = `<div class="sheet__inner">
    <h2 class="sheet__title" id="photo-source-title">افزودن عکس اتاق</h2>
    <button type="button" class="sheet__close" aria-label="بستن">×</button>
    <button type="button" data-source="camera"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h4l2-3h6l2 3h4v14H3Z"/><circle cx="12" cy="13" r="4"/></svg>دوربین</button>
    <button type="button" data-source="gallery"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 18 5-5 3 3 5-6 5 6"/></svg>گالری</button>
    <button type="button" data-source="files"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h7l3 3h10v12H2Z"/></svg>فایل‌ها</button>
  </div>`;
  document.body.append(dialog);
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button && event.target !== dialog) return;
    dialog.close();
    const source = button?.dataset.source;
    if (!source) return;
    field.removeAttribute('capture');
    field.accept = source === 'files' ? '' : 'image/*';
    if (source === 'camera') field.setAttribute('capture', 'environment');
    field.click();
  });
  return () => dialog.showModal();
}

function init() {
  const log = document.getElementById('chat-log');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const sendBtn = form.querySelector('.chat__send');
  const plane = sendBtn.querySelector('svg');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let flight;
  motion.addEventListener?.('change', () => flight?.cancel());
  const fileInput = document.getElementById('chat-file');
  const attachBtn = document.getElementById('chat-attach');
  const preview = document.getElementById('attach-preview');
  const previewImg = document.getElementById('attach-img');
  const maxBytes = Number(root.dataset.maxBytes) || 8 * 1024 * 1024;
  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
  const avatar = log.querySelector('.msg__avatar')?.innerHTML || '';

  const history = [];        // [{role:'user'|'model', text}]
  let pending = null;        // photo waiting in the composer {file, url}
  let preProduct = findProduct(root.dataset.product || '');
  let preColor = root.dataset.color || '';
  let busy = false;
  let preparing = false;
  let photoRevision = 0;

  /* ---------- helpers ---------- */
  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  // iOS resizes and sometimes pans the visual viewport when the keyboard opens.
  const viewport = window.visualViewport;
  const panel = root.closest('.assistant');
  const syncViewport = () => {
    if (!viewport || viewport.scale !== 1) return;
    const atEnd = log.scrollHeight - log.clientHeight - log.scrollTop < 24;
    panel.style.height = viewport.height + 'px';
    panel.style.top = viewport.offsetTop + 'px';
    if (atEnd) scrollDown();
  };
  syncViewport();
  viewport?.addEventListener('resize', syncViewport);
  viewport?.addEventListener('scroll', syncViewport);

  const addMsg = (role, html, extra = '') => {
    const el = document.createElement('div');
    el.className = `msg msg--${role}${extra}`;
    el.innerHTML = role === 'user'
      ? `<div class="msg__bubble">${html}</div>`
      : `<span class="msg__avatar" aria-hidden="true">${avatar}</span><div class="msg__bubble">${html}</div>`;
    log.append(el);
    scrollDown();
    el.querySelectorAll('.msg__photo, .msg__image img').forEach(img => img.addEventListener('load', () => {
      if (el === log.lastElementChild) scrollDown();
    }, { once: true }));
    return el;
  };
  const botError = text => addMsg('bot', `<p>${escapeHtml(text)}</p>`, ' msg--error');
  const typing = (label = '') => addMsg('bot', `<span class="typing" aria-label="در حال نوشتن"><i></i><i></i><i></i></span>${label ? `<span class="typing__label">${escapeHtml(label)}</span>` : ''}`);
  const setBusy = on => { busy = on; sendBtn.disabled = on || preparing; root.classList.toggle('is-busy', on); };
  const autosize = () => { input.style.height = 'auto'; input.style.height = `${Math.min(input.scrollHeight, 160)}px`; };
  const updateSend = () => { form.classList.toggle('has-content', Boolean(input.value.trim() || pending)); };

  /** Mini product cards for products mentioned by name in the answer. */
  const productCards = text => {
    const mentioned = products.filter(p => text.includes(p.name)).slice(0, 4);
    if (!mentioned.length) return '';
    return `<div class="msg__products">${mentioned.map(p => `<a class="mini-card" href="/products/${escapeHtml(p.slug)}">
      <img src="${escapeHtml(p.image)}" alt="" width="52" height="40" loading="lazy">
      <span><strong>${escapeHtml(p.name)}</strong>${escapeHtml(formatPrice(p.price))}</span></a>`).join('')}</div>`;
  };

  /* ---------- AI availability ---------- */
  fetch('/api/health').then(r => r.json()).then(d => {
    if (!d.ai) botError('دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً امتحان کنید یا با فروشگاه تماس بگیرید.');
  }).catch(() => {});

  /* ---------- photo attach ---------- */
  const openPicker = createPhotoPicker(fileInput);
  attachBtn.addEventListener('click', openPicker);

  async function attach(file) {
    fileInput.value = '';
    if (!file) return;
    if (!ALLOWED.includes(file.type)) return botError('فقط عکس با فرمت JPG، PNG یا WebP پذیرفته می‌شود.');
    if (file.size > maxBytes) return botError(`حجم عکس بیشتر از ${faNum(Math.round(maxBytes / 1048576))} مگابایت است. لطفاً عکس کوچک‌تری انتخاب کنید.`);
    const revision = ++photoRevision;
    preparing = true;
    sendBtn.disabled = true;
    const prepared = await downscale(file).catch(() => null);
    if (revision !== photoRevision) return;
    preparing = false;
    sendBtn.disabled = busy;
    if (!prepared) return botError('این فایل قابل خواندن نیست. لطفاً عکس دیگری انتخاب کنید.');
    if (pending) URL.revokeObjectURL(pending.url);
    pending = { file: prepared, url: URL.createObjectURL(prepared) };
    previewImg.src = pending.url;
    preview.hidden = false;
    form.classList.add('has-photo');
    input.placeholder = 'مثلاً باروک با پشتی مثلثی';
    updateSend();
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  }
  function clearPending() {
    photoRevision++;
    preparing = false;
    sendBtn.disabled = busy;
    if (pending) URL.revokeObjectURL(pending.url);
    pending = null;
    preview.hidden = true;
    previewImg.removeAttribute('src');
    form.classList.remove('has-photo');
    input.placeholder = 'سؤالتان را بنویسید…';
    updateSend();
  }
  fileInput.addEventListener('change', () => attach(fileInput.files[0]));
  document.getElementById('attach-remove').addEventListener('click', () => {
    clearPending();
    const target = matchMedia('(pointer: fine)').matches ? input : attachBtn;
    target.focus({ preventScroll: true });
  });
  ['dragenter', 'dragover'].forEach(t => root.addEventListener(t, e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); root.classList.add('is-dragover'); } }));
  ['dragleave', 'drop'].forEach(t => root.addEventListener(t, e => { e.preventDefault(); root.classList.remove('is-dragover'); }));
  root.addEventListener('drop', e => attach(e.dataTransfer?.files?.[0]));
  input.addEventListener('paste', e => {
    const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
    if (f) { e.preventDefault(); attach(f); }
  });

  /* ---------- product picker inside the chat ---------- */
  function askProduct(room, notes, suggested, extra = null, incomplete = false) {
    const cushions = products.filter(p => p.category === 'cushions');
    const furniture = products.filter(p => p.category !== 'cushions');
    const options = items => items.map(p => `<option value="${escapeHtml(p.slug)}">${escapeHtml(p.name)}</option>`).join('');
    const el = addMsg('bot', `<p>${incomplete ? 'توضیحات کامل نبود. مدل و کوسن دلخواه را از کادر زیر انتخاب کنید.' : 'مدل را از فهرست زیر انتخاب کنید.'}</p>
      <div class="pick" data-pick>
        <select class="pick__models" aria-label="انتخاب مدل">
          <option value="" disabled selected>انتخاب از فهرست مدل‌ها</option>
          ${categories.filter(c => c.slug !== 'cushions' && furniture.some(p => p.category === c.slug)).map(c =>
            `<optgroup label="${escapeHtml(c.name)}">${options(furniture.filter(p => p.category === c.slug))}</optgroup>`).join('')}
        </select>
        <div class="pick__list">${furniture.map(p => `<button type="button" class="pick__item${p.whiteBg ? ' is-whitebg' : ''}${suggested?.slug === p.slug ? ' is-on' : ''}" data-slug="${escapeHtml(p.slug)}" data-category="${escapeHtml(p.category)}">
          <img src="${escapeHtml(p.image)}" alt="" width="120" height="90" loading="lazy"><b>${escapeHtml(p.name)}</b><span>${escapeHtml(formatPrice(p.price))}</span></button>`).join('')}</div>
        <div class="pick__opts" hidden></div>
      </div>`);
    const box = el.querySelector('[data-pick]');
    const opts = box.querySelector('.pick__opts');
    const models = box.querySelector('.pick__models');
    let cushion = suggested?.category === 'cushions' ? suggested : extra;
    const cushionChoices = () => `<div class="pick__extras">
      <b>کوسن روی مبل</b>
      <div class="pick__cushions" role="group" aria-label="کوسن روی مبل">
        ${cushions.map(c => `<button type="button" data-cushion="${escapeHtml(c.slug)}" aria-pressed="${c.slug === cushion?.slug}">
          ${c.image && !c.image.includes('no-photo.svg') ? `<img src="${escapeHtml(c.image)}" alt="" width="44" height="44">` : '<span class="pick__placeholder">بدون عکس</span>'}${escapeHtml(c.name)}</button>`).join('')}
      </div>
      <button type="button" class="pick__none" data-cushion="" aria-pressed="${!cushion}">بدون کوسن</button>
    </div>`;
    const showOpts = p => {
      if (!p || p.category === 'cushions') return;
      models.value = p.slug;
      const sofa = ['sofa-beds', 'sectionals', 'lounge'].includes(p.category);
      if (!sofa) cushion = null;
      box.querySelectorAll('.pick__item').forEach(b => b.classList.toggle('is-on', b.dataset.slug === p.slug));
      const colors = p.colors || [];
      const pick = colors.find(c => c.name === preColor)?.name || colors[0]?.name || '';
      opts.hidden = false;
      opts.innerHTML = `<strong class="pick__selected">${escapeHtml(p.name)}</strong>${colors.length ? `<div class="pick__colors" role="radiogroup" aria-label="رنگ">${colors.map(c => `<button type="button" class="swatch-btn${c.name === pick ? ' is-on' : ''}" style="--c:${escapeHtml(c.hex)}" data-color="${escapeHtml(c.name)}" aria-label="${escapeHtml(c.name)}" title="${escapeHtml(c.name)}"></button>`).join('')}<span class="pick__color-name">${escapeHtml(pick)}</span></div>` : ''}
        ${sofa && cushions.length ? cushionChoices() : ''}
        <button type="button" class="btn btn--primary btn--sm" data-go>بچین در اتاق من</button>`;
      opts.dataset.slug = p.slug;
      opts.dataset.color = pick;
      const overflow = opts.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom;
      if (overflow > 0) log.scrollTop += overflow + 16;
    };
    box.addEventListener('click', e => {
      const extra = e.target.closest('[data-cushion]');
      if (extra) {
        cushion = findProduct(extra.dataset.cushion);
        opts.querySelectorAll('[data-cushion]').forEach(btn => btn.setAttribute('aria-pressed', String(btn === extra)));
        return;
      }
      const item = e.target.closest('.pick__item');
      if (item) return showOpts(findProduct(item.dataset.slug));
      const sw = e.target.closest('[data-color]');
      if (sw && sw.classList.contains('swatch-btn')) {
        opts.dataset.color = sw.dataset.color;
        opts.querySelectorAll('.swatch-btn').forEach(b => b.classList.toggle('is-on', b === sw));
        opts.querySelector('.pick__color-name').textContent = sw.dataset.color;
        return;
      }
      if (e.target.closest('[data-go]') && !busy) tryOn(room, opts.dataset.slug, opts.dataset.color, notes, cushion);
    });
    const selectModel = p => {
      showOpts(p);
      const card = box.querySelector('.pick__item.is-on');
      if (card) {
        const list = card.parentElement;
        list.scrollLeft += card.getBoundingClientRect().left - list.getBoundingClientRect().left
          - (list.clientWidth - card.offsetWidth) / 2;
      }
    };
    models.addEventListener('change', () => selectModel(findProduct(models.value)));
    if (cushion && (!suggested || suggested.category === 'cushions')) el.querySelector('p').textContent = `برای «${cushion.name}» یک مبل انتخاب کنید.`;
    else if (suggested) selectModel(suggested);
  }

  /* ---------- try-on ---------- */
  const STEPS = ['در حال بررسی عکس اتاق شما…', 'در حال پیدا کردن بهترین جا…', 'در حال چیدن محصول در اتاق…', 'در حال هماهنگ کردن نور و سایه…'];
  async function tryOn(room, slug, color, notes = '', cushion = null) {
    if (!room || !slug || busy) return;
    const p = findProduct(slug);
    setBusy(true);
    const t = typing(STEPS[0]);
    let s = 0;
    const timer = setInterval(() => { s = (s + 1) % STEPS.length; const l = t.querySelector('.typing__label'); if (l) l.textContent = STEPS[s]; }, 4000);
    const fd = new FormData();
    fd.append('photo', room.file, room.file.name || 'room.jpg');
    fd.append('product', slug);
    if (cushion) fd.append('cushion', cushion.slug);
    fd.append('color', color || '');
    fd.append('position', 'auto');
    fd.append('notes', notes.slice(0, 300));
    try {
      const res = await fetch('/api/try-on', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.image) throw new Error(data.error || 'ساخت تصویر ناموفق بود. لطفاً دوباره تلاش کنید.');
      t.remove();
      const name = data.product?.name || p?.name || '';
      if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(data.image)) throw new Error('تصویر معتبر نیست.');
      const left = Number.isInteger(data.remaining) && Number.isInteger(data.limit)
        ? `سهمیه باقی‌مانده: ${faNum(data.remaining)} از ${faNum(data.limit)}` : '';
      const el = addMsg('bot', `<p>این هم <strong>${escapeHtml(name)}</strong>${data.color ? ` به رنگ ${escapeHtml(data.color)}` : ''} ${cushion ? 'با ' + escapeHtml(cushion.name) : ''} در اتاق شما:</p>
        <button type="button" class="msg__image" data-act="view" aria-label="باز کردن تصویر، دانلود و اشتراک‌گذاری"><img src="${data.image}" alt="اتاق شما با ${escapeHtml(name)}"></button>
        ${data.note ? `<p class="muted small">${escapeHtml(data.note)}</p>` : ''}
        <div class="msg__actions">
          ${p?.inStock !== false ? `<button type="button" class="btn btn--primary btn--sm" data-act="cart">${cushion ? 'افزودن مبل به سبد' : 'افزودن به سبد'}</button>` : ''}
          <button type="button" class="btn btn--ghost btn--sm" data-act="other">محصول دیگر</button>
        </div>
        <p class="muted small">${escapeHtml(left)}</p>`);
      el.addEventListener('click', e => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (act === 'cart') {
          if (p?.variants?.length > 1) return location.assign('/products/' + encodeURIComponent(slug) + '#sizes');
          cart.add(slug, data.color || color, 1, p?.variants?.[0]?.id); toast(`«${name}» به سبد اضافه شد.`, { link: { href: '/cart', text: 'مشاهده سبد' } }); }
        if (act === 'other' && !busy) askProduct(room, notes);
        if (act === 'view') viewRoom(data.image, slug, name);
      });
      history.push({ role: 'model', text: `(برای مشتری تصویری از ${name}${data.color ? ` به رنگ ${data.color}` : ''} ${cushion ? 'با ' + cushion.name : ''} در اتاقش ساخته شد.)` });
    } catch (err) {
      t.remove();
      botError(err.message || 'خطایی رخ داد.');
    } finally {
      clearInterval(timer);
      setBusy(false);
    }
  }

  /* ---------- send ---------- */
  async function send(text) {
    text = text.trim();
    if (busy || preparing || (!text && !pending)) return;
    flight?.cancel();
    if (motion.matches && plane?.animate) {
      flight = plane.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(9px, -7px) scale(.8)', opacity: 0, offset: .45 },
        { transform: 'translate(-5px, 4px) scale(.85)', opacity: 0, offset: .46 },
        { transform: 'none', opacity: 1 },
      ], { duration: 300, easing: 'ease-out' });
    }
    if (pending) {
      input.blur();
      const room = pending;
      pending = null;
      addMsg('user', `<img class="msg__photo" src="${room.url}" alt="عکس اتاق من">${text ? `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>` : ''}`, ' msg--photo');
      preview.hidden = true; form.classList.remove('has-photo');
      input.placeholder = 'سؤالتان را بنویسید…';
      input.value = ''; autosize(); updateSend();
      const { model, cushion, auto } = roomSelection(text, products, preProduct);
      preProduct = null;
      if (auto) {
        const color = model.colors?.find(c => text.includes(c.name))?.name || preColor;
        return tryOn(room, model.slug, color, text, cushion);
      }
      askProduct(room, text, model, cushion, Boolean(text));
      return;
    }
    setBusy(true);
    addMsg('user', escapeHtml(text).replace(/\n/g, '<br>'));
    history.push({ role: 'user', text });
    input.value = ''; autosize(); updateSend();
    const t = typing();
    const { ok, data } = await postJson('/api/chat', { messages: history.slice(-20) });
    t.remove();
    if (ok && data.reply) {
      history.push({ role: 'model', text: data.reply });
      addMsg('bot', renderMarkdown(data.reply) + productCards(data.reply));
    } else {
      history.pop();
      botError(data.error || 'پاسخی دریافت نشد. لطفاً دوباره تلاش کنید.');
      input.value = text; autosize(); updateSend();
    }
    setBusy(false);
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  }

  form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', e => {
    // Enter sends, Shift+Enter adds a new line (ignore while composing with an IME).
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });
  input.addEventListener('input', () => { autosize(); updateSend(); });
  document.getElementById('chat-suggest')?.addEventListener('click', e => {
    if (e.target.closest('[data-attach]')) return openPicker();
    const chip = e.target.closest('[data-suggest]');
    if (chip) send(chip.dataset.suggest);
  });

  // Coming from a product page ("امتحان در خانه من"): invite the photo for that product.
  if (preProduct) {
    addMsg('bot', `<p>برای دیدن <strong>${escapeHtml(preProduct.name)}</strong> در خانه‌تان، با دکمه <b>+</b> عکس اتاق را بفرستید.</p>`);
  }
}
