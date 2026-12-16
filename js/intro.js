/* =========================================================================
   Scarlet FX Studio — opening intro
   Three wolf-claw tears rip through the logo on a dark opening screen as the
   visitor scrolls (the home page shows through the gashes), then the screen
   breaks apart along the tears. Plays every time the site is opened on the
   home page, and (desktop only) comes back in reverse when the visitor
   scrolls up past the top of the home page. Never with reduced motion.
   ========================================================================= */
(() => {
  "use strict";

  const onHome = () => ["", "#", "#/"].includes(location.hash) && !location.search;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // ---- Timeline (progress 0 → 1 over about 1.3 screens of scrolling) ----
  const SCROLL_SCREENS = 1.3;
  const CUTS = [ // when each tear is ripped, and how much of its line it covers (0 = top, 1 = bottom)
    { from: 0.04, to: 0.30, a: 0.10, b: 0.86 },
    { from: 0.12, to: 0.40, a: 0.04, b: 0.96 },
    { from: 0.20, to: 0.50, a: 0.14, b: 0.92 },
  ];
  const TEAR_FROM = 0.58;  // the pieces start falling apart here
  const AUTO_SPEED = 0.55; // progress per second when the cue is pressed
  const SAMPLES = 140;     // points along each tear line

  // ---- Markup ----
  const scene = `
    <div class="intro-scene">
      <div class="intro-logo">
        <span class="intro-logo-main"><img src="images/scarlet-wordmark.png" alt="" draggable="false"><em>FX</em></span>
        <span class="intro-logo-sub">Studio</span>
      </div>
    </div>
    <svg class="intro-edges" aria-hidden="true"><path/></svg>`;

  const root = document.createElement("div");
  root.className = "intro";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Scarlet FX Studio intro. Scroll or press Enter to continue.");
  root.innerHTML = `
    <svg class="intro-shade" aria-hidden="true"><path/></svg>
    <div class="intro-pieces">
      ${[0, 1, 2, 3].map((i) => `<div class="intro-piece" data-i="${i}">${scene}</div>`).join("")}
    </div>
    <button class="intro-skip" type="button">Skip intro <span aria-hidden="true">→</span></button>
    <button class="intro-cue" type="button">Scroll to enter <span class="intro-cue-arrow" aria-hidden="true">↓</span></button>`;

  const pieces = [...root.querySelectorAll(".intro-piece")];
  const edgeSvgs = pieces.map((p) => p.querySelector(".intro-edges"));
  const edgePaths = edgeSvgs.map((s) => s.querySelector("path"));
  const shade = root.querySelector(".intro-shade");
  const shadePath = shade.querySelector("path");
  const cue = root.querySelector(".intro-cue");
  const skip = root.querySelector(".intro-skip");

  // Keep the rest of the page out of reach (keyboard / screen readers) while the intro is up.
  const behind = () => [...document.body.children].filter((el) => el !== root && el.tagName !== "SCRIPT");
  const setInert = (on) => behind().forEach((el) => { el.inert = on; });
  document.addEventListener("DOMContentLoaded", () => { if (root.isConnected) setInert(true); });

  // ---- Rough edges: fixed random numbers so the tears keep their shape ----
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // Irregular torn edge: smoothed noise plus the odd deeper bite.
  function tornEdge() {
    const raw = Array.from({ length: SAMPLES + 1 }, () => rand());
    return raw.map((v, k) => {
      const sm = (raw[Math.max(0, k - 2)] + 2 * raw[Math.max(0, k - 1)] + 3 * v
        + 2 * raw[Math.min(SAMPLES, k + 1)] + raw[Math.min(SAMPLES, k + 2)]) / 9;
      const bite = rand() < 0.08 ? 0.35 + rand() * 0.3 : 0;
      return sm - 0.5 + bite + (rand() - 0.5) * 0.18;
    });
  }
  const ROUGH = CUTS.map(() => ({
    left: tornEdge(),
    right: tornEdge(),
    wobble: [rand() * 6.28, rand() * 6.28, 0.7 + rand() * 0.6],
  }));

  // ---- Geometry: three parallel diagonal claw lines, top-right → bottom-left ----
  let W = 0, H = 0, PAD = 40, lines = [], normal = { x: 1, y: 0 }, along = { x: 0, y: 1 }, gash = 20;

  function layout() {
    W = window.innerWidth;
    H = window.innerHeight;
    [...edgeSvgs, shade].forEach((s) => s.setAttribute("viewBox", `0 0 ${W} ${H}`));
    const slant = Math.min(H * 0.55, W * 0.6); // horizontal drift from top to bottom
    const gap = Math.min(W * 0.15, 190);       // distance between the claw marks
    lines = [-1, 0, 1].map((k) => {
      const mid = W / 2 + k * gap;
      return { x1: mid + slant / 2, y1: -PAD, x2: mid - slant / 2, y2: H + PAD };
    });
    const dx = lines[0].x2 - lines[0].x1, dy = lines[0].y2 - lines[0].y1;
    const len = Math.hypot(dx, dy);
    along = { x: dx / len, y: dy / len };
    normal = { x: dy / len, y: -dx / len }; // points to the right of the lines
    gash = Math.max(12, Math.min(W, H) * 0.045);
    shade.style.strokeWidth = `${(gash * 0.7).toFixed(1)}px`;
  }

  // Edge points of tear `i`, ripped open from a to `drawn` (0..1) of its length.
  // Returns left/right edges (top → bottom) and the index range that is open.
  function tearEdges(i, drawn) {
    const ln = lines[i], c = CUTS[i], r = ROUGH[i];
    const head = c.a + (c.b - c.a) * drawn;
    const L = [], R = [];
    let first = -1, last = -1;
    for (let k = 0; k <= SAMPLES; k++) {
      const s = k / SAMPLES;
      // gentle sideways wobble so the claw line isn't ruler-straight
      const wob = gash * 0.35 * Math.sin(s * 5.5 * r.wobble[2] + r.wobble[0]) + gash * 0.15 * Math.sin(s * 13 + r.wobble[1]);
      const cx = ln.x1 + (ln.x2 - ln.x1) * s + normal.x * wob;
      const cy = ln.y1 + (ln.y2 - ln.y1) * s + normal.y * wob;
      let w = 0;
      if (drawn > 0 && s >= c.a && s <= head) {
        const u = (s - c.a) / (c.b - c.a);
        w = gash * Math.pow(Math.sin(Math.PI * u), 0.6);          // widest in the middle
        const tip = (head - s) / ((c.b - c.a) * 0.1);              // pointed moving tip
        if (drawn < 1 && tip < 1) w *= Math.max(0, tip);
        if (w > 0.3) { if (first < 0) first = k; last = k; }
      }
      // ragged, torn edges: each side gets its own random bite
      const wl = w * (0.5 + 0.75 * r.left[k]), wr = w * (0.5 + 0.75 * r.right[k]);
      L.push([cx - normal.x * wl, cy - normal.y * wl]);
      R.push([cx + normal.x * wr, cy + normal.y * wr]);
    }
    return { L, R, first, last };
  }

  const pt = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  // Closed outline of the open part of a tear.
  function holePath(t) {
    if (t.first < 0) return "";
    const a = Math.max(0, t.first - 1), b = Math.min(SAMPLES, t.last + 1);
    let d = `M${pt(t.L[a])}`;
    for (let k = a + 1; k <= b; k++) d += `L${pt(t.L[k])}`;
    for (let k = b; k >= a; k--) d += `L${pt(t.R[k])}`;
    return d + "Z";
  }

  // Piece i lies between tear i-1 (its right edge) and tear i (its left edge).
  function bandPath(full, i) {
    const far = W + H;
    const left = i === 0 ? [[-far, -PAD], [-far, H + PAD]] : full[i - 1].R;
    const right = i === 3 ? [[far, -PAD], [far, H + PAD]] : full[i].L;
    let d = `M${pt(left[0])}`;
    for (let k = 1; k < left.length; k++) d += `L${pt(left[k])}`;
    for (let k = right.length - 1; k >= 0; k--) d += `L${pt(right[k])}`;
    return d + "Z";
  }
  // Light torn rim along a piece's own torn sides (open lines, not the screen edges).
  function rimPath(full, i) {
    const line = (pts) => `M${pts.map(pt).join("L")}`;
    return (i > 0 ? line(full[i - 1].R) : "") + (i < 3 ? line(full[i].L) : "");
  }

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function draw(p) {
    const tear = easeInOut(clamp01((p - TEAR_FROM) / (1 - TEAR_FROM)));

    if (!tear) {
      // One whole screen with the claw gashes cut out of it (the page shows through).
      const holes = CUTS.map((c, i) => holePath(tearEdges(i, clamp01((p - c.from) / (c.to - c.from))))).join("");
      pieces.forEach((piece, i) => {
        piece.style.display = i === 0 ? "" : "none";
        piece.style.transform = piece.style.opacity = "";
      });
      pieces[0].style.clipPath = holes ? `path(evenodd, "M0 0H${W}V${H}H0Z${holes}")` : "none";
      edgePaths[0].setAttribute("d", holes);
      shadePath.setAttribute("d", holes); // dark depth inside the gashes
      shade.style.opacity = "";
    } else {
      // Four pieces, split along the tears, falling away from each other.
      const full = CUTS.map((c, i) => tearEdges(i, 1));
      shade.style.opacity = String(1 - clamp01(tear / 0.12));
      const dist = Math.max(W, H) * 0.75;
      pieces.forEach((piece, i) => {
        const side = i - 1.5;                   // -1.5, -0.5, 0.5, 1.5
        const slide = (i % 2 ? 1 : -1) * 0.35;  // alternate up / down along the tear
        const x = (normal.x * side * 0.9 + along.x * slide) * dist * tear;
        const y = (normal.y * side * 0.9 + along.y * slide) * dist * tear;
        piece.style.display = "";
        piece.style.clipPath = `path("${bandPath(full, i)}")`;
        piece.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(side * 2.2 * tear).toFixed(2)}deg)`;
        piece.style.opacity = String(1 - clamp01((tear - 0.55) / 0.45));
        edgePaths[i].setAttribute("d", rimPath(full, i));
      });
    }

    cue.style.opacity = String(1 - clamp01(p / 0.06));
    cue.style.pointerEvents = p > 0.06 ? "none" : "";
    skip.style.opacity = String(1 - clamp01((p - TEAR_FROM) / 0.15));
  }

  // ---- Progress: driven by wheel / touch / keys, smoothed every frame ----
  let target = 0, shown = 0, auto = false, last = 0, raf = 0, open = false, idle = 0;
  const END = 0.999;

  const nudge = (px) => {
    auto = false;
    target = clamp01(target + px / (H * SCROLL_SCREENS));
    // If the visitor stops while the pieces are mostly gone, finish by itself
    // (so a near-invisible intro never sits over the page).
    clearTimeout(idle);
    idle = setTimeout(() => { if (open && target > 0.82 && target < 1) play(); }, 260);
    kick();
  };

  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (auto) target = Math.min(1, target + AUTO_SPEED * dt);
    shown += (target - shown) * (1 - Math.exp(-dt * 9));
    if (Math.abs(target - shown) < 0.0005) shown = target;
    draw(shown);
    if (shown >= END) return close(false);
    if (shown !== target || auto) kick();
    else last = 0;
  }
  function kick() { if (!raf && open) raf = requestAnimationFrame(frame); }

  function onWheel(e) {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1;
    nudge(e.deltaY * unit);
  }
  let touchY = null;
  const onTouchStart = (e) => { touchY = e.touches[0].clientY; };
  function onTouchMove(e) {
    if (touchY == null) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    nudge((touchY - y) * 1.4);
    touchY = y;
  }
  function onKey(e) {
    const step = { ArrowDown: 80, ArrowUp: -80, PageDown: H * 0.6, PageUp: -H * 0.6, " ": H * 0.5 }[e.key];
    if (step != null && !e.target.closest?.("button")) { e.preventDefault(); nudge(step); }
    else if (e.key === "Enter" && e.target === document.body) { e.preventDefault(); play(); }
    else if (e.key === "Escape") close(true);
  }
  function play() { auto = true; kick(); }
  function onResize() { layout(); draw(shown); }

  // Show the intro, starting at progress `from` (0 = whole screen, ~1 = pieces gone).
  function show(from) {
    if (open) return;
    open = true;
    target = shown = from;
    auto = false; last = 0; touchY = null;
    root.classList.remove("is-leaving");
    root.classList.toggle("is-back", from > 0); // coming back: no fade-in, it is already "there"
    if (!root.isConnected) document.body.prepend(root);
    document.documentElement.classList.add("intro-on");
    setInert(true);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    layout();
    draw(shown);
  }

  function close(skipped) {
    if (!open) return;
    open = false;
    cancelAnimationFrame(raf); raf = 0;
    clearTimeout(idle);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    setInert(false);
    const remove = () => {
      if (open) return; // reopened meanwhile
      root.remove();
      document.documentElement.classList.remove("intro-on");
      window.scrollTo(0, 0);
      document.getElementById("main")?.focus({ preventScroll: true });
      atTopSince = performance.now();
    };
    if (skipped) {
      root.classList.add("is-leaving");
      setTimeout(remove, 450);
    } else remove();
  }

  cue.addEventListener("click", play);
  skip.addEventListener("click", () => close(true));
  // Browser back/forward to another page while the intro is up: just remove it.
  window.addEventListener("hashchange", () => { if (open && !onHome()) close(false); });

  // ---- Coming back (desktop only): scrolling up while already at the top of the home page ----
  // Not on phones / tablets: there, pulling down at the top refreshes the page as usual.
  // Only once the page has rested at the top for a moment, so the leftover
  // momentum of a fast scroll up doesn't trigger it by accident.
  let atTopSince = performance.now(), pull = 0;
  window.addEventListener("scroll", () => {
    if (window.scrollY > 0) { atTopSince = 0; pull = 0; }
    else if (!atTopSince) atTopSince = performance.now();
  }, { passive: true });

  const desktop = window.matchMedia("(hover: hover) and (pointer: fine)");
  const canReturn = () =>
    desktop.matches && !open && onHome() && window.scrollY <= 0 && atTopSince && performance.now() - atTopSince > 350 &&
    !document.body.classList.contains("no-scroll"); // side panel / search not open

  function pullBack(px, e) { // px: how far the visitor pushed upward
    if (!canReturn()) { pull = 0; return; }
    e?.preventDefault();
    pull += px;
    if (pull > 40) { pull = 0; show(0.985); nudge(-px); }
  }
  window.addEventListener("wheel", (e) => {
    if (e.deltaY < 0) pullBack(-e.deltaY * (e.deltaMode === 1 ? 16 : 1), e);
    else pull = 0;
  }, { passive: false });
  window.addEventListener("keydown", (e) => {
    if ((e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home") && !e.target.closest?.("input, textarea, select")) {
      if (canReturn()) { e.preventDefault(); show(0.985); nudge(-H * 0.3); }
    }
  });

  // ---- First load ----
  if (onHome()) {
    document.body.prepend(root);
    show(0);
  }
})();
