# Scarlet FX Studio — project notes

Website for the owner's handmade **special effects makeup, prosthetics & hair appliances** (silicone prosthetics, scars/wounds, creature pieces, wigs, facial hair). Audiences: **production companies**, **cosplayers**, **personal projects** (Halloween, shoots, hobby). Custom orders are a core offering.

- Repo: https://github.com/JimHal/ProjectScarletFxStudio (public, branch `main`, `gh` is logged in). Push only when the owner asks.
- Live site: https://scarletfxstudio.com via GitHub Pages from `main` (HTTPS enforced). Every push to `main` goes live within a minute.
- Domain: scarletfxstudio.com (bought at Papaki), set in the `CNAME` file for GitHub Pages.
- Contact: scarletfxstudio@gmail.com · Instagram @scarletfxstudio · Studio: Katerini, Greece · By appointment.

## Stack & files
Plain HTML/CSS/JS, no build step, hash-routed single page app (GitHub Pages friendly).
- `index.html`: shell: header, side panel, search overlay, footer.
- `css/styles.css`: all styles; colours/fonts as variables at top (`--scarlet #d3203a`, dark bg `#0f0d0d`, text `#efe9e4`; fonts Cormorant Garamond + Inter).
- `js/data.js`: CATEGORIES, DISPLAYS, and fallback PRODUCTS (examples, shown only if the database can't be reached; `price: null` = "Price on request").
- `js/app.js`: router (`#/`, `#/products[/cat[/sub]]`, `#/product/:id`, `#/custom[/:id]`, `#/displays`, `#/profile`, `#/reset-password`, `#/admin`, `#/about`, `#/contact`), page views, transitions, side panel, search, account + admin pages.
- `js/intro.js`: opening intro (loaded first in `<body>`): dark screen with only the logo (wordmark + FX + STUDIO) large in the centre, "Scroll to enter"; scrolling (wheel/touch/keys, scroll locked meanwhile) rips three wolf-claw tears through it (real holes cut with `clip-path: path(evenodd …)`, ragged edges, soft scarlet glow along the edges (no hard line), dark shadow inside; the home page shows through), then the screen breaks into 4 pieces along the tears. Skip intro button, Esc skips. Plays every time the site is opened on `#/` with no query string (owner's choice; not when navigating back to home inside the site). On desktop only (mouse/trackpad, `(hover: hover) and (pointer: fine)`), it also comes back in reverse when the visitor is resting at the top of the home page and scrolls up again; not on phones/tablets, where pulling down at the top must keep refreshing the page (scroll down to tear it open again; a small pull that stops near the end closes by itself). Never with reduced motion. Styles at the end of `styles.css`.
- `js/config.js`: Supabase Project URL + anon/publishable key. While empty the site runs as a preview (forms/sign-in only show a message, `#/admin` is 404).
- `js/backend.js`: `Backend` object wrapping supabase-js (loaded from jsDelivr CDN): auth (PKCE; email links use `?token_hash=…&type=…` handled by `verifyOtp`), profiles, custom requests, request photos, admin queries, products (shop + admin; photos shrunk in the browser to max 1800px WebP/JPEG before upload).
- `supabase/schema.sql`: tables `profiles` (role client/admin) and `custom_requests` (status new/in_progress/done, private `admin_note`), private storage bucket `request-photos`, RLS + column grants. `supabase/products.sql`: table `products` (text slug id, category, price null = on request, summary, details[], audience[], photos[] with first = main, published) + public bucket `product-photos` (admin-only writes), seeded with the 8 example products. `supabase/SETUP.md`: owner's step-by-step setup (SMTP via Gmail app password, email templates, make admin).
- `images/scarlet-wordmark.png`: hand-drawn "Scarlet" lettering (off-white, transparent), used in header and footer logo next to red italic "FX" and "STUDIO".
- `images/logo-figure.webp`: owner's coloured illustration (no text), cut out on transparent bg, used in the home hero with a CSS `drop-shadow` scarlet glow.
- `images/logo-full.png`: owner's original black-and-white full logo (not used yet).
- `exports/scarlet-fx-studio-logo.png`: 2000×2500 export of the illustration + glow + wordmark on dark bg (not committed).

## Design decisions (keep these)
- Minimal, dark, scarlet accent; smooth fade/slide transitions between pages; scroll reveals; respects reduced motion.
- Must work well on phones and tablets (check at 390px, 820px and 1440px).
- Header: side-panel button + Products + Custom Orders on the left, logo in the centre, Displays + Search + My Profile on the right (icons only on mobile).
- Side panel categories: All Prosthetics, Hair Pieces, Custom Orders, Displays. Subcategories are supported via `subcategories` in data.js (to be added later).
- Hero heading: "Special effects / makeup, / *prosthetics & hair* / appliances." Red italic on "prosthetics & hair", upright "&", fixed line breaks on wide screens only. No intro paragraph.
- Audience section: white caps h2 "Made for every kind of creation on and off set"; cards with red headings (Production companies, Cosplayers, Personal Project), no numbering, links aligned at the bottom.
- Use the wording "Lifecast/Scan" (not "Lifecast").
- Opening intro: no illustration, just the logo, which gets torn. Tears are wolf-claw rips through the page outlined only by a soft scarlet glow, no hard line (not solid red lines; the owner rejected clean red cuts). No loading screen or % counter, short scroll (~1.3 screens).
- Footer tagline: "Special effects makeup, prosthetics & hair appliances."

## Not done yet
- Real products, prices and photos; product subcategories.
- Backend: accounts, client dashboard, custom-order form and admin inbox are **live** since 2026-12-12. Supabase project "ScarletFx Project" (own organization ScarletFxStudio, separate from the owner's OMproject), schema applied, Gmail SMTP + email templates set, scarletfxstudio@gmail.com is admin. Admin **Products** tab (add/edit/hide/delete, prices, multiple photos) built 2026-12-14; the shop loads published products from the database at start-up (falls back to data.js examples on error). Owner must run `supabase/products.sql` (SETUP.md step 10). Still to build: checkout.
- New-request email to the owner: **live since 2026-12-14** (`supabase/functions/notify-new-request/index.ts` Edge Function sending via Gmail SMTP 465 with nodemailer; `supabase/notify.sql` trigger using pg_net + vault secret `notify_secret`, header `x-notify-secret`, plus the public `apikey` header which Supabase requires even with Verify JWT off). The function uses its own Gmail app password, separate from the one in Auth SMTP settings (don't delete either). Wrong secret → 403; Supabase's example code answers "Hello …". Never commit the secret.
- About page text is a placeholder for the owner's story.
- Meta description in `index.html` still uses older wording.

## Backend plan (proposed 2026-12-12; owner chose to start with admin/client accounts + email auth)
- Keep the site on GitHub Pages; add **Supabase** (free plan) for sign-in, database, photo storage and small server functions.
- Order: 1) admin login + manage products/prices/photos from an admin page; 2) client accounts + custom-order requests with reference photos and status (new / in progress / done); 3) online payments.
- Payments: **Stripe Checkout** (about 1.5% + €0.25 per EU card payment, no monthly fee). Cart + Pay button for ready-made products; payment links / deposits (e.g. 50%) sent from admin for custom orders. A Supabase function creates the payment and a webhook marks orders Paid.
- Owner to do: create Supabase account (then send project details), later a Stripe account (business details, IBAN, ID); decide shipping (Greece / Europe / worldwide / pickup); ask accountant about invoices/VAT. Privacy policy (GDPR) + terms of sale needed before selling.
- Open questions: online payments from the start or requests first? Confirm the cart + payment links approach.

## Working with the owner
- Communicates in English (not a native speaker); prefers short, plain explanations.
- Often sends annotated screenshots; change exactly what is circled and nothing else.
- After visual changes, verify with headless Chrome screenshots (desktop + a 390px iframe frame, since headless Chrome has a ~500px minimum window width). Opening `index.html` via file:// blocks CSS `mask-image`, so use plain `<img>` for logos.
