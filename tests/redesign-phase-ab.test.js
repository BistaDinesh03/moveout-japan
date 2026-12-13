'use strict';

/**
 * Regression gate for the Phase A+B brand/content redesign:
 * honest operating model (guidance + provider connections, no regulated
 * waste collection by Move Out Japan itself), approved homepage H1/CTAs,
 * enquiry-first photo process, the new About page, partners licence
 * distinction, and the self-hosted display serif.
 *
 * No Terms page is created: operating terms have not been confirmed.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://moveoutjapan.pages.dev';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('the About page exists with the approved independent-project wording', () => {
  const html = read('about.html');
  assert.match(html, /<link rel="canonical" href="https:\/\/moveoutjapan\.pages\.dev\/about">/);
  assert.match(html, /<h1[^>]*>About Move Out Japan<\/h1>/);
  assert.ok(html.includes('independently operated project'), 'independent-project wording missing');
  assert.ok(html.includes('does not itself perform regulated waste collection'),
    'operating-model boundary missing');
  assert.ok(html.includes('href="/contact"'), 'About page must link to the quote enquiry');
  assert.ok(html.includes('href="/partners"'), 'About page must link to partners');
  assert.ok(!/company registration|registered office|our employees|our staff of/i.test(html),
    'no invented company details on the About page');
});

test('the About page is discoverable: footer, sitemap.xml and sitemap.html', () => {
  const main = read('assets/js/main.js');
  assert.ok(main.includes('href="/about"'), 'footer must link to About');
  const xml = read('sitemap.xml');
  assert.ok(xml.includes(`<loc>${ORIGIN}/about</loc>`), 'sitemap.xml missing /about');
  const block = xml.split(/<url>/).find((b) => b.includes(`<loc>${ORIGIN}/about</loc>`));
  assert.match(block, /<lastmod>\s*2026-12-13\s*<\/lastmod>/);
  const html = read('sitemap.html');
  assert.ok(html.includes('href="/about"'), 'sitemap.html missing /about');
  assert.match(html, /Main Pages <span class="total-pages">10 pages<\/span>/);
});

test('hosted /docs/* answers 404 while the repository file stays in place', () => {
  const redirects = read('_redirects');
  assert.match(redirects, /^\/docs\/\*\s+\/404\.html\s+404$/m,
    'expected a /docs/* -> /404.html 404 rule in _redirects');
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/DEVELOPMENT.md')),
    'docs/DEVELOPMENT.md must remain in the repository (GitHub)');

  const readme = read('README.md');
  assert.ok(readme.includes('](docs/DEVELOPMENT.md)'), 'README must link to docs/DEVELOPMENT.md');
});

test('no Terms page was invented', () => {
  assert.ok(!fs.existsSync(path.join(ROOT, 'terms.html')),
    'a Terms page must not be created until operating terms are confirmed');
});

test('the homepage carries the approved H1, supporting line and service CTAs', () => {
  const html = read('index.html');
  assert.ok(html.includes("<h1 id=\"hero-heading\">Moving out in Japan? Let's make the practical part easier.</h1>"),
    'approved H1 missing');
  assert.ok(html.includes('Practical guidance and connections to suitable local service providers'),
    'approved supporting line missing');
  assert.ok(html.includes('<a href="/contact" class="cta-btn">Get a Quote</a>'), 'primary CTA missing');
  assert.ok(html.includes('<a href="/pages/services" class="cta-btn cta-btn-outline">Explore Services</a>'),
    'secondary CTA missing');
  assert.ok(html.includes('href="/about"'), 'homepage must link to About');
  assert.ok(html.includes('does not itself perform regulated waste collection'),
    'operating-model boundary missing on the homepage');
});

test('service pages state who performs the work and never claim our own licence', () => {
  const services = read('pages/services.html');
  assert.ok(services.includes('does not itself perform regulated waste collection'),
    'services page must state the operating model');
  assert.ok(services.includes('Performed by:'), 'services page must label who performs each service');
  assert.ok(!/including freon gas recovery/i.test(services),
    'services page must not claim freon recovery as our own work');

  const disposal = read('blog/posts/how-to-dispose-furniture-japan.html');
  assert.ok(!/are licensed to handle these items/i.test(disposal),
    'the unverified licence claim must stay removed');
  assert.ok(!/Best for Foreigners/i.test(disposal), 'promotional heading must stay removed');
  assert.ok(!/stress-free/i.test(disposal), 'promotional phrasing must stay removed');
  assert.ok(disposal.includes('does not itself perform regulated waste collection'),
    'disposal guide must state the operating model');
});

test('the photo process is enquiry-first everywhere it is promised', () => {
  for (const rel of ['contact.html', 'pages/services.html', 'pages/pricing.html', 'pages/how-it-works.html', 'index.html']) {
    const html = read(rel);
    assert.match(html, /does not take (photo uploads|uploads)|cannot take photo attachments/i,
      `${rel} must state the form takes no uploads`);
  }
  const contact = read('contact.html');
  assert.match(contact, /may request them afterwards by email or LINE/i);
  assert.ok(!/send (us )?photos/i.test(contact), 'contact page must not promise photo upload');
});

test('the partners page distinguishes licence types by activity', () => {
  const partners = read('partners.html');
  assert.match(partners, /general-waste licence/i);
  assert.match(partners, /does not authorise/i);
  assert.match(partners, /agreed individually/i);
  assert.ok(!/commission rate of|¥\d/.test(partners), 'no commission rates or prices on the partners page');
});

test('the display serif is self-hosted and first in the display stack', () => {
  const css = read('assets/css/style.css');
  assert.match(css, /@font-face\s*\{[^}]*font-family:\s*"Source Serif 4"/s, 'Source Serif 4 @font-face missing');
  assert.match(css, /--font-display:\s*"Source Serif 4"/, 'display stack must lead with Source Serif 4');
  const file = path.join(ROOT, 'assets/fonts/source-serif-4-latin.woff2');
  assert.ok(fs.existsSync(file), 'self-hosted serif file missing');
  const buf = fs.readFileSync(file);
  assert.equal(buf.toString('ascii', 0, 4), 'wOF2', 'serif file must be woff2');
  assert.ok(buf.length > 20000 && buf.length < 300000, `serif file size ${buf.length} implausible`);
  assert.ok(fs.existsSync(path.join(ROOT, 'assets/fonts/SourceSerif4-OFL.txt')),
    'OFL licence text must ship with the font');
});
