/* =============================================================================
 * GARDUS — shoe.js  (shoe.html?id=... ka page)
 * -----------------------------------------------------------------------------
 * Ek pair ki poori detail: photo, colourways, specs (insights ke tags ke saath),
 * brand info + retailer links, compare button aur "Similar pairs" (5 tabs).
 * ========================================================================== */
const root = document.getElementById("detail");
const shoe = shoeById(new URLSearchParams(location.search).get("id"));

if (!shoe) {
  root.classList.add("single");
  root.innerHTML = `
    <div class="notice glass">
      <h2>Pair not found</h2>
      <a href="gallery.html" class="pill">Collection</a>
    </div>`;
} else {
  renderShoe();
}

// Yeh pair baaki pairs ke muqable kahan khada hai (lightest? sasta?)
function insights() {
  const out = {};
  // ranking mein sirf woh pairs jinka weight / price pata hai
  const weighed = SHOES.filter(s => specNum(s, "Weight") != null).sort(byKnown(s => specNum(s, "Weight")));
  const rank = weighed.findIndex(s => s.id === shoe.id) + 1;
  if (rank && rank <= 3) out.Weight = { text: rank === 1 ? "Lightest in the lab" : `#${rank} lightest of ${weighed.length}` };

  const drop = specNum(shoe, "Drop");
  if (drop != null) out.Drop = { text: drop <= 6 ? "Low drop" : drop >= 10 ? "High drop" : "Mid drop", soft: true };

  const sameType = SHOES.filter(s => s.type === shoe.type && hasPrice(s));
  if (hasPrice(shoe) && sameType.length > 1 && Math.min(...sameType.map(s => s.price)) === shoe.price) {
    out.price = `Best price in ${shoe.type}`;
  }
  return out;
}

function renderShoe() {
  document.title = `Gardus — ${shoe.name}`;
  const colors = shoe.colors && shoe.colors.length ? shoe.colors : [{ name: shoe.name, hex: "#111111", image: shoe.image }];
  // Sirf alag-alag images; ek hi photo ho to thumbnails ka koi fayda nahi
  const gallery = [...new Set(shoe.gallery && shoe.gallery.length ? shoe.gallery : [shoe.image])];
  // Jo thumbnail kisi colourway ki photo hai, woh swatch ke saath sync rehta hai
  const colorOf = src => {
    const hits = colors.map((c, i) => (c.image === src ? i : -1)).filter(i => i >= 0);
    return hits.length === 1 ? hits[0] : -1;
  };
  // ?color=Olive (gallery ke colour filter se aaye) → wahi colourway khulega
  const wanted = new URLSearchParams(location.search).get("color");
  const startAt = Math.max(0, colors.findIndex(c => c.name === wanted));
  const first = colors[startAt];
  const ins = insights();
  if (window.GardusAI) GardusAI.markViewed(shoe.id);   // "For you" picks ke liye yaad rakho

  root.innerHTML = `
    <section class="stage">
      <div class="bg-word" id="bgWord">${esc(first.name)}</div>
      <img class="hero-shoe ${isPhoto(first.image) ? "is-photo" : ""}" id="heroShoe" src="${esc(first.image)}" alt="${esc(shoe.name)}" ${IMG_FALLBACK} />
      <div class="thumbs glass" id="thumbs" ${gallery.length < 2 ? "hidden" : ""}>
        ${gallery.map((src, i) => {
          const ci = colorOf(src);
          return `
          <button type="button" class="${src === first.image ? "active" : ""}" data-src="${esc(src)}"
                  aria-label="${ci >= 0 ? esc(colors[ci].name) : `View image ${i + 1}`}">
            <img src="${esc(src)}" alt="" decoding="async" ${IMG_FALLBACK} />
          </button>`;
        }).join("")}
      </div>
    </section>

    <aside class="buy glass">
      <div class="eyebrow">${shoe.brand ? `${esc(shoe.brand)} · ` : ""}${esc(shoe.type)}</div>
      <h1>${esc(shoe.name)}</h1>
      <div class="price">${rupee(shoe.price)}${ins.price ? `<span class="tag soft">${esc(ins.price)}</span>` : ""}</div>
      ${shoe.priceUSD != null ? `<p class="price-note">Retail $${esc(shoe.priceUSD)} · converted to rupees</p>` : ""}
      ${shoe.description ? `<p class="buy-desc">${esc(shoe.description)}</p>` : ""}

      <div class="swatch-label">Colour: <strong id="colorName">${esc(first.name)}</strong></div>
      <div class="swatches" id="swatches">
        ${colors.map((c, i) => `
          <button type="button" class="${i === startAt ? "active" : ""}" data-i="${i}"
                  style="background:${esc(c.hex)}" aria-label="${esc(c.name)}"></button>`).join("")}
      </div>

      <ul class="specs">
        ${[...Object.entries(shoe.specs), ["Colorway", shoe.colorway], ["Style code", shoe.styleCode]].filter(([, v]) => v).map(([k, v]) => `
          <li><span>${esc(k)}</span><span>${esc(v)}${ins[k] ? `<em class="tag ${ins[k].soft ? "soft" : ""}">${esc(ins[k].text)}</em>` : ""}</span></li>`).join("")}
      </ul>
      ${shoe.productUrl || shoe.referenceUrl ? `<div class="buy-links">
        ${shoe.productUrl ? `<a href="${esc(shoe.productUrl)}" target="_blank" rel="noopener noreferrer">View at retailer ↗</a>` : ""}
        ${shoe.referenceUrl ? `<a href="${esc(shoe.referenceUrl)}" target="_blank" rel="noopener noreferrer">Brand page ↗</a>` : ""}
      </div>` : ""}

      <button type="button" class="btn" id="cmpToggle"></button>
      <a class="btn ghost" id="cmpGo" href="gallery.html"></a>
    </aside>

    <section class="related" id="related">
      <div class="rel-head">
        <h2>Similar pairs</h2>
        <div class="filters glass rel-modes" id="relModes" role="group" aria-label="Show similar pairs that are"></div>
      </div>
      <p class="rel-lede" id="relLede"></p>
      <div class="tiles" id="relGrid"></div>
      <div class="rel-foot">
        <button type="button" class="pill ghost" id="relMore">Show more</button>
        <a class="pill ghost" href="gallery.html?type=${encodeURIComponent(shoe.type)}">All ${esc(shoe.type.toLowerCase())}</a>
        <button type="button" class="pill ghost ai-ask-shoe" data-ai-open="chat" data-ask="What are the best alternatives to the ${esc(shoe.name)}?">Ask AI</button>
      </div>
    </section>`;

  const heroShoe = document.getElementById("heroShoe");
  const bgWord = document.getElementById("bgWord");
  // Peeche wala bada colour naam hamesha stage ka ~92% chauda ho, chahe naam chhota ho ya lamba
  const stage = root.querySelector(".stage");
  function fitWord() {
    bgWord.style.fontSize = "100px";
    bgWord.style.right = "auto";                 // naapne ke liye text jitna chhota karo
    const w = bgWord.offsetWidth || 1;
    bgWord.style.right = "";
    bgWord.style.fontSize = Math.min(240, Math.max(48, 100 * (stage.clientWidth * 0.92) / w)) + "px";
  }
  fitWord();
  addEventListener("resize", fitWord);
  if (document.fonts) document.fonts.ready.then(fitWord);
  const colorName = document.getElementById("colorName");
  const cmpToggle = document.getElementById("cmpToggle");
  const cmpGo = document.getElementById("cmpGo");

  // aane ka animation + halka sa tairna
  gsap.from(heroShoe, { y: 60, opacity: 0, rotate: -12, duration: 1, ease: "power3.out" });
  if (!REDUCED) gsap.to(heroShoe, { y: -14, duration: 2.2, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 1 });
  gsap.from(".buy", { x: 60, opacity: 0, duration: 0.9, delay: 0.2, ease: "power3.out" });
  gsap.from("#thumbs button", { y: 16, opacity: 0, duration: 0.6, stagger: 0.08, delay: 0.5, ease: "power3.out" });

  function swapImage(src) {
    gsap.to(heroShoe, {
      opacity: 0, scale: 0.9, rotate: 8, duration: 0.22, ease: "power2.in",
      onComplete: () => {
        heroShoe.src = src;
        gsap.fromTo(heroShoe, { rotate: -10, scale: 0.92 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.5, ease: "back.out(1.6)" });
      }
    });
  }
  function setActive(container, btn) {
    container.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
  }

  const swatches = document.getElementById("swatches");
  const thumbs = document.getElementById("thumbs");

  function pickColor(i) {
    const btn = swatches.querySelector(`[data-i="${i}"]`);
    if (!btn || btn.classList.contains("active")) return;
    setActive(swatches, btn);
    btn.classList.remove("pulse");
    void btn.offsetWidth;
    btn.classList.add("pulse");
    const c = colors[i];
    colorName.textContent = c.name;
    bgWord.textContent = c.name;
    fitWord();
    gsap.fromTo(bgWord, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5 });
    const thumb = [...thumbs.querySelectorAll("button")].find(b => b.dataset.src === c.image);
    if (thumb) setActive(thumbs, thumb);
    swapImage(c.image);
    dispatchEvent(new CustomEvent("gardus:color", { detail: c.name }));
  }
  swatches.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (btn) pickColor(+btn.dataset.i);
  });

  thumbs.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn || btn.classList.contains("active")) return;
    const ci = colorOf(btn.dataset.src);
    if (ci >= 0) return pickColor(ci);           // colourway ki photo hai to colour bhi badlo
    setActive(thumbs, btn);
    swapImage(btn.dataset.src);
  });

  function paintCompare() {
    const list = getCompare();
    const on = list.includes(shoe.id);
    cmpToggle.classList.toggle("on", on);
    cmpToggle.setAttribute("aria-pressed", on);
    cmpToggle.textContent = on ? "✓ Comparing" : "+ Compare";
    if (list.length >= 2) {
      cmpGo.href = "compare.html";
      cmpGo.textContent = `Compare ${list.length} →`;
    } else {
      cmpGo.href = "gallery.html";
      cmpGo.textContent = "Browse more";
    }
  }
  cmpToggle.addEventListener("click", () => {
    const r = toggleCompare(shoe.id);
    if (!r) return;
    gsap.fromTo(cmpToggle, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
    if (r.on) toast(r.list.length >= 2 ? `${r.list.length} pairs ready to compare` : "Added. Pick one more to compare");
  });
  addEventListener("gardus:compare", paintCompare);
  addEventListener("storage", e => { if (e.key === COMPARE_KEY) paintCompare(); });
  paintCompare();

  renderRelated(colors[startAt]);
}

// ---- Similar pairs: 5 tabs — Closest, Lighter, Cheaper, Upgrade, Same colour ----
function renderRelated(startColor) {
  // value nahi hai to null — aise pairs kabhi "lighter" ya "cheaper" mein nahi aate
  const W = s => specNum(s, "Weight"), D = s => specNum(s, "Drop"), P = s => (hasPrice(s) ? s.price : null);
  const both = (f, a, b) => f(a) != null && f(b) != null;
  const ranked = window.GardusAI
    ? GardusAI.similar(shoe, SHOES.length)
    : SHOES.filter(s => s.id !== shoe.id).map(s => ({ shoe: s, score: 0, note: "" }));

  const MODES = {
    closest: { label: "Closest", lede: "The pairs that feel most like this one.", pick: () => ranked, order: ["weight", "price", "drop"] },
    lighter: { label: "Lighter", lede: `Similar, but under ${shoe.specs.Weight}.`, pick: () => ranked.filter(r => both(W, r.shoe, shoe) && W(r.shoe) < W(shoe)), order: ["weight", "price", "drop"] },
    cheaper: { label: "Cheaper", lede: `Similar, for less than ${rupee(shoe.price)}.`, pick: () => ranked.filter(r => both(P, r.shoe, shoe) && r.shoe.price < shoe.price), order: ["price", "weight", "drop"] },
    upgrade: { label: "Upgrade", lede: "A step up in price, the closest in feel.", pick: () => ranked.filter(r => both(P, r.shoe, shoe) && r.shoe.price > shoe.price), order: ["foam", "price", "weight"] },
    colour: { label: "Same colour", lede: "", pick: () => ranked.filter(r => (r.shoe.colors || []).some(c => c.name === color)), order: ["price", "weight", "drop"] }
  };
  let color = startColor ? startColor.name : null;
  let mode = "closest", shown = 0;
  const PAGE = 6, MAX = 18;

  const modesEl = document.getElementById("relModes");
  const grid = document.getElementById("relGrid");
  const lede = document.getElementById("relLede");
  const moreBtn = document.getElementById("relMore");

  function deltas(s, order) {
    const out = {};
    if (both(W, s, shoe)) {
      const dw = W(s) - W(shoe);
      if (Math.abs(dw) >= 5) out.weight = { text: `${Math.abs(dw)} g ${dw < 0 ? "lighter" : "heavier"}`, good: dw < 0 };
    }
    if (both(P, s, shoe)) {
      const dp = s.price - shoe.price;
      if (Math.abs(dp) >= 100) out.price = { text: `${rupee(Math.abs(dp))} ${dp < 0 ? "less" : "more"}`, good: dp < 0 };
    }
    if (both(D, s, shoe)) {
      const dd = D(s) - D(shoe);
      out.drop = dd ? { text: `${Math.abs(dd)} mm ${dd < 0 ? "lower" : "higher"} drop` } : { text: "Same drop" };
    }
    if (s.specs.Midsole && s.specs.Midsole !== shoe.specs.Midsole) out.foam = { text: s.specs.Midsole, good: /carbon|peba|supercritical|nitrogen/i.test(s.specs.Midsole) };
    if (s.brand && s.brand === shoe.brand && Object.keys(out).length < 2) out.brand = { text: `Also ${s.brand}` };
    return [...order, "brand"].map(k => out[k]).filter(Boolean).slice(0, 3);
  }

  function paintModes() {
    MODES.colour.label = color ? `In ${color}` : "Same colour";
    modesEl.innerHTML = '<span class="filter-ink" aria-hidden="true"></span>' + Object.entries(MODES).map(([k, m]) => {
      const n = m.pick().length;
      return `<button type="button" data-mode="${k}" class="${k === mode ? "active" : ""}" aria-pressed="${k === mode}" ${n ? "" : "disabled"}>${esc(m.label)}</button>`;
    }).join("");
    requestAnimationFrame(() => moveInk(true));
  }
  function moveInk(instant) {
    const b = modesEl.querySelector("button.active"), ink = modesEl.querySelector(".filter-ink");
    if (!b || !ink) return;
    if (instant) ink.style.transition = "none";
    ink.style.width = b.offsetWidth + "px";
    ink.style.transform = `translateX(${b.offsetLeft}px)`;
    if (instant) { void ink.offsetWidth; ink.style.transition = ""; }
  }

  function addTiles() {
    const m = MODES[mode];
    const list = m.pick().slice(0, MAX);
    const next = list.slice(shown, shown + PAGE);
    const picked = getCompare();
    grid.insertAdjacentHTML("beforeend", next.map(r => tileHTML(r.shoe, {
      compare: true, picked, vs: true,
      color: mode === "colour" ? color : null,
      note: r.score ? `${r.score}% match` : "",
      deltas: deltas(r.shoe, m.order)
    })).join(""));
    const fresh = [...grid.querySelectorAll(".tile")].slice(shown);
    if (!REDUCED) gsap.from(fresh, { opacity: 0, y: 30, duration: 0.6, stagger: 0.06, ease: "power3.out" });
    shown += next.length;
    moreBtn.hidden = shown >= list.length;
  }
  function show(k) {
    mode = k;
    shown = 0;
    grid.innerHTML = "";
    lede.textContent = k === "colour" ? `Other pairs that come in ${color}.` : MODES[k].lede;
    modesEl.querySelectorAll("button").forEach(b => {
      b.classList.toggle("active", b.dataset.mode === k);
      b.setAttribute("aria-pressed", b.dataset.mode === k);
    });
    moveInk(false);
    addTiles();
  }

  modesEl.addEventListener("click", e => {
    const b = e.target.closest("button[data-mode]");
    if (b && !b.disabled && b.dataset.mode !== mode) show(b.dataset.mode);
  });
  moreBtn.addEventListener("click", addTiles);
  addEventListener("resize", () => moveInk(true));

  grid.addEventListener("click", e => {
    const vs = e.target.closest("[data-vs]");
    if (vs) {                                  // sirf yeh dono pairs compare karo, abhi
      e.preventDefault();
      setCompare([shoe.id, vs.dataset.vs]);
      location.href = "compare.html";
      return;
    }
    const btn = e.target.closest(".tile-cmp");
    if (!btn) return;
    e.preventDefault();                        // tile khud ek link hai, page na khule
    const r = toggleCompare(btn.dataset.cmp);
    if (!r) return;
    gsap.fromTo(btn, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: "back.out(3)", clearProps: "transform" });
    if (r.on) toast(r.list.length >= 2 ? `${r.list.length} pairs ready to compare` : "Added to compare");
  });
  // + buttons ko compare list ke saath sync rakho
  const syncTiles = () => {
    const picked = getCompare();
    grid.querySelectorAll("[data-cmp]").forEach(b => {
      const on = picked.includes(b.dataset.cmp);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
  };
  addEventListener("gardus:compare", syncTiles);
  addEventListener("storage", e => { if (e.key === COMPARE_KEY) syncTiles(); });

  // Colourway badla (swatch ya thumbnail se) to "Same colour" tab bhi badlo
  addEventListener("gardus:color", e => {
    if (!e.detail || e.detail === color) return;
    color = e.detail;
    paintModes();
    if (mode === "colour") show(MODES.colour.pick().length ? "colour" : "closest");
  });

  paintModes();
  show("closest");
}
