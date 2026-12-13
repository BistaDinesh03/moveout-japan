# Move Out Japan — Development Documentation

Technical reference for contributors. Business positioning lives in
[`README.md`](../README.md) and on the site's About page; this document covers
only architecture, routing, the contact form, testing and deployment.

## Architecture

Fully static site: no server runtime, database, authentication, build step or
bundler, and no `package.json`. Three things happen at runtime, all in the
browser:

1. **Header/footer injection** — `assets/js/main.js` writes the shared
   navigation and footer into `<div id="site-header">` / `<div id="site-footer">`.
   *Consequence: without JavaScript there is no navigation or footer.*
2. **Client-side blog catalogue** — `BLOG_POSTS` in `main.js` drives the blog
   preview, listing and search, mirrored by server-rendered fallback cards in
   `blog/index.html` (tests require the two to match exactly). Articles are
   plain HTML files under `blog/posts/`.
3. **Quote form** — `assets/js/quote-form.js` validates input, then `main.js`
   delivers it through FormSubmit.

### Two JavaScript modules

| File | Responsibility | Runs in Node? |
|------|----------------|---------------|
| `assets/js/quote-form.js` | Pure validation + submission orchestration. Contains no DOM access and no reference to any email provider. | Yes |
| `assets/js/main.js` | DOM behaviour, header/footer injection, blog rendering, FormSubmit transport | No (needs `document`) |

`quote-form.js` cannot send email on its own: delivery only happens through a
`transport` function the caller injects. The browser injects the real
FormSubmit transport; tests inject a mock. This is what makes the test suite
safe to run.

On load the site requests only Google Fonts (Inter). The display serif,
Source Serif 4, is self-hosted from `assets/fonts/` (latin variable woff2,
SIL OFL 1.1 — see `assets/fonts/SourceSerif4-OFL.txt`).

## Project structure

```
moveout-japan/
├── index.html                 Homepage
├── about.html                 About page                  → /about
├── contact.html               Quote form page            → /contact
├── partners.html              Partnership enquiries      → /partners
├── privacy.html               Privacy notice             → /privacy
├── 404.html                   Not-found page
├── sitemap.html               Human-readable sitemap     → /sitemap
├── sitemap.xml                XML sitemap
├── robots.txt                 Allow-all + sitemap pointer
├── _headers                   Cloudflare Pages response headers (incl. CSP)
├── _redirects                 Internal-path guards + short-URL rewrites
├── functions/_middleware.js   Backstop guard for percent-encoded internal paths
├── google8ffd0ae5f931d1e6.html  Google Search Console verification
├── assets/
│   ├── css/style.css          Single stylesheet (design tokens in :root)
│   ├── fonts/                 Self-hosted Source Serif 4 (woff2 + OFL text)
│   └── js/
│       ├── quote-form.js      Validation + submission core (pure, testable)
│       └── main.js            DOM behaviour, catalogue, FormSubmit transport
├── blog/
│   ├── index.html             Blog listing + client-side search
│   └── posts/                 10 articles, one HTML file each
├── pages/                     services, pricing, how-it-works, faq, affiliate-disclosure
├── docs/DEVELOPMENT.md        This document
├── favicon/                   Icons + site.webmanifest
├── tests/                     Regression tests (node --test, no packages)
└── scripts/                   Local preview server (no packages)
```

## URL and routing rules

Cloudflare Pages automatically 308-redirects `/path.html` to `/path` and
serves the extensionless URL directly. Two consequences:

- **Canonical URLs are extensionless.** `rel="canonical"`, `og:url`,
  `sitemap.xml`, breadcrumb schema and every internal link must use
  `/pages/pricing`, not `/pages/pricing.html` — otherwise the canonical tag
  points at a URL that redirects.
- **Never write a `_redirects` rule whose target normalises back to its own
  source.** The original `/contact → /contact.html 200` rule did exactly that
  and produced an infinite 308 loop that made every contact CTA dead.
  `contact.html` is served at `/contact` natively, so no rule exists — or is
  allowed — for it. `tests/routes.test.js` pins this.

`_redirects` also 301s internal paths (`/tests`, `/scripts`, `/research`,
`/functions`, `/README.md`, `/.gitignore`, `/_routes.json`, plus wildcards)
to `/`, because Cloudflare Pages publishes the repository root. Targets are
`/` rather than `/index.html` because Cloudflare normalises the latter and
discards loop-risk rules. `functions/_middleware.js` is the backstop for
percent-encoded spellings that redirect matching cannot see.

Short-URL 200 rewrites: `/how-it-works`, `/services`, `/pricing`, `/faq`
(→ `/pages/*.html`) and `/blog` (→ `/blog/index.html`). Canonicals always
point at the long `/pages/…` form (and `/blog/` with trailing slash).

`404.html` is served with a genuine HTTP 404 status provided the project's
"Single Page Application (SPA) fallback" setting is disabled in the
Cloudflare dashboard. That setting is not stored in this repository.

## Contact form setup

The quote form posts to FormSubmit. The receiving address is public by
design (it appears in the form action); **no API key, token or secret is
stored in this repository**.

| Purpose | Value |
|---------|-------|
| Native form action (no-JS fallback) | `https://formsubmit.co/bistadinesh642@gmail.com` |
| AJAX endpoint used by `main.js` | `https://formsubmit.co/ajax/bistadinesh642@gmail.com` |
| Reply-To | The visitor's validated email, sent as FormSubmit's `_replyto` field |
| Subject | `Move Out Japan - New quote request`, sent as `_subject` |
| Spam protection | FormSubmit CAPTCHA stays enabled (no `_captcha=false` anywhere); the `_honey` honeypot field is also checked locally before sending |

**One-time activation (cannot be done from this repo):** submit the form once
from the live site and confirm the activation email sent to the receiving
inbox. Until that is completed, FormSubmit will not deliver messages. Tests
never send a live submission.

Input limits are enforced by `quote-form.js` (`LIMITS`) and mirrored as
`maxlength` attributes in `contact.html`; keep the two in sync (tests do):

| Field | Rule |
|-------|------|
| `name` | 1–100 chars after trim |
| `email` | 5–254 chars after trim, one `@`, dotted TLD of ≥2 chars, no whitespace |
| `location` | Must be one of `ALLOWED_LOCATIONS` in `quote-form.js`, mirrored by the `<option>` values in `contact.html` |
| `items` | 5–2000 chars after trim |

The form does not accept file uploads. `tests/formsubmit.test.js`,
`tests/quote-form.test.js` and `tests/email-safety.test.js` pin the endpoint,
fields, script order (`quote-form.js` before `main.js`) and the no-network
guarantee for tests.

## Testing

Tests use **only the Node.js built-in test runner**. No packages are
installed, and there is no `package.json`.

```powershell
# Run the whole suite (282 tests at time of writing)
node --test

# Run one file
node --test tests/quote-form.test.js
```

> `node --test tests/` (pointing at the directory) does **not** work — Node
> tries to load `tests` as a module and exits with `Cannot find module`.
> Run bare `node --test` from the repository root instead; it discovers all
> test files automatically.

| File | What it covers |
|------|----------------|
| `tests/quote-form.test.js` | Validation rules, boundary/overlong/malformed input, mocked delivery success & failure, duplicate-submission guard |
| `tests/email-safety.test.js` | Proves the form core cannot reach the live email provider; tests make no network calls |
| `tests/formsubmit.test.js` | FormSubmit endpoints, recipient, `_replyto`/`_subject`/hidden fields, honeypot, CAPTCHA never disabled |
| `tests/blog.test.js` | Every `BLOG_POSTS` slug has a real, non-empty article file (and vice versa); no 0-byte files |
| `tests/routes.test.js` | `_redirects` sanity (no self-loop, nothing for `/contact`), internal-path guard, real 404, every internal link resolves and is extensionless, security headers/CSP, manifest/icons, `main.js` ↔ HTML element-ID contract |
| `tests/seo-indexing.test.js` | Static blog fallback == `BLOG_POSTS`, one correct canonical per page, unique titles, JSON-LD validity, robots/sitemap wiring |
| `tests/sitemap.test.js` | Every sitemap URL maps to a real file; canonical origin; ISO `lastmod` dates |
| `tests/site-audit.test.js` | Breadcrumb↔canonical agreement, banned unverified claims, FAQ parity in every article, pinned per-URL `lastmod` map |
| `tests/redesign.test.js` | Flat editorial CSS system (no gradients/glass/emoji), pinned breakpoints, FAQ keyboard support, form contract |
| `tests/redesign-phase-ab.test.js` | Operating-model wording, About page discovery, photo-process wording, partners licence table, self-hosted serif |
| `tests/branding-contact.test.js` | Brand assets/manifest, homepage headline/CTAs, public contact details, honeypot pre-check |
| Per-article suites (`deposit-deductions`, `moving-checklist`, `moving-to-japan`, `hiring-foreign-employees`, `japan-2027`, `japan-relocation-business-opportunity`, `leaving-japan-2027-disposal`) | Each article's metadata, schema vs visible FAQ parity, verified-source allow-lists, internal links, catalogue/sitemap integration, exact post counts |
| `tests/partners.test.js` | Partners page + disclosure: metadata, schema, no rates/promises, sitemap, footer links |

**Email safety:** no test can send email. `quote-form.js` contains no
reference to any email provider or network API, and `main.js` cannot be
loaded in Node because it requires `document`. `tests/email-safety.test.js`
asserts both facts and runs with `globalThis.fetch` replaced by a function
that throws.

Note for editors: many tests pin exact copy, dates, counts and `lastmod`
values. When content changes, update the matching pins in the same commit —
`tests/site-audit.test.js` holds the per-URL `lastmod` map.

## Local preview

```powershell
node scripts/serve-local.js          # http://127.0.0.1:8080
node scripts/serve-local.js --port=3000
```

A dependency-free static server that also parses `_headers` and `_redirects`
(and returns real 404s), so response headers and routing can be inspected
before deploying. It imports only `node:http`, `node:fs`, `node:path` and
`node:url`, does not run JavaScript, and cannot send email.

## Deployment

Pushing to `main` on the GitHub repository deploys the site through the
connected Cloudflare Pages project. There is no build step.

**After any deploy, verify:**

```powershell
# 1. Contact page must not redirect more than once
curl.exe -s -o NUL -w "%{http_code} %{num_redirects}`n" -L --max-redirs 5 "https://moveoutjapan.pages.dev/contact"
# PASS = "200 0" or "200 1"

# 2. Unknown URL must return a real 404
curl.exe -s -o NUL -w "%{http_code}`n" "https://moveoutjapan.pages.dev/definitely-not-a-page"
# PASS = 404   FAIL = 200

# 3. Security headers must be present
curl.exe -s -o NUL -D - "https://moveoutjapan.pages.dev/" | Select-String -Pattern '^(content-security-policy|strict-transport|x-frame|permissions-policy)'
# PASS = all four present
```

## Known limitations

Documented rather than hidden:

- **Client-side validation is not a security boundary.** FormSubmit is
  called straight from the browser, so its endpoint can be invoked directly
  by anyone. Spam filtering relies on FormSubmit's CAPTCHA and honeypot.
  Server-side validation and rate limiting would require a Cloudflare Pages
  Function or Worker — an architectural change.
- **Navigation and footer require JavaScript** (injected by `main.js`). The
  blog listing has a server-rendered fallback; the header/footer do not.
- **The site claims no analytics and runs none** (see `privacy.html`).
  Privacy is preserved at the cost of having no traffic data.
- **Trusted content relies on tests, not review tooling.** FAQ/schema
  parity, canonicals, sitemap coverage and the form contract are enforced
  by the suites above; keep them green on every content change.
