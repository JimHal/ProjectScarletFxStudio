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
- `js/data.js`: CATEGORIES, PRODUCTS (placeholders, `price: null` = "Price on request"), DISPLAYS. Real products/prices still to come from the owner.
- `js/app.js`: router (`#/`, `#/products[/cat[/sub]]`, `#/product/:id`, `#/custom[/:id]`, `#/displays`, `#/profile`, `#/about`, `#/contact`), page views, transitions, side panel, search.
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
- Footer tagline: "Special effects makeup, prosthetics & hair appliances."

## Not done yet
- Real products, prices and photos; product subcategories.
- Backend (admin + client accounts, custom-order inbox, checkout). Forms and sign-in currently only show a success message.
- About page text is a placeholder for the owner's story.
- Meta description in `index.html` still uses older wording.

## Working with the owner
- Communicates in English (not a native speaker); prefers short, plain explanations.
- Often sends annotated screenshots; change exactly what is circled and nothing else.
- After visual changes, verify with headless Chrome screenshots (desktop + a 390px iframe frame, since headless Chrome has a ~500px minimum window width). Opening `index.html` via file:// blocks CSS `mask-image`, so use plain `<img>` for logos.
