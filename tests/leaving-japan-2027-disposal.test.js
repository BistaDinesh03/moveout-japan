'use strict';

/**
 * Focused regression gate for
 * /blog/posts/leaving-japan-2027-furniture-appliance-disposal.
 *
 * Short departure-focused guide: municipal bulky waste, the Home Appliance
 * Recycling Law route for the four regulated categories, resale/donation,
 * and how to check a collector's licence. Every external URL is pinned below
 * and must be checked before it is added or removed. The suite makes no
 * network calls (enforced by tests/email-safety.test.js).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://moveoutjapan.pages.dev';
const SLUG = 'leaving-japan-2027-furniture-appliance-disposal';
const ARTICLE = path.join(ROOT, 'blog', 'posts', `${SLUG}.html`);
const CANONICAL = `${ORIGIN}/blog/posts/${SLUG}`;
const PUB_DATE = '2026-12-13';
const TITLE = 'Leaving Japan in 2027? What to Do With Furniture, Appliances and Unwanted Items';
const HERO = '/assets/images/blog/leaving-japan-2027-disposal-hero.svg';
const SOCIAL = '/assets/images/blog/leaving-japan-2027-disposal-social.png';

const read = (p) => fs.readFileSync(p, 'utf8');
const articleHtml = read(ARTICLE);
const stripTags = (s) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const VERIFIED_EXTERNAL = new Set([
  'https://www.meti.go.jp/policy/recycle/main/english/law/home.html',
  'https://www.env.go.jp/recycle/kaden/tv-recycle/qa.html',
  'https://www.env.go.jp/recycle/waste/hikkoshi/manual.html',
  'https://www.city.yokohama.lg.jp/lang/residents/en/garbage/oversizedgarbage.html',
  'https://www.aeha.or.jp/assessment/en/english_flame_rp.html'
]);

const REQUIRED_SECTIONS = [
  'quick-answer',
  'furniture',
  'appliances',
  'check-collector',
  'departure-checklist',
  'students-residents',
  'help-partners',
  'glossary',
  'sources',
  'faq-section'
];

function extractJsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m, i) => {
      try { return JSON.parse(m[1]); }
      catch (err) { throw new Error(`JSON-LD block ${i} is not valid JSON: ${err.message}`); }
    });
}

function anchors(html) {
  return [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map((m) => ({ href: m[1], inner: m[2] }));
}

function readBlogPosts() {
  const src = read(path.join(ROOT, 'assets', 'js', 'main.js'));
  const m = src.match(/const BLOG_POSTS = (\[[\s\S]*?\]);/);
  assert.ok(m, 'BLOG_POSTS array not found in main.js');
  return vm.runInNewContext(m[1], Object.create(null), { timeout: 1000 });
}

function readListingOrder() {
  const src = read(path.join(ROOT, 'assets', 'js', 'main.js'));
  const m = src.match(/const LISTING_ORDER = (\[[\s\S]*?\]);/);
  assert.ok(m, 'LISTING_ORDER array not found in main.js');
  return vm.runInNewContext(m[1], Object.create(null), { timeout: 1000 });
}

// ============================================================
// 1. File and metadata
// ============================================================

test('the leaving-Japan disposal guide exists and is substantial', () => {
  assert.ok(fs.existsSync(ARTICLE), `missing: ${SLUG}.html`);
  const size = fs.statSync(ARTICLE).size;
  assert.ok(size > 25000, `article is only ${size} bytes — too small for a useful guide`);
  assert.ok(size < 120000, `article is ${size} bytes — the short format has ballooned`);
});

test('word count stays in the short-article range', () => {
  const body = articleHtml.match(/<article>([\s\S]*?)<h2 id="glossary">/)?.[1] || '';
  assert.ok(body, 'article body before the glossary was not found');
  const text = stripTags(body.replace(/<script[\s\S]*?<\/script>/g, ' '));
  const words = text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  assert.ok(words >= 1200 && words <= 2100,
    `main-body word count ${words} outside the 1200-2100 short-guide range`);
});

test('title, meta description, canonical and H1 are correct', () => {
  const title = articleHtml.match(/<title>([^<]+)<\/title>/);
  assert.ok(title, 'missing <title>');
  assert.equal(title[1], 'Leaving Japan in 2027? Furniture &amp; Appliance Disposal | Move Out Japan');

  const desc = articleHtml.match(/<meta name="description" content="([^"]+)">/);
  assert.ok(desc, 'missing meta description');
  assert.ok(desc[1].length >= 80 && desc[1].length <= 170,
    `meta description length ${desc[1].length} outside 80-170`);

  const canonical = articleHtml.match(/<link rel="canonical" href="([^"]+)">/);
  assert.ok(canonical, 'missing canonical');
  assert.equal(canonical[1], CANONICAL);
  assert.ok(!canonical[1].endsWith('.html'), 'canonical must be extensionless');

  const robots = articleHtml.match(/<meta name="robots" content="([^"]+)">/);
  assert.ok(robots && /index/.test(robots[1]), 'article must be indexable');
  assert.equal((articleHtml.match(/<h1[\s>]/g) || []).length, 1, 'exactly one H1 expected');
  assert.ok(articleHtml.includes(`<h1>${TITLE}</h1>`), 'H1 must be the full title');
});

test('Open Graph, Twitter and article metadata are complete', () => {
  for (const [prop, value] of [
    ['og:type', 'article'],
    ['og:site_name', 'Move Out Japan'],
    ['og:title', TITLE],
    ['og:url', CANONICAL],
    ['og:image', `${ORIGIN}${SOCIAL}`],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ['article:published_time', PUB_DATE],
    ['article:modified_time', PUB_DATE],
    ['article:section', 'Moving Out']
  ]) {
    const m = articleHtml.match(new RegExp(`<meta property="${prop}" content="([^"]+)">`));
    assert.ok(m, `missing ${prop}`);
    assert.equal(m[1], value, `${prop} mismatch`);
  }
  assert.match(articleHtml, /<meta property="og:image:alt" content="[^"]{20,}">/);
  assert.match(articleHtml, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(articleHtml, /<meta name="twitter:image" content="[^"]+">/);
});

test('the visible last-checked date and author identity are present', () => {
  assert.ok(articleHtml.includes('Last checked: December 13, 2026'),
    'visible last-checked date is missing');
  assert.ok(articleHtml.includes('Published December 13, 2026'),
    'visible publication date is missing');
  assert.match(articleHtml, /not a government office/i,
    'author identity must explain what the site is not');
  assert.match(articleHtml, /furniture and appliance clearance/i,
    'author identity must describe the real service');
});

// ============================================================
// 2. Images
// ============================================================

test('hero image exists, is 1200x520 and has descriptive alt text', () => {
  const img = articleHtml.match(/<img src="(\/assets\/images\/blog\/[^"]+)"[^>]*>/);
  assert.ok(img, 'missing in-article hero image');
  assert.equal(img[1], HERO);
  assert.ok(fs.existsSync(path.join(ROOT, img[1].slice(1))), `missing image file ${img[1]}`);
  assert.match(img[0], /alt="[^"]{40,}"/, 'hero image needs descriptive alt text');
  assert.match(img[0], /width="1200"/);
  assert.match(img[0], /height="520"/);
  assert.ok(articleHtml.includes('Illustration by Move Out Japan.'), 'hero needs a credit');

  const svg = read(path.join(ROOT, HERO.slice(1)));
  assert.match(svg, /viewBox="0 0 1200 520"/, 'hero SVG must use the 1200x520 viewBox');
  assert.match(svg, /<title[^>]*>[^<]+<\/title>/, 'hero SVG needs a title');
  assert.match(svg, /<desc[^>]*>[^<]+<\/desc>/, 'hero SVG needs a description');
});

test('social image exists at 1200x630', () => {
  const file = path.join(ROOT, SOCIAL.slice(1));
  assert.ok(fs.existsSync(file), 'social share image is missing');
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString('ascii', 1, 4), 'PNG', 'social image must be a PNG');
  assert.equal(buf.readUInt32BE(16), 1200, 'social image width must be 1200');
  assert.equal(buf.readUInt32BE(20), 630, 'social image height must be 630');
});

// ============================================================
// 3. Structure, sources and honesty guards
// ============================================================

test('every required section is present and linked from the table of contents', () => {
  for (const id of REQUIRED_SECTIONS) {
    assert.ok(articleHtml.includes(`id="${id}"`), `missing section #${id}`);
    assert.ok(articleHtml.includes(`href="#${id}"`), `TOC does not link to #${id}`);
  }
});

test('the article is server-rendered and defines the Japanese disposal terms', () => {
  assert.ok(articleHtml.includes('<article>'), 'article must be in the served HTML');
  assert.match(articleHtml, /<h2 id="quick-answer">The Short Answer<\/h2>/);
  for (const term of ['粗大ごみ', '家電リサイクル法', '家電リサイクル券', '一般廃棄物処理業許可', '敷金']) {
    assert.ok(articleHtml.includes(term), `Japanese term missing: ${term}`);
  }
  assert.ok(articleHtml.includes('around two weeks'),
    'the Yokohama lead-time example must be stated');
  assert.match(stripTags(articleHtml), /differ by city and ward/i,
    'municipal variation must be explicit');
});

test('no invented prices, universal rules or licensing claims', () => {
  assert.ok(!/[¥￥]\s*\d/.test(articleHtml), 'no invented yen prices');
  assert.ok(!/\b\d{2,}\s*yen\b/i.test(articleHtml), 'no invented yen amounts');
  assert.ok(!/every (?:private )?(?:collection )?company is licensed/i.test(articleHtml),
    'must not imply every collector is licensed');
  assert.ok(!/same (?:rules|fee|schedule) everywhere/i.test(articleHtml),
    'must not claim identical municipal rules everywhere');
  assert.match(articleHtml, /recycling ticket/i);
  assert.match(articleHtml, /general-waste licence/i);
  assert.match(articleHtml, /cannot go out as bulky waste/i);
});

// ============================================================
// 4. Structured data and FAQ parity
// ============================================================

test('BlogPosting, BreadcrumbList and FAQPage schema are valid and consistent', () => {
  const blocks = extractJsonLd(articleHtml);

  const post = blocks.find((b) => b['@type'] === 'BlogPosting');
  assert.ok(post, 'missing BlogPosting JSON-LD');
  assert.equal(post.headline, TITLE);
  assert.equal(post.datePublished, PUB_DATE);
  assert.equal(post.dateModified, PUB_DATE);
  assert.equal(post.mainEntityOfPage['@id'], CANONICAL);
  assert.equal(post.articleSection, 'Moving Out');
  assert.equal(post.inLanguage, 'en');
  assert.equal(post.image, `${ORIGIN}${SOCIAL}`);

  const breadcrumb = blocks.find((b) => b['@type'] === 'BreadcrumbList');
  assert.ok(breadcrumb, 'missing BreadcrumbList JSON-LD');
  assert.equal(breadcrumb.itemListElement.length, 3);
  assert.equal(breadcrumb.itemListElement[0].item, `${ORIGIN}/`);
  assert.equal(breadcrumb.itemListElement[1].item, `${ORIGIN}/blog/`);
  assert.ok(!breadcrumb.itemListElement[2].item, 'current page must not repeat the URL');

  const faq = blocks.find((b) => b['@type'] === 'FAQPage');
  assert.ok(faq, 'missing FAQPage JSON-LD');
  assert.equal(faq.mainEntity.length, 6, 'expected six visible FAQs');

  const visible = [...articleHtml.matchAll(/<div class="faq-question"[^>]*>([\s\S]*?)<span aria-hidden="true">/g)]
    .map((m) => stripTags(m[1]));
  assert.deepEqual(faq.mainEntity.map((q) => q.name), visible,
    'FAQ JSON-LD must match the visible questions exactly');
  for (const q of faq.mainEntity) {
    assert.ok(stripTags(q.acceptedAnswer.text).length > 40, `answer too short: ${q.name}`);
  }
});

// ============================================================
// 5. Sources, links and commercial honesty
// ============================================================

test('every outbound source was verified and none is invented', () => {
  const outbound = new Set(
    anchors(articleHtml)
      .map((a) => a.href)
      .filter((h) => /^https?:\/\//.test(h))
      .filter((h) => !h.startsWith(ORIGIN) && !h.startsWith('https://fonts.'))
  );
  for (const url of outbound) {
    assert.ok(VERIFIED_EXTERNAL.has(url),
      `unverified outbound source: ${url} — check it, confirm it is live, then add it to VERIFIED_EXTERNAL`);
  }
  for (const url of VERIFIED_EXTERNAL) {
    assert.ok(outbound.has(url), `source was removed from the article: ${url}`);
  }
});

test('external links open safely', () => {
  const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const a of anchors(articleHtml)) {
    if (!/^https?:\/\//.test(a.href) || a.href.startsWith(ORIGIN)) continue;
    const tag = articleHtml.match(new RegExp(`<a\\b[^>]*href="${escaped(a.href)}"[^>]*>`));
    assert.ok(tag, `could not inspect link ${a.href}`);
    assert.match(tag[0], /target="_blank"/, `${a.href} should open in a new tab`);
    assert.match(tag[0], /rel="noopener noreferrer"/, `${a.href} needs rel="noopener noreferrer"`);
  }
});

test('internal links are extensionless and cover the conversion paths', () => {
  const hrefs = anchors(articleHtml).map((a) => a.href);
  for (const internal of hrefs.filter((h) => h.startsWith('/'))) {
    assert.ok(!internal.endsWith('.html'), `internal link uses a .html URL: ${internal}`);
  }

  for (const required of [
    '/blog/',
    '/contact',
    '/partners',
    '/pages/services',
    '/pages/pricing',
    '/blog/posts/how-to-dispose-furniture-japan',
    '/blog/posts/moving-out-checklist-japan',
    '/blog/posts/leaving-japan-administrative-checklist',
    '/blog/posts/rental-deposit-deductions-japan'
  ]) {
    assert.ok(hrefs.includes(required), `article is missing internal link ${required}`);
  }

  assert.ok(!/book (?:a|your) (?:call|demo)/i.test(articleHtml), 'no fake booking system');
  assert.ok(!/(?:we have|our) \d+ (?:partners|clients|countries)/i.test(articleHtml),
    'no invented business network');
  assert.ok(!/guaranteed (?:leads|work|bookings)/i.test(articleHtml),
    'no guaranteed lead promises');
  assert.ok(!/availability in every city/i.test(articleHtml.replace(/do not promise availability in every city/gi, '')),
    'must not promise nationwide availability');
});

// ============================================================
// 6. Catalogue, sitemap and cross-site discovery
// ============================================================

test('the catalogue lists the guide with the right date, category and image', () => {
  const posts = readBlogPosts();
  assert.equal(posts.length, 11, `expected 11 published articles, found ${posts.length}`);
  const post = posts.find((p) => p.slug === SLUG);
  assert.ok(post, 'the leaving-Japan guide is missing from BLOG_POSTS');
  assert.equal(post.title, TITLE);
  assert.equal(post.date, PUB_DATE);
  assert.equal(post.category, 'Moving Out');
  assert.equal(post.image, SOCIAL);
  assert.match(post.slug, /^[a-z0-9-]+$/, 'slug must be URL-safe');
  assert.ok(fs.existsSync(path.join(ROOT, post.image.slice(1))),
    'catalogue image must point at a real file');
});

test('the curated listing order includes the guide', () => {
  assert.ok(readListingOrder().includes(SLUG), 'LISTING_ORDER is missing the leaving-Japan guide');
});

test('the static blog fallback advertises the guide without JavaScript', () => {
  const html = read(path.join(ROOT, 'blog', 'index.html'));
  assert.ok(html.includes(`href="/blog/posts/${SLUG}"`), 'static fallback card is missing');
  assert.ok(html.includes('Leaving Japan in 2027'), 'static fallback title is missing');
  assert.ok(html.includes('Dec 13, 2026'), 'static fallback date is missing');
});

test('sitemap.xml lists the guide and updated hub dates', () => {
  const xml = read(path.join(ROOT, 'sitemap.xml'));
  const locs = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.includes(CANONICAL), `sitemap missing ${CANONICAL}`);
  assert.ok(!locs.some((l) => l.endsWith('.html')), 'sitemap must not advertise .html URLs');

  const check = (url, date) => {
    const block = xml.split(/<url>/).find((b) => b.includes(`<loc>${url}</loc>`));
    assert.ok(block, `sitemap missing ${url}`);
    assert.match(block, new RegExp(`<lastmod>\\s*${date}\\s*</lastmod>`));
  };
  check(CANONICAL, PUB_DATE);
  check(`${ORIGIN}/blog/`, '2026-12-26');
  check(`${ORIGIN}/partners`, PUB_DATE);
});

test('sitemap.html advertises the guide and the current counts', () => {
  const html = read(path.join(ROOT, 'sitemap.html'));
  assert.ok(html.includes(`/blog/posts/${SLUG}`), 'sitemap.html missing the new guide');
  assert.match(html, /Blog &(?:amp;)? Guides <span class="total-pages">12 pages<\/span>/);
  assert.match(html, /Last updated: December 26, 2026/);
});

test('the partners page links to the guide with a current date', () => {
  const partners = read(path.join(ROOT, 'partners.html'));
  assert.ok(partners.includes(`href="/blog/posts/${SLUG}"`),
    'partners page should link to the leaving-Japan guide');
  assert.match(partners, /Page updated 13 December 2026/);
});

test('related guides link back to the new article', () => {
  for (const rel of [
    'blog/posts/how-to-dispose-furniture-japan.html',
    'blog/posts/leaving-japan-administrative-checklist.html'
  ]) {
    assert.ok(read(path.join(ROOT, rel)).includes(`/blog/posts/${SLUG}`),
      `${rel} should link to the new guide`);
  }
});
