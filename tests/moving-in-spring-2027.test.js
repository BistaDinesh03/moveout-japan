'use strict';

/**
 * Focused regression gate for
 * /blog/posts/moving-in-japan-spring-2027-checklist.
 *
 * Spring 2027 moving checklist: moving-date context, municipal move-out and
 * move-in procedures, MyNaPortal limits, sorting, bulky waste and the four
 * Home Appliance Recycling Law categories, licence checks, timeline and final
 * checklist. Every external URL is pinned below and must be checked before it
 * is added or removed. The suite makes no network calls (enforced by
 * tests/email-safety.test.js).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://moveoutjapan.pages.dev';
const SLUG = 'moving-in-japan-spring-2027-checklist';
const ARTICLE = path.join(ROOT, 'blog', 'posts', `${SLUG}.html`);
const CANONICAL = `${ORIGIN}/blog/posts/${SLUG}`;
const PUB_DATE = '2026-12-26';
const TITLE = 'Moving in Japan in Spring 2027: A Practical Checklist for Foreign Residents';
const SEO_TITLE = 'Moving in Japan in Spring 2027: Checklist for Foreign Residents | Move Out Japan';
const META_DESC = 'Planning a spring 2027 move in Japan? A practical checklist for foreign residents: moving dates, municipal procedures, disposal, recycling and a timeline.';
const CATEGORY = 'Moving In';
const HERO = '/assets/images/blog/moving-in-japan-spring-2027-hero.svg';
const SOCIAL = '/assets/images/blog/moving-in-japan-spring-2027-social.png';

const read = (p) => fs.readFileSync(p, 'utf8');
const articleHtml = read(ARTICLE);
const stripTags = (s) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const VERIFIED_EXTERNAL = new Set([
  'https://www.mlit.go.jp/report/press/jidosha04_hh_000349.html',
  'https://www.mlit.go.jp/jidosha/jidosha_fr4_000022.html',
  'https://www.digital.go.jp/en/policies/moving_onestop_service',
  'https://www.digital.go.jp/en/policies/moving_onestop_service/faq-01',
  'https://www.soumu.go.jp/main_sosiki/jichi_gyousei/c-gyousei/zairyu/english/move-in_move-out.html',
  'https://www.soumu.go.jp/main_content/000731260.pdf',
  'https://www.env.go.jp/en/recycle/manage/waste.html',
  'https://www.env.go.jp/recycle/waste/hikkoshi/manual.html',
  'https://www.env.go.jp/recycle/kaden/tv-recycle/qa.html',
  'https://www.meti.go.jp/policy/recycle/main/english/law/home.html'
]);

const REQUIRED_SECTIONS = [
  'spring-timing',
  'municipal',
  'sorting',
  'disposal',
  'providers',
  'timeline',
  'checklist',
  'help',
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
    .map((m) => ({ href: m[1], inner: m[2], tag: m[0] }));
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

test('the spring 2027 checklist exists and is substantial', () => {
  assert.ok(fs.existsSync(ARTICLE), `missing: ${SLUG}.html`);
  const size = fs.statSync(ARTICLE).size;
  assert.ok(size > 30000, `article is only ${size} bytes — too small for a useful guide`);
  assert.ok(size < 120000, `article is ${size} bytes — too large for a focused guide`);
});

test('main-body word count stays in the 1500-2200 range', () => {
  const body = articleHtml.match(/<article>([\s\S]*?)<h2 id="glossary">/)?.[1] || '';
  assert.ok(body, 'article body before the glossary was not found');
  const text = stripTags(body.replace(/<script[\s\S]*?<\/script>/g, ' '));
  const words = text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  assert.ok(words >= 1500 && words <= 2200,
    `main-body word count ${words} outside the 1500-2200 range`);
});

test('title, meta description, canonical and H1 are correct', () => {
  const title = articleHtml.match(/<title>([^<]+)<\/title>/);
  assert.ok(title, 'missing <title>');
  assert.equal(title[1], SEO_TITLE);

  const desc = articleHtml.match(/<meta name="description" content="([^"]+)">/);
  assert.ok(desc, 'missing meta description');
  assert.equal(desc[1], META_DESC);
  assert.ok(desc[1].length >= 80 && desc[1].length <= 170,
    `meta description length ${desc[1].length} outside 80-170`);

  const canonical = articleHtml.match(/<link rel="canonical" href="([^"]+)">/);
  assert.ok(canonical, 'missing canonical');
  assert.equal(canonical[1], CANONICAL);
  assert.ok(!canonical[1].endsWith('.html'), 'canonical must be extensionless');

  const robots = articleHtml.match(/<meta name="robots" content="([^"]+)">/);
  assert.ok(robots && /index/.test(robots[1]), 'article must be indexable');
  assert.ok(robots && /follow/.test(robots[1]), 'article should allow link following');

  assert.equal((articleHtml.match(/<h1[\s>]/g) || []).length, 1, 'exactly one H1 expected');
  assert.ok(articleHtml.includes(`<h1>${TITLE}</h1>`), 'H1 must be the full title');
  assert.ok(articleHtml.includes('Published December 26, 2026'), 'visible publication date is missing');
  assert.ok(articleHtml.includes('Last checked: December 26, 2026'), 'visible last-checked date is missing');
});

test('Open Graph, Twitter and article metadata are complete', () => {
  for (const [prop, value] of [
    ['og:type', 'article'],
    ['og:site_name', 'Move Out Japan'],
    ['og:title', TITLE],
    ['og:description', META_DESC],
    ['og:url', CANONICAL],
    ['og:image', `${ORIGIN}${SOCIAL}`],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ['article:published_time', PUB_DATE],
    ['article:modified_time', PUB_DATE],
    ['article:section', CATEGORY]
  ]) {
    const m = articleHtml.match(new RegExp(`<meta property="${prop}" content="([^"]+)">`));
    assert.ok(m, `missing ${prop}`);
    assert.equal(m[1], value, `${prop} mismatch`);
  }
  assert.match(articleHtml, /<meta property="og:image:alt" content="[^"]{20,}">/);
  assert.ok((articleHtml.match(/<meta property="article:tag" content="[^"]+">/g) || []).length >= 3,
    'expected several article tags');
  assert.match(articleHtml, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(articleHtml, /<meta name="twitter:title" content="[^"]+">/);
  assert.match(articleHtml, /<meta name="twitter:description" content="[^"]+">/);
  assert.ok(articleHtml.includes(`<meta name="twitter:image" content="${ORIGIN}${SOCIAL}">`));
});

test('author identity and scope explain the site and its limits', () => {
  assert.match(articleHtml, /independently operated project/i);
  assert.match(articleHtml, /does not itself perform regulated waste collection/i);
  assert.match(articleHtml, /does not itself perform regulated waste collection or hold or claim waste licences/i);
  assert.match(articleHtml, /not a government office/i);
  assert.match(articleHtml, /not legal advice/i);
});

// ============================================================
// 2. Images and design constraints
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
  assert.ok(!/<(?:linear|radial)Gradient\b/i.test(svg), 'hero must stay flat with no gradients');
  assert.ok(svg.includes('#0b1f3a'), 'hero should use the site ink navy');
});

test('social image exists at 1200x630', () => {
  const file = path.join(ROOT, SOCIAL.slice(1));
  assert.ok(fs.existsSync(file), 'social share image is missing');
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString('ascii', 1, 4), 'PNG', 'social image must be a PNG');
  assert.equal(buf.readUInt32BE(16), 1200, 'social image width must be 1200');
  assert.equal(buf.readUInt32BE(20), 630, 'social image height must be 630');
  assert.ok(buf.length > 10000, 'social image looks empty');
});

test('article markup stays free of inline styles', () => {
  assert.ok(!/\sstyle=/.test(articleHtml), 'articles must not use inline style attributes');
});

// ============================================================
// 3. Required sections, terms and honesty guards
// ============================================================

test('every required section is present and linked from the table of contents', () => {
  for (const id of REQUIRED_SECTIONS) {
    assert.ok(articleHtml.includes(`id="${id}"`), `missing section #${id}`);
    assert.ok(articleHtml.includes(`href="#${id}"`), `TOC does not link to #${id}`);
  }
  const ids = new Set([...articleHtml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const a of anchors(articleHtml)) {
    if (a.href.startsWith('#')) {
      assert.ok(ids.has(a.href.slice(1)), `anchor target does not exist: ${a.href}`);
    }
  }
});

test('the article covers the spring timing context without inventing a 2027 forecast', () => {
  assert.ok(articleHtml.includes('28 January 2026'), 'MLIT press-release date must be labelled');
  assert.match(articleHtml, /March to April/i, 'MLIT March-April concentration must be stated');
  assert.match(articleHtml, /around twice a normal month/i, 'MLIT March volume context must be stated');
  assert.match(articleHtml, /not a\s+forecast of 2027/i, 'must not present the notice as a 2027 forecast');
});

test('the municipal handoff covers same-city, different-city and leaving Japan', () => {
  for (const term of ['転居届', '転出届', '転入届', '転出証明書', 'same municipality', 'different municipality', 'Leaving Japan']) {
    assert.ok(articleHtml.includes(term), `municipal term missing: ${term}`);
  }
  assert.match(articleHtml, /within 14 days/i, '14-day deadlines must be stated');
  assert.match(articleHtml, /cannot file it before moving day/i, 'must not imply move-in can be filed before moving');
  assert.match(articleHtml, /in person/i, 'in-person attendance requirement must be stated');
  assert.match(articleHtml, /residence card or special permanent resident certificate/i,
    'required foreign-resident identification must be named');
});

test('MyNaPortal limits and eligibility are stated accurately', () => {
  assert.ok(articleHtml.includes('6 February 2023'), 'service start date must be stated');
  assert.match(articleHtml, /My Number Card/i);
  assert.match(articleHtml, /signature electronic certificate/i);
  assert.match(articleHtml, /same-household member/i);
  assert.match(articleHtml, /power-of-attorney proxy cannot file/i);
  assert.match(articleHtml, /Moving-in and same-municipality\s+change-of-address notifications cannot be filed online/i,
    'online limits for move-in and change-of-address must be explicit');
  assert.match(articleHtml, /before moving,?\s+not on moving day/i, 'advance filing requirement must be stated');
  assert.match(articleHtml, /not available for\s+international moves/i, 'leaving Japan exclusion must be stated');
  assert.match(articleHtml, /expires on your move date/i, 'signature-certificate expiry must be stated');
  assert.match(articleHtml, /Health insurance, pension and nursing-care procedures may\s+also need separate steps/i);
});

test('bulky waste and the four appliance categories are explained correctly', () => {
  for (const term of ['粗大ごみ', '家電リサイクル法', '家電リサイクル券']) {
    assert.ok(articleHtml.includes(term), `Japanese disposal term missing: ${term}`);
  }
  for (const category of [
    'air conditioners;',
    'televisions (CRT, plasma and LCD);',
    'refrigerators and freezers;',
    'washing machines and clothes dryers.'
  ]) {
    assert.ok(articleHtml.includes(category), `appliance category missing: ${category}`);
  }
  assert.match(articleHtml, /cannot go out as ordinary bulky waste/i);
  assert.match(articleHtml, /recycling ticket/i);
  assert.match(articleHtml, /collection or transport\s+charge/i);
  assert.match(articleHtml, /Fees vary by appliance, retailer and route/i,
    'fees must be described as variable, not fixed');
});

test('provider licence checks distinguish household, industrial and antique-dealer licences', () => {
  for (const term of ['一般廃棄物処理業許可', '産業廃棄物処理業許可', '古物商許可']) {
    assert.ok(articleHtml.includes(term), `licence term missing: ${term}`);
  }
  assert.match(articleHtml, /general-waste business licence/i);
  assert.match(articleHtml, /municipal commission/i);
  assert.match(articleHtml, /industrial-waste business licence/i);
  assert.match(articleHtml, /antique-dealer licence/i);
  assert.match(articleHtml, /neither alone authorises household-waste\s+collection/i);
});

test('no invented prices, universal rules or unlicensed claims', () => {
  assert.ok(!/[¥￥]\s*\d/.test(articleHtml), 'no invented yen prices');
  assert.ok(!/\b\d{2,}\s*yen\b/i.test(articleHtml), 'no invented yen amounts');
  assert.ok(!/every (?:private )?(?:collection )?company is licensed/i.test(articleHtml),
    'must not imply every collector is licensed');
  assert.ok(!/same (?:rules|fee|schedule) everywhere/i.test(articleHtml),
    'must not claim identical municipal rules everywhere');
  assert.ok(!/(?:we have|our) \d+ (?:partners|clients|countries)/i.test(articleHtml),
    'no invented business network');
  assert.ok(!/guaranteed (?:leads|work|bookings|coverage|availability)/i.test(articleHtml),
    'no guaranteed outcomes');
  // "within 14 days" is the statutory notification deadline, not a service promise.
  assert.ok(!/within (?!14\b)\d+ (?:hours?|days?)\b/i.test(articleHtml), 'no response-time promise');
  assert.ok(!/company registration|registered office|our employees|our staff of|founded in \d{4}/i.test(articleHtml),
    'no invented company details');
  assert.ok(!/testimonial|star rating|official partner|nationwide service|best for foreigners|stress-free/i.test(articleHtml),
    'no promotional or invented-credibility claims');
  assert.ok(!/book (?:a|your) (?:call|demo)/i.test(articleHtml), 'no fake booking system');
  assert.ok(!/guarantee provider availability or coverage/i.test(
    articleHtml.replace(/does not guarantee provider availability or coverage/gi, '')),
    'availability guarantee wording must stay negated');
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
  assert.equal(post.articleSection, CATEGORY);
  assert.equal(post.inLanguage, 'en');
  assert.equal(post.image, `${ORIGIN}${SOCIAL}`);
  assert.equal(post.author.name, 'Move Out Japan');
  assert.equal(post.publisher.name, 'Move Out Japan');

  const breadcrumb = blocks.find((b) => b['@type'] === 'BreadcrumbList');
  assert.ok(breadcrumb, 'missing BreadcrumbList JSON-LD');
  assert.equal(breadcrumb.itemListElement.length, 3);
  assert.equal(breadcrumb.itemListElement[0].item, `${ORIGIN}/`);
  assert.equal(breadcrumb.itemListElement[1].item, `${ORIGIN}/blog/`);
  assert.ok(!breadcrumb.itemListElement[2].item, 'current page must not repeat the URL');
  assert.equal(breadcrumb.itemListElement[2].name, TITLE);

  const nav = articleHtml.match(/<ol class="breadcrumb">([\s\S]*?)<\/ol>/);
  assert.ok(nav, 'missing visible breadcrumb');
  assert.match(nav[1], /<a href="\/blog\/">Blog<\/a>/);

  const faq = blocks.find((b) => b['@type'] === 'FAQPage');
  assert.ok(faq, 'missing FAQPage JSON-LD');
  assert.equal(faq.mainEntity.length, 6, 'expected six visible FAQs');

  const visibleQuestions = [...articleHtml.matchAll(/<div class="faq-question"[^>]*>([\s\S]*?)<span aria-hidden="true">/g)]
    .map((m) => stripTags(m[1]));
  assert.deepEqual(faq.mainEntity.map((q) => q.name), visibleQuestions,
    'FAQ JSON-LD must match the visible questions exactly');

  const visibleAnswers = [...articleHtml.matchAll(/<div class="faq-answer">\s*<p>([\s\S]*?)<\/p>/g)]
    .map((m) => stripTags(m[1]));
  assert.deepEqual(faq.mainEntity.map((q) => stripTags(q.acceptedAnswer.text)), visibleAnswers,
    'FAQ JSON-LD answers must match the visible answers exactly');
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
    assert.ok(url.startsWith('https://'), `source must be HTTPS: ${url}`);
    assert.ok(VERIFIED_EXTERNAL.has(url),
      `unverified outbound source: ${url} — check it, confirm it is live, then add it to VERIFIED_EXTERNAL`);
  }
  for (const url of VERIFIED_EXTERNAL) {
    assert.ok(outbound.has(url), `source was removed from the article: ${url}`);
  }

  const sourcesBlock = articleHtml.match(/<h2 id="sources">[\s\S]*?<section id="faq-section">/)?.[0] || '';
  assert.ok(sourcesBlock.includes('<h2 id="sources">Sources</h2>'), 'missing Sources section');
  for (const url of VERIFIED_EXTERNAL) {
    assert.ok(sourcesBlock.includes(url), `source list missing ${url}`);
  }
});

test('external links open safely', () => {
  for (const a of anchors(articleHtml)) {
    if (!/^https?:\/\//.test(a.href) || a.href.startsWith(ORIGIN)) continue;
    assert.match(a.tag, /target="_blank"/, `${a.href} should open in a new tab`);
    assert.match(a.tag, /rel="noopener noreferrer"/, `${a.href} needs rel="noopener noreferrer"`);
  }
});

test('internal links are extensionless and cover the useful next steps', () => {
  const hrefs = anchors(articleHtml).map((a) => a.href);
  for (const internal of hrefs.filter((h) => h.startsWith('/'))) {
    assert.ok(!internal.endsWith('.html'), `internal link uses a .html URL: ${internal}`);
    assert.ok(!/^\/blog$/.test(internal), 'use /blog/ rather than /blog');
  }

  for (const required of [
    '/blog/',
    '/contact',
    '/about',
    '/pages/services',
    '/blog/posts/how-to-dispose-furniture-japan',
    '/blog/posts/moving-out-checklist-japan',
    '/blog/posts/leaving-japan-administrative-checklist',
    '/blog/posts/leaving-japan-2027-furniture-appliance-disposal',
    '/blog/posts/moving-to-japan-housing-services-support'
  ]) {
    assert.ok(hrefs.includes(required), `article is missing internal link ${required}`);
  }

  const contactLinks = anchors(articleHtml).filter((a) => a.href === '/contact');
  assert.ok(contactLinks.length >= 1, 'expected at least one /contact link');
  for (const cta of contactLinks) {
    assert.ok(!/\sonclick=/i.test(cta.tag), '/contact links must work without a click handler');
  }
});

test('Move Out Japan is described modestly and within its operating boundaries', () => {
  const helpBlock = articleHtml.match(/<h2 id="help">[\s\S]*?<h2 id="glossary">/)?.[0] || '';
  assert.ok(helpBlock.includes('Move Out Japan'), 'conclusion must mention Move Out Japan');
  assert.match(helpBlock, /independently operated project/i);
  assert.match(helpBlock, /does not itself\s+perform regulated waste collection/i);
  assert.match(helpBlock, /does not hold or claim waste\s+licences/i);
  assert.match(helpBlock, /does not guarantee provider availability or coverage/i);
  assert.match(helpBlock, /carried out by the relevant provider/i,
    'must state that providers perform the work');
  assert.ok(!/we (?:collect|remove|perform)|our (?:licence|license|waste collection)/i.test(helpBlock),
    'Move Out Japan must not claim to perform or license regulated collection');
});

// ============================================================
// 6. Catalogue, sitemap and cross-site discovery
// ============================================================

test('the catalogue lists the guide with the right date, category and image', () => {
  const posts = readBlogPosts();
  assert.equal(posts.length, 12, `expected 12 published articles, found ${posts.length}`);
  const post = posts.find((p) => p.slug === SLUG);
  assert.ok(post, 'the spring 2027 guide is missing from BLOG_POSTS');
  assert.equal(post.title, TITLE);
  assert.equal(post.date, PUB_DATE);
  assert.equal(post.category, CATEGORY);
  assert.equal(post.image, SOCIAL);
  assert.ok(post.excerpt.length >= 80, 'catalogue excerpt should be a sentence, not a stub');
  assert.match(post.slug, /^[a-z0-9-]+$/, 'slug must be URL-safe');
  assert.ok(fs.existsSync(path.join(ROOT, post.image.slice(1))),
    'catalogue image must point at a real file');
});

test('the curated listing order includes the guide', () => {
  assert.ok(readListingOrder().includes(SLUG), 'LISTING_ORDER is missing the spring 2027 guide');
});

test('the static blog fallback advertises the guide without JavaScript', () => {
  const html = read(path.join(ROOT, 'blog', 'index.html'));
  assert.ok(html.includes(`href="/blog/posts/${SLUG}"`), 'static fallback card is missing');
  assert.ok(html.includes(TITLE), 'static fallback title is missing');
  assert.ok(html.includes('Dec 26, 2026'), 'static fallback date is missing');
  assert.ok(html.includes('MyNaPortal limits'), 'static fallback excerpt is missing');
});

test('sitemap.xml lists the guide and updated hub dates', () => {
  const xml = read(path.join(ROOT, 'sitemap.xml'));
  const locs = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.includes(CANONICAL), `sitemap missing ${CANONICAL}`);
  assert.equal(locs.filter((l) => l === CANONICAL).length, 1, 'duplicate sitemap entry');
  assert.ok(!locs.some((l) => l.endsWith('.html')), 'sitemap must not advertise .html URLs');

  const check = (url, date) => {
    const block = xml.split(/<url>/).find((b) => b.includes(`<loc>${url}</loc>`));
    assert.ok(block, `sitemap missing ${url}`);
    assert.match(block, new RegExp(`<lastmod>\\s*${date}\\s*</lastmod>`));
  };
  check(CANONICAL, PUB_DATE);
  check(`${ORIGIN}/blog/`, '2026-12-28');
});

test('sitemap.html advertises the guide and the current counts', () => {
  const html = read(path.join(ROOT, 'sitemap.html'));
  assert.ok(html.includes(`/blog/posts/${SLUG}`), 'sitemap.html missing the new guide');
  assert.match(html, /Blog &(?:amp;)? Guides <span class="total-pages">13 pages<\/span>/);
  assert.match(html, /Main Pages <span class="total-pages">10 pages<\/span>/);
  assert.match(html, /Last updated: December 28, 2026/);
});
