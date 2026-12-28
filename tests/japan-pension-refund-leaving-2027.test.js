'use strict';

/**
 * Focused regression gate for
 * /blog/posts/japan-pension-refund-leaving-2027.
 *
 * Pension lump-sum withdrawal payment (dattai ichijikin): eligibility,
 * two-year deadline, re-entry and moving-out traps, National and Employees'
 * Pension calculations, 20.42% withholding, the Article 171 tax-agent refund
 * route, application steps, the 2025 reform (enacted, not yet in force),
 * timeline, mistakes, glossary and sources. Every external URL is pinned
 * below and must be checked before it is added or removed. The suite makes no
 * network calls (enforced by tests/email-safety.test.js).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://moveoutjapan.pages.dev';
const SLUG = 'japan-pension-refund-leaving-2027';
const ARTICLE = path.join(ROOT, 'blog', 'posts', `${SLUG}.html`);
const CANONICAL = `${ORIGIN}/blog/posts/${SLUG}`;
const PUB_DATE = '2026-12-28';
const TITLE = 'Japan Pension Refund When Leaving in 2027: The Dattai Ichijikin Guide';
const SEO_TITLE = 'Japan Pension Refund 2027: Dattai Ichijikin Guide | Move Out Japan';
const META_DESC = 'Leaving Japan in 2027? A practical guide to the pension lump-sum refund (dattai ichijikin): eligibility, the two-year deadline, 20.42% tax and the refund.';
const CATEGORY = 'Moving Out';
const HERO = '/assets/images/blog/japan-pension-refund-leaving-2027-hero.svg';
const SOCIAL = '/assets/images/blog/japan-pension-refund-leaving-2027-social.png';

const read = (p) => fs.readFileSync(p, 'utf8');
const articleHtml = read(ARTICLE);
const stripTags = (s) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const VERIFIED_EXTERNAL = new Set([
  'https://www.nenkin.go.jp/international/english/japanese-system/benefit/payment.html',
  'https://www.nenkin.go.jp/international/english/japanese-system/benefit/payment.files/A.pdf',
  'https://www.nenkin.go.jp/service/jukyu/seido/sonota-kyufu/dattai-ichiji/20150406.html',
  'https://www.nenkin.go.jp/service/jukyu/seido/sonota-kyufu/dattai-ichiji/20210401_01.html',
  'https://www.nenkin.go.jp/service/jukyu/tetsuduki/sonota-kyufu/20140710.html',
  'https://www.nenkin.go.jp/section/faq/jukyu/seido/sonota-kyufu/dattai-ichiji/2021040101.html',
  'https://www.nenkin.go.jp/section/faq/jukyu/seido/sonota-kyufu/dattai-ichiji/2020042807.html',
  'https://www.nenkin.go.jp/section/faq/jukyu/seido/sonota-kyufu/dattai-ichiji/2020042806.html',
  'https://www.nenkin.go.jp/section/faq/jukyu/seido/sonota-kyufu/dattai-ichiji/2020042808.html',
  'https://www.nenkin.go.jp/section/faq/jukyu/seido/sonota-kyufu/dattai-ichiji/2020042805.html',
  'https://www.nta.go.jp/english/taxes/individual/12005.htm',
  'https://www.nta.go.jp/english/taxes/individual/12004.htm',
  'https://www.nta.go.jp/taxes/shiraberu/shinkoku/kisai/pdf/taisyokusentaku.pdf',
  'https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1923.htm',
  'https://www.nta.go.jp/law/shitsugi/shotoku/07/14.htm',
  'https://www.mhlw.go.jp/content/12500000/act_250926a.pdf',
  'https://www.mhlw.go.jp/content/12500000/001537487.pdf',
  'https://www.mhlw.go.jp/content/12401000/001592624.pdf',
  'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000147284_00017.html'
]);

const REQUIRED_SECTIONS = [
  'who-can-claim',
  'deadline',
  'how-much',
  'tax',
  'apply',
  'changes',
  'timeline',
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

test('the pension refund guide exists and is substantial', () => {
  assert.ok(fs.existsSync(ARTICLE), `missing: ${SLUG}.html`);
  const size = fs.statSync(ARTICLE).size;
  assert.ok(size > 30000, `article is only ${size} bytes - too small for a useful guide`);
  assert.ok(size < 120000, `article is ${size} bytes - too large for a focused guide`);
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
  assert.ok(articleHtml.includes('Published December 28, 2026'), 'visible publication date is missing');
  assert.ok(articleHtml.includes('Last checked: December 28, 2026'), 'visible last-checked date is missing');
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
  assert.match(articleHtml, /not a government office/i);
  assert.match(articleHtml, /not legal or tax advice/i);
  assert.match(articleHtml, /does not submit pension claims or arrange tax refunds/i);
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

test('eligibility, the two-year deadline and re-entry traps are stated accurately', () => {
  assert.match(articleHtml, /not a Japanese national/i);
  assert.match(articleHtml, /at least six months of qualifying coverage in one system/i);
  assert.match(articleHtml, /not added together for the six-month test/i);
  assert.match(articleHtml, /four months in each system/i);
  assert.match(articleHtml, /10 years/i);
  assert.match(articleHtml, /no longer have an address in Japan/i);
  assert.match(articleHtml, /within two years of the day you lost\s+insured status/i);
  assert.match(articleHtml, /moving-out notification/i);
  assert.match(articleHtml, /deemed re-entry permit/i);
  assert.match(articleHtml, /cannot claim\s+during that time/i);
  assert.match(articleHtml, /on or after the\s+planned move-out date/i);
  assert.match(articleHtml, /cancels every earlier Japanese pension period/i);
  assert.match(articleHtml, /claim at each departure/i);
});

test('National and Employees Pension calculations quote official figures and cap', () => {
  assert.ok(articleHtml.includes('April 2026 and March 2027'), 'fiscal 2026 table period missing');
  for (const amount of ['53,760', '107,520', '161,280', '215,040', '268,800', '322,560', '376,320', '430,080', '483,840', '537,600']) {
    assert.ok(articleHtml.includes(`¥${amount}`), `fiscal 2026 amount missing: ${amount}`);
  }
  assert.ok(articleHtml.includes('¥1,000,000'), 'illustrative Employees Pension example missing');
  assert.match(articleHtml, /illustrative figure, not a quote/i, 'illustrative figure must be labelled');
  assert.match(articleHtml, /60-month cap/i);
  assert.match(articleHtml, /April 2021/i);
  assert.match(articleHtml, /36 months/i);
  assert.match(articleHtml, /0\.5 for 6 to under 12 months/i);
  assert.match(articleHtml, /5\.5 for 60 months or more/i);
  assert.match(articleHtml, /standard remuneration/i);
  assert.match(articleHtml, /National\s+Pension\s+payments have no income\s+tax withheld/i);
});

test('tax withholding and the Article 171 tax-agent refund route are explained', () => {
  assert.match(articleHtml, /20\.42% income tax \(including reconstruction surtax\)/i);
  assert.match(articleHtml, /Article 171 of the Income Tax Act/i);
  assert.match(articleHtml, /退職所得の選択課税/);
  assert.match(articleHtml, /tax agent \(納税管理人/i);
  assert.match(articleHtml, /individual or corporation with an address or residence in\s+Japan/i);
  assert.match(articleHtml, /no tax qualification required/i);
  assert.match(articleHtml, /original payment decision notice/i);
  assert.match(articleHtml, /脱退一時金支給決定通知書/);
  assert.match(articleHtml, /from 1 January of\s+the year after payment/i);
  assert.match(articleHtml, /16 February to 15 March/i);
  assert.match(articleHtml, /expires five years/i);
  assert.match(articleHtml, /not automatic/i);
  assert.match(articleHtml, /tax treaties/i);
});

test('application steps cover attachments, bank limits, submission and timing', () => {
  assert.match(articleHtml, /14 languages/i);
  assert.match(articleHtml, /katakana/i);
  assert.match(articleHtml, /Japan Post Bank and some internet-only banks cannot receive the payment/i);
  assert.match(articleHtml, /11-digit SWIFT\/BIC code/i);
  assert.match(articleHtml, /pad an 8-digit code with XXX/i);
  assert.match(articleHtml, /IBAN for Europe and the Middle East/i);
  assert.match(articleHtml, /Basic Pension Number/i);
  assert.match(articleHtml, /e-Gov/i);
  assert.match(articleHtml, /power of attorney/i);
  assert.match(articleHtml, /appoint only one/i);
  assert.match(articleHtml, /about four months after acceptance/i);
});

test('the 2025 reform is labelled enacted but not yet in force as of 28 December 2026', () => {
  assert.match(articleHtml, /Act No\. 74 of 2025/i);
  assert.match(articleHtml, /June 2025/i);
  assert.match(articleHtml, /eight-year cap|five years to\s+eight years/i);
  assert.match(articleHtml, /Cabinet Order within four years/i);
  assert.match(articleHtml, /As of 28 December 2026, we found no Cabinet Order/i);
  assert.match(articleHtml, /still describe the 60-month cap/i);
  assert.match(articleHtml, /Claims that the changes started in April 2026 are not\s+supported/i);
  assert.match(articleHtml, /1 October\s+2026/i);
  assert.match(articleHtml, /1 April 2026/i);
});

test('no invented prices, universal rules or unlicensed claims', () => {
  assert.ok(!/\b\d{2,}\s*yen\b/i.test(articleHtml), 'no uncited yen amounts');
  assert.ok(!/(?:we have|our) \d+ (?:partners|clients|countries)/i.test(articleHtml),
    'no invented business network');
  assert.ok(!/guaranteed (?:leads|work|bookings|coverage|availability|refund)/i.test(
    articleHtml.replace(/guaranteed refund/i, '')),
    'no guaranteed outcomes');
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
      `unverified outbound source: ${url} - check it, confirm it is live, then add it to VERIFIED_EXTERNAL`);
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
    '/blog/posts/leaving-japan-administrative-checklist',
    '/blog/posts/japan-2027-new-rules-foreign-residents',
    '/blog/posts/leaving-japan-2027-furniture-appliance-disposal',
    '/blog/posts/moving-out-checklist-japan'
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
  assert.match(helpBlock, /not\s+a government office, pension provider, law firm or tax adviser/i);
  assert.match(helpBlock, /does not submit pension claims or arrange tax refunds/i);
  assert.ok(!/we (?:submit|arrange|file|claim)|our (?:tax|pension) (?:adviser|agent)/i.test(helpBlock),
    'Move Out Japan must not claim to perform pension or tax procedures');
});

// ============================================================
// 6. Catalogue, sitemap and cross-site discovery
// ============================================================

test('the catalogue lists the guide with the right date, category and image', () => {
  const posts = readBlogPosts();
  assert.equal(posts.length, 12, `expected 12 published articles, found ${posts.length}`);
  const post = posts.find((p) => p.slug === SLUG);
  assert.ok(post, 'the pension refund guide is missing from BLOG_POSTS');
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
  assert.ok(readListingOrder().includes(SLUG), 'LISTING_ORDER is missing the pension refund guide');
});

test('the static blog fallback advertises the guide without JavaScript', () => {
  const html = read(path.join(ROOT, 'blog', 'index.html'));
  assert.ok(html.includes(`href="/blog/posts/${SLUG}"`), 'static fallback card is missing');
  assert.ok(html.includes(TITLE), 'static fallback title is missing');
  assert.ok(html.includes('Dec 28, 2026'), 'static fallback date is missing');
  assert.ok(html.includes('20.42% tax'), 'static fallback excerpt is missing');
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
  check(`${ORIGIN}/blog/`, PUB_DATE);
});

test('sitemap.html advertises the guide and the current counts', () => {
  const html = read(path.join(ROOT, 'sitemap.html'));
  assert.ok(html.includes(`/blog/posts/${SLUG}`), 'sitemap.html missing the new guide');
  assert.match(html, /Blog &(?:amp;)? Guides <span class="total-pages">13 pages<\/span>/);
  assert.match(html, /Main Pages <span class="total-pages">10 pages<\/span>/);
  assert.match(html, /Last updated: December 28, 2026/);
});
