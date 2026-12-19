/**
 * AI assistant page:
 *  1) "Try it in my home": upload a room photo → /api/try-on → AI image with the chosen product
 *  2) Chat with the store advisor → /api/chat
 * The Gemini API key never reaches the browser; everything goes through our server.
 */
import * as cart from './lib/cart.js';
import { getData, findProduct, escapeHtml, formatPrice, faNum } from './lib/catalog.js';
import { toast, postJson } from './lib/ui.js';

const { products } = getData();

/* ================= Tabs ================= */
const tabs = [...document.querySelectorAll('[role=tab]')];
function selectTab(tab, { focus = false, updateHash = true } = {}) {
  tabs.forEach(t => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) tab.focus();
  if (updateHash) history.replaceState(null, '', `${location.pathname}${location.search}#${tab.getAttribute('aria-controls')}`);
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    // RTL: ArrowLeft moves to the next tab.
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key];
    if (step) { e.preventDefault(); selectTab(tabs[(i + step + tabs.length) % tabs.length], { focus: true }); }
    if (e.key === 'Home') { e.preventDefault(); selectTab(tabs[0], { focus: true }); }
    if (e.key === 'End') { e.preventDefault(); selectTab(tabs[tabs.length - 1], { focus: true }); }
  });
});
const fromHash = () => {
  const t = tabs.find(x => `#${x.getAttribute('aria-controls')}` === location.hash);
  if (t) selectTab(t, { updateHash: false });
};
fromHash();
window.addEventListener('hashchange', fromHash);
// Links like <a href="/assistant#chat"> on this same page.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href$="#chat"], a[href$="#try-on"]');
  if (a && new URL(a.href).pathname === location.pathname) setTimeout(fromHash);
});

/* ================= AI availability ================= */
let aiReady = true;
fetch('/api/health').then(r => r.json()).then(d => {
  aiReady = Boolean(d.ai);
  if (!aiReady) {
    const note = 'دستیار هوشمند هنوز راه‌اندازی نشده است (کلید API تنظیم نشده). لطفاً بعداً امتحان کنید یا با فروشگاه تماس بگیرید.';
    document.getElementById('tryon-msg').textContent = note;
    document.getElementById('tryon-msg').classList.add('is-error');
  }
}).catch(() => {});

/* ================= Try-on ================= */
const form = document.getElementById('tryon-form');
if (form) initTryOn();

function initTryOn() {
  const maxBytes = Number(form.dataset.maxBytes) || 8 * 1024 * 1024;
  const maxMb = Math.round(maxBytes / 1024 / 1024);
  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

  const fileInput = document.getElementById('tryon-file');
  const dropzone = document.getElementById('dropzone');
  const preview = document.getElementById('tryon-preview');
  const bar = document.getElementById('dropzone-bar');
  const fileName = document.getElementById('file-name');
  const msg = document.getElementById('tryon-msg');
  const catSelect = document.getElementById('tryon-cat');
  const picker = document.getElementById('product-picker');
  const colorsBox = document.getElementById('tryon-colors');
  const colorsList = colorsBox.querySelector('.swatches__list');
  const colorLabel = colorsBox.querySelector('[data-color-label]');
  const submitBtn = document.getElementById('tryon-submit');

  const result = document.getElementById('tryon-result');
  const loading = document.getElementById('tryon-loading');
  const loadingText = document.getElementById('tryon-loading-text');
  const output = document.getElementById('tryon-output');
  const before = document.getElementById('result-before');
  const after = document.getElementById('result-after');
  const caption = document.getElementById('result-caption');
  const quota = document.getElementById('tryon-quota');
  const note = document.getElementById('result-note');
  const download = document.getElementById('result-download');

  let photo = null;          // File/Blob actually sent to the server
  let photoUrl = null;       // object URL for previews
  let lastResult = null;     // {slug, color}
  let busy = false;

  const setMsg = (text, type = 'error') => {
    msg.textContent = text;
    msg.className = `form-msg${text ? ` is-${type}` : ''}`;
  };

  /* ---- upload ---- */
  async function setFile(file) {
    setMsg('');
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setMsg('فقط عکس با فرمت JPG، PNG یا WebP پذیرفته می‌شود.');
      fileInput.value = '';
      return;
    }
    if (file.size > maxBytes) {
      setMsg(`حجم عکس بیشتر از ${maxMb.toLocaleString('fa-IR')} مگابایت است. لطفاً عکس کوچک‌تری انتخاب کنید.`);
      fileInput.value = '';
      return;
    }
    const prepared = await downscale(file).catch(() => null);
    if (prepared === null) {
      setMsg('این فایل قابل خواندن نیست. لطفاً عکس دیگری انتخاب کنید.');
      fileInput.value = '';
      return;
    }
    photo = prepared;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = URL.createObjectURL(photo);
    preview.src = photoUrl;
    preview.hidden = false;
    dropzone.classList.add('has-file');
    fileName.textContent = file.name;
    bar.hidden = false;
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

  function clearFile() {
    photo = null;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = null;
    fileInput.value = '';
    preview.removeAttribute('src');
    preview.hidden = true;
    dropzone.classList.remove('has-file');
    bar.hidden = true;
  }

  fileInput.addEventListener('change', () => setFile(fileInput.files[0]));
  document.getElementById('file-clear').addEventListener('click', () => { clearFile(); fileInput.focus(); });
  ['dragenter', 'dragover'].forEach(t => dropzone.addEventListener(t, e => { e.preventDefault(); dropzone.classList.add('is-dragover'); }));
  ['dragleave', 'drop'].forEach(t => dropzone.addEventListener(t, e => { e.preventDefault(); dropzone.classList.remove('is-dragover'); }));
  dropzone.addEventListener('drop', e => setFile(e.dataTransfer?.files?.[0]));

  /* ---- product & colours ---- */
  const selectedSlug = () => picker.querySelector('input[name=product]:checked')?.value || '';
  const selectedColor = () => colorsList.querySelector('input:checked')?.value || '';

  function renderColors(preferred) {
    const p = findProduct(selectedSlug());
    const colors = p?.colors || [];
    colorsBox.hidden = !colors.length;
    const pick = colors.find(c => c.name === preferred)?.name || colors[0]?.name || '';
    colorsList.innerHTML = colors.map(c => `<label class="swatch" style="--c:${escapeHtml(c.hex)}">
      <input type="radio" name="color" value="${escapeHtml(c.name)}"${c.name === pick ? ' checked' : ''}>
      <span class="swatch__dot" aria-hidden="true"></span><span class="visually-hidden">${escapeHtml(c.name)}</span></label>`).join('');
    colorLabel.textContent = pick;
  }

  picker.addEventListener('change', e => { if (e.target.name === 'product') renderColors(); });
  colorsList.addEventListener('change', () => { colorLabel.textContent = selectedColor(); });
  catSelect.addEventListener('change', () => {
    const c = catSelect.value;
    picker.querySelectorAll('.picker__item').forEach(item => { item.hidden = Boolean(c) && item.dataset.category !== c; });
    // If the selected product is now hidden, select the first visible one.
    const checked = picker.querySelector('input:checked');
    if (!checked || checked.closest('.picker__item').hidden) {
      const first = picker.querySelector('.picker__item:not([hidden]) input');
      if (first) { first.checked = true; renderColors(); }
    }
  });

  // Pre-select from ?product=…&color=… (links from product pages)
  const checkedItem = picker.querySelector('input:checked');
  if (checkedItem) {
    renderColors(form.dataset.color);
    if (new URLSearchParams(location.search).has('product')) {
      requestAnimationFrame(() => checkedItem.closest('.picker__item').scrollIntoView({ block: 'nearest', inline: 'nearest' }));
    }
  }

  /* ---- generate ---- */
  const LOADING_STEPS = ['در حال بررسی عکس اتاق شما…', 'در حال پیدا کردن بهترین جا…', 'در حال چیدن محصول در اتاق…', 'در حال هماهنگ کردن نور و سایه…'];

  async function generate() {
    if (busy) return;
    setMsg('');
    if (!photo) {
      setMsg('لطفاً ابتدا عکس اتاق خود را انتخاب کنید.');
      fileInput.focus();
      return;
    }
    const slug = selectedSlug();
    if (!slug) {
      setMsg('لطفاً یک محصول انتخاب کنید.');
      return;
    }
    const fd = new FormData();
    fd.append('photo', photo, photo.name || 'room.jpg');
    fd.append('product', slug);
    fd.append('color', selectedColor());
    fd.append('position', form.elements.position.value);
    fd.append('notes', form.elements.notes.value);

    busy = true;
    submitBtn.disabled = true;
    submitBtn.setAttribute('aria-busy', 'true');
    result.hidden = false;
    loading.hidden = false;
    output.hidden = true;
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    let step = 0;
    loadingText.textContent = LOADING_STEPS[0];
    const timer = setInterval(() => { step = (step + 1) % LOADING_STEPS.length; loadingText.textContent = LOADING_STEPS[step]; }, 4000);

    try {
      const res = await fetch('/api/try-on', { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.image) throw new Error(data.error || 'ساخت تصویر ناموفق بود. لطفاً دوباره تلاش کنید.');
      before.src = photoUrl;
      after.src = data.image;
      const p = findProduct(data.product.slug);
      caption.textContent = `بعد — ${data.product.name}${data.color ? ` (${data.color})` : ''}`;
      after.alt = `اتاق شما با ${data.product.name}${data.color ? ` به رنگ ${data.color}` : ''}`;
      note.textContent = data.note || '';
      if (Number.isInteger(data.remaining)) {
        quota.textContent = data.remaining > 0
          ? `امروز ${faNum(data.remaining)} تصویر دیگر می‌توانید بسازید.`
          : 'سهمیه امروز شما برای ساخت تصویر تمام شد؛ فردا دوباره امتحان کنید.';
      }
      const ext = (data.image.match(/^data:image\/(\w+)/)?.[1] || 'png').replace('jpeg', 'jpg');
      download.href = data.image;
      download.download = `samiran-${data.product.slug}.${ext}`;
      lastResult = { slug: data.product.slug, color: data.color, inStock: p?.inStock !== false };
      document.getElementById('result-cart').disabled = !lastResult.inStock;
      loading.hidden = true;
      output.hidden = false;
      document.getElementById('result-title').focus?.();
    } catch (err) {
      result.hidden = !lastResult; // keep a previous result visible if there was one
      loading.hidden = true;
      if (lastResult) output.hidden = false;
      setMsg(err.message || 'خطایی رخ داد.');
      msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      clearInterval(timer);
      busy = false;
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-busy');
    }
  }

  form.addEventListener('submit', e => { e.preventDefault(); generate(); });
  document.getElementById('result-retry').addEventListener('click', generate);
  document.getElementById('result-change').addEventListener('click', () => {
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    picker.querySelector('input:checked')?.focus({ preventScroll: true });
  });
  document.getElementById('result-cart').addEventListener('click', () => {
    if (!lastResult) return;
    const p = findProduct(lastResult.slug);
    if (!p?.inStock) { toast('این محصول فعلاً ناموجود است.', { type: 'error' }); return; }
    cart.add(lastResult.slug, lastResult.color);
    toast(`«${p.name}» به سبد اضافه شد.`, { link: { href: '/cart', text: 'مشاهده سبد' } });
  });
}

/* ================= Chat ================= */
const chatForm = document.getElementById('chat-form');
if (chatForm) initChat();

/** Minimal, safe Markdown: escape everything first, then allow **bold**, lists and internal links. */
function renderMarkdown(text) {
  const inline = s => escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((\/[a-z0-9\-/#?=&;]*)\)/gi, '<a href="$2">$1</a>');
  const blocks = String(text).replace(/\r/g, '').split(/\n{2,}/);
  return blocks.map(block => {
    const lines = block.split('\n').filter(l => l.trim());
    if (lines.length && lines.every(l => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
      const ordered = /^\s*\d/.test(lines[0]);
      const tag = ordered ? 'ol' : 'ul';
      return `<${tag}>${lines.map(l => `<li>${inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''))}</li>`).join('')}</${tag}>`;
    }
    return `<p>${lines.map(l => inline(l.replace(/^#+\s*/, ''))).join('<br>')}</p>`;
  }).join('');
}

function initChat() {
  const log = document.getElementById('chat-log');
  const input = document.getElementById('chat-input');
  const sendBtn = chatForm.querySelector('.chat__send');
  const history = []; // [{role:'user'|'model', text}]
  let busy = false;
  const avatar = log.querySelector('.msg__avatar')?.innerHTML || '';

  const addMsg = (role, html, extra = '') => {
    const el = document.createElement('div');
    el.className = `msg msg--${role}${extra}`;
    el.innerHTML = role === 'user'
      ? `<div class="msg__bubble">${html}</div>`
      : `<span class="msg__avatar" aria-hidden="true">${avatar}</span><div class="msg__bubble">${html}</div>`;
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  };

  /** Mini product cards for products mentioned by name in the answer. */
  const productCards = text => {
    const mentioned = products.filter(p => text.includes(p.name)).slice(0, 4);
    if (!mentioned.length) return '';
    return `<div class="msg__products">${mentioned.map(p => `<a class="mini-card" href="/products/${escapeHtml(p.slug)}">
      <img src="${escapeHtml(p.image)}" alt="" width="52" height="40" loading="lazy">
      <span><strong>${escapeHtml(p.name)}</strong>${escapeHtml(formatPrice(p.price))}</span></a>`).join('')}</div>`;
  };

  const autosize = () => {
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 160)}px`;
  };

  async function send(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    addMsg('user', escapeHtml(text).replace(/\n/g, '<br>'));
    history.push({ role: 'user', text });
    input.value = '';
    autosize();
    const typing = addMsg('bot', '<span class="typing" aria-label="در حال نوشتن"><i></i><i></i><i></i></span>');

    const { ok, data } = await postJson('/api/chat', { messages: history.slice(-20) });
    typing.remove();
    if (ok && data.reply) {
      history.push({ role: 'model', text: data.reply });
      addMsg('bot', renderMarkdown(data.reply) + productCards(data.reply));
    } else {
      history.pop(); // let the user resend the same question
      addMsg('bot', `<p>${escapeHtml(data.error || 'پاسخی دریافت نشد. لطفاً دوباره تلاش کنید.')}</p>`, ' msg--error');
      input.value = text;
      autosize();
    }
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }

  chatForm.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
  input.addEventListener('keydown', e => {
    // Enter sends, Shift+Enter adds a new line (ignore while composing with an IME).
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); }
  });
  input.addEventListener('input', autosize);
  document.getElementById('chat-suggest')?.addEventListener('click', e => {
    const chip = e.target.closest('[data-suggest]');
    if (chip) send(chip.dataset.suggest);
  });
}
