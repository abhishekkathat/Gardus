/* =============================================================================
 * GARDUS — gallery.js  (gallery.html ka page)
 * -----------------------------------------------------------------------------
 * Yahan hai: search, sort, Filters panel (type, price, weight, drop, build,
 * best for, colour), active filter chips, tiles (24-24 karke) aur neeche ka compare bar.
 * Desktop pe Filters label right side mein khulta hai, phone pe page ke upar slide hota hai.
 * Har filter URL mein save hota hai — link share karo to wahi filtered view khulega.
 * ========================================================================== */
const grid = document.getElementById("grid");
const sortSel = document.getElementById("sort");
const bar = document.getElementById("compareBar");
const search = document.getElementById("search");
const fbtn = document.getElementById("fbtn");
const fside = document.getElementById("fside");
const fscrim = document.getElementById("fscrim");
const fchips = document.getElementById("fchips");
const fcount = document.getElementById("fcount");

// ---- Catalogue se nikli values (filter panel inhi se banta hai) ----
// Range sirf unhi pairs se jinke paas value hai (kuch pairs ka price/weight abhi nahi hai)
const range = vals => (vals.length ? [Math.min(...vals), Math.max(...vals)] : [0, 1]);
const PRICE = range(SHOES.filter(hasPrice).map(s => s.price));
const WEIGHT = range(SHOES.map(s => specNum(s, "Weight")).filter(v => v != null));
const PRICE_STEP = 500, WEIGHT_STEP = 5;
const priceFloor = Math.floor(PRICE[0] / PRICE_STEP) * PRICE_STEP;
const priceCeil = Math.ceil(PRICE[1] / PRICE_STEP) * PRICE_STEP;
const weightFloor = Math.floor(WEIGHT[0] / WEIGHT_STEP) * WEIGHT_STEP;
const weightCeil = Math.ceil(WEIGHT[1] / WEIGHT_STEP) * WEIGHT_STEP;

const DROPS = {
  any: { label: "Any", test: () => true },
  low: { label: "Low · 0–6 mm", short: "Low drop", test: d => d <= 6 },
  mid: { label: "Mid · 7–9 mm", short: "Mid drop", test: d => d >= 7 && d <= 9 },
  high: { label: "High · 10+ mm", short: "High drop", test: d => d >= 10 }
};
const FEATURES = {
  waterproof: { label: "Waterproof", test: s => /waterproof|membrane/i.test(s.specs.Upper) },
  carbon: { label: "Carbon plate", test: s => /carbon/i.test(s.specs.Midsole) },
  superfoam: { label: "Super foam", test: s => /supercritical|peba|nitrogen/i.test(s.specs.Midsole) },
  leather: { label: "Leather & suede", test: s => /leather|suede|nubuck/i.test(s.specs.Upper) },
  knit: { label: "Knit & mesh", test: s => /knit|mesh/i.test(s.specs.Upper) },
  lugs: { label: "Lugged grip", test: s => /lug|sticky/i.test(s.specs.Outsole) },
  gum: { label: "Gum sole", test: s => /gum/i.test(s.specs.Outsole) },
  air: { label: "Air unit", test: s => /air/i.test(s.specs.Midsole) }
};
const COLORS = (() => {
  const m = new Map();
  SHOES.forEach(s => (s.colors || []).forEach(c => {
    const e = m.get(c.name) || { name: c.name, hex: c.hex, n: 0 };
    e.n++;
    m.set(c.name, e);
  }));
  return [...m.values()].sort((a, b) => b.n - a.n);
})();
const USES = [...new Set(SHOES.map(s => s.specs["Best for"]).filter(Boolean))].sort();

// ---- State: shuru mein URL se padho ----
const params = new URLSearchParams(location.search);
const list = k => (params.get(k) || "").split(",").map(x => x.trim()).filter(Boolean);
const clamp = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
let activeType = SHOES.some(s => s.type === params.get("type")) ? params.get("type") : "All";
let query = (params.get("q") || "").trim().toLowerCase();
search.value = params.get("q") || "";
if (params.get("sort") && [...sortSel.options].some(o => o.value === params.get("sort"))) sortSel.value = params.get("sort");

const F = {
  pmin: clamp(+params.get("pmin"), priceFloor, priceCeil, priceFloor),
  pmax: clamp(+params.get("pmax") || NaN, priceFloor, priceCeil, priceCeil),
  wmax: clamp(+params.get("wmax") || NaN, weightFloor, weightCeil, weightCeil),
  drop: DROPS[params.get("drop")] ? params.get("drop") : "any",
  uses: new Set(list("use").filter(u => USES.includes(u))),
  colors: new Set(list("color").filter(c => COLORS.some(x => x.name === c))),
  feats: new Set(list("feat").filter(f => FEATURES[f]))
};
if (F.pmin > F.pmax) [F.pmin, F.pmax] = [F.pmax, F.pmin];

function activeCount() {
  return (activeType !== "All" ? 1 : 0) + (F.pmin > priceFloor || F.pmax < priceCeil ? 1 : 0) + (F.wmax < weightCeil ? 1 : 0) +
    (F.drop !== "any" ? 1 : 0) + F.uses.size + F.colors.size + F.feats.size;
}

function syncURL() {
  const p = new URLSearchParams();
  if (query) p.set("q", search.value.trim());
  if (activeType !== "All") p.set("type", activeType);
  if (sortSel.value !== "featured") p.set("sort", sortSel.value);
  if (F.pmin > priceFloor) p.set("pmin", F.pmin);
  if (F.pmax < priceCeil) p.set("pmax", F.pmax);
  if (F.wmax < weightCeil) p.set("wmax", F.wmax);
  if (F.drop !== "any") p.set("drop", F.drop);
  if (F.uses.size) p.set("use", [...F.uses].join(","));
  if (F.colors.size) p.set("color", [...F.colors].join(","));
  if (F.feats.size) p.set("feat", [...F.feats].join(","));
  const qs = p.toString();
  history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
}

// ---- Filter + sort ----
const SORTS = {
  featured: () => 0,
  "price-asc": byKnown(s => (hasPrice(s) ? s.price : null)),
  "price-desc": byKnown(s => (hasPrice(s) ? s.price : null), "desc"),
  weight: byKnown(s => specNum(s, "Weight")),
  drop: byKnown(s => specNum(s, "Drop")),
  name: (a, b) => a.name.localeCompare(b.name)
};
const haystack = s => [s.name, s.brand, s.type, s.colorway, s.description, ...Object.values(s.specs),
  ...(s.colors || []).map(c => c.name)].filter(Boolean).join(" ").toLowerCase();

// Filter on hai aur pair mein woh value hi nahi → pair bahar. Filter off → pair dikhta rahega
function matches(s, skipType) {
  if (!skipType && activeType !== "All" && s.type !== activeType) return false;
  if (query && !query.split(/\s+/).every(w => haystack(s).includes(w))) return false;
  if (F.pmin > priceFloor || F.pmax < priceCeil) {
    if (!hasPrice(s) || s.price < F.pmin || s.price > F.pmax) return false;
  }
  if (F.wmax < weightCeil) {
    const w = specNum(s, "Weight");
    if (w == null || w > F.wmax) return false;
  }
  if (F.drop !== "any") {
    const d = specNum(s, "Drop");
    if (d == null || !DROPS[F.drop].test(d)) return false;
  }
  if (F.uses.size && !F.uses.has(s.specs["Best for"])) return false;
  if (F.colors.size && !(s.colors || []).some(c => F.colors.has(c.name))) return false;
  for (const f of F.feats) if (!FEATURES[f].test(s)) return false;
  return true;
}
const currentList = () => SHOES.filter(s => matches(s)).sort(SORTS[sortSel.value] || SORTS.featured);
// Colour chuna hai to tile mein wahi colourway dikhao
const tileColor = s => (F.colors.size ? ((s.colors || []).find(c => F.colors.has(c.name)) || {}).name : null);

// ---- Tiles: ek baar mein 24, scroll pe aur ----
const PAGE = 24;
let shown = 0, results = [];
const more = document.createElement("div");
more.className = "grid-more";
more.innerHTML = '<button type="button" class="btn ghost">Show more</button>';
grid.after(more);

function appendPage() {
  const next = results.slice(shown, shown + PAGE);
  if (!next.length) return;
  const picked = getCompare();
  grid.insertAdjacentHTML("beforeend", next.map(s => tileHTML(s, { compare: true, picked, color: tileColor(s) })).join(""));
  shown += next.length;
  more.hidden = shown >= results.length;
  if (!(window.motionCards && motionCards())) {
    gsap.from(".tile:not([data-in])", { opacity: 0, y: 40, duration: 0.7, stagger: 0.05, ease: "power3.out" });
  }
  grid.querySelectorAll(".tile:not([data-in])").forEach(t => t.setAttribute("data-in", ""));
}

function render() {
  results = currentList();
  shown = 0;
  grid.innerHTML = "";
  paintChips();
  paintPanel();
  syncURL();
  if (!results.length) {
    grid.innerHTML = `<div class="empty"><p>No sneakers match that.</p>
      ${activeCount() || query ? '<button type="button" class="pill ghost" data-reset>Clear filters</button>' : ""}</div>`;
    more.hidden = true;
    return;
  }
  appendPage();
}

// Filter/sort badla: purane tiles neeche girein, phir naye upar aayein
function rerender() {
  const cards = grid.querySelectorAll(".tile");
  if (!cards.length || REDUCED || !window.ScrollTrigger) return render();
  gsap.to(cards, {
    opacity: 0, y: 24, scale: 0.97, duration: 0.25, stagger: 0.02, ease: "power2.in",
    overwrite: true, onComplete: render
  });
}
// Slider lagaatar fire hota hai — rukne ke baad hi redraw karo
let liveT;
const renderSoon = () => { clearTimeout(liveT); liveT = setTimeout(render, 140); };

more.querySelector("button").addEventListener("click", appendPage);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(es => { if (es[0].isIntersecting && !more.hidden) appendPage(); },
    { rootMargin: "0px 0px 600px 0px" }).observe(more);
}

const TYPES = [...new Set(SHOES.map(s => s.type))];

// ---- Filters panel ka andar ka hissa (sections, rows, counts) ----
const ICON = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
};
const PRICE_PRESETS = [[null, 5000], [5000, 10000], [10000, 15000], [15000, null]]
  .map(([a, b]) => [a == null ? priceFloor : a, b == null ? priceCeil : b])
  .filter(([a, b]) => a < b && a >= priceFloor && b <= priceCeil)
  .map(([a, b]) => ({ a, b, label: a === priceFloor ? `Under ${rupee(b)}` : b === priceCeil ? `${rupee(a)} and up` : `${rupee(a)} – ${rupee(b)}` }));
const WEIGHT_PRESETS = [[230, "Featherlight"], [280, "Light"], [330, "Everyday"]]
  .filter(([w]) => w > weightFloor && w < weightCeil)
  .map(([w, name]) => ({ w, label: `${name} · up to ${w} g` }));
const LIST_PEEK = 6;                       // lambi list mein pehle itne, baaki "Show more" mein
const COLLAPSE_KEY = "gardus-filters-collapsed";
let collapsed = new Set();
try { collapsed = new Set(JSON.parse(localStorage.getItem(COLLAPSE_KEY)) || []); } catch (e) {}

const row = (kind, attrs, label, extra) => `
  <button type="button" class="frow ${kind}" role="${kind === "radio" ? "radio" : "checkbox"}" aria-checked="false" ${attrs} data-nav>
    ${extra || `<span class="frow-box">${ICON.check}</span>`}
    <span class="frow-label">${esc(label)}</span><span class="frow-n"></span>
  </button>`;

function section(key, title, body, opts) {
  const o = opts || {};
  const shut = collapsed.has(key);
  return `
    <section class="fs-sec ${shut ? "shut" : ""}" data-sec="${key}">
      <h3 class="fs-h">
        <button type="button" class="fs-head" aria-expanded="${!shut}" aria-controls="fs-${key}" data-nav>
          <span>${esc(title)}</span><em class="fs-badge" hidden></em>${ICON.chev}
        </button>
        <button type="button" class="fs-clear" data-clear="${key}" hidden>Clear</button>
      </h3>
      <div class="fs-wrap" id="fs-${key}"><div class="fs-body" ${o.group ? `role="${o.group}" aria-label="${esc(title)}"` : ""}>${body}</div></div>
    </section>`;
}
function longList(items) {
  if (items.length <= LIST_PEEK + 2) return items.join("");
  return items.slice(0, LIST_PEEK).join("") +
    `<div class="fs-extra" hidden>${items.slice(LIST_PEEK).join("")}</div>
     <button type="button" class="fs-more" data-more data-nav>Show ${items.length - LIST_PEEK} more</button>`;
}

const fsBody = document.getElementById("fsBody");
function buildSide() {
  fsBody.innerHTML = `
    <div class="fs-top">
      <button type="button" class="fs-clearall" data-reset hidden>Clear all</button>
    </div>
    <div class="fs-scroll">
      ${section("type", "Type", TYPES.map(t => row("radio", `data-type="${esc(t)}"`, t)).join(""), { group: "radiogroup" })}
      ${section("price", "Price", `
        <div class="fs-out"><output id="fpPriceOut"></output></div>
        <div class="fp-range dual">
          <input type="range" id="fpMin" min="${priceFloor}" max="${priceCeil}" step="${PRICE_STEP}" aria-label="Minimum price" />
          <input type="range" id="fpMax" min="${priceFloor}" max="${priceCeil}" step="${PRICE_STEP}" aria-label="Maximum price" />
          <span class="fp-track"><i id="fpPriceFill"></i></span>
        </div>
        ${PRICE_PRESETS.map((p, i) => row("radio", `data-price="${i}"`, p.label)).join("")}`, { group: "radiogroup" })}
      ${section("weight", "Weight", `
        <div class="fs-out"><output id="fpWeightOut"></output></div>
        <div class="fp-range">
          <input type="range" id="fpW" min="${weightFloor}" max="${weightCeil}" step="${WEIGHT_STEP}" aria-label="Maximum weight" />
          <span class="fp-track"><i id="fpWFill"></i></span>
        </div>
        ${WEIGHT_PRESETS.map((p, i) => row("radio", `data-weight="${i}"`, p.label)).join("")}`, { group: "radiogroup" })}
      ${section("drop", "Drop", Object.entries(DROPS).filter(([k]) => k !== "any")
        .map(([k, d]) => row("radio", `data-drop="${k}"`, d.label)).join(""), { group: "radiogroup" })}
      ${section("feat", "Build", Object.entries(FEATURES).map(([k, f]) => row("check", `data-feat="${k}"`, f.label)).join(""), { group: "group" })}
      ${section("use", "Best for", longList(USES.map(u => row("check", `data-use="${esc(u)}"`, u))), { group: "group" })}
      ${section("color", "Colour", longList(COLORS.map(c => row("check", `data-color="${esc(c.name)}"`, c.name,
        `<span class="frow-dot" style="background:${esc(c.hex)}">${ICON.check}</span>`))), { group: "group" })}
    </div>
    <div class="fs-foot"><button type="button" class="pill" data-close-side id="fpShow"></button></div>`;
  paintPanel();
}

const pct = (v, a, b) => ((v - a) / (b - a)) * 100;
const priceOn = () => F.pmin > priceFloor || F.pmax < priceCeil;
const secActive = {
  type: () => (activeType !== "All" ? 1 : 0),
  price: () => (priceOn() ? 1 : 0),
  weight: () => (F.wmax < weightCeil ? 1 : 0),
  drop: () => (F.drop !== "any" ? 1 : 0),
  feat: () => F.feats.size,
  use: () => F.uses.size,
  color: () => F.colors.size
};

function paintPanel() {
  if (!fsBody.firstElementChild) return;
  const $ = id => fside.querySelector("#" + id);
  $("fpMin").value = F.pmin; $("fpMax").value = F.pmax; $("fpW").value = F.wmax;
  $("fpPriceOut").textContent = priceOn() ? `${rupee(F.pmin)} – ${rupee(F.pmax)}` : "Any price";
  $("fpWeightOut").textContent = F.wmax < weightCeil ? `Up to ${F.wmax} g` : "Any weight";
  $("fpPriceFill").style.cssText = `left:${pct(F.pmin, priceFloor, priceCeil)}%;right:${100 - pct(F.pmax, priceFloor, priceCeil)}%`;
  $("fpWFill").style.cssText = `left:0;right:${100 - pct(F.wmax, weightFloor, weightCeil)}%`;
  const check = (sel, on) => fside.querySelectorAll(sel).forEach(b => b.setAttribute("aria-checked", on(b)));
  check("[data-type]", b => b.dataset.type === activeType);
  check("[data-price]", b => { const p = PRICE_PRESETS[b.dataset.price]; return p.a === F.pmin && p.b === F.pmax; });
  check("[data-weight]", b => WEIGHT_PRESETS[b.dataset.weight].w === F.wmax);
  check("[data-drop]", b => b.dataset.drop === F.drop);
  check("[data-feat]", b => F.feats.has(b.dataset.feat));
  check("[data-use]", b => F.uses.has(b.dataset.use));
  check("[data-color]", b => F.colors.has(b.dataset.color));
  fside.querySelectorAll(".fs-sec").forEach(sec => {
    const n = secActive[sec.dataset.sec]();
    const badge = sec.querySelector(".fs-badge");
    badge.hidden = !n;
    badge.textContent = n;
    sec.querySelector(".fs-clear").hidden = !n;
    // "Show more" ke andar wala option chuna hai to list khuli rakho
    const extra = sec.querySelector(".fs-extra");
    if (extra && extra.querySelector('[aria-checked="true"]')) setExtra(sec, true);
  });
  fside.querySelector(".fs-clearall").hidden = !activeCount();
  paintPanelCounts();
}

// Har option chunne pe kitne pairs bachenge (0 bachte hain to option halka dikhega)
function countWith(patch, fn) {
  const keep = {};
  for (const k in patch) { keep[k] = F[k]; F[k] = patch[k]; }
  const pool = SHOES.filter(s => matches(s));
  Object.assign(F, keep);
  return fn(pool);
}
function setN(b, n) {
  b.querySelector(".frow-n").textContent = n;
  b.classList.toggle("dim", !n && b.getAttribute("aria-checked") !== "true");
}
function paintPanelCounts() {
  if (!fsBody.firstElementChild) return;
  const base = SHOES.filter(s => matches(s));
  const n = base.length;
  fside.querySelector("#fpShow").textContent = n ? `Show ${n} ${n === 1 ? "pair" : "pairs"}` : "No pairs match";
  const anyType = SHOES.filter(s => matches(s, true));
  fside.querySelectorAll("[data-type]").forEach(b => setN(b, anyType.filter(s => s.type === b.dataset.type).length));
  countWith({ pmin: priceFloor, pmax: priceCeil }, pool => fside.querySelectorAll("[data-price]").forEach(b => {
    const p = PRICE_PRESETS[b.dataset.price];
    setN(b, pool.filter(s => hasPrice(s) && s.price >= p.a && s.price <= p.b).length);
  }));
  countWith({ wmax: weightCeil }, pool => fside.querySelectorAll("[data-weight]").forEach(b => {
    setN(b, pool.filter(s => { const w = specNum(s, "Weight"); return w != null && w <= WEIGHT_PRESETS[b.dataset.weight].w; }).length);
  }));
  countWith({ drop: "any" }, pool => fside.querySelectorAll("[data-drop]").forEach(b => {
    setN(b, pool.filter(s => { const d = specNum(s, "Drop"); return d != null && DROPS[b.dataset.drop].test(d); }).length);
  }));
  fside.querySelectorAll("[data-feat]").forEach(b =>
    setN(b, F.feats.has(b.dataset.feat) ? n : base.filter(FEATURES[b.dataset.feat].test).length));
  countWith({ uses: new Set() }, pool => fside.querySelectorAll("[data-use]").forEach(b =>
    setN(b, pool.filter(s => s.specs["Best for"] === b.dataset.use).length)));
  countWith({ colors: new Set() }, pool => fside.querySelectorAll("[data-color]").forEach(b =>
    setN(b, pool.filter(s => (s.colors || []).some(c => c.name === b.dataset.color)).length)));
}

function setExtra(sec, open) {
  const extra = sec.querySelector(".fs-extra"), btn = sec.querySelector("[data-more]");
  if (!extra) return;
  extra.hidden = !open;
  btn.textContent = open ? "Show less" : `Show ${extra.children.length} more`;
}
function toggleSection(sec) {
  const shut = !sec.classList.contains("shut");
  sec.classList.toggle("shut", shut);
  sec.querySelector(".fs-head").setAttribute("aria-expanded", !shut);
  shut ? collapsed.add(sec.dataset.sec) : collapsed.delete(sec.dataset.sec);
  try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify([...collapsed])); } catch (e) {}
}
const CLEAR = {
  type: () => { activeType = "All"; },
  price: () => { F.pmin = priceFloor; F.pmax = priceCeil; },
  weight: () => { F.wmax = weightCeil; },
  drop: () => { F.drop = "any"; },
  feat: () => F.feats.clear(),
  use: () => F.uses.clear(),
  color: () => F.colors.clear()
};

fside.addEventListener("input", e => {
  const t = e.target;
  if (t.id === "fpMin") F.pmin = Math.min(+t.value, F.pmax);
  else if (t.id === "fpMax") F.pmax = Math.max(+t.value, F.pmin);
  else if (t.id === "fpW") F.wmax = +t.value;
  else return;
  paintPanel();
  renderSoon();
});
fside.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.hasAttribute("data-close-side")) return openSide(false);
  if (b.classList.contains("fs-head")) return toggleSection(b.closest(".fs-sec"));
  if (b.hasAttribute("data-more")) { const sec = b.closest(".fs-sec"); return setExtra(sec, sec.querySelector(".fs-extra").hidden); }
  const d = b.dataset;
  if (d.clear) CLEAR[d.clear]();
  else if (d.type) activeType = activeType === d.type ? "All" : d.type;
  else if (d.price) {
    const p = PRICE_PRESETS[d.price];
    if (p.a === F.pmin && p.b === F.pmax) CLEAR.price(); else { F.pmin = p.a; F.pmax = p.b; }
  } else if (d.weight) {
    const w = WEIGHT_PRESETS[d.weight].w;
    F.wmax = F.wmax === w ? weightCeil : w;
  } else if (d.drop) F.drop = F.drop === d.drop ? "any" : d.drop;
  else if (d.feat) toggleIn(F.feats, d.feat);
  else if (d.use) toggleIn(F.uses, d.use);
  else if (d.color) toggleIn(F.colors, d.color);
  else return;
  render();
});
const toggleIn = (set, v) => (set.has(v) ? set.delete(v) : set.add(v));

// ↑/↓ se list mein chalo, Home/End se shuru/aakhir pe jao
fside.addEventListener("keydown", e => {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || e.target.type === "range") return;
  const items = [...fside.querySelectorAll("[data-nav]")].filter(el => el.offsetParent && !el.closest(".shut .fs-wrap"));
  const i = items.indexOf(document.activeElement);
  if (i < 0 && !["Home", "End"].includes(e.key)) return;
  e.preventDefault();
  const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
    : Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
  items[next].focus();
  items[next].scrollIntoView({ block: "nearest" });
});

// ---- Filters label: click pe right side mein expand (phone pe page ke upar slide) ----
const galLayout = document.getElementById("galLayout");
const overlayMQ = matchMedia("(max-width: 860px)");
let locked = false;
function setLock(on) {                     // scroll tabhi lock jab panel page ko dhak raha ho (phone)
  if (on === locked) return;
  locked = on;
  document.documentElement.classList.toggle("ai-open", on);
  if (window.lenis) on ? lenis.stop() : lenis.start();
}
function syncOverlay() {
  const over = fside.classList.contains("open") && overlayMQ.matches;
  fscrim.hidden = !over;
  setLock(over);
}
function openSide(open) {
  if (open === fside.classList.contains("open")) return;
  fside.classList.toggle("open", open);
  galLayout.classList.toggle("fopen", open);
  fbtn.setAttribute("aria-expanded", open);
  syncOverlay();
  if (open) setTimeout(() => { const f = fside.querySelector("[data-nav]"); f && f.focus({ preventScroll: true }); }, 60);
  else fbtn.focus({ preventScroll: true });
  // panel khulne pe grid ki width badalti hai — scroll animations dobara naapo
  if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 600);
}
fbtn.addEventListener("click", () => openSide(!fside.classList.contains("open")));
fscrim.addEventListener("click", () => openSide(false));
overlayMQ.addEventListener("change", syncOverlay);
addEventListener("keydown", e => { if (e.key === "Escape" && fside.classList.contains("open")) openSide(false); });

function resetFilters() {
  Object.values(CLEAR).forEach(fn => fn());
}
document.addEventListener("click", e => {
  if (!e.target.closest("[data-reset]")) return;
  resetFilters();
  if (e.target.closest(".empty")) { query = ""; search.value = ""; }
  rerender();
});

// ---- Active filter chips (× dabao to hat jaata hai) ----
function paintChips() {
  const chips = [];
  if (activeType !== "All") chips.push(["type", "", activeType]);
  if (F.pmin > priceFloor || F.pmax < priceCeil) chips.push(["price", "", `${rupee(F.pmin)} – ${rupee(F.pmax)}`]);
  if (F.wmax < weightCeil) chips.push(["weight", "", `≤ ${F.wmax} g`]);
  if (F.drop !== "any") chips.push(["drop", "", DROPS[F.drop].short]);
  F.feats.forEach(f => chips.push(["feat", f, FEATURES[f].label]));
  F.uses.forEach(u => chips.push(["use", u, u]));
  F.colors.forEach(c => chips.push(["color", c, c, (COLORS.find(x => x.name === c) || {}).hex]));
  const n = chips.length;
  fcount.hidden = !n;
  fcount.textContent = n;
  fchips.innerHTML = n ? chips.map(([k, v, label, hex]) => `
    <button type="button" class="fchip" data-chip="${k}" data-v="${esc(v)}" aria-label="Remove ${esc(label)}">
      ${hex ? `<span class="fchip-dot" style="background:${esc(hex)}"></span>` : ""}${esc(label)}
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>
    </button>`).join("") + '<button type="button" class="fchip-clear" data-reset>Clear all</button>' : "";
}
fchips.addEventListener("click", e => {
  const c = e.target.closest("[data-chip]");
  if (!c) return;
  const v = c.dataset.v;
  ({ ...CLEAR, feat: () => F.feats.delete(v), use: () => F.uses.delete(v), color: () => F.colors.delete(v) })[c.dataset.chip]();
  rerender();
});

// ---- Compare bar (neeche) ----
function updateBar() {
  const picked = getCompare();
  const n = picked.length;
  bar.classList.toggle("show", n > 0);
  document.getElementById("cmpThumbs").innerHTML = picked.map(id => {
    const s = shoeById(id);
    return `<img src="${esc(s.image)}" alt="${esc(s.name)}" title="${esc(s.name)}" decoding="async" ${IMG_FALLBACK} />`;
  }).join("");
  document.getElementById("cmpText").textContent = `${n} / ${MAX_COMPARE}`;
  document.getElementById("cmpGo").hidden = n < 2;
}

function syncButtons() {
  const picked = getCompare();
  grid.querySelectorAll("[data-cmp]").forEach(b => {
    const on = picked.includes(b.dataset.cmp);
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on);
    const name = shoeById(b.dataset.cmp).name;
    b.setAttribute("aria-label", on ? `Remove ${name} from compare` : `Add ${name} to compare`);
  });
  updateBar();
}

// Shoe ki copy udd ke compare bar mein jaati hai
function flyToBar(tile) {
  const img = tile && tile.querySelector(".tile-img img");
  if (!img || REDUCED || !window.ScrollTrigger) return;
  const r = img.getBoundingClientRect();
  const fly = img.cloneNode();
  fly.className = "fly";
  fly.removeAttribute("loading");
  Object.assign(fly.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  document.body.appendChild(fly);
  gsap.to(fly, {
    x: innerWidth / 2 - (r.left + r.width / 2),
    y: innerHeight - 50 - (r.top + r.height / 2),
    scale: 0.14, rotate: -25, opacity: 0.4, duration: 0.85, ease: "power3.in",
    onComplete: () => {
      fly.remove();
      gsap.fromTo("#cmpThumbs img:last-child", { scale: 1.6 }, { scale: 1, duration: 0.6, ease: "back.out(3)" });
    }
  });
}

grid.addEventListener("click", e => {
  const btn = e.target.closest(".tile-cmp");
  if (!btn) return;
  e.preventDefault();                    // tile khud ek link hai, page na khule
  const r = toggleCompare(btn.dataset.cmp);
  if (!r) {
    gsap.fromTo(btn, { x: -6 }, { x: 0, duration: 0.5, ease: "elastic.out(1, .3)", clearProps: "transform" });
    return;
  }
  syncButtons();
  gsap.fromTo(btn, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: "back.out(3)", clearProps: "transform" });
  if (r.on) flyToBar(btn.closest(".tile"));
});

document.getElementById("cmpClear").addEventListener("click", () => {
  setCompare([]);
  syncButtons();
});
addEventListener("storage", e => { if (e.key === COMPARE_KEY) syncButtons(); });

// ---- Search + sort ----
search.addEventListener("input", () => {
  query = search.value.trim().toLowerCase();
  paintPanelCounts();
  render();
});
sortSel.addEventListener("change", rerender);

buildSide();
render();
updateBar();
