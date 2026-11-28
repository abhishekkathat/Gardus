/* =============================================================================
 * GARDUS — core.js  (har page pe load hoti hai)
 * -----------------------------------------------------------------------------
 * Is ek file mein woh sab hai jo har page ko chahiye:
 *   1. Shared helpers   – price format, shoe dhoondhna, compare list, tile banana, toast
 *   2. Motion           – smooth scroll, page wipe, ripple, reveals, tilt
 *   3. Theme            – liquid glass ki cursor light, doodles, blobs ka drift
 *   4. Footer + Nav     – footer fade-in, active link, compare count, "/" se search
 *   5. Boot             – data/shoes.json laao, phir page ki apni scripts chalao
 *
 * HTML mein aise lagta hai:
 *   <script src="js/core.js" data-then="ai.js gallery.js"></script>
 * "data-then" wali files tab load hoti hain jab shoes ka data aa chuka ho.
 *
 * Note: fetch() file:// pe nahi chalta — site ko Live Server ya `npm start` se kholo.
 * ========================================================================== */


/* -----------------------------------------------------------------------------
 * 1. SHARED HELPERS
 * -------------------------------------------------------------------------- */

// GSAP ka CDN na mile to bhi page tootna nahi chahiye — khaali (no-op) gsap bana do
if (!window.gsap) {
  const noop = () => ({ kill() {} });
  window.gsap = { from: noop, to: noop, fromTo: noop, set: noop, utils: { toArray: () => [] } };
}

// Entrance animation (from / fromTo) khatam hote hi inline style hata do,
// warna bacha hua transform/opacity CSS hover se ladta rehta hai
if (gsap.from && !gsap.__gardusPatched) {
  const clean = vars => (vars && vars.clearProps == null && !vars.repeat ? Object.assign({}, vars, { clearProps: "transform,opacity" }) : vars);
  const from = gsap.from.bind(gsap), fromTo = gsap.fromTo.bind(gsap);
  gsap.from = (targets, vars) => from(targets, clean(vars));
  gsap.fromTo = (targets, fromVars, toVars) => fromTo(targets, fromVars, clean(toVars));
  gsap.__gardusPatched = true;
}

// Saari shoes yahan aati hain (boot step mein bharti hain)
var SHOES = [];

// Image na mile to yeh grey "Image coming soon" dikhega
const PLACEHOLDER = "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='260'>
     <rect width='100%' height='100%' fill='#ececee'/>
     <text x='50%' y='50%' fill='#9a9a9f' font-family='sans-serif' font-size='18'
           text-anchor='middle' dominant-baseline='middle'>Image coming soon</text>
   </svg>`);
const IMG_FALLBACK = `onerror="this.onerror=null;this.src=PLACEHOLDER"`;

const MAX_COMPARE = 3;                         // ek saath max 3 pairs compare
const COMPARE_KEY = "gardus-compare";          // localStorage ki key
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;   // user ko kam animation chahiye?

// HTML mein text daalne se pehle hamesha escape karo (XSS se bachne ke liye)
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ₹10,120 jaisa format; price nahi hai to "Price on request"
const rupee = n => (n == null || !Number.isFinite(Number(n)) ? "Price on request" : "₹" + Number(n).toLocaleString("en-IN"));
const shoeById = id => SHOES.find(s => s.id === id);
const shoeUrl = s => `shoe.html?id=${encodeURIComponent(s.id)}`;

// Har pair mein har field nahi hoti (real brands mein weight/drop abhi nahi hai).
// Isliye missing value ko null / "–" maano — 0 maan liya to sorting galat ho jaati.
const hasPrice = s => typeof s.price === "number" && Number.isFinite(s.price);
const specNum = (s, k) => { const v = parseFloat(s.specs && s.specs[k]); return Number.isFinite(v) ? v : null; };
const specText = (s, k) => (s.specs && s.specs[k]) || "–";
const specLine = s => [s.specs.Weight, s.specs.Drop].filter(Boolean).join(" · ") || s.type;
// Retailer ki photo (dusri site se) ka apna background hota hai — usko frame mein dikhate hain
const isPhoto = src => /^https?:\/\//i.test(src || "");

// Sort helper: jiski value nahi hai woh hamesha list ke end mein jaaye
const byKnown = (get, dir) => (a, b) => {
  const x = get(a), y = get(b);
  if (x == null) return y == null ? 0 : 1;
  if (y == null) return -1;
  return dir === "desc" ? y - x : x - y;
};

// ---- Compare list (localStorage mein, har page share karta hai) -------------
function getCompare() {
  try {
    const list = JSON.parse(localStorage.getItem(COMPARE_KEY)) || [];
    return [...new Set(list)].filter(shoeById);          // duplicate / purane ids hata do
  } catch (e) { return []; }
}
function setCompare(list) {
  try { localStorage.setItem(COMPARE_KEY, JSON.stringify(list)); } catch (e) {}
  window.dispatchEvent(new CustomEvent("gardus:compare", { detail: list }));   // baaki UI ko bata do
}
// Pair add / remove karo. Return: { list, on } — list full ho to null
function toggleCompare(id) {
  let list = getCompare();
  if (list.includes(id)) list = list.filter(x => x !== id);
  else {
    if (list.length >= MAX_COMPARE) {
      toast(`You can compare up to ${MAX_COMPARE} pairs`);
      return null;
    }
    list.push(id);
  }
  setCompare(list);
  return { list, on: list.includes(id) };
}

// ---- Shoe tile (gallery, similar pairs, AI picks) ---------------------------
// Square card: shoe ki photo, naam, brand/type (hover pe specs), price.
// opts: compare (+ button), picked (compare list), note (upar ka badge),
//       color (woh colourway dikhao), deltas (doosre pair se farak), vs (VS button)
function tileHTML(s, opts) {
  const o = opts || {};
  const on = !!o.picked && o.picked.includes(s.id);
  const col = o.color && (s.colors || []).find(c => c.name === o.color);
  const img = col ? col.image : s.image;
  const href = shoeUrl(s) + (col ? `&color=${encodeURIComponent(col.name)}` : "");
  return `
    <a class="tile glass ${isPhoto(img) ? "photo" : ""}" href="${href}">
      ${o.compare ? `<button type="button" class="tile-cmp ${on ? "on" : ""}" data-cmp="${esc(s.id)}"
          aria-pressed="${on}" aria-label="${on ? "Remove" : "Add"} ${esc(s.name)} ${on ? "from" : "to"} compare">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>` : ""}
      ${o.vs ? `<button type="button" class="tile-vs" data-vs="${esc(s.id)}" aria-label="Compare ${esc(s.name)} side by side">VS</button>` : ""}
      ${o.note ? `<span class="tile-note">${esc(o.note)}</span>` : ""}
      ${o.deltas && o.deltas.length ? `<span class="tile-deltas">${o.deltas.map(d =>
        `<i class="${d.good ? "good" : ""}">${esc(d.text)}</i>`).join("")}</span>` : ""}
      <div class="tile-img"><img src="${esc(img)}" alt="${esc(s.name)}" loading="lazy" decoding="async" ${IMG_FALLBACK} /></div>
      <div class="tile-foot">
        <div class="tile-name">
          <b>${esc(s.name)}</b>
          <span class="tile-sub"><span>${esc(s.brand || s.type)}</span><span>${esc(specLine(s))}</span></span>
        </div>
        <span class="tile-price">${rupee(s.price)}</span>
      </div>
    </a>`;
}

// ---- Toast: upar se aane wala chhota message --------------------------------
function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.className = "toast glass";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), 2400);
}


/* -----------------------------------------------------------------------------
 * 2. MOTION — smooth scroll, page wipe, ripple, reveals, tilt
 *    Sab optional hai: CDN na ho ya reduced motion ho, to page normal chalta hai.
 * -------------------------------------------------------------------------- */
function initMotion() {
  const reduce = REDUCED;
  const fine = matchMedia("(pointer: fine)").matches;          // mouse hai (touch nahi)?
  const hasST = !!(window.ScrollTrigger && gsap.registerPlugin);
  if (hasST) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });          // mobile toolbar aane-jaane pe jump nahi
  }
  if (gsap.defaults) gsap.defaults({ ease: "power3.out", duration: 0.8 });   // ek jaisi easing har jagah

  // ---- Smooth scroll (Lenis) ----
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.2 });
    window.lenis = lenis;
    if (hasST) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  window.scrollToEl = function (el) {
    if (!el) return;
    if (window.lenis) lenis.scrollTo(el, { offset: -90, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  // ---- Links: same page ka #hash → smooth glide, dusra page → wipe animation ----
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
    const url = new URL(a.getAttribute("href"), location.href);
    if (url.protocol !== location.protocol || url.host !== location.host) return;   // bahar ka link: chhod do
    if (url.pathname === location.pathname && url.search === location.search) {
      if (!url.hash) return;
      const el = document.querySelector(decodeURIComponent(url.hash));
      if (!el) return;
      e.preventDefault();
      scrollToEl(el);
      return;
    }
    if (reduce) return;
    e.preventDefault();
    document.documentElement.classList.add("mo-leave");
    setTimeout(() => { location.href = url.href; }, 430);
  });
  addEventListener("pageshow", () => document.documentElement.classList.remove("mo-leave"));

  // ---- Button dabane pe halka ripple ----
  if (!reduce) {
    const RIPPLE = ".pill, .btn, .tile-cmp, .filters button, .decode-tabs button";
    document.addEventListener("pointerdown", e => {
      if (e.button !== 0) return;
      const host = e.target.closest(RIPPLE);
      if (!host) return;
      const r = host.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const s = document.createElement("span");
      s.className = "mo-ripple";
      s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
      host.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }, { passive: true });
  }

  // ---- Tiles ka reveal (page scripts tiles banane ke baad isko call karti hain) ----
  let cardTriggers = [];
  window.motionCards = function () {
    if (!hasST || reduce) return false;
    cardTriggers = cardTriggers.filter(t => {                  // hat chuke tiles ke triggers saaf karo
      if (t.trigger && t.trigger.isConnected) return true;
      t.kill();
      return false;
    });
    const cards = gsap.utils.toArray(".tile:not([data-mo])");
    if (!cards.length) return true;
    cards.forEach(c => c.setAttribute("data-mo", ""));
    gsap.set(cards, { opacity: 0, y: 40, scale: 0.97 });
    cardTriggers = cardTriggers.concat(ScrollTrigger.batch(cards, {
      start: "top 92%",
      once: true,
      onEnter: b => gsap.to(b, {
        opacity: 1, y: 0, scale: 1, duration: 1, ease: "power3.out", stagger: 0.06, overwrite: true, clearProps: "transform"
      })
    }));
    ScrollTrigger.refresh();
    return true;
  };

  // ---- Hover: magnetic buttons + tilt hone wale cards (sirf mouse pe) ----
  if (fine && !reduce && gsap.quickTo) {
    const MAG = ".pill";
    const TILT = ".feat-card, .ai-mode";
    const setters = new WeakMap();                              // har element ke quickTo ek baar banao
    const quick = (el, props, opts) => {
      let q = setters.get(el);
      if (!q) {
        q = {};
        props.forEach(p => { q[p] = gsap.quickTo(el, p, opts); });
        setters.set(el, q);
      }
      return q;
    };
    let magEl = null, tiltEl = null;
    const release = (el, props) => {
      const q = setters.get(el);
      if (q) props.forEach(p => q[p](0));
    };
    document.addEventListener("pointermove", e => {
      const m = e.target.closest(MAG);
      if (magEl && magEl !== m) release(magEl, ["x", "y"]);
      magEl = m;
      if (m) {
        const r = m.getBoundingClientRect();
        const q = quick(m, ["x", "y"], { duration: 0.6, ease: "power3.out" });
        q.x((e.clientX - (r.left + r.width / 2)) * 0.22);
        q.y((e.clientY - (r.top + r.height / 2)) * 0.3);
      }
      const c = e.target.closest(TILT);
      if (tiltEl && tiltEl !== c) release(tiltEl, ["rotateX", "rotateY", "y"]);
      tiltEl = c;
      if (c) {
        const r = c.getBoundingClientRect();
        gsap.set(c, { transformPerspective: 1000 });
        const q = quick(c, ["rotateX", "rotateY", "y"], { duration: 0.9, ease: "power3.out" });
        q.rotateY(((e.clientX - r.left) / r.width - 0.5) * 7);
        q.rotateX(-((e.clientY - r.top) / r.height - 0.5) * 7);
        q.y(-5);
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => {
      if (magEl) release(magEl, ["x", "y"]);
      if (tiltEl) release(tiltEl, ["rotateX", "rotateY", "y"]);
      magEl = tiltEl = null;
    });
  }

  // ---- Scroll pe aane wale reveals ----
  if (!hasST || reduce) return;

  // Heading ke har word ko alag span mein todo, phir neeche se upar laao
  const splitWords = el => {
    if (el.dataset.splitDone) return [];
    el.dataset.splitDone = "1";
    el.innerHTML = el.innerHTML.split(/(<br\s*\/?>)/i).map(part =>
      /^<br/i.test(part) ? part :
        part.split(/(\s+)/).map(w => (w.trim() ? `<span class="mo-w"><span>${w}</span></span>` : w)).join("")
    ).join("");
    return [...el.querySelectorAll(".mo-w > span")];
  };
  document.querySelectorAll("[data-split]").forEach(el => {
    gsap.from(splitWords(el), {
      yPercent: 110, rotate: 4, duration: 1.1, ease: "power4.out", stagger: 0.06,
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    });
  });

  [".find-search", ".cmp-note", ".notice", ".decode-box"].forEach(sel =>
    gsap.utils.toArray(sel).forEach(el => gsap.from(el, {
      y: 40, opacity: 0, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true }
    })));

  [".feat-card", ".ai-mode"].forEach(sel => {
    const els = gsap.utils.toArray(sel);
    if (!els.length) return;
    gsap.set(els, { opacity: 0, y: 50 });
    ScrollTrigger.batch(els, {
      start: "top 94%", once: true,
      onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 })
    });
  });

  gsap.utils.toArray(".cta-band").forEach(c => gsap.from(c, {
    scale: 0.92, opacity: 0, duration: 1.2, ease: "power3.out",
    scrollTrigger: { trigger: c, start: "top 90%", once: true }
  }));

  motionCards();
  addEventListener("load", () => ScrollTrigger.refresh());
}


/* -----------------------------------------------------------------------------
 * 3. THEME — liquid glass ki details
 * -------------------------------------------------------------------------- */
function initTheme() {
  // Background mein sneaker doodles ki layer (blobs ke upar, content ke peeche)
  const bg = document.querySelector(".bg");
  if (bg && !bg.querySelector(".bg-doodles")) {
    const d = document.createElement("div");
    d.className = "bg-doodles";
    bg.append(d);
  }

  // Glass card pe cursor ke saath chalne wali roshni (--mx / --my CSS variables).
  // Sirf mouse pe, ek frame mein ek hi baar, aur card ka size tabhi naapo jab cursor naye card pe aaye
  if (!matchMedia("(pointer: fine)").matches) return;
  let frame = 0, lastEvent = null, card = null, box = null;
  document.addEventListener("pointermove", e => {
    lastEvent = e;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const g = lastEvent.target.closest && lastEvent.target.closest(".glass");
      if (!g) { card = null; return; }
      if (g !== card) { card = g; box = g.getBoundingClientRect(); }
      g.style.setProperty("--mx", (lastEvent.clientX - box.left) + "px");
      g.style.setProperty("--my", (lastEvent.clientY - box.top) + "px");
    });
  }, { passive: true });
  addEventListener("scroll", () => { card = null; }, { passive: true });   // scroll ke baad dobara naapo
}


/* -----------------------------------------------------------------------------
 * 4. FOOTER + NAV
 * -------------------------------------------------------------------------- */
// Footer screen pe aate hi fade-up
function initFooter() {
  const foot = document.querySelector(".site-foot");
  if (!foot || !("IntersectionObserver" in window)) return;
  foot.classList.add("f-rv");
  const io = new IntersectionObserver(entries => entries.forEach(x => {
    if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); }
  }), { threshold: 0.2 });
  io.observe(foot);
}

// Upar wali nav bar: active page, compare count, scroll pe chhup jaana
function initNav() {
  const nav = document.querySelector(".nav");
  if (!nav) return;

  // Jis page pe ho uska link highlight
  const page = location.pathname.split("/").pop() || "index.html";
  nav.querySelectorAll(".nav-links a").forEach(a => {
    if (a.getAttribute("href") === page) a.setAttribute("aria-current", "page");
  });

  // Compare icon pe count badge (badalne pe "pop" karta hai)
  const badge = document.getElementById("navCount");
  let lastCount = -1;
  const paintCount = () => {
    if (!badge) return;
    const n = getCompare().length;
    badge.textContent = n;
    badge.hidden = n === 0;
    if (lastCount !== -1 && n !== lastCount && n > 0) {
      gsap.fromTo(badge, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: "back.out(3)" });
    }
    lastCount = n;
  };
  addEventListener("gardus:compare", paintCount);
  addEventListener("storage", e => { if (e.key === COMPARE_KEY) paintCount(); });
  paintCount();

  // "/" dabao to page ka search box focus ho jaaye
  addEventListener("keydown", e => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest("input, textarea, select, [contenteditable]")) return;
    const box = document.querySelector("[data-search]");
    if (!box) return;
    e.preventDefault();
    if (window.scrollToEl) scrollToEl(box);
    box.focus({ preventScroll: true });
  });

  // Neeche scroll → nav chhupao, upar scroll → wapas dikhao
  let lastY = scrollY, ticking = false;
  const update = () => {
    const y = scrollY, diff = y - lastY;
    if (y < 80) nav.classList.remove("hide");
    else if (diff > 6) nav.classList.add("hide");
    else if (diff < -6) nav.classList.remove("hide");
    lastY = y;
    ticking = false;
  };
  addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  nav.addEventListener("focusin", () => nav.classList.remove("hide"));
}


/* -----------------------------------------------------------------------------
 * 5. BOOT — pehle data, phir shared UI, phir page ki scripts (ek-ek karke)
 * -------------------------------------------------------------------------- */
(function boot() {
  const me = document.currentScript;
  const jsBase = me ? me.src.replace(/[^/]*$/, "") : "js/";           // js/ folder ka path
  const queue = ((me && me.dataset.then) || "").split(/\s+/).filter(Boolean);

  // Page scripts order mein load karo: pehli load ho jaaye tab doosri
  const next = () => {
    const src = queue.shift();
    if (!src) return;
    const s = document.createElement("script");
    s.src = jsBase + src;
    s.onload = next;
    s.onerror = () => { console.error(`Gardus: couldn't load ${src}`); next(); };
    document.body.appendChild(s);
  };

  fetch("data/shoes.json")                                            // path page ke hisaab se (root)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(list => { SHOES = list; })
    .catch(err => console.error("Gardus: couldn't load data/shoes.json. Open the site through a web server.", err))
    .finally(() => {
      initMotion();      // motion pehle, taaki page scripts motionCards() use kar sakein
      initTheme();
      initFooter();
      initNav();
      next();
    });
})();
