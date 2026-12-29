// Only spend a generation when the caption identifies one unambiguous combination.
function normalize(text) {
  return text.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[آأإ]/g, 'ا')
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function roomSelection(text, products, preset) {
  const caption = ' ' + normalize(text) + ' ';
  const has = value => Boolean(value) && caption.includes(' ' + normalize(value) + ' ');
  const aliases = {
    'foam-back': ['مثلثی', 'پشت فومی', 'پشتی فومی'],
    'diana-cushion': ['دیانایی', 'کوسن دیانا', 'کوسن دیانائی'],
    'split-cushion': ['دوتکه', 'دو تکه'],
    'square-cushion': ['40 40', '40x40', 'کوسن مربعی'],
    'baroque-l': ['باروک ال'],
  };
  const matches = products.filter(p => {
    const name = p.name.replace(/^مبل (تخت‌خواب‌شو )?/, '');
    return [name, p.slug, ...(aliases[p.slug] || [])].some(has);
  });
  const extras = matches.filter(p => p.category === 'cushions');
  const matched = new Set(matches.map(p => p.slug));
  const models = matches.filter(p => p.category !== 'cushions'
    && !(p.slug === 'baroque' && matched.has('baroque-l'))
    && !(p.slug === 'katrin' && matched.has('katrin-wheels'))
    && !(p.slug === 'diana' && has('کوسن دیانا') && !has('مبل دیانا')));
  const cushion = extras.length === 1 ? extras[0] : null;
  const model = models.length === 1 ? models[0] : null;
  const none = has('بدون کوسن') || has('بدون پشتی');
  const auto = Boolean(model && ['sofa-beds', 'sectionals', 'lounge'].includes(model.category)
    && ((cushion && !none) || (!extras.length && none))
    && !['یا', 'نه', 'نذار', 'نمیخوام', 'نمی خواهم', 'نمی خوام', 'نساز'].some(has)
    && !/[؟?]/.test(text));
  return { model: model || preset, cushion, auto };
}
