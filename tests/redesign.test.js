'use strict';

/**
 * Redesign regression gate.
 *
 * Keeps the editorial redesign honest: semantic markup, keyboard-accessible
 * FAQ, real links, no invented credibility, no decorative clutter, preserved
 * form/SEO contracts, and responsive safeguards in the shared CSS.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const HTML_PAGES = [
  'index.html',
  'about.html',
  'contact.html',
  'partners.html',
  'privacy.html',
  'sitemap.html',
  '404.html',
  'pages/services.html',
  'pages/pricing.html',
  'pages/how-it-works.html',
  'pages/faq.html',
  'pages/affiliate-disclosure.html',
  'blog/index.html',
  ...fs.readdirSync(path.join(ROOT, 'blog', 'posts')).filter((f) => f.endsWith('.html')).map((f) => `blog/posts/${f}`)
];

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/u;

test('shared navigation includes core links and exact pinned CTA', () => {
  const main = read('assets/js/main.js');
  assert.match(main, /<a href="\/pages\/pricing"[^>]*>Pricing<\/a>/);
  assert.match(main, /<a href="\/pages\/faq"[^>]*>FAQ<\/a>/);
  assert.match(main, /<a href="\/contact" class="nav-cta">Get a Quote<\/a>/);
  assert.match(main, /aria-current', 'page'/);
  assert.match(main, /aria-label="Open menu" aria-expanded="false"/);
  assert.match(main, /aria-controls="navLinks"/);
});

test('FAQ triggers get aria-controls and full keyboard support', () => {
  const main = read('assets/js/main.js');
  assert.match(main, /question\.setAttribute\('aria-controls', answer\.id\)/);
  assert.match(main, /function setupFAQ\(\)/);
  assert.match(main, /e\.key !== 'Enter' && e\.key !== ' ' && e\.key !== 'Spacebar'/);
  assert.match(main, /role', 'button'/);
  assert.match(main, /tabindex', '0'/);
});

test('all 14 fake article card links are real anchors', () => {
  const posts = fs.readdirSync(path.join(ROOT, 'blog', 'posts')).filter((f) => f.endsWith('.html'));
  let converted = 0;
  for (const f of posts) {
    const html = read(`blog/posts/${f}`);
    assert.ok(!/role="link"/.test(html), `${f} still has fake links`);
    assert.ok(!/onclick="window\.location\.href/.test(html), `${f} still uses onclick navigation`);
    assert.ok(!/style=/.test(html), `${f} still has inline styles`);
    converted += (html.match(/<a class="card blog-card" href=/g) || []).length;
  }
  assert.ok(converted >= 8, 'real blog-card anchors missing');
});

test('articles keep FAQ parity markup while styling is normalized', () => {
  const posts = fs.readdirSync(path.join(ROOT, 'blog', 'posts')).filter((f) => f.endsWith('.html'));
  for (const f of posts) {
    const html = read(`blog/posts/${f}`);
    assert.match(html, /<div class="faq-question"[^>]*>[\s\S]*?<span aria-hidden="true">/, `${f} FAQ structure changed`);
  }
});

test('no emoji icons on visible design surfaces', () => {
  for (const rel of HTML_PAGES) {
    const html = read(rel).replace(/<script[\s\S]*?<\/script>/g, ' ');
    assert.ok(!EMOJI.test(html), `${rel} contains emoji`);
  }
});

test('design system is flat, editorial and responsive', () => {
  const css = read('assets/css/style.css');
  assert.ok(!/linear-gradient/i.test(css), 'no gradients');
  assert.ok(!/glassmorphism/i.test(css), 'no glassmorphism');
  assert.ok(!/backdrop-filter/i.test(css), 'no glass effects');
  assert.ok(!/purple/i.test(css), 'no purple');
  assert.match(css, /--color-ink-900:\s*#0b1f3a/);
  assert.match(css, /--color-beni-600:\s*#b5121b/);
  assert.match(css, /--color-kinari-100:\s*#f7f5ef/);
  assert.match(css, /:focus-visible[\s\S]*outline:\s*3px/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(max-width: 980px\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /@media \(max-width: 380px\)/);
  assert.match(css, /overflow-x:\s*clip/);
  assert.match(css, /minmax\(min\(100%,/);
  assert.match(css, /@media print/);
  assert.match(css, /\.page-header\s*\{/);
  assert.match(css, /\.section-alt\s*\{/);
  assert.match(css, /\.scope-list\s*\{/);
  assert.match(css, /\.process-grid\s*\{/);
});

test('honest conversion paths and no invented credibility', () => {
  const home = read('index.html');
  assert.ok(home.includes("Moving out in Japan? Let's make the practical part easier."));
  assert.ok(home.includes('Practical guidance and connections to suitable local service providers for furniture disposal, appliance recycling and moving-related needs.'));
  assert.ok(home.includes('Explore Services'));
  assert.ok(home.includes('Get a Quote'));
  assert.ok(home.includes('href="/contact"'));
  assert.ok(!/testimonial|star rating|official partner|nationwide service|certified|insured/i.test(home.replace(/not a\b|no invented[\s\S]*?\./gi, '')));

  const partners = read('partners.html');
  assert.ok(partners.includes('dineshbista123@outlook.com'));
  assert.ok(partners.includes('Move Out Japan - Partnership Enquiry'));
  assert.ok(!/commission rate of|¥\d/.test(partners));
});

test('contact form contract remains intact', () => {
  const contact = read('contact.html');
  assert.match(contact, /<form id="priceCheckForm" onsubmit="return handleSubmit\(event\)" action="https:\/\/formsubmit\.co\/bistadinesh642@gmail\.com" method="post" novalidate>/);
  assert.match(contact, /id="formStatus" class="form-status" role="alert" aria-live="assertive"/);
  assert.match(contact, /class="hp-field" aria-hidden="true"/);
  assert.match(contact, /id="website" name="_honey" tabindex="-1"/);
  assert.match(contact, /name="_subject" value="Move Out Japan - New quote request"/);
  assert.match(contact, /name="submission_type" value="Quote request"/);
  assert.match(contact, /name="source_page" value="\/contact"/);
  assert.match(contact, /id="name" name="name"[^>]*maxlength="100"/);
  assert.match(contact, /id="email" name="email"[^>]*maxlength="254"/);
  assert.match(contact, /id="items" name="items"[^>]*maxlength="2000"/);
  assert.match(contact, /id="formError"/);
  assert.match(contact, /id="emailFallback"[^>]*href="mailto:/);
  assert.match(contact, /id="confirmationNote" style="display:none;/);
  assert.match(contact, /\/assets\/js\/quote-form\.js/);
  assert.ok(contact.indexOf('/assets/js/quote-form.js') < contact.indexOf('/assets/js/main.js'));
  assert.ok(!/_captcha['"]?\s*[:=]\s*['"]?false/i.test(contact));
});
