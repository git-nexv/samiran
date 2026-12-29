// Keep the room photo local. Only the native share sheet may send the file.
export function viewRoom(src, slug, name) {
  const type = src.slice(5, src.indexOf(';'));
  const bytes = Uint8Array.from(atob(src.split(',')[1]), ch => ch.charCodeAt(0));
  const file = new File([bytes], 'samiran-' + slug + '.' + type.split('/')[1].replace('jpeg', 'jpg'), { type });
  const url = URL.createObjectURL(file);
  const dialog = document.createElement('dialog');
  dialog.className = 'room-viewer';
  dialog.setAttribute('aria-label', 'پیش‌نمایش چیدمان');
  dialog.innerHTML = `<form method="dialog"><button class="btn btn--ghost btn--sm" autofocus>بستن</button></form>
    <img alt=""><div class="msg__actions"><a class="btn btn--primary" download>دانلود</a>
    <button class="btn btn--ghost" type="button">اشتراک‌گذاری</button></div><small role="status"></small>`;
  const img = dialog.querySelector('img');
  img.src = url;
  img.alt = name;
  const link = dialog.querySelector('a');
  link.href = url;
  link.download = file.name;
  const share = dialog.querySelector('[type=button]');
  const status = dialog.querySelector('small');
  share.onclick = async () => {
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
      } else if (navigator.clipboard?.write && window.ClipboardItem && type === 'image/png') {
        await navigator.clipboard.write([new ClipboardItem({ [type]: file })]);
        status.textContent = 'عکس کپی شد. در پیام‌رسان جای‌گذاری کنید.';
      } else status.textContent = 'اشتراک مستقیم پشتیبانی نمی‌شود. عکس را دانلود کنید و بفرستید.';
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'اشتراک ممکن نشد. عکس را دانلود کنید و بفرستید.';
    }
  };
  dialog.addEventListener('close', () => {
    URL.revokeObjectURL(url);
    dialog.remove();
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
