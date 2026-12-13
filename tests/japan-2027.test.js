'use strict';

/**
 * Focused regression gate for
 * /blog/posts/japan-2027-new-rules-foreign-residents.
 *
 * The article covers the revised permanent-residence guideline, the
 * permanent-residence revocation framework, Employment for Skill Development
 * and the planned My Number information-sharing measures. Every external URL
 * is pinned below and must be checked before it is added or removed. The suite
 * makes no network calls (enforced by tests/email-safety.test.js).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://moveoutjapan.pages.dev';
const SLUG = 'japan-2027-new-rules-foreign-residents';
const ARTICLE = path.join(ROOT, 'blog', 'posts', `${SLUG}.html`);
const CANONICAL = `${ORIGIN}/blog/posts/${SLUG}`;
const PUB_DATE = '2026-12-04';
const TITLE = 'Japan in 2027: New Rules for Foreign Residents — What Changes and What to Prepare';
const HERO = '/assets/images/blog/japan-2027-new-rules-hero.svg';
const SOCIAL = '/assets/images/blog/japan-2027-new-rules-social.png';

const read = (p) => fs.readFileSync(p, 'utf8');
const articleHtml = read(ARTICLE);
const stripTags = (s) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const VERIFIED_EXTERNAL = new Set([
  'https://www.moj.go.jp/isa/10_00279.html',
  'https://www.moj.go.jp/isa/applications/procedures/eizyuu_00001.html',
  'https://www.moj.go.jp/isa/deportation/resources/nyukan_nyukan85_00002.html',
  'https://www.moj.go.jp/isa/11_00118.html',
  'https://www.moj.go.jp/isa/05_00045.html',
  'https://www.moj.go.jp/isa/applications/index_00005.html',
  'https://www.moj.go.jp/isa/applications/faq/ikusei_qa_00002.html',
  'https://www.cas.go.jp/jp/seisaku/symbiotic_society/index.html',
  'https://www.cas.go.jp/jp/seisaku/symbiotic_society/pdf/sougoutekitaiousaku_gaiyo_shosai_en.pdf',
  'https://www.moj.go.jp/isa/support/portal/guidebook_all.html'
]);

const REQUIRED_SECTIONS = [
  'quick-answer',
  'key-dates',
  'who-is-affected',
  'permanent-residence',
  'revocation',
  'skill-development',
  'information-sharing',
  'preparation',
  'leaving-japan',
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

test('the 2027 guide exists and is substantial', () => {
  assert.ok(fs.existsSync(ARTICLE), `missing: ${SLUG}.html`);
  const size = fs.statSync(ARTICLE).size;
  assert.ok(size > 30000, `article is only ${size} bytes — too small for a full guide`);
});

test('title, meta description, canonical and H1 are correct', () => {
  const title = articleHtml.match(/<title>([^<]+)<\/title>/);
  assert.ok(title, 'missing <title>');
  assert.equal(title[1], 'Japan in 2027: New Rules for Foreign Residents | Move Out Japan');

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
    ['article:section', 'Immigration']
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
  assert.ok(articleHtml.includes('Last checked: December 4, 2026'),
    'visible last-checked date is missing');
  assert.ok(articleHtml.includes('Published December 4, 2026'),
    'visible publication date is missing');
  assert.match(articleHtml, /not an immigration lawyer/i,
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
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  assert.equal(width, 1200, 'social image width must be 1200');
  assert.equal(height, 630, 'social image height must be 630');
});

// ============================================================
// 3. Structure and server-rendered content
// ============================================================

test('every required section is present and linked from the table of contents', () => {
  for (const id of REQUIRED_SECTIONS) {
    assert.ok(articleHtml.includes(`id="${id}"`), `missing section #${id}`);
    assert.ok(articleHtml.includes(`href="#${id}"`), `TOC does not link to #${id}`);
  }
});

test('the article is server-rendered, answer-first and explicit about dates', () => {
  assert.ok(articleHtml.includes('<article>'), 'article must be in the served HTML');
  assert.match(articleHtml, /<h2 id="quick-answer">The Short Answer<\/h2>/);
  assert.ok(articleHtml.includes('1 April 2027'), 'effective date must be explicit');
  assert.ok(articleHtml.includes('31 March 2027'), 'transition date must be explicit');
  assert.ok(articleHtml.includes('as of March 2027'), 'planned target must be explicit');
  assert.ok(articleHtml.includes('not yet operating'), 'planned data-sharing must be labelled');
  assert.match(articleHtml, /Confirmed versus planned/i);
  assert.ok(articleHtml.includes('永住許可'), 'Japanese term for permanent residence is missing');
  assert.ok(articleHtml.includes('育成就労'), 'Japanese term for the new programme is missing');
  assert.ok(articleHtml.includes('特定技能1号'), 'Japanese term for SSW(i) is missing');
  assert.ok(articleHtml.includes('公租公課'), 'Japanese term for public dues is missing');
});

test('the article avoids invented universal thresholds and automatic-revocation claims', () => {
  assert.match(articleHtml, /no single official minimum salary/i);
  assert.match(articleHtml, /does not set one universal yen figure/i);
  assert.match(articleHtml, /not automatic/i);
  assert.match(articleHtml, /individual assessment/i);
  assert.match(articleHtml, /not a pass\/fail switch/i);
  assert.ok(!/your salary must be at least [¥￥]/i.test(articleHtml),
    'no invented universal salary threshold');
  assert.ok(!/every late payment (?:leads|will lead) to revocation/i.test(articleHtml),
    'late payment must not be described as automatic revocation');
  assert.ok(!/B1 Japanese guarantees? approval/i.test(articleHtml),
    'B1 must not be described as a guarantee');
  assert.ok(!/information-sharing is (?:now|already) (?:live|operating)/i.test(articleHtml),
    'planned data-sharing must not be described as live');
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
  assert.equal(post.articleSection, 'Immigration');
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
  assert.equal(faq.mainEntity.length, 9, 'expected nine visible FAQs');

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

test('internal links are extensionless and cover the real conversion paths', () => {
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
    '/blog/posts/leaving-japan-administrative-checklist',
    '/blog/posts/moving-out-checklist-japan',
    '/blog/posts/rental-deposit-deductions-japan',
    '/blog/posts/hiring-foreign-employees-japan-relocation-support',
    '/blog/posts/moving-to-japan-housing-services-support'
  ]) {
    assert.ok(hrefs.includes(required), `article is missing internal link ${required}`);
  }

  assert.ok(!/book (?:a|your) (?:call|demo)/i.test(articleHtml), 'no fake booking system');
  assert.ok(!/(?:we have|our) \d+ (?:partners|clients|countries)/i.test(articleHtml),
    'no invented business network');
  assert.ok(!/guaranteed (?:approval|visa|permanent residence)/i.test(articleHtml),
    'no guaranteed outcome claims');
});

// ============================================================
// 6. Catalogue, sitemap and cross-site discovery
// ============================================================

test('the catalogue lists the guide with the right date, category and image', () => {
  const posts = readBlogPosts();
  assert.equal(posts.length, 10, `expected 10 published articles, found ${posts.length}`);
  const post = posts.find((p) => p.slug === SLUG);
  assert.ok(post, 'the 2027 guide is missing from BLOG_POSTS');
  assert.equal(post.title, TITLE);
  assert.equal(post.date, PUB_DATE);
  assert.equal(post.category, 'Immigration');
  assert.equal(post.image, SOCIAL);
  assert.match(post.slug, /^[a-z0-9-]+$/, 'slug must be URL-safe');
  assert.ok(fs.existsSync(path.join(ROOT, post.image.slice(1))),
    'catalogue image must point at a real file');
});

test('the curated listing order includes the guide', () => {
  assert.ok(readListingOrder().includes(SLUG), 'LISTING_ORDER is missing the 2027 guide');
});

test('the static blog fallback advertises the guide without JavaScript', () => {
  const html = read(path.join(ROOT, 'blog', 'index.html'));
  assert.ok(html.includes(`href="/blog/posts/${SLUG}"`), 'static fallback card is missing');
  assert.ok(html.includes('Japan in 2027: New Rules for Foreign Residents'),
    'static fallback title is missing');
  assert.ok(html.includes('Dec 4, 2026'), 'static fallback date is missing');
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
  check(`${ORIGIN}/blog/`, '2026-12-13');
  check(`${ORIGIN}/partners`, '2026-12-13');
});

test('sitemap.html advertises the guide and the current counts', () => {
  const html = read(path.join(ROOT, 'sitemap.html'));
  assert.ok(html.includes(`/blog/posts/${SLUG}`), 'sitemap.html missing the new guide');
  assert.match(html, /Blog &(?:amp;)? Guides <span class="total-pages">11 pages<\/span>/);
  assert.match(html, /Last updated: December 13, 2026/);
});

test('the partners page links to the guide with a current date', () => {
  const partners = read(path.join(ROOT, 'partners.html'));
  assert.ok(partners.includes(`href="/blog/posts/${SLUG}"`),
    'partners page should link to the 2027 guide');
  assert.match(partners, /Page updated 13 December 2026/);
});
