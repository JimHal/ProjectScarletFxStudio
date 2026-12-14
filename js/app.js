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

  /* ---------- account / request helpers ---------- */

  const PIECE = { prosthetic: "Prosthetic appliance", hair: "Wig / hair piece", fx: "Blood & wound FX", full: "Full character look", other: "Something else" };
  const CLIENT = { production: "Production company", cosplay: "Cosplayer", hobby: "Personal Project" };
  const STATUS = { new: "New", in_progress: "In progress", done: "Done" };
  const MIN_PASSWORD = 8;

  const dateFmt = new Intl.DateTimeFormat(SITE.locale, { day: "numeric", month: "short", year: "numeric" });
  const fmtDate = (s) => (s ? dateFmt.format(new Date(/^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00` : s)) : "");
  const statusPill = (s) => `<span class="status status-${esc(s)}">${esc(STATUS[s] || s)}</span>`;
  const signedIn = () => Backend.enabled && Boolean(Backend.state.user);
  const validEmail = (v) => /^\S+@\S+\.\S+$/.test(v);

  // Show an error under a form (or clear it with an empty message).
  function formError(form, message, extraHtml = "") {
    let box = $(".form-error", form);
    if (!message) { box?.remove(); return; }
    if (!box) {
      box = document.createElement("p");
      box.className = "form-error";
      box.setAttribute("role", "alert");
      $("button[type=submit]", form).before(box);
    }
    box.innerHTML = esc(message) + extraHtml;
  }

  // Disable a submit button while waiting for the server.
  async function busy(button, label, task) {
    const old = button.innerHTML;
    button.disabled = true;
    button.textContent = label;
    try { return await task(); }
    finally { if (button.isConnected) { button.disabled = false; button.innerHTML = old; } }
  }

  // Mark empty / invalid required fields; returns true when all are fine.
  function checkRequired(form) {
    let ok = true;
    $$("[required]", form).forEach((el) => {
      const valid = el.value.trim() && (el.type !== "email" || validEmail(el.value.trim()));
      el.closest(".field").classList.toggle("invalid", !valid);
      if (!valid) ok = false;
    });
    if (!ok) $(".invalid input, .invalid select, .invalid textarea", form)?.focus();
    return ok;
  }

  // Tab switcher (used on the profile and admin pages).
  function setupTabs(tabs, onShow, start = 0) {
    const show = (i) => {
      tabs.dataset.active = i;
      tabs.style.setProperty("--i", i);
      $$(".tab", tabs).forEach((t, j) => { t.classList.toggle("active", i === j); t.setAttribute("aria-selected", i === j); });
      onShow(i);
    };
    tabs.addEventListener("click", (e) => {
      const t = e.target.closest(".tab");
      if (t && !t.classList.contains("active")) show(+t.dataset.tab);
    });
    show(start);
    return show;
  }

  /* ---------- toast messages ---------- */

  let toastTimer;
  function toast(text, kind = "ok") {
    let el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.append(el);
    }
    el.textContent = text;
    el.dataset.kind = kind;
    requestAnimationFrame(() => el.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 5000);
  }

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
            <div class="detail-visual" ${reveal(0)}>
              ${ph(cat?.short || "", 3, p.image, p.name)}
              ${p.images?.length > 1 ? `
              <div class="detail-thumbs" id="detailThumbs">
                ${p.images.map((u, i) => `<button type="button" class="${i ? "" : "active"}" data-src="${esc(u)}" aria-label="Show photo ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join("")}
              </div>` : ""}
            </div>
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
      const me = signedIn() ? Backend.state : null;
      const myName = me?.profile?.full_name || "";
      const myEmail = me?.user?.email || "";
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
                <div class="field"><label for="cName">Name</label><input id="cName" name="name" required autocomplete="name" maxlength="200" value="${esc(myName)}"></div>
                <div class="field"><label for="cEmail">Email</label><input id="cEmail" name="email" type="email" required autocomplete="email" maxlength="320" value="${esc(myEmail)}"></div>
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
                <textarea id="cMsg" name="message" required maxlength="5000" placeholder="Character, look, quantity, how it will be used…">${pre ? `I'm interested in a custom version of: ${esc(pre.name)}\n\n` : ""}</textarea>
              </div>
              <div class="field">
                <label for="cRefs">Reference images (optional, up to 10)</label>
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
      if (signedIn()) return views.account();
      return `
      <section class="page-head">
        <div class="wrap" style="text-align:center">
          <span class="eyebrow" ${reveal(0)}>Account</span>
          <h1 ${reveal(1)}>My Profile</h1>
          <p class="reveal center" style="--d:0.16s">Follow your custom requests and keep your details in one place.</p>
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

    // Signed-in version of #/profile
    account() {
      const { user, profile } = Backend.state;
      const first = (profile?.full_name || "").trim().split(/\s+/)[0];
      return `
      <section class="page-head">
        <div class="wrap account-head">
          <div>
            <span class="eyebrow" ${reveal(0)}>My account</span>
            <h1 ${reveal(1)}>${first ? `Hello, ${esc(first)}` : "My Profile"}</h1>
            <p ${reveal(2)}>${esc(user.email)}</p>
          </div>
          <div class="account-actions" ${reveal(2)}>
            ${Backend.isAdmin ? `<a class="btn btn-primary" href="#/admin">Studio admin <span class="arrow">→</span></a>` : ""}
            <button class="btn" id="signOutBtn" type="button">Sign out</button>
          </div>
        </div>
      </section>
      <section>
        <div class="wrap">
          <div class="tabs tabs-narrow" id="accountTabs" data-active="0" role="tablist" ${reveal(2)}>
            <button class="tab active" role="tab" data-tab="0">My requests</button>
            <button class="tab" role="tab" data-tab="1">My details</button>
            <span class="tab-indicator"></span>
          </div>
          <div id="accountPanel"></div>
        </div>
      </section>`;
    },

    "reset-password"() {
      const ok = signedIn();
      return `
      <section class="page-head">
        <div class="wrap" style="text-align:center">
          <span class="eyebrow" ${reveal(0)}>Account</span>
          <h1 ${reveal(1)}>New password</h1>
        </div>
      </section>
      <section>
        <div class="wrap">
          <div class="auth" ${reveal(2)}>
            ${ok ? `
            <form class="form" id="newPassForm" novalidate>
              <div class="field"><label for="npPass">New password</label><input id="npPass" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required></div>
              <div class="field"><label for="npPass2">Repeat new password</label><input id="npPass2" type="password" autocomplete="new-password" required></div>
              <button class="btn btn-primary" type="submit">Save new password</button>
              <p class="form-note">At least ${MIN_PASSWORD} characters.</p>
            </form>` : `
            <div class="success">
              <h3>Link expired.</h3>
              <p>This password link has expired or was already used. You can ask for a new one from the sign-in page.</p>
              <a class="btn" href="#/profile" style="margin-top:22px">Go to sign in</a>
            </div>`}
          </div>
        </div>
      </section>`;
    },

    admin() {
      if (!Backend.enabled) return views.notFound();
      if (!Backend.state.user) { toast("Please sign in first."); return redirect("#/profile"); }
      if (!Backend.isAdmin) return views.notFound();
      return `
      <section class="page-head">
        <div class="wrap">
          <span class="eyebrow" ${reveal(0)}>Studio admin</span>
          <h1 ${reveal(1)}>Admin</h1>
          <p ${reveal(2)}>Custom order requests, products and client accounts.</p>
          <div class="tabs tabs-narrow tabs-3 admin-tabs" id="adminTabs" data-active="0" role="tablist" ${reveal(3)}>
            <button class="tab active" role="tab" data-tab="0">Requests</button>
            <button class="tab" role="tab" data-tab="1">Products</button>
            <button class="tab" role="tab" data-tab="2">Clients</button>
            <span class="tab-indicator"></span>
          </div>
        </div>
      </section>
      <section>
        <div class="wrap" id="adminPanel"></div>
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
    product() {
      const thumbs = $("#detailThumbs");
      thumbs?.addEventListener("click", (e) => {
        const b = e.target.closest("[data-src]");
        if (!b) return;
        $(".detail-visual .ph img").src = b.dataset.src;
        $$("button", thumbs).forEach((x) => x.classList.toggle("active", x === b));
      });
    },

    custom(productId) {
      const form = $("#customForm");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        formError(form, "");
        if (!checkRequired(form)) return;

        if (!Backend.enabled) {
          $("#customWrap").innerHTML = `
            <div class="success">
              <h3>Thank you.</h3>
              <p>Your request has been noted. I'll get back to you within 1–2 working days.</p>
              <p class="form-note" style="margin-top:14px">(Preview only: the form isn't connected to the backend yet.)</p>
            </div>`;
          return;
        }

        const files = [...$("#cRefs", form).files];
        const photoProblem = Backend.checkPhotos(files);
        if (photoProblem) { formError(form, photoProblem); return; }

        const f = new FormData(form);
        const fields = {
          client_type: f.get("clientType"),
          name: f.get("name").trim(),
          email: f.get("email").trim(),
          piece_type: f.get("type"),
          needed_by: f.get("deadline") || null,
          message: f.get("message").trim(),
          product_id: PRODUCTS.some((p) => p.id === productId) ? productId : null,
        };
        try {
          await busy($("button[type=submit]", form), files.length ? "Uploading photos…" : "Sending…",
            () => Backend.submitRequest(fields, files));
        } catch (err) {
          formError(form, `Your request could not be sent. ${err.message}`);
          return;
        }
        $("#customWrap").innerHTML = `
          <div class="success">
            <h3>Thank you.</h3>
            <p>Your request has been sent. I'll get back to you by email within 1–2 working days.</p>
            ${signedIn()
              ? `<a class="btn" href="#/profile" style="margin-top:22px">See my requests</a>`
              : `<p class="form-note" style="margin-top:14px">Tip: <a class="text-link" href="#/profile">create an account</a> to follow your next requests online.</p>`}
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
      if (signedIn()) return mountAccount();
      const tabs = $("#authTabs");
      const panel = $("#authPanel");
      const forms = [
        `<form class="form tab-panel" id="signInForm" novalidate>
           <div class="field"><label for="aEmail">Email</label><input id="aEmail" name="email" type="email" autocomplete="email" required></div>
           <div class="field"><label for="aPass">Password</label><input id="aPass" name="password" type="password" autocomplete="current-password" required></div>
           <button class="btn btn-primary" type="submit">Sign in</button>
           <button class="form-note link-btn" type="button" id="forgotBtn">Forgot your password?</button>
         </form>`,
        `<form class="form tab-panel" id="signUpForm" novalidate>
           <div class="field"><label for="rName">Full name</label><input id="rName" name="name" autocomplete="name" maxlength="200" required></div>
           <div class="field"><label for="rEmail">Email</label><input id="rEmail" name="email" type="email" autocomplete="email" required></div>
           <div class="field"><label for="rPass">Password</label><input id="rPass" name="password" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required></div>
           <button class="btn btn-primary" type="submit">Create account</button>
           <p class="form-note">At least ${MIN_PASSWORD} characters. We'll send you an email to confirm your address.</p>
         </form>`,
      ];

      // "Check your email" box with a button to send the email again.
      const checkEmail = (email, title, text, resend) => {
        panel.innerHTML = `
          <div class="success">
            <h3>${esc(title)}</h3>
            <p>${text}</p>
            <p class="form-note" style="margin-top:14px">Can't find it? Check your spam folder.</p>
            ${resend ? `<button class="btn" type="button" id="resendBtn" style="margin-top:22px">Send the email again</button>` : ""}
            <button class="form-note link-btn" type="button" id="backToSignIn" style="display:block;margin:18px auto 0">Back to sign in</button>
          </div>`;
        $("#backToSignIn").addEventListener("click", () => show(0));
        $("#resendBtn")?.addEventListener("click", async (e) => {
          try {
            await busy(e.currentTarget, "Sending…", () => Backend.resendConfirmation(email));
            toast("Email sent again.");
          } catch (err) { toast(err.message, "error"); }
        });
      };

      const wire = (i) => {
        const form = $("form", panel);
        $$("[required]", form).forEach((el) =>
          el.addEventListener("input", () => el.closest(".field").classList.remove("invalid")));

        if (!Backend.enabled) {
          form.addEventListener("submit", (e) => {
            e.preventDefault();
            panel.innerHTML = `<div class="success"><h3>Almost there.</h3><p>Accounts are launching soon, along with order tracking and saved favourites.</p></div>`;
          });
          $("#forgotBtn")?.remove();
          return;
        }

        if (i === 0) {
          $("#forgotBtn").addEventListener("click", () => showReset($("#aEmail").value.trim()));
          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            formError(form, "");
            if (!checkRequired(form)) return;
            const email = form.email.value.trim();
            try {
              await busy($("button[type=submit]", form), "Signing in…",
                () => Backend.signIn({ email, password: form.password.value }));
              // The page switches to the account view by itself (Backend.onChange).
            } catch (err) {
              const unconfirmed = /confirm your email/i.test(err.message);
              formError(form, err.message, unconfirmed ? ` <button class="link-btn" type="button" id="resendInline">Send the confirmation email again</button>` : "");
              $("#resendInline")?.addEventListener("click", async (ev) => {
                try {
                  await busy(ev.currentTarget, "Sending…", () => Backend.resendConfirmation(email));
                  checkEmail(email, "Check your email.", `We've sent a new confirmation link to <strong>${esc(email)}</strong>.`, true);
                } catch (e2) { formError(form, e2.message); }
              });
            }
          });
        } else {
          form.addEventListener("submit", async (e) => {
            e.preventDefault();
            formError(form, "");
            if (!checkRequired(form)) return;
            const name = form.name.value.trim();
            const email = form.email.value.trim();
            const password = form.password.value;
            if (password.length < MIN_PASSWORD) {
              form.password.closest(".field").classList.add("invalid");
              formError(form, `The password must be at least ${MIN_PASSWORD} characters.`);
              return;
            }
            try {
              const { needsConfirm } = await busy($("button[type=submit]", form), "Creating account…",
                () => Backend.signUp({ name, email, password }));
              if (needsConfirm) {
                checkEmail(email, "Check your email.",
                  `We've sent a confirmation link to <strong>${esc(email)}</strong>. Open it to activate your account.`, true);
              }
            } catch (err) { formError(form, err.message); }
          });
        }
      };

      const showReset = (email = "") => {
        tabs.dataset.active = 0;
        panel.innerHTML = `
          <form class="form tab-panel" id="resetForm" novalidate>
            <p class="muted">Enter your email and we'll send you a link to choose a new password.</p>
            <div class="field"><label for="fEmail">Email</label><input id="fEmail" name="email" type="email" autocomplete="email" required value="${esc(email)}"></div>
            <button class="btn btn-primary" type="submit">Send reset link</button>
            <button class="form-note link-btn" type="button" id="backToSignIn">Back to sign in</button>
          </form>`;
        const form = $("#resetForm");
        $("#backToSignIn").addEventListener("click", () => show(0));
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          formError(form, "");
          if (!checkRequired(form)) return;
          const addr = form.email.value.trim();
          try {
            await busy($("button[type=submit]", form), "Sending…", () => Backend.sendPasswordReset(addr));
            checkEmail(addr, "Check your email.",
              `If an account exists for <strong>${esc(addr)}</strong>, you'll get a link to choose a new password.`, false);
          } catch (err) { formError(form, err.message); }
        });
        $("#fEmail").focus();
      };

      const show = setupTabs(tabs, (i) => { panel.innerHTML = forms[i]; wire(i); });
    },

    "reset-password"() {
      const form = $("#newPassForm");
      if (!form) return;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        formError(form, "");
        if (!checkRequired(form)) return;
        const pass = form.npPass.value;
        if (pass.length < MIN_PASSWORD) { formError(form, `The password must be at least ${MIN_PASSWORD} characters.`); return; }
        if (pass !== form.npPass2.value) { formError(form, "The two passwords don't match."); return; }
        try {
          await busy($("button[type=submit]", form), "Saving…", () => Backend.updatePassword(pass));
          toast("Your new password is saved.");
          location.hash = "#/profile";
        } catch (err) { formError(form, err.message); }
      });
    },

    admin() { mountAdmin(); },
  };

  /* ---------- signed-in account page ---------- */

  function mountAccount() {
    const panel = $("#accountPanel");
    $("#signOutBtn").addEventListener("click", async (e) => {
      await busy(e.currentTarget, "Signing out…", () => Backend.signOut());
      toast("You're signed out.");
    });

    const requestsTab = async () => {
      panel.innerHTML = `<p class="muted loading">Loading your requests…</p>`;
      let list;
      try { list = await Backend.myRequests(); }
      catch (err) { panel.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
      if (!panel.isConnected || $("#accountTabs").dataset.active !== "0") return;
      panel.innerHTML = `
        <div class="tab-panel">
          <div class="panel-bar">
            <p class="muted">${list.length ? `${list.length} request${list.length === 1 ? "" : "s"}` : ""}</p>
            <a class="btn" href="#/custom">New custom request</a>
          </div>
          ${list.length ? `<div class="req-list">${list.map((r, i) => `
            <article class="req-card" style="--d:${Math.min(i, 8) * 0.05}s">
              <div class="req-top">
                <h3>${esc(PIECE[r.piece_type] || r.piece_type)}</h3>
                ${statusPill(r.status)}
              </div>
              <p class="req-meta">Sent ${fmtDate(r.created_at)}${r.needed_by ? ` · Needed by ${fmtDate(r.needed_by)}` : ""}${r.photos?.length ? ` · ${r.photos.length} photo${r.photos.length === 1 ? "" : "s"}` : ""}</p>
              <p class="req-msg">${esc(r.message)}</p>
            </article>`).join("")}</div>`
          : `<p class="empty">You haven't sent any custom requests yet.</p>`}
        </div>`;
    };

    const detailsTab = () => {
      const { user, profile } = Backend.state;
      panel.innerHTML = `
        <div class="tab-panel details-grid">
          <form class="form" id="detailsForm" novalidate>
            <h3 class="form-title">Your details</h3>
            <div class="field"><label for="dName">Full name</label><input id="dName" name="full_name" autocomplete="name" maxlength="200" required value="${esc(profile?.full_name)}"></div>
            <div class="field"><label for="dPhone">Phone (optional)</label><input id="dPhone" name="phone" type="tel" autocomplete="tel" maxlength="50" value="${esc(profile?.phone)}"></div>
            <div class="field"><label for="dEmail">Email</label><input id="dEmail" type="email" value="${esc(user.email)}" disabled></div>
            <button class="btn btn-primary" type="submit">Save details</button>
          </form>
          <form class="form" id="passForm" novalidate>
            <h3 class="form-title">Change password</h3>
            <div class="field"><label for="pNew">New password</label><input id="pNew" name="pNew" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required></div>
            <div class="field"><label for="pNew2">Repeat new password</label><input id="pNew2" name="pNew2" type="password" autocomplete="new-password" required></div>
            <button class="btn" type="submit">Change password</button>
          </form>
        </div>`;

      const details = $("#detailsForm");
      details.addEventListener("submit", async (e) => {
        e.preventDefault();
        formError(details, "");
        if (!checkRequired(details)) return;
        try {
          await busy($("button[type=submit]", details), "Saving…", () =>
            Backend.updateProfile({ full_name: details.full_name.value.trim(), phone: details.phone.value.trim() }));
          toast("Your details are saved.");
        } catch (err) { formError(details, err.message); }
      });

      const pass = $("#passForm");
      pass.addEventListener("submit", async (e) => {
        e.preventDefault();
        formError(pass, "");
        if (!checkRequired(pass)) return;
        if (pass.pNew.value.length < MIN_PASSWORD) { formError(pass, `The password must be at least ${MIN_PASSWORD} characters.`); return; }
        if (pass.pNew.value !== pass.pNew2.value) { formError(pass, "The two passwords don't match."); return; }
        try {
          await busy($("button[type=submit]", pass), "Saving…", () => Backend.updatePassword(pass.pNew.value));
          pass.reset();
          toast("Your new password is saved.");
        } catch (err) { formError(pass, err.message); }
      });
    };

    setupTabs($("#accountTabs"), (i) => (i === 0 ? requestsTab() : detailsTab()));
  }

  /* ---------- admin page ---------- */

  function mountAdmin() {
    const panel = $("#adminPanel");
    const tabs = $("#adminTabs");
    let requests = null;
    let clients = null;
    let products = null;   // an Error if the products table isn't set up yet
    let filter = "new";

    const load = async (force) => {
      if (requests && !force) return;
      [requests, clients, products] = await Promise.all([
        Backend.allRequests(), Backend.allClients(), Backend.allProducts().catch((err) => err),
      ]);
    };

    const withData = async (draw, force = false) => {
      if (!requests || force) panel.innerHTML = `<p class="muted loading">Loading…</p>`;
      try { await load(force); }
      catch (err) { panel.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; return; }
      if (panel.isConnected) draw();
    };

    const clientName = (id) => clients?.find((c) => c.id === id);

    const drawRequests = () => {
      const counts = { all: requests.length };
      Object.keys(STATUS).forEach((s) => (counts[s] = requests.filter((r) => r.status === s).length));
      const list = filter === "all" ? requests : requests.filter((r) => r.status === filter);
      panel.innerHTML = `
        <div class="tab-panel">
          <div class="panel-bar">
            <div class="chips" id="reqFilter">
              ${[...Object.keys(STATUS), "all"].map((s) => `
                <button class="chip ${filter === s ? "active" : ""}" data-filter="${s}">${s === "all" ? "All" : STATUS[s]} · ${counts[s]}</button>`).join("")}
            </div>
            <button class="btn" type="button" id="refreshBtn">Refresh</button>
          </div>
          ${list.length ? `<div class="req-list">${list.map((r, i) => {
            const acct = r.user_id ? clientName(r.user_id) : null;
            const product = r.product_id ? PRODUCTS.find((p) => p.id === r.product_id) : null;
            return `
            <details class="req-card admin-req" data-id="${esc(r.id)}" style="--d:${Math.min(i, 8) * 0.05}s">
              <summary>
                <div class="req-top">
                  <h3>${esc(r.name)}</h3>
                  ${statusPill(r.status)}
                </div>
                <p class="req-meta">${esc(PIECE[r.piece_type] || r.piece_type)} · ${esc(CLIENT[r.client_type] || r.client_type)} · ${fmtDate(r.created_at)}${r.photos?.length ? ` · ${r.photos.length} photo${r.photos.length === 1 ? "" : "s"}` : ""}</p>
              </summary>
              <div class="req-body">
                <dl class="req-facts">
                  <div><dt>Email</dt><dd><a class="plain-link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></dd></div>
                  <div><dt>Account</dt><dd>${acct ? esc(acct.full_name || acct.email) : r.user_id ? "Client account" : "Guest (no account)"}</dd></div>
                  <div><dt>Needed by</dt><dd>${r.needed_by ? fmtDate(r.needed_by) : "Not given"}</dd></div>
                  ${r.product_id ? `<div><dt>Product</dt><dd>${product ? `<a class="plain-link" href="#/product/${esc(product.id)}">${esc(product.name)}</a>` : esc(r.product_id)}</dd></div>` : ""}
                </dl>
                <p class="req-msg full">${esc(r.message)}</p>
                ${r.photos?.length ? `<div class="thumbs" data-photos><p class="muted">Loading photos…</p></div>` : ""}
                <form class="form req-edit" novalidate>
                  <div class="form-row">
                    <div class="field">
                      <label>Status</label>
                      <select name="status">${Object.entries(STATUS).map(([v, t]) => `<option value="${v}" ${r.status === v ? "selected" : ""}>${t}</option>`).join("")}</select>
                    </div>
                    <div class="field"><label>Last updated</label><p class="static">${fmtDate(r.updated_at)}</p></div>
                  </div>
                  <div class="field">
                    <label>Private note (only you see this)</label>
                    <textarea name="admin_note" maxlength="5000" rows="3" placeholder="Quote, materials, next steps…">${esc(r.admin_note)}</textarea>
                  </div>
                  <div class="req-actions">
                    <button class="btn btn-primary" type="submit">Save</button>
                    <button class="btn btn-danger" type="button" data-delete>Delete request</button>
                  </div>
                </form>
              </div>
            </details>`;
          }).join("")}</div>`
          : `<p class="empty">No ${filter === "all" ? "" : `${STATUS[filter].toLowerCase()} `}requests.</p>`}
        </div>`;
    };

    panel.addEventListener("click", async (e) => {
      const chip = e.target.closest("[data-filter]");
      if (chip) { filter = chip.dataset.filter; drawRequests(); return; }

      if (e.target.closest("#refreshBtn")) {
        await busy(e.target.closest("#refreshBtn"), "Loading…", () => withData(draws[+tabs.dataset.active], true));
        return;
      }

      if (e.target.closest("[data-product-ui]")) { productClick(e); return; }

      const del = e.target.closest("[data-delete]");
      if (del) {
        const card = del.closest("[data-id]");
        const r = requests.find((x) => x.id === card.dataset.id);
        if (!confirm(`Delete the request from ${r.name}? This also deletes its photos and cannot be undone.`)) return;
        try {
          await busy(del, "Deleting…", () => Backend.deleteRequest(r));
          requests = requests.filter((x) => x !== r);
          drawRequests();
          toast("Request deleted.");
        } catch (err) { toast(err.message, "error"); }
      }
    });

    // Load photos the first time a request is opened.
    panel.addEventListener("toggle", async (e) => {
      const card = e.target;
      if (!card.matches?.("details[data-id]") || !card.open) return;
      const box = $("[data-photos]", card);
      if (!box || box.dataset.loaded) return;
      box.dataset.loaded = "1";
      const r = requests.find((x) => x.id === card.dataset.id);
      try {
        const urls = await Backend.photoUrls(r.photos);
        box.innerHTML = urls.map((u, i) =>
          `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="Open photo ${i + 1}"><img src="${esc(u)}" alt="Reference photo ${i + 1}" loading="lazy"></a>`).join("")
          || `<p class="muted">Photos not found.</p>`;
      } catch (err) { box.innerHTML = `<p class="form-error">${esc(err.message)}</p>`; }
    }, true);

    panel.addEventListener("submit", async (e) => {
      if (e.target.closest(".prod-form")) { e.preventDefault(); saveProduct(e.target.closest(".prod-form")); return; }
      const form = e.target.closest(".req-edit");
      if (!form) return;
      e.preventDefault();
      const card = form.closest("[data-id]");
      const r = requests.find((x) => x.id === card.dataset.id);
      const changes = { status: form.status.value, admin_note: form.admin_note.value.trim() };
      try {
        await busy($("button[type=submit]", form), "Saving…", () => Backend.updateRequest(r.id, changes));
        Object.assign(r, changes, { updated_at: new Date().toISOString() });
        $(".status", card).outerHTML = statusPill(r.status);
        $(".static", card).textContent = fmtDate(r.updated_at);
        toast("Saved.");
      } catch (err) { toast(err.message, "error"); }
    });

    const drawClients = () => {
      const count = (id) => requests.filter((r) => r.user_id === id).length;
      panel.innerHTML = `
        <div class="tab-panel">
          <div class="panel-bar">
            <p class="muted">${clients.length} account${clients.length === 1 ? "" : "s"}</p>
            <button class="btn" type="button" id="refreshBtn">Refresh</button>
          </div>
          ${clients.length ? `<div class="client-list">
            <div class="client-row client-head"><span>Name</span><span>Phone</span><span>Joined</span><span>Requests</span></div>
            ${clients.map((c) => `
              <div class="client-row">
                <span><strong>${esc(c.full_name || "—")}</strong>${c.role === "admin" ? ` <span class="status status-done">Admin</span>` : ""}<a class="plain-link muted" href="mailto:${esc(c.email)}">${esc(c.email)}</a></span>
                <span>${c.phone ? `<a class="plain-link" href="tel:${esc(c.phone)}">${esc(c.phone)}</a>` : `<span class="muted">—</span>`}</span>
                <span>${fmtDate(c.created_at)}</span>
                <span>${count(c.id)}</span>
              </div>`).join("")}
          </div>` : `<p class="empty">No accounts yet.</p>`}
        </div>`;
    };

    /* ----- products tab ----- */

    const AUDIENCE = ["Production", "Cosplay", "Personal Project"];
    let photoState = {};   // per form: { items: [{ path, url } | { file, url }], removed: [paths] }
    let showNew = false;

    const productMeta = (p) => `${esc(catBySlug(p.category)?.short || p.category)} · ${priceText(p.price)}${p.photos?.length ? ` · ${p.photos.length} photo${p.photos.length === 1 ? "" : "s"}` : " · no photos"}`;

    const productForm = (p, key) => `
      <form class="form req-edit prod-form" data-key="${esc(key)}" novalidate>
        <div class="field"><label>Name</label><input name="name" maxlength="200" required value="${esc(p.name)}"></div>
        <div class="form-row">
          <div class="field">
            <label>Category</label>
            <select name="category">${shopCats.map((c) => `<option value="${c.slug}" ${p.category === c.slug ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
          </div>
          <div class="field">
            <label>Price in € (empty = price on request)</label>
            <input name="price" inputmode="decimal" placeholder="Price on request" value="${p.price == null ? "" : esc(Number.isInteger(p.price) ? String(p.price) : p.price.toFixed(2))}">
          </div>
        </div>
        <div class="field"><label>Short description</label><textarea name="summary" rows="3" maxlength="1000">${esc(p.summary)}</textarea></div>
        <div class="field"><label>Details (one per line)</label><textarea name="details" rows="4" placeholder="Platinum silicone&#10;Reusable with care">${esc((p.details || []).join("\n"))}</textarea></div>
        <div class="field">
          <label>Ideal for</label>
          <div class="radio-cards">${AUDIENCE.map((a) => `<label><input type="checkbox" name="audience" value="${esc(a)}" ${p.audience?.includes(a) ? "checked" : ""}><span>${esc(a)}</span></label>`).join("")}</div>
        </div>
        <div class="field">
          <label>Photos (the first one is the main photo)</label>
          <div class="prod-photos" data-photos-for="${esc(key)}"></div>
          <input type="file" accept="image/*" multiple hidden data-add-photos>
        </div>
        <label class="check"><input type="checkbox" name="published" ${p.published !== false ? "checked" : ""}> Show on the website</label>
        <div class="req-actions">
          <button class="btn btn-primary" type="submit">${p.id ? "Save" : "Add product"}</button>
          ${p.id
            ? `${p.published ? `<a class="btn" href="#/product/${esc(p.id)}">View on site</a>` : ""}
               <button class="btn btn-danger" type="button" data-product-ui="delete">Delete product</button>`
            : `<button class="btn" type="button" data-product-ui="cancel">Cancel</button>`}
        </div>
      </form>`;

    const drawPhotos = (key) => {
      const box = $(`[data-photos-for="${CSS.escape(key)}"]`, panel);
      if (!box) return;
      const { items } = photoState[key];
      box.innerHTML = items.map((it, i) => `
        <div class="prod-photo">
          <img src="${esc(it.url)}" alt="Photo ${i + 1}">
          ${i === 0 ? `<span class="prod-main">Main</span>` : ""}
          <div class="prod-photo-actions">
            ${i ? `<button type="button" data-product-ui="main" data-i="${i}">Make main</button>` : ""}
            <button type="button" data-product-ui="remove" data-i="${i}">Remove</button>
          </div>
        </div>`).join("")
        + (items.length < Backend.MAX_PRODUCT_PHOTOS ? `<button type="button" class="prod-add" data-product-ui="add">+ Add photos</button>` : "");
    };

    const drawProducts = () => {
      if (products instanceof Error) {
        panel.innerHTML = `<div class="tab-panel"><p class="form-error">Products are not set up yet: run supabase/products.sql in Supabase (see SETUP.md). (${esc(products.message)})</p></div>`;
        return;
      }
      photoState = {};
      const keyOf = (p) => p.id;
      const hidden = products.filter((p) => !p.published).length;
      panel.innerHTML = `
        <div class="tab-panel">
          <div class="panel-bar">
            <p class="muted">${products.length} product${products.length === 1 ? "" : "s"}${hidden ? ` · ${hidden} hidden` : ""}</p>
            <div class="req-actions">
              ${showNew ? "" : `<button class="btn btn-primary" type="button" data-product-ui="new">Add product</button>`}
              <button class="btn" type="button" id="refreshBtn">Refresh</button>
            </div>
          </div>
          ${showNew ? `
          <div class="req-card admin-req prod-new">
            <div class="req-body" style="border-top:0">
              <h3 class="form-title">New product</h3>
              ${productForm({ category: shopCats[0]?.slug, price: null, published: true }, "new")}
            </div>
          </div>` : ""}
          ${products.length ? `<div class="req-list">${products.map((p, i) => `
            <details class="req-card admin-req" data-pid="${esc(p.id)}" style="--d:${Math.min(i, 8) * 0.05}s">
              <summary class="prod-sum">
                <span class="prod-thumb">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ""}</span>
                <span class="prod-sum-text">
                  <span class="req-top"><h3>${esc(p.name)}</h3>${p.published ? "" : `<span class="status status-in_progress">Hidden</span>`}</span>
                  <span class="req-meta">${productMeta(p)}</span>
                </span>
              </summary>
              <div class="req-body">${productForm(p, keyOf(p))}</div>
            </details>`).join("")}</div>`
          : showNew ? "" : `<p class="empty">No products yet. Click “Add product” to add the first one.</p>`}
        </div>`;
      if (showNew) photoState.new = { items: [], removed: [] };
      products.forEach((p) => { photoState[keyOf(p)] = { items: p.photos.map((path, i) => ({ path, url: p.images[i] })), removed: [] }; });
      Object.keys(photoState).forEach(drawPhotos);
    };

    // Keep the shop pages in step after a change.
    const refreshShop = () => Backend.shopProducts().then(applyShop).catch(() => {});

    async function productClick(e) {
      const btn = e.target.closest("[data-product-ui]");
      const action = btn.dataset.productUi;
      if (action === "new") { showNew = true; drawProducts(); $(".prod-new input[name=name]", panel)?.focus(); return; }
      if (action === "cancel") { showNew = false; drawProducts(); return; }

      const form = btn.closest(".prod-form");
      const key = form.dataset.key;
      const st = photoState[key];

      if (action === "add") { $("[data-add-photos]", form).click(); return; }
      if (action === "main") { const [it] = st.items.splice(+btn.dataset.i, 1); st.items.unshift(it); drawPhotos(key); return; }
      if (action === "remove") {
        const [it] = st.items.splice(+btn.dataset.i, 1);
        if (it.path) st.removed.push(it.path); else URL.revokeObjectURL(it.url);
        drawPhotos(key);
        return;
      }
      if (action === "delete") {
        const p = products.find((x) => x.id === key);
        if (!confirm(`Delete “${p.name}”? This also deletes its photos and cannot be undone.`)) return;
        try {
          await busy(btn, "Deleting…", () => Backend.deleteProduct(p));
          products = products.filter((x) => x !== p);
          drawProducts();
          refreshShop();
          toast("Product deleted.");
        } catch (err) { toast(err.message, "error"); }
      }
    }

    // Photos picked with "+ Add photos"
    panel.addEventListener("change", (e) => {
      if (!e.target.matches("[data-add-photos]")) return;
      const form = e.target.closest(".prod-form");
      const key = form.dataset.key;
      const st = photoState[key];
      const files = [...e.target.files];
      e.target.value = "";
      const notImage = files.find((f) => f.type && !f.type.startsWith("image/"));
      if (notImage) { toast(`“${notImage.name}” is not an image.`, "error"); return; }
      const big = files.find((f) => f.size > 25 * 1024 * 1024);
      if (big) { toast(`“${big.name}” is larger than 25 MB.`, "error"); return; }
      const room = Backend.MAX_PRODUCT_PHOTOS - st.items.length;
      if (files.length > room) toast(`A product can have at most ${Backend.MAX_PRODUCT_PHOTOS} photos.`, "error");
      files.slice(0, room).forEach((file) => st.items.push({ file, url: URL.createObjectURL(file) }));
      drawPhotos(key);
    });

    const slugify = (s) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "") || "product";

    function newProductId(name) {
      const base = slugify(name);
      const taken = new Set(products.map((p) => p.id));
      let id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      return id;
    }

    async function saveProduct(form) {
      formError(form, "");
      if (!checkRequired(form)) return;
      const key = form.dataset.key;
      const isNew = key === "new";
      const st = photoState[key];

      const priceRaw = form.price.value.trim().replace(/\s|€/g, "").replace(",", ".");
      const price = priceRaw === "" ? null : Number(priceRaw);
      if (price !== null && !(Number.isFinite(price) && price >= 0 && price < 1e8)) {
        form.price.closest(".field").classList.add("invalid");
        formError(form, "Please write the price as a number, e.g. 45 or 45.50 (or leave it empty).");
        form.price.focus();
        return;
      }
      form.price.closest(".field").classList.remove("invalid");

      const fields = {
        name: form.name.value.trim(),
        category: form.category.value,
        price: price === null ? null : Math.round(price * 100) / 100,
        summary: form.summary.value.trim(),
        details: form.details.value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 30),
        audience: $$("input[name=audience]:checked", form).map((x) => x.value),
        published: form.published.checked,
      };
      const id = isNew ? newProductId(fields.name) : key;
      const uploaded = [];
      const button = $("button[type=submit]", form);

      try {
        await busy(button, st.items.some((it) => it.file) ? "Uploading photos…" : "Saving…", async () => {
          const photos = [];
          for (const it of st.items) {
            if (it.path) { photos.push(it.path); continue; }
            const path = await Backend.uploadProductPhoto(id, it.file, photos.length + 1);
            uploaded.push(path);
            photos.push(path);
          }
          if (isNew) await Backend.insertProduct({ id, ...fields, photos });
          else await Backend.updateProduct(id, { ...fields, photos });
          await Backend.removeProductPhotos(st.removed).catch(() => {});
        });
      } catch (err) {
        Backend.removeProductPhotos(uploaded).catch(() => {});
        formError(form, `Could not save. ${err.message}`);
        return;
      }

      st.items.forEach((it) => it.file && URL.revokeObjectURL(it.url));
      if (isNew) showNew = false;
      try { products = await Backend.allProducts(); } catch { /* keep the old list */ }
      drawProducts();
      if (!isNew) $(`details[data-pid="${CSS.escape(id)}"]`, panel)?.setAttribute("open", "");
      refreshShop();
      toast(isNew ? "Product added." : "Saved.");
    }

    const draws = [drawRequests, drawProducts, drawClients];
    setupTabs(tabs, (i) => withData(draws[i]));
  }

  /* ---------- router ---------- */

  let redirectTo = null;
  function redirect(hash) { redirectTo = hash; return ""; }

  function resolve() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    const [name = "home", ...args] = parts;
    const view = views[name] && !["notFound", "account"].includes(name) ? name : "notFound";
    return { name: view, args };
  }

  let navId = 0;
  let firstRender = true;

  // Products come from the database when it's connected; if that fails (or
  // before products.sql has been run) the examples in js/data.js are shown.
  const shopLoad = Backend.enabled
    ? Backend.shopProducts().catch((err) => { console.warn("Products not loaded, showing examples:", err.message); return null; })
    : Promise.resolve(null);

  function applyShop(rows) {
    if (!Array.isArray(rows)) return;
    PRODUCTS.splice(0, PRODUCTS.length, ...rows);
    buildSideNav();
  }

  async function render() {
    const id = ++navId;
    if (firstRender) {
      await Promise.all([Backend.ready, shopLoad.then(applyShop)]);
      const go = Backend.takeRedirect();
      if (go && go !== location.hash) { location.replace(go); return; }
    }
    if (id !== navId) return;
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

    const notice = Backend.takeNotice();
    if (notice) toast(notice.text, notice.kind);
  }

  // Signed in / out (or opened a password link): update the pages that depend on it.
  Backend.onChange(() => {
    if (firstRender) return;
    const go = Backend.takeRedirect();
    if (go && go !== location.hash) { location.hash = go; return; }
    if (["profile", "admin", "custom", "reset-password"].includes(resolve().name)) render();
  });

  function titleFor(name, args) {
    const base = "Scarlet FX Studio";
    if (name === "product") { const p = PRODUCTS.find((x) => x.id === args[0]); return p ? `${p.name} — ${base}` : base; }
    if (name === "products") { const c = catBySlug(args[0]); return `${c ? c.name : "All Products"} — ${base}`; }
    const titles = { custom: "Custom Orders", displays: "Displays", profile: "My Profile", "reset-password": "New password", admin: "Admin", about: "About", contact: "Contact", notFound: "Not found" };
    return titles[name] ? `${titles[name]} — ${base}` : `${base} — Prosthetics, Wigs & Special Effects`;
  }

  function updateActive(name, args) {
    $$("[data-nav]").forEach((el) => {
      const nav = el.dataset.nav;
      const on = nav === name || (nav === "products" && name === "product") || (nav === "profile" && name === "admin");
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
  }

  $("#sideNav").addEventListener("click", (e) => {
    const t = e.target.closest("[data-toggle]");
    if (!t) return;
    const item = t.closest(".side-item");
    const open = item.classList.toggle("expanded");
    t.setAttribute("aria-expanded", open);
    t.querySelector(".count").textContent = open ? "−" : "+";
  });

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
