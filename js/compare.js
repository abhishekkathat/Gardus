/* =============================================================================
 * GARDUS — compare.js  (compare.html ka page)
 * -----------------------------------------------------------------------------
 * 3 tak pairs side by side. Upar: Back, "Add pair" (sirf 2 pairs pe), Clear all.
 * Har column pe × (hatao) aur Swap. Picker se collection ka koi bhi pair jodo.
 * ========================================================================== */
const root = document.getElementById("compare");
let pickerEl = null, lastFocus = null;

const ICON = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
};

// ---- Table banao ----
function render(animate) {
  const shoes = getCompare().map(shoeById);
  const n = shoes.length;
  // 2 se kam pairs: khaali "Add pair" columns. 2 pairs: sirf dono compare + upar "Add pair" button.
  // 3 pairs: aur add nahi hota.
  const slots = Math.max(0, 2 - n);
  const cols = n + slots;
  const narrow = matchMedia("(max-width: 640px)").matches;
  const grid = `${narrow ? "64px" : "160px"} repeat(${cols}, minmax(0, 1fr))`;

  // ★ / ● tabhi lagta hai jab kam se kam 2 pairs mein woh value ho
  const weights = shoes.map(s => specNum(s, "Weight") ?? Infinity);
  const lightest = weights.filter(Number.isFinite).length >= 2 ? Math.min(...weights) : Infinity;
  const priced = shoes.filter(hasPrice).map(s => s.price);
  const cheapest = priced.length >= 2 ? Math.min(...priced) : null;
  const showBest = n >= 2;

  const head = `
    <div class="cmp-row" style="grid-template-columns:${grid}">
      <div></div>
      ${shoes.map(s => {
        const best = showBest && cheapest != null && s.price === cheapest;
        return `
        <div class="cmp-head" data-col="${esc(s.id)}">
          <div class="cmp-img">
            <img src="${esc(s.image)}" alt="${esc(s.name)}" decoding="async" ${IMG_FALLBACK} />
            <button type="button" class="cmp-x" data-remove="${esc(s.id)}" aria-label="Remove ${esc(s.name)}">${ICON.x}</button>
          </div>
          <div class="eyebrow">${s.brand ? `${esc(s.brand)} · ` : ""}${esc(s.type)}</div>
          <h3>${esc(s.name)}</h3>
          <div class="price ${best ? "best" : ""}">${rupee(s.price)}${best ? " ●" : ""}</div>
          <div class="cmp-links">
            <a href="${shoeUrl(s)}" class="link">Details</a>
            <button type="button" class="cmp-swap" data-swap="${esc(s.id)}">Swap</button>
          </div>
        </div>`;
      }).join("")}
      ${Array.from({ length: slots }, () => `
        <button type="button" class="cmp-add" data-add>
          <span class="cmp-add-icon">${ICON.plus}</span>
          <b>Add pair</b>
        </button>`).join("")}
    </div>`;

  const keys = [...new Set(shoes.flatMap(s => Object.keys(s.specs)))];
  const rows = n ? keys.map(k => {
    const vals = shoes.map(s => s.specs[k] || "–");
    return `
    <div class="cmp-row spec" style="grid-template-columns:${grid}">
      <div class="cmp-key">${esc(k)}</div>
      ${vals.map((v, i) => {
        const best = showBest && k === "Weight" && weights[i] === lightest && lightest !== Infinity;
        return `<div class="cmp-val ${best ? "best" : ""}" data-col="${esc(shoes[i].id)}">${esc(v)}${best ? " ★" : ""}</div>`;
      }).join("")}
      ${"<div></div>".repeat(slots)}
    </div>`;
  }).join("") : "";

  root.innerHTML = `
    <h1 class="sr-only">Compare</h1>
    <div class="cmp-bar">
      <button type="button" class="cmp-tool" data-back>${ICON.back}<span>Back</span></button>
      <div class="cmp-bar-end">
        ${n === 2 ? `<button type="button" class="cmp-tool" data-add>${ICON.plus}<span>Add pair</span></button>` : ""}
        ${n ? `<button type="button" class="cmp-tool ghost" data-clear>Clear all</button>` : ""}
      </div>
    </div>
    <div class="cmp-table glass">${head}${rows}</div>
    ${showBest && (lightest !== Infinity || cheapest != null) ? `<p class="cmp-note">${[lightest !== Infinity ? "★ lightest" : "", cheapest != null ? "● lowest price" : ""].filter(Boolean).join(" · ")}</p>` : ""}`;

  if (animate !== false && !REDUCED) {
    gsap.from(".cmp-head, .cmp-add", { opacity: 0, y: 30, duration: 0.7, stagger: 0.08, ease: "power3.out" });
    gsap.from(".cmp-row.spec", { opacity: 0, x: -16, duration: 0.5, stagger: 0.04, delay: 0.2 });
  }
}

// ---- Actions: hatao, jodo, swap, wapas jao ----
function removePair(id) {
  const done = () => { setCompare(getCompare().filter(x => x !== id)); render(false); };
  const col = root.querySelectorAll(`[data-col="${CSS.escape(id)}"]`);
  if (REDUCED || !col.length) return done();
  gsap.to(col, { opacity: 0, y: -14, scale: 0.94, duration: 0.32, stagger: 0.02, ease: "power2.in", onComplete: done });
}

let swapping = null;     // "Swap" se picker khula to kaunsa pair badal raha hai
function addPair(id) {
  const swapped = swapping;
  let list = getCompare().filter(x => x !== id);
  if (swapped && list.includes(swapped)) list = list.map(x => (x === swapped ? id : x));
  else if (list.length < MAX_COMPARE) list.push(id);
  else return toast(`You can compare up to ${MAX_COMPARE} pairs`);
  setCompare(list);
  const name = shoeById(id).name;
  swapping = null;
  closePicker();
  render(false);
  const col = root.querySelectorAll(`[data-col="${CSS.escape(id)}"]`);
  if (!REDUCED && col.length) gsap.from(col, { opacity: 0, y: 24, scale: 0.96, duration: 0.6, stagger: 0.02, ease: "power3.out" });
  toast(swapped ? `Swapped in ${name}` : `${name} added`);
}

function goBack() {
  const ref = document.referrer;
  if (ref && new URL(ref).origin === location.origin && history.length > 1) history.back();
  else location.href = "gallery.html";
}

// ---- Picker: pair chunne wala popup ----
function openPicker(swapId) {
  swapping = swapId || null;
  lastFocus = document.activeElement;
  if (!pickerEl) {
    pickerEl = document.createElement("div");
    pickerEl.className = "cmp-picker-wrap";
    pickerEl.innerHTML = `
      <div class="cmp-scrim" data-close></div>
      <div class="cmp-picker glass" role="dialog" aria-modal="true" aria-labelledby="pkTitle" data-lenis-prevent>
        <div class="pk-head">
          <h2 id="pkTitle">Add a pair</h2>
          <button type="button" class="cmp-x" data-close aria-label="Close">${ICON.x}</button>
        </div>
        <label class="pk-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>
          <input type="search" id="pkQuery" placeholder="Search" aria-label="Search sneakers" /></label>
        <div class="pk-types" id="pkTypes"></div>
        <div class="pk-list" id="pkList" role="listbox" aria-label="Sneakers"></div>
      </div>`;
    document.body.appendChild(pickerEl);
    const types = ["All", ...new Set(SHOES.map(s => s.type))];
    pickerEl.querySelector("#pkTypes").innerHTML = types.map((t, i) =>
      `<button type="button" data-type="${esc(t)}" aria-pressed="${i === 0}">${esc(t)}</button>`).join("");
    pickerEl.addEventListener("click", e => {
      if (e.target.closest("[data-close]")) return closePicker();
      const t = e.target.closest("[data-type]");
      if (t) {
        pickerEl.querySelectorAll("[data-type]").forEach(b => b.setAttribute("aria-pressed", b === t));
        return fillPicker();
      }
      const item = e.target.closest("[data-pick]");
      if (item) addPair(item.dataset.pick);
    });
    pickerEl.querySelector("#pkQuery").addEventListener("input", fillPicker);
    pickerEl.addEventListener("keydown", e => { if (e.key === "Escape") closePicker(); });
  }
  pickerEl.querySelector("#pkTitle").textContent = swapping ? `Swap ${shoeById(swapping).name}` : "Add a pair";
  pickerEl.querySelector("#pkQuery").value = "";
  pickerEl.querySelectorAll("[data-type]").forEach((b, i) => b.setAttribute("aria-pressed", i === 0));   // har baar "All" se shuru
  fillPicker();
  pickerEl.classList.add("open");
  document.documentElement.classList.add("ai-open");          // wahi scroll lock use karo jo AI panel karta hai
  if (window.lenis) lenis.stop();
  setTimeout(() => pickerEl.querySelector("#pkQuery").focus({ preventScroll: true }), 60);
  if (!REDUCED) gsap.fromTo(pickerEl.querySelector(".cmp-picker"), { y: 30, opacity: 0, scale: 0.97 },
    { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: "power3.out" });
}

function fillPicker() {
  const q = pickerEl.querySelector("#pkQuery").value.trim().toLowerCase();
  const type = pickerEl.querySelector('[data-type][aria-pressed="true"]').dataset.type;
  const picked = getCompare();
  const list = SHOES.filter(s => !picked.includes(s.id) &&
    (type === "All" || s.type === type) &&
    [s.name, s.brand, s.type, s.specs["Best for"], s.colorway].filter(Boolean).join(" ").toLowerCase().includes(q));
  const LIMIT = 40;                                      // ek baar mein 40 dikhao, baaki search se milenge
  const extra = list.length - LIMIT;
  pickerEl.querySelector("#pkList").innerHTML = list.length ? list.slice(0, LIMIT).map(s => `
    <button type="button" class="pk-item" data-pick="${esc(s.id)}" role="option">
      <img src="${esc(s.image)}" alt="" loading="lazy" decoding="async" ${IMG_FALLBACK} />
      <span><b>${esc(s.name)}</b><small>${esc(s.brand || s.type)} · ${esc(specLine(s))}</small></span>
      <em>${rupee(s.price)}</em>
    </button>`).join("") + (extra > 0 ? '<p class="pk-empty">Search to find more pairs.</p>' : "")
    : '<p class="pk-empty">Nothing left to add.</p>';
  if (!REDUCED) gsap.from([...pickerEl.querySelectorAll(".pk-item")].slice(0, 12), { opacity: 0, y: 10, duration: 0.35, stagger: 0.03 });
}

function closePicker() {
  if (!pickerEl || !pickerEl.classList.contains("open")) return;
  pickerEl.classList.remove("open");
  document.documentElement.classList.remove("ai-open");
  if (window.lenis) lenis.start();
  swapping = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

// ---- Clicks ----
root.addEventListener("click", e => {
  const rm = e.target.closest("[data-remove]");
  if (rm) return removePair(rm.dataset.remove);
  const sw = e.target.closest("[data-swap]");
  if (sw) return openPicker(sw.dataset.swap);
  if (e.target.closest("[data-add]")) return openPicker();
  if (e.target.closest("[data-back]")) return goBack();
  if (e.target.closest("[data-clear]")) {
    const cols = root.querySelectorAll(".cmp-head, .cmp-row.spec");
    const done = () => { setCompare([]); render(); };
    if (REDUCED) return done();
    gsap.to(cols, { opacity: 0, y: -10, duration: 0.25, stagger: 0.02, ease: "power2.in", onComplete: done });
  }
});

addEventListener("storage", e => { if (e.key === COMPARE_KEY) render(false); });
render();
