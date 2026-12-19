/* Runs before first paint (tiny, blocking on purpose): lets CSS know JavaScript is available,
   and applies the saved colour theme and language so the page never flashes the wrong one. */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  try {
    var t = localStorage.getItem('smr-theme');
    if (t && /^(cream|olive|rose|night)$/.test(t)) d.setAttribute('data-theme', t);
    if (localStorage.getItem('smr-lang') === 'en') {
      d.lang = 'en'; d.dir = 'ltr'; d.classList.add('lang-en', 'i18n-pending');
      setTimeout(function () { d.classList.remove('i18n-pending'); }, 1500);
    }
  } catch (e) { /* storage blocked: defaults */ }
})();
