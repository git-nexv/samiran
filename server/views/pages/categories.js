import { esc } from '../../lib/utils.js';
import { breadcrumbSchema, itemListSchema } from '../../lib/seo.js';
import { getCatalog, getProductsByCategory } from '../../lib/data.js';
import { layout } from '../layout.js';
import { productCard, pageHead, categoryCard } from '../partials.js';
import { icon } from '../icons.js';

export function categoriesPage() {
  const { categories, products } = getCatalog();
  const crumbs = [{ name: 'خانه', path: '/' }, { name: 'دسته‌بندی‌ها', path: '/categories' }];
  const content = `
${pageHead({ eyebrow: 'دسته‌بندی‌ها', title: '<strong>هر فضا</strong>، یک انتخاب', lead: 'از نشیمن تا اتاق خواب؛ دسته مورد نظرتان را انتخاب کنید.', crumbs })}
<section class="container section section--tight" aria-label="فهرست دسته‌بندی‌ها">
  <div class="cat-grid">
    ${categories.map(c => `<div class="cat-grid__item">
      ${categoryCard(c, products.filter(p => p.category === c.slug).length)}
      <p class="cat-grid__desc">${esc(c.description || '')}</p>
    </div>`).join('')}
  </div>
</section>`;
  return layout({
    title: 'دسته‌بندی محصولات — مبل تخت‌خواب‌شو، مبل ال، مبل راحتی، تخت مهمان، کوسن و پشتی',
    description: 'دسته‌بندی‌های گالری سامیران: مبل تخت‌خواب‌شو، مبل ال، مبل راحتی، تخت مهمان، کوسن و پشتی. محصول مناسب هر فضای خانه را پیدا کنید.',
    path: '/categories',
    nav: 'categories',
    content,
    jsonLd: [breadcrumbSchema(crumbs)],
  });
}

export function categoryPage(category) {
  const { categories } = getCatalog();
  const items = getProductsByCategory(category.slug);
  const crumbs = [
    { name: 'خانه', path: '/' },
    { name: 'دسته‌بندی‌ها', path: '/categories' },
    { name: category.name, path: `/categories/${category.slug}` },
  ];
  const content = `
${pageHead({ eyebrow: 'دسته‌بندی', title: esc(category.name), lead: category.description, crumbs })}
<section class="container section section--tight" aria-label="محصولات ${esc(category.name)}">
  <nav class="chips" aria-label="دسته‌های دیگر">
    ${categories.map(c => `<a class="chip" href="/categories/${esc(c.slug)}"${c.slug === category.slug ? ' aria-current="page"' : ''}>${esc(c.name)}</a>`).join('')}
  </nav>
  ${items.length ? `<div class="product-grid">
    ${items.map((p, i) => productCard(p, category, { eager: i < 2, index: i, headingLevel: 2 })).join('')}
  </div>` : `<div class="empty">
    <span class="empty__icon">${icon('grid')}</span>
    <h2>به‌زودی محصولات این دسته اضافه می‌شوند</h2>
    <p>تا آن زمان، سایر محصولات را ببینید.</p>
    <a class="btn btn--primary" href="/products">همه محصولات</a>
  </div>`}
</section>`;
  return layout({
    title: `خرید ${category.name}`,
    description: `${category.description || ''} مشاهده و خرید آنلاین ${category.name} از گالری سامیران با ضمانت کیفیت و ارسال به سراسر ایران.`.trim(),
    path: `/categories/${category.slug}`,
    nav: 'categories',
    ogImage: category.image?.endsWith('.svg') ? undefined : category.image,
    content,
    jsonLd: [breadcrumbSchema(crumbs), itemListSchema(items, category.name)],
  });
}
