/* =========================================================================
   Scarlet FX Studio — app
   Hash-based single page app (works on GitHub Pages with no server config).
   Routes:
     #/                       home
     #/products               all products
     #/products/:cat[/:sub]   category (and later subcategory)
     #/product/:id            product detail
     #/custom[/:productId]    custom order form (optionally pre-filled)
     #/displays               gallery of pieces in use
     #/profile                sign in / create account (backend later)
     #/about, #/contact
   ========================================================================= */

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const main = $("#main");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const money = new Intl.NumberFormat(SITE.locale, { style: "currency", currency: SITE.currency });
  const priceText = (p) => (p == null ? "Price on request" : money.format(p));
  const catBySlug = (slug) => CATEGORIES.find((c) => c.slug === slug);
  const shopCats = CATEGORIES.filter((c) => !c.route); // categories that hold products

  /* ---------- small view helpers ---------- */

  const ph = (label, tone = 1, image = "", alt = "") =>
    `<div class="ph" data-tone="${tone}">${
      image ? `<img src="${esc(image)}" alt="${esc(alt)}" loading="lazy">` : `<span class="ph-label">${esc(label)}</span>`
    }</div>`;

  const productCard = (p, i) => `
    <a class="card" href="#/product/${esc(p.id)}" style="--d:${Math.min(i, 8) * 0.06}s">
      <div class="ph-wrap">${ph(catBySlug(p.category)?.short || "", (i % 3) + 1, p.image, p.name)}</div>
      <div class="card-meta">
        <h3>${esc(p.name)}</h3>
        <span class="price">${priceText(p.price)}</span>
      </div>
    </a>`;

  const reveal = (i = 0) => `class="reveal" style="--d:${i * 0.08}s"`;

  /* ---------- views ---------- */

  const views = {
    home() {
      return `
      <section class="hero">
        <div class="wrap hero-grid">
          <div>
            <span class="eyebrow" ${reveal(0)}>Handmade special effects</span>
            <h1 ${reveal(1)}>Special effects<br class="br-wide"> makeup,<br class="br-wide"> <em>prosthetics <span class="amp">&amp;</span> hair</em><br class="br-wide"> appliances.</h1>
            <div class="hero-actions" ${reveal(2)}>
              <a class="btn btn-primary" href="#/products">Shop products <span class="arrow">→</span></a>
              <a class="btn" href="#/custom">Request a custom piece</a>
            </div>
          </div>
          <div class="hero-visual" ${reveal(2)}><img src="images/logo-figure.webp" alt="Scarlet FX Studio illustration" width="1100" height="1377"></div>
        </div>
      </section>

      <section>
        <div class="wrap">
          <div class="section-head" ${reveal()}>
            <div><h2 class="caps-title">Made for every kind of creation on and off set</h2></div>
          </div>
          <div class="audience-grid" ${reveal(1)}>
            <div class="audience-card">
              <h3>Production companies</h3>
              <p>Film, TV, theatre and commercials. Continuity-ready duplicates, tight deadlines and pieces made to an actor's measurements.</p>
              <a class="text-link" href="#/custom">Start a production brief</a>
            </div>
            <div class="audience-card">
              <h3>Cosplayers</h3>
              <p>Ears, horns, noses, wigs and full character looks. Built to be comfortable for long convention days.</p>
              <a class="text-link" href="#/products/prosthetics">Browse prosthetics</a>
            </div>
            <div class="audience-card">
              <h3>Personal Project</h3>
              <p>Ready-to-apply pieces for Halloween, photo shoots, practice and learning the craft.</p>
              <a class="text-link" href="#/products">See everything</a>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="wrap">
          <div class="section-head" ${reveal()}>
            <div><span class="eyebrow">Categories</span><h2>Explore the studio</h2></div>
            <a class="text-link" href="#/products">All products</a>
          </div>
          <div class="cat-grid">
            ${CATEGORIES.map((c, i) => `
              <a class="cat-tile" href="${c.route || `#/products/${c.slug}`}" ${reveal(i)}>
                <div class="ph-wrap">${ph(c.short, (i % 3) + 1)}</div>
                <h3>${esc(c.name)}</h3>
                <p>${esc(c.blurb)}</p>
              </a>`).join("")}
          </div>
        </div>
      </section>

      <section>
        <div class="wrap">
          <div class="section-head" ${reveal()}>
            <div><span class="eyebrow">Custom orders</span><h2>From brief to finished piece</h2></div>
            <p class="muted">Need something that doesn't exist yet? This is how a custom commission works.</p>
          </div>
          <div class="steps">
            <div class="step" ${reveal(0)}><h3>Brief</h3><p>Tell me about the character, the references, the deadline and how the piece will be used.</p></div>
            <div class="step" ${reveal(1)}><h3>Quote</h3><p>You get a clear quote with materials, timeline and the number of pieces or duplicates.</p></div>
            <div class="step" ${reveal(2)}><h3>Sculpt &amp; make</h3><p>Lifecast/Scan if needed, then sculpt, mould, cast and finish, with progress updates along the way.</p></div>
            <div class="step" ${reveal(3)}><h3>Delivery</h3><p>Pieces arrive ready to apply, with application and aftercare notes.</p></div>
          </div>
        </div>
      </section>

      <section class="cta-band">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>Have a project in mind?</span>
          <h2 ${reveal(1)}>Let's make something unforgettable.</h2>
          <p ${reveal(2)}>Productions, cosplay builds or a one-off idea: send a brief and I'll get back to you with options.</p>
          <div ${reveal(3)}><a class="btn btn-primary" href="#/custom">Start a custom order <span class="arrow">→</span></a></div>
        </div>
      </section>`;
    },

    products(catSlug, subSlug) {
      const cat = catSlug ? catBySlug(catSlug) : null;
      if (catSlug && (!cat || cat.route)) return cat?.route ? redirect(cat.route) : views.notFound();
      const list = PRODUCTS.filter((p) =>
        (!cat || p.category === cat.slug) && (!subSlug || p.subcategory === subSlug));
      const sub = cat?.subcategories?.find((s) => s.slug === subSlug);

      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>${cat ? "Category" : "Shop"}</span>
          <h1 ${reveal(1)}>${esc(sub?.name || cat?.name || "All Products")}</h1>
          <p ${reveal(2)}>${esc(cat?.blurb || "Every piece is handmade in the studio. Can't find what you need? Ask for a custom order.")}</p>
          <div class="chips" ${reveal(3)}>
            <a class="chip ${!cat ? "active" : ""}" href="#/products">All</a>
            ${shopCats.map((c) => `<a class="chip ${cat?.slug === c.slug ? "active" : ""}" href="#/products/${c.slug}">${esc(c.short)}</a>`).join("")}
          </div>
        </div>
      </section>
      <section>
        <div class="wrap">
          ${list.length
            ? `<div class="product-grid">${list.map(productCard).join("")}</div>`
            : `<p class="empty">New pieces coming soon. In the meantime, <a class="text-link" href="#/custom">request a custom piece</a>.</p>`}
        </div>
      </section>`;
    },

    product(id) {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return views.notFound();
      const cat = catBySlug(p.category);
      const related = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
      return `
      <section class="page-head">
        <div class="wrap">
          <a class="text-link back-link" href="#/products/${esc(p.category)}">← ${esc(cat?.name || "Products")}</a>
          <div class="detail">
            <div class="detail-visual" ${reveal(0)}>${ph(cat?.short || "", 3, p.image, p.name)}</div>
            <div class="detail-info" ${reveal(1)}>
              <span class="eyebrow">${esc(cat?.name || "")}</span>
              <h1>${esc(p.name)}</h1>
              <p class="price">${priceText(p.price)}</p>
              <p class="summary">${esc(p.summary)}</p>
              <ul class="spec-list">
                ${(p.details || []).map((d) => `<li>${esc(d)}</li>`).join("")}
                ${p.audience?.length ? `<li><span class="muted">Ideal for:</span> ${p.audience.map(esc).join(", ")}</li>` : ""}
              </ul>
              <div class="detail-actions">
                <button class="btn btn-primary" disabled title="Online ordering is coming soon">Add to bag · coming soon</button>
                <a class="btn" href="#/custom/${esc(p.id)}">Enquire / customise this piece</a>
              </div>
            </div>
          </div>
        </div>
      </section>
      ${related.length ? `
      <section>
        <div class="wrap">
          <div class="section-head"><div><span class="eyebrow">You may also like</span><h2>More ${esc(cat?.short?.toLowerCase() || "pieces")}</h2></div></div>
          <div class="product-grid">${related.map(productCard).join("")}</div>
        </div>
      </section>` : ""}`;
    },

    custom(productId) {
      const pre = PRODUCTS.find((p) => p.id === productId);
      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>Commissions</span>
          <h1 ${reveal(1)}>Custom Orders</h1>
          <p ${reveal(2)}>Bespoke prosthetics, wigs and effects made to your brief, whether it's a whole production or one character.</p>
        </div>
      </section>
      <section>
        <div class="wrap split">
          <div ${reveal(1)}>
            <div class="steps" style="grid-template-columns:1fr;">
              <div class="step"><h3>Tell me the story</h3><p>Character, references, how it's used on camera or stage, and your deadline.</p></div>
              <div class="step"><h3>Get a clear quote</h3><p>Materials, timeline and how many duplicates you need for continuity.</p></div>
              <div class="step"><h3>Made by hand</h3><p>Lifecast/Scan, sculpt, mould, cast and paint, with updates as it comes together.</p></div>
            </div>
          </div>
          <div ${reveal(2)} id="customWrap">
            <form class="form" id="customForm" novalidate>
              <div class="field">
                <div class="radio-cards" role="radiogroup" aria-label="Type of client">
                  <label><input type="radio" name="clientType" value="production" checked><span>Production company</span></label>
                  <label><input type="radio" name="clientType" value="cosplay"><span>Cosplayer</span></label>
                  <label><input type="radio" name="clientType" value="hobby"><span>Personal Project</span></label>
                </div>
              </div>
              <div class="form-row">
                <div class="field"><label for="cName">Name</label><input id="cName" name="name" required autocomplete="name"></div>
                <div class="field"><label for="cEmail">Email</label><input id="cEmail" name="email" type="email" required autocomplete="email"></div>
              </div>
              <div class="form-row">
                <div class="field">
                  <label for="cType">What do you need?</label>
                  <select id="cType" name="type" required>
                    <option value="">Choose…</option>
                    <option value="prosthetic">Prosthetic appliance</option>
                    <option value="hair">Wig / hair piece</option>
                    <option value="fx">Blood &amp; wound FX</option>
                    <option value="full">Full character look</option>
                    <option value="other">Something else</option>
                  </select>
                </div>
                <div class="field"><label for="cDate">Needed by</label><input id="cDate" name="deadline" type="date"></div>
              </div>
              <div class="field">
                <label for="cMsg">Describe your project</label>
                <textarea id="cMsg" name="message" required placeholder="Character, look, quantity, how it will be used…">${pre ? `I'm interested in a custom version of: ${esc(pre.name)}\n\n` : ""}</textarea>
              </div>
              <div class="field">
                <label for="cRefs">Reference images (optional)</label>
                <input id="cRefs" name="refs" type="file" accept="image/*" multiple>
              </div>
              <button class="btn btn-primary" type="submit">Send request <span class="arrow">→</span></button>
              <p class="form-note">I usually reply within 1–2 working days.</p>
            </form>
          </div>
        </div>
      </section>`;
    },

    displays() {
      const tags = ["All", ...new Set(DISPLAYS.map((d) => d.tag))];
      const ratios = ["4 / 5", "1 / 1", "3 / 4", "4 / 3", "4 / 5", "3 / 4", "1 / 1", "4 / 5"];
      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>Portfolio</span>
          <h1 ${reveal(1)}>Displays</h1>
          <p ${reveal(2)}>The pieces in use: on set, on stage, at conventions and in editorial shoots.</p>
          <div class="chips" id="galleryFilter" ${reveal(3)}>
            ${tags.map((t, i) => `<button class="chip ${i === 0 ? "active" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}
          </div>
        </div>
      </section>
      <section>
        <div class="wrap">
          <div class="gallery" id="gallery">
            ${DISPLAYS.map((d, i) => `
              <figure class="gallery-item" data-tag="${esc(d.tag)}" style="--d:${i * 0.06}s;--ar:${ratios[i % ratios.length]}">
                ${ph(d.tag, (i % 3) + 1, d.image, d.title)}
                <figcaption><span>${esc(d.title)}</span><span>${esc(d.tag)}</span></figcaption>
              </figure>`).join("")}
          </div>
        </div>
      </section>`;
    },

    profile() {
      return `
      <section class="page-head">
        <div class="wrap" style="text-align:center">
          <span class="eyebrow" ${reveal(0)}>Account</span>
          <h1 ${reveal(1)}>My Profile</h1>
          <p ${reveal(2)} style="margin:0 auto">Track orders, save favourites and manage custom commissions.</p>
        </div>
      </section>
      <section>
        <div class="wrap">
          <div class="auth" ${reveal(2)}>
            <div class="tabs" id="authTabs" data-active="0" role="tablist">
              <button class="tab active" role="tab" data-tab="0">Sign in</button>
              <button class="tab" role="tab" data-tab="1">Create account</button>
              <span class="tab-indicator"></span>
            </div>
            <div id="authPanel"></div>
          </div>
        </div>
      </section>`;
    },

    about() {
      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>The studio</span>
          <h1 ${reveal(1)}>About</h1>
        </div>
      </section>
      <section>
        <div class="wrap split">
          <div ${reveal(1)}>${ph("Studio portrait", 2)}</div>
          <div class="prose" ${reveal(2)}>
            <p>Scarlet FX Studio is a one-person special effects workshop making prosthetics, wigs and hair pieces by hand.</p>
            <p>From sculpting and mould-making to hand-knotting lace and painting silicone, every piece is made in-house for productions, cosplayers and makers.</p>
            <p><em>(Replace this text with your own story.)</em></p>
            <a class="btn" href="#/contact" style="margin-top:12px">Get in touch</a>
          </div>
        </div>
      </section>`;
    },

    contact() {
      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>Say hello</span>
          <h1 ${reveal(1)}>Contact</h1>
          <p ${reveal(2)}>For production enquiries and custom work, the <a class="text-link" href="#/custom">custom order form</a> is the fastest way to reach me.</p>
        </div>
      </section>
      <section>
        <div class="wrap">
          <ul class="contact-list prose" ${reveal(1)}>
            <li><span>Email</span><a href="mailto:scarletfxstudio@gmail.com">scarletfxstudio@gmail.com</a></li>
            <li><span>Instagram</span><a href="https://www.instagram.com/scarletfxstudio/" target="_blank" rel="noopener">@scarletfxstudio</a></li>
            <li><span>Studio</span><span>Katerini, Greece · By appointment</span></li>
          </ul>
        </div>
      </section>`;
    },

    notFound() {
      return `
      <section class="page-head" style="min-height:50vh">
        <div class="wrap">
          <span class="eyebrow">404</span>
          <h1>Nothing here.</h1>
          <p>The page you're looking for has moved or doesn't exist.</p>
          <div style="margin-top:30px"><a class="btn" href="#/">Back home</a></div>
        </div>
      </section>`;
    },
  };

  /* ---------- after-render behaviour per view ---------- */

  const mounts = {
    custom() {
      const form = $("#customForm");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        let ok = true;
        $$("[required]", form).forEach((el) => {
          const valid = el.value.trim() && (el.type !== "email" || /^\S+@\S+\.\S+$/.test(el.value));
          el.closest(".field").classList.toggle("invalid", !valid);
          if (!valid) ok = false;
        });
        if (!ok) { $(".invalid input, .invalid select, .invalid textarea", form)?.focus(); return; }
        // TODO (backend): send the form data to the server / email service here.
        $("#customWrap").innerHTML = `
          <div class="success">
            <h3>Thank you.</h3>
            <p>Your request has been noted. I'll get back to you within 1–2 working days.</p>
            <p class="form-note" style="margin-top:14px">(Preview only: the form isn't connected to the backend yet.)</p>
          </div>`;
      });
      $$("[required]", form).forEach((el) =>
        el.addEventListener("input", () => el.closest(".field").classList.remove("invalid")));
    },

    displays() {
      const filter = $("#galleryFilter");
      filter.addEventListener("click", (e) => {
        const btn = e.target.closest(".chip");
        if (!btn) return;
        $$(".chip", filter).forEach((c) => c.classList.toggle("active", c === btn));
        const tag = btn.dataset.tag;
        let i = 0;
        $$(".gallery-item").forEach((item) => {
          const show = tag === "All" || item.dataset.tag === tag;
          item.hidden = !show;
          if (show) { // replay the entrance animation
            item.style.animation = "none";
            void item.offsetWidth;
            item.style.animation = "";
            item.style.setProperty("--d", `${i++ * 0.06}s`);
          }
        });
      });
    },

    profile() {
      const tabs = $("#authTabs");
      const panel = $("#authPanel");
      const forms = [
        `<form class="form tab-panel" data-auth>
           <div class="field"><label for="aEmail">Email</label><input id="aEmail" type="email" autocomplete="email" required></div>
           <div class="field"><label for="aPass">Password</label><input id="aPass" type="password" autocomplete="current-password" required></div>
           <button class="btn btn-primary" type="submit">Sign in</button>
           <a class="form-note" href="#/profile">Forgot your password?</a>
         </form>`,
        `<form class="form tab-panel" data-auth>
           <div class="field"><label for="rName">Full name</label><input id="rName" autocomplete="name" required></div>
           <div class="field"><label for="rEmail">Email</label><input id="rEmail" type="email" autocomplete="email" required></div>
           <div class="field"><label for="rPass">Password</label><input id="rPass" type="password" autocomplete="new-password" required></div>
           <button class="btn btn-primary" type="submit">Create account</button>
         </form>`,
      ];
      const show = (i) => {
        tabs.dataset.active = i;
        $$(".tab", tabs).forEach((t, j) => t.classList.toggle("active", i === j));
        panel.innerHTML = forms[i];
        $("[data-auth]", panel).addEventListener("submit", (e) => {
          e.preventDefault();
          // TODO (backend): authenticate / register here.
          panel.innerHTML = `<div class="success"><h3>Almost there.</h3><p>Accounts are launching soon, along with order tracking and saved favourites.</p></div>`;
        });
      };
      tabs.addEventListener("click", (e) => {
        const t = e.target.closest(".tab");
        if (t && !t.classList.contains("active")) show(+t.dataset.tab);
      });
      show(0);
    },
  };

  /* ---------- router ---------- */

  let redirectTo = null;
  function redirect(hash) { redirectTo = hash; return ""; }

  function resolve() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    const [name = "home", ...args] = parts;
    const view = views[name] && name !== "notFound" ? name : "notFound";
    return { name: view, args };
  }

  let navId = 0;
  let firstRender = true;

  async function render() {
    const id = ++navId;
    const { name, args } = resolve();
    redirectTo = null;
    const html = views[name](...args);
    if (redirectTo) { location.replace(redirectTo); return; }

    closePanel(false);
    closeSearch(false);
    updateActive(name, args);

    // Leave animation (skipped on first load)
    if (!firstRender && !reduceMotion) {
      const out = main.animate(
        [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(8px)" }],
        { duration: 200, easing: "ease-in", fill: "forwards" });
      await out.finished.catch(() => {});
      if (id !== navId) return; // a newer navigation took over
      out.cancel();
    }

    main.style.opacity = "0";
    main.innerHTML = html;
    window.scrollTo({ top: 0, behavior: "instant" });
    mounts[name]?.(...args);
    observeReveals();
    document.title = titleFor(name, args);

    if (reduceMotion) { main.style.opacity = ""; }
    else {
      main.animate(
        [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
        { duration: firstRender ? 700 : 520, easing: EASE });
      main.style.opacity = "";
    }

    if (!firstRender) main.focus({ preventScroll: true });
    firstRender = false;
  }

  function titleFor(name, args) {
    const base = "Scarlet FX Studio";
    if (name === "product") { const p = PRODUCTS.find((x) => x.id === args[0]); return p ? `${p.name} — ${base}` : base; }
    if (name === "products") { const c = catBySlug(args[0]); return `${c ? c.name : "All Products"} — ${base}`; }
    const titles = { custom: "Custom Orders", displays: "Displays", profile: "My Profile", about: "About", contact: "Contact", notFound: "Not found" };
    return titles[name] ? `${titles[name]} — ${base}` : `${base} — Prosthetics, Wigs & Special Effects`;
  }

  function updateActive(name, args) {
    $$("[data-nav]").forEach((el) => {
      const nav = el.dataset.nav;
      const on = nav === name || (nav === "products" && name === "product");
      el.classList.toggle("active", on);
      if (on) el.setAttribute("aria-current", "page"); else el.removeAttribute("aria-current");
    });
    let current = null;
    if (name === "products") current = args[0];
    if (name === "product") current = PRODUCTS.find((p) => p.id === args[0])?.category;
    if (name === "custom" || name === "displays") current = name;
    $$(".side-link").forEach((el) => el.classList.toggle("active", el.dataset.slug === current));
  }

  /* ---------- scroll reveals ---------- */

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;

  function observeReveals() {
    $$(".reveal", main).forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
  }

  /* ---------- side panel ---------- */

  const panel = $("#sidePanel");
  const scrim = $("#scrim");
  const menuBtn = $("#menuBtn");

  function buildSideNav() {
    $("#sideNav").innerHTML = CATEGORIES.map((c, i) => {
      const count = PRODUCTS.filter((p) => p.category === c.slug).length;
      const hasSubs = c.subcategories?.length > 0;
      const href = c.route || `#/products/${c.slug}`;
      const delay = `style="transition-delay:${0.12 + i * 0.06}s"`;
      const right = c.route ? "→" : count ? String(count).padStart(2, "0") : "";
      return `
        <div class="side-item">
          ${hasSubs
            ? `<button class="side-link" data-slug="${c.slug}" data-toggle ${delay} aria-expanded="false">${esc(c.name)}<span class="count">+</span></button>
               <div class="side-sub"><div>
                 <a href="${href}">View all</a>
                 ${c.subcategories.map((s) => `<a href="#/products/${c.slug}/${s.slug}">${esc(s.name)}</a>`).join("")}
               </div></div>`
            : `<a class="side-link" data-slug="${c.slug}" href="${href}" ${delay}>${esc(c.name)}<span class="count">${right}</span></a>`}
        </div>`;
    }).join("");

    $("#sideNav").addEventListener("click", (e) => {
      const t = e.target.closest("[data-toggle]");
      if (!t) return;
      const item = t.closest(".side-item");
      const open = item.classList.toggle("expanded");
      t.setAttribute("aria-expanded", open);
      t.querySelector(".count").textContent = open ? "−" : "+";
    });
  }

  function openPanel() {
    scrim.hidden = false;
    requestAnimationFrame(() => {
      scrim.classList.add("show");
      panel.classList.add("open");
    });
    panel.setAttribute("aria-hidden", "false");
    menuBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("no-scroll");
    setTimeout(() => $("#closePanel").focus(), 50);
  }

  function closePanel(restoreFocus = true) {
    if (!panel.classList.contains("open")) return;
    panel.classList.remove("open");
    scrim.classList.remove("show");
    panel.setAttribute("aria-hidden", "true");
    menuBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { if (!panel.classList.contains("open")) scrim.hidden = true; }, 450);
    if (restoreFocus) menuBtn.focus();
  }

  /* ---------- search ---------- */

  const overlay = $("#searchOverlay");
  const input = $("#searchInput");
  const results = $("#searchResults");

  function openSearch() {
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("show"));
    document.body.classList.add("no-scroll");
    input.value = "";
    renderResults("");
    setTimeout(() => input.focus(), 60);
  }

  function closeSearch(restoreFocus = true) {
    if (overlay.hidden) return;
    overlay.classList.remove("show");
    document.body.classList.remove("no-scroll");
    setTimeout(() => { if (!overlay.classList.contains("show")) overlay.hidden = true; }, 400);
    if (restoreFocus) $("#searchBtn").focus();
  }

  function renderResults(q) {
    const term = q.trim().toLowerCase();
    if (!term) {
      results.innerHTML = `
        <div class="search-hint">Popular searches
          <div class="chips">${["Ears", "Wig", "Beard", "Scar", "Nose"].map((s) => `<button class="chip" data-q="${s}">${s}</button>`).join("")}</div>
        </div>`;
      return;
    }
    const hits = PRODUCTS.filter((p) =>
      [p.name, p.summary, catBySlug(p.category)?.name, ...(p.details || []), ...(p.audience || [])]
        .join(" ").toLowerCase().includes(term));
    results.innerHTML = hits.length
      ? hits.map((p, i) => `
          <a class="result" href="#/product/${esc(p.id)}" style="animation-delay:${i * 0.04}s">
            ${ph("", (i % 3) + 1, p.image, p.name)}
            <div><h3>${esc(p.name)}</h3><span class="muted" style="font-size:13px">${esc(catBySlug(p.category)?.name)} · ${priceText(p.price)}</span></div>
          </a>`).join("")
      : `<p class="search-hint">No results for “${esc(q)}”. Looking for something specific? <a class="text-link" href="#/custom">Request a custom piece</a>.</p>`;
  }

  input.addEventListener("input", () => renderResults(input.value));
  results.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-q]");
    if (chip) { input.value = chip.dataset.q; renderResults(input.value); input.focus(); }
  });

  /* ---------- global wiring ---------- */

  menuBtn.addEventListener("click", openPanel);
  $("#closePanel").addEventListener("click", () => closePanel());
  scrim.addEventListener("click", () => closePanel());
  // Close the panel even when clicking the link for the page you're already on
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) closePanel(false); });
  overlay.addEventListener("click", (e) => { if (e.target.closest("a")) closeSearch(false); if (e.target === overlay) closeSearch(); });
  $("#searchBtn").addEventListener("click", openSearch);
  $("#closeSearch").addEventListener("click", () => closeSearch());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeSearch(); closePanel(); }
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });

  const header = $("#siteHeader");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });

  window.addEventListener("hashchange", render);

  $("#year").textContent = new Date().getFullYear();
  buildSideNav();
  onScroll();
  render();
})();
