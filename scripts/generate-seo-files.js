const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const BASE_URL = 'https://giftartstudio.com';
const TODAY = new Date().toISOString().split('T')[0];

const CORE_URLS = [
  { loc: '/', changefreq: 'daily', priority: '1.0' },
  { loc: '/collections', changefreq: 'daily', priority: '0.95' },
  { loc: '/about', changefreq: 'monthly', priority: '0.9' },
  { loc: '/contact', changefreq: 'monthly', priority: '0.9' },
  { loc: '/corporate-gifts', changefreq: 'weekly', priority: '0.9' },
  { loc: '/blog', changefreq: 'daily', priority: '0.9' },
  { loc: '/shop/new/best-sellers', changefreq: 'daily', priority: '0.9' },
  { loc: '/shop/new/festive', changefreq: 'daily', priority: '0.9' },
  { loc: '/shop/new/new-collection', changefreq: 'daily', priority: '0.85' },
  { loc: '/art-gallery', changefreq: 'weekly', priority: '0.85' },
  { loc: '/track-order', changefreq: 'monthly', priority: '0.8' },
  { loc: '/faqs', changefreq: 'monthly', priority: '0.75' },
  { loc: '/art-gallery/register', changefreq: 'monthly', priority: '0.7' },
  { loc: '/shipping-policy', changefreq: 'yearly', priority: '0.5' },
  { loc: '/returns-refunds', changefreq: 'yearly', priority: '0.5' },
  { loc: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
  { loc: '/terms-conditions', changefreq: 'yearly', priority: '0.4' },
];

const CATEGORY_SLUGS = [
  'personalized-gifts',
  'kids',
  'adults',
  'corporate-gifts',
  'return-gifts',
  'lifestyle',
  'souvenirs',
  'accessories',
  'occasions',
  'decor',
  'new',
  'festive',
  'best-sellers',
];

const SHOP_PAIRS = [
  ['personalized-gifts', 'mugs'],
  ['personalized-gifts', 'bottles'],
  ['personalized-gifts', 'passport-covers'],
  ['personalized-gifts', 'laptop-bags'],
  ['personalized-gifts', 'laptop-sleeves'],
  ['personalized-gifts', 'wall-clocks'],
  ['personalized-gifts', 'diy'],
  ['personalized-gifts', 'travelling'],
  ['kids', 'bags'],
  ['kids', 'water-bottles'],
  ['kids', 'lunch-boxes'],
  ['kids', 'umbrellas'],
  ['kids', 'combos'],
  ['kids', 'stationery'],
  ['kids', 'kids-gifts'],
  ['adults', 'mens'],
  ['adults', 'womens'],
  ['adults', 'unisex'],
  ['adults', 'tumblers'],
  ['accessories', 'travel-combo'],
  ['accessories', 'gift-boxes'],
  ['accessories', 'desk'],
  ['corporate-gifts', 'executive-sets'],
  ['corporate-gifts', 'diaries-pens'],
  ['corporate-gifts', 'drinkware'],
];

const STARTER_BLOG_SLUGS = [
  'why-gift-art-studio-best-personalized-gift-store-india',
  'best-personalized-christmas-gifts-secret-santa-ideas-2026',
  'corporate-gifting-guide-welcome-kits-client-hampers-india',
  'cute-personalized-kids-school-bags-bottles-birthday-return-gifts',
  'personalized-gifts-near-me-pan-india-delivery-gift-studio',
];

function generateSeoFiles() {
  const robotsTxt = [
    '# GiftArtStudio (gift.studio) - Search Engine Crawler Directives',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /shipping',
    'Disallow: /shipping/',
    'Disallow: /checkout',
    'Disallow: /account',
    'Disallow: /cart',
    'Disallow: /login',
    'Disallow: /signup',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: Googlebot-Image',
    'Allow: /',
    '',
    `Sitemap: ${BASE_URL}/sitemap.xml`,
    `Host: ${BASE_URL}`,
    '',
  ].join('\n');

  const urlEntries = [
    ...CORE_URLS,
    ...CATEGORY_SLUGS.map((slug) => ({
      loc: `/category/${slug}`,
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...SHOP_PAIRS.map(([cat, sub]) => ({
      loc: `/shop/${cat}/${sub}`,
      changefreq: 'weekly',
      priority: '0.8',
    })),
    ...STARTER_BLOG_SLUGS.map((slug) => ({
      loc: `/blog/${slug}`,
      changefreq: 'monthly',
      priority: '0.85',
    })),
  ];

  const seen = new Set();
  const deduped = urlEntries.filter((u) => {
    if (seen.has(u.loc)) return false;
    seen.add(u.loc);
    return true;
  });

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...deduped.map(
      (entry) =>
        `  <url>\n    <loc>${BASE_URL}${entry.loc}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), robotsTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  console.log(`Generated robots.txt and sitemap.xml (${deduped.length} URLs).`);
}

if (require.main === module) {
  generateSeoFiles();
}

module.exports = { generateSeoFiles };
