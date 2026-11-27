# Shramshakti Enterprises — website

Static marketing site for Shramshakti Enterprises (logistics + franchise), built with plain
HTML, CSS and vanilla JavaScript. No framework, no build step, no server-side code.

## Pages

| File | Purpose |
|------|---------|
| `index.html` | Home — positioning, services, network numbers, franchise teaser, FAQ |
| `about.html` | Company story, what we do, commitments, registered details |
| `services.html` | Road transportation, parcel & cargo, e-commerce, business support |
| `franchise.html` | Earnings, model, sample unit economics, partner rules, franchise FAQ, application form |
| `industries.html` | Sector coverage and how each sector is handled |
| `contact.html` | Phone, email, office, enquiry form, map |
| `privacy-policy.html` | Data, cookies, analytics and DPDP rights |
| `terms-and-conditions.html` | Quotes, bookings, prohibited goods, liability, jurisdiction |
| `refund-cancellation.html` | Cancellations, refunds, claims, franchise fees |
| `404.html` | Not-found page |

Supporting files: `css/style.css` (design system), `js/script.js` (nav, reveal, forms, events),
`analytics.js` (consent + GA4 / GTM / Meta Pixel), `sitemap.xml`, `robots.txt`,
`site.webmanifest`, `favicon.ico`, `og-image.jpg`, `assets/`.

`assets/` holds only files the browser actually requests. Original crops and the master logo
live in `../source-assets/`; `../tools/make_assets.py` rebuilds the served images, favicons and
OG image from them.

## Before going live

1. **Paste your tracking IDs** in `analytics.js`:

   ```js
   window.SHRAMSHAKTI_TRACKING = {
     ga4: "G-XXXXXXXXXX",
     gtm: "GTM-XXXXXXX",          // optional
     metaPixel: "123456789012345", // Meta Pixel
     googleAds: "",                // optional
     requireConsent: true
   };
   ```

   Nothing loads until the visitor accepts the cookie notice. Events fired from the site:
   `generate_lead` (form submit), `click_call`, `click_contact`, `faq_open`.
   `generate_lead` maps to Meta's `Lead`; call and WhatsApp clicks map to `Contact`.

2. **Add your Google Search Console / Merchant verification** meta tags in the `<head>` of each
   page if you need them (`<meta name="google-site-verification" ...>`).

3. **Check the contact details** used everywhere: `7208022622 / 7208022621`,
   `info@theshramshakti.com` and `contact@theshramshakti.com` (both addresses appear on the
   contact page), office address, and the "Mon–Sat, 10 am – 7 pm" line on the contact page.

4. **Have the three legal pages reviewed.** They describe standard practice (7-day damage
   claims, 7–10 working day refunds, liability per consignment note, Mumbai jurisdiction) but
   the windows, cancellation charges and franchise-fee wording must match your actual policy
   and franchise agreement before publication.

5. **Earnings figures** (₹60,000–1,00,000/month, ₹1–1.5 lakh billing, ₹72,000 sample profit)
   come from the franchise guide and are labelled indicative on the pages. Keep that
   disclaimer if the numbers change.

## Floating buttons, popup form and homepage extras

**Floating buttons** (every page): a horizontal row bottom-right — WhatsApp + Get a quote on
desktop, WhatsApp + Call on phones (the call icon is mobile-only, and the quote button is replaced
by the Enquire tab on small screens). An icon-only Instagram circle sits bottom-left. All are 52px
circles (46px on phones) with a staggered pop-in; WhatsApp and Call carry a pulsing halo,
Instagram a soft one. The Instagram href comes from `CONFIG.instagram`
in `script.js` (and from `SITE["instagram"]` in the markup for no-JS visitors).
Mobile shows the same icons without labels, plus an **Enquire** tab pinned to the left edge that
opens the same form. The old bottom action bar is gone.

**Social links** live in one place — the `CONFIG` object at the top of `script.js`:

```js
instagram: "",   // paste https://www.instagram.com/yourhandle and the button appears
facebook: "",    // optional; no button is rendered until this is set
```

**Enquiry popup** (`#enquiry-modal`) opens when:

1. the URL ends in `#form` or carries `?form` (e.g. `https://theshramshakti.com/#form`),
2. a visitor clicks any floating button or the mobile Enquire tab,
3. after 12 seconds on a first visit, or on desktop exit-intent, **unless** the browser has
   already submitted the form (`ss-lead-submitted`) or dismissed it in the last 7 days
   (`ss-lead-dismissed`).

Submitting marks the visit as converted, opens WhatsApp with the filled details, and closes the
popup. Timing and cooldown are `autoOpenDelay` / `autoOpenCooldownDays` in the same config.

**Testimonials** on the home page and the **India landmarks band** above the footer are
placeholders:

- `assets/img/testimonials/t1–t6.jpg` — 240×240 images, kept for when real photos arrive.
  The cards currently render initials instead, so these are not requested by the page.
- The six quotes and names in `tools/build_website.py` (`TESTIMONIALS`) are written as layout
  filler. Replace them with real, permissioned client feedback before publishing — the source
  carries a `PLACEHOLDER TESTIMONIALS` comment so it is easy to find.
- `assets/img/india-landmarks-road.webp` is the band background; the two bike WebPs
  (300×190) ride across it. Drop your own artwork in with the same names and ratios. The
  animation pauses on hover and stops entirely under `prefers-reduced-motion`.

## AI / LLM discovery files

- `llms.txt` — concise fact sheet (NAP, services, franchise economics, page index, caveats).
- `llms-full.txt` — expanded version with the full FAQ, policy windows and unit economics.
- `robots.txt` — allows every page for a named list of AI crawlers (GPTBot, OAI-SearchBot,
  ClaudeBot, PerplexityBot, Google-Extended, CCBot, Amazonbot and others) and blocks `/404.html`.
  Agents not listed fall under `User-agent: *`, which also allows the site.

Regenerate all three with `python3 tools/build_website.py`.

## Lead forms → Google Sheets

All three forms (popup, contact page, franchise page) share one field set: Full name, Email,
Mobile, Service (Courier Point / Logistics / B2B Solutions / Franchise Partnership),
Opportunity, Pincode, State.

**Setup (5 minutes):**

1. Create a Google Sheet, e.g. "Shramshakti Leads".
2. Extensions → Apps Script → paste `../google-apps-script/code.gs` (replacing the default code).
3. Optionally set `NOTIFY_EMAIL` at the top of the script to get an email per lead.
4. Deploy → New deployment → Web app. Execute as **Me**, access **Anyone**. Authorise, then copy
   the URL ending in `/exec`.
5. Open `js/form.js` and paste that URL into `SHEET_ENDPOINT`:

   ```js
   var SHEET_ENDPOINT = window.SHEET_ENDPOINT || "https://script.google.com/macros/s/AKfy…/exec";
   ```

6. Reload the site, submit a test enquiry, and check the sheet for the row.

The "Leads" tab, header row, column widths and date formatting are created on the first
submission. Columns: Timestamp, Name, Email, Contact, Service, Opportunity, Pincode, State,
Page, Source, UTM, Status.

What the endpoint does: validates the payload, rejects attempts that fill the hidden honeypot,
skips the same phone+service submitted twice within 2 minutes, guards against a cell being read
as a formula, and appends under a script lock so simultaneous submissions cannot collide.
`doGet` returns a small JSON health check — opening the `/exec` URL in a browser should show
`"ok": true`.

If `SHEET_ENDPOINT` is left blank the forms keep working: they fall back to opening WhatsApp with
the details filled in, so the site is never dead while you set the sheet up.

A successful submit marks the visitor as converted (`ss-lead-submitted`), fires the
`generate_lead` analytics event, and closes the popup automatically.

### If leads do not appear in the sheet

Check in this order — the first one is the usual culprit:

1. **Open the `/exec` URL in an incognito window.** It must return JSON like
   `{"ok":true,"service":"Shramshakti lead endpoint",...}`.
   A Google sign-in page or HTTP 401 means the deployment is not public:
   Apps Script → **Deploy → Manage deployments → edit (pencil)** →
   *Execute as*: **Me**, *Who has access*: **Anyone** → Deploy.
   The URL stays the same, so nothing needs changing in `js/form.js`.
2. **Script bound to the sheet?** If you created the Apps Script from
   script.google.com instead of the sheet's *Extensions → Apps Script*, set
   `SPREADSHEET_ID` at the top of `code.gs`, otherwise `getActiveSpreadsheet()` is null.
3. **Check the sheet name.** The row goes to the tab named `Leads` in the bound spreadsheet.
   `SPREADSHEET_ID` / the binding decides which file — confirm you are looking at that file.
4. **Run `testWrite()`** from the Apps Script editor. If it logs a row count, the sheet side works
   and the problem is only the web app access setting.
5. **Executions log** (Apps Script → Executions) shows every `doPost`/`doGet` call with errors.

The site verifies each submission: after posting, it asks the script
(`?check=1&callback=…`) whether the phone number landed in the last 15 minutes, then says "saved".

**Rows appear in the sheet but the form says it could not confirm** → the deployed version is
older than `code.gs`. Saving the file is not enough:
Deploy → **Manage deployments** → pencil → **Version: New version** → Deploy.
Until you do, the site degrades gracefully and says "your enquiry has been sent" (green) instead
of claiming a verified save, and logs the reason to the console.

If the endpoint is unreachable or returns a login page, the form shows a call/WhatsApp fallback
so a lead is never lost.

## Local preview

```bash
cd website
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploying

Upload the contents of `website/` to your web root (Hostinger, cPanel, Nginx, Netlify, any
static host). `www.theshramshakti.com` currently shows a Hostinger parked-domain page, so the
domain has to be pointed at the hosting account and the files uploaded there.

Set these headers/caching rules if the host allows it:

- `css/*.css`, `js/*.js`, images and fonts: `Cache-Control: public, max-age=31536000, immutable`
- HTML: `Cache-Control: public, max-age=600`
- 404: serve `404.html`
- Redirect `http` → `https` and non-www → `www` (canonicals use `https://www.theshramshakti.com`)

After publishing: submit `https://www.theshramshakti.com/sitemap.xml` in Google Search Console
and set the same URL as the primary property.

## Regenerating pages

The HTML is generated from `../tools/build_website.py` and `../tools/site_layout.py`, which
keep the head, navigation, footer and schema markup consistent across pages:

```bash
python3 tools/build_website.py     # from the project root
python3 tools/make_assets.py       # favicons, OG image, hero crops
```

Edit those scripts for structural changes, or edit the HTML directly for one-off copy changes.
Both stay valid — just don't regenerate over hand edits you want to keep.

## Folder structure

```
website/                    <- repo root, deploy this folder as-is
├── index.html  about.html  services.html  franchise.html
├── franchise-calculator.html  industries.html  contact.html
├── privacy-policy.html  terms-and-conditions.html  refund-cancellation.html
├── 404.html
├── css/
│   ├── fonts.css           @font-face for the self-hosted fonts
│   ├── style.css           tokens, layout, components
│   ├── components.css      interactive layer: floaters, modal, testimonials, band
│   └── app.min.css         generated — the only stylesheet the pages link
├── js/
│   ├── script.js           nav, reveal, marquee, floaters, modal triggers
│   ├── form.js             validation + Google Sheets POST
│   ├── countup.js          stat counters
│   ├── calculator.js       franchise income calculator
│   └── analytics.js        consent gate + GA4 / Meta Pixel loader
├── assets/
│   ├── fonts/              Inter + Plus Jakarta Sans (woff2, latin + latin-ext)
│   ├── icons/              app icons, favicons, apple-touch-icon
│   └── img/                logo, hero, depot, band, bikes, screenshots
│       └── testimonials/   archived avatars, unused while cards show initials
├── favicon.ico  og-image.jpg  site.webmanifest
├── sitemap.xml  robots.txt  llms.txt  llms-full.txt
├── .htaccess               gzip, caching, security headers
└── README.md
```

Everything the browser requests sits under `css/`, `js/` or `assets/`; HTML lives at the root so
URLs stay clean (`/services.html`, not `/pages/services.html`).

## Performance pipeline

Everything below is automated; nothing here needs to be done by hand.

| Command | What it does |
|---|---|
| `python3 tools/build_website.py` | Regenerates every HTML page. It also rebuilds `css/app.min.css` and re-stamps the `?v=` asset hash. |
| `python3 tools/optimize.py` | Standalone CSS build: merges `css/fonts.css` + `css/style.css` + `css/components.css` into `css/app.min.css`. |
| `python3 tools/make_assets.py` | Logo, OG image, favicons, hero crops. |
| `python3 tools/make_placeholders.py --force` | Regenerates placeholder art. Refuses to run without `--force`, so it cannot overwrite the real artwork. |

Edit files in `css/` — never `css/app.min.css`, which is generated.

### Images

`picture()` in `build_website.py` picks whichever WebP widths exist on disk
(`-900.webp`, `-1200.webp`, full) and falls back to the JPG. To add a new photo,
export the JPG plus the variants next to it:

```bash
convert source.png -resize 1600x -strip -quality 74 photo.webp
convert source.png -resize 1200x -strip -quality 74 photo-1200.webp
convert source.png -resize  900x -strip -quality 74 photo-900.webp
convert source.png -resize 1600x -strip -quality 78 -interlace Plane photo.jpg
```

### Fonts

Self-hosted in `assets/fonts/` (latin + latin-ext subsets of Inter and Plus Jakarta
Sans), declared in `css/fonts.css`. No request goes to Google, which removes two
round-trips from first paint. Font files are content-addressed by name, so replacing
one needs a rename to bust caches.

### Loading behaviour

- `#boot` — page skeleton with a shimmer, inlined in `<head>` so it paints on the
  first frame. Removed 50 ms after `DOMContentLoaded` (hard cap 1.4 s).
- Below-fold images sit in `.split__media` shells that shimmer until the image
  decodes, then fade in.
- `content-visibility: auto` on below-fold sections so only the visible area is
  laid out and painted first.
- All reveals use the `translate` property, so they never fight the card float or
  hover transforms.

### Deployment

`/website/.htaccess` enables gzip, one-year immutable caching for hashed assets and
sane security headers on Apache/LiteSpeed hosts. Without compression the 3G numbers
below roughly triple.
