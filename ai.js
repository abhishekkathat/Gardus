/* =============================================================================
 * GARDUS — ai.js  (Gardus AI: Chat, Finder, For you — har page pe)
 * -----------------------------------------------------------------------------
 * Sab kuch browser mein hi chalta hai: scoring, similar pairs, picks aur ek
 * chhota answer engine. Site server.js (`npm start`) se chal rahi ho to chat
 * Claude se real jawab laata hai; Claude na mile to chupchaap on-device engine.
 * ========================================================================== */
(function () {
  // ======================================================================
  // 1. Shoe ki values (weight, drop, price) aur tags
  // ======================================================================
  // Asli values (pair mein nahi hai to null) ...
  const Wk = s => specNum(s, "Weight");
  const Dk = s => specNum(s, "Drop");
  const Pk = s => (hasPrice(s) ? s.price : null);
  // ... aur scoring ke liye: missing value ko catalogue ka beech wala maano — na fayda, na nuksaan
  const middle = f => { const v = SHOES.map(f).filter(x => x != null).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; };
  const W_MID = middle(Wk), D_MID = middle(Dk), P_MID = middle(Pk);
  const W = s => Wk(s) ?? W_MID;
  const D = s => Dk(s) ?? D_MID;
  const P = s => Pk(s) ?? P_MID;
  // Jo pata hai usse chhota summary: "270 g, 8 mm drop, ₹6,999"
  const facts = s => [s.specs.Weight, s.specs.Drop && `${s.specs.Drop} drop`, rupee(s.price)].filter(Boolean).join(", ");
  const blob = s => [s.name, s.brand, s.type, s.description, ...Object.values(s.specs)].filter(Boolean).join(" ").toLowerCase();
  const TAGS = {
    waterproof: /waterproof|membrane|gtx|wet/,
    carbon: /carbon/,
    cushion: /foam|air|supercritical|cushion|comfort/,
    grip: /lug|sticky|grip|herringbone|trail/,
    breathable: /mesh|knit/,
    premium: /leather|suede/
  };
  const tagsOf = s => Object.keys(TAGS).filter(k => TAGS[k].test(blob(s)));
  const span = f => { const v = SHOES.map(f); return [Math.min(...v), Math.max(...v)]; };
  const WR = span(W), DR = span(D), PR = span(P);
  const n01 = (v, [a, b]) => (b > a ? (v - a) / (b - a) : 0.5);

  // ======================================================================
  // 2. Finder: 4 sawalon ke jawab se har shoe ka score
  // ======================================================================
  const USES = {
    run: { label: "Road running", types: { Running: 1, Trail: 0.4, Lifestyle: 0.35 } },
    trail: { label: "Trails & hiking", types: { Trail: 1, Running: 0.35, Lifestyle: 0.1 } },
    everyday: { label: "Everyday & style", types: { Lifestyle: 1, Running: 0.55, Trail: 0.3 } },
    wet: { label: "Wet weather", types: { Trail: 0.85, Running: 0.4, Lifestyle: 0.3 }, tag: "waterproof" }
  };

  function finderScore(s, p) {
    const reasons = [];
    const use = USES[p.use] || USES.everyday;
    const t = tagsOf(s);
    let u = use.types[s.type] != null ? use.types[s.type] : 0.3;
    if (use.tag && t.includes(use.tag)) { u = Math.min(1, u + 0.3); reasons.push("Waterproof build for wet days"); }
    else if (u >= 0.9) reasons.push(`Made for ${use.label.toLowerCase()}`);

    let pr = 0.5;
    switch (p.priority) {
      case "light":
        pr = 1 - n01(W(s), WR);
        if (pr > 0.6 && Wk(s) != null) reasons.push(`Light at ${s.specs.Weight}`);
        break;
      case "cushion":
        pr = /supercritical|air|carbon/i.test(s.specs.Midsole) ? 1 : t.includes("cushion") ? 0.75 : 0.35;
        if (pr >= 0.75 && s.specs.Midsole) reasons.push(`Cushioning: ${s.specs.Midsole}`);
        break;
      case "grip":
        pr = /lug|sticky/i.test(s.specs.Outsole) ? 1 : t.includes("grip") ? 0.7 : 0.3;
        if (pr >= 0.7 && s.specs.Outsole) reasons.push(`Grip: ${s.specs.Outsole}`);
        break;
      case "value":
        pr = 1 - n01(P(s), PR);
        if (pr > 0.6 && hasPrice(s)) reasons.push(`Strong value at ${rupee(s.price)}`);
        break;
      case "style":
        pr = s.type === "Lifestyle" ? 1 : t.includes("premium") ? 0.8 : 0.35;
        if (pr >= 0.8 && s.specs.Upper) reasons.push(`Upper: ${s.specs.Upper}`);
        break;
    }

    let b;
    if (!hasPrice(s)) { b = 0.6; reasons.push("Price on request"); }
    else {
      const inBudget = s.price <= p.budget;
      b = inBudget ? 1 : Math.max(0, 1 - (s.price - p.budget) / (p.budget * 0.35));
      reasons.push(inBudget ? "Within your budget" : `${rupee(s.price - p.budget)} over budget`);
    }

    let d = 0.7;
    const dv = Dk(s);
    if (dv != null) {
      if (p.drop === "low") d = dv <= 6 ? 1 : dv <= 8 ? 0.5 : 0.15;
      else if (p.drop === "mid") d = dv >= 7 && dv <= 9 ? 1 : 0.55;
      else if (p.drop === "high") d = dv >= 10 ? 1 : dv >= 8 ? 0.6 : 0.25;
      if (p.drop && p.drop !== "any" && d === 1) reasons.push(`${s.specs.Drop} drop, the feel you asked for`);
    }

    const score = Math.round((u * 0.38 + pr * 0.3 + b * 0.22 + d * 0.1) * 100);
    return { shoe: s, score: Math.max(1, Math.min(99, score)), reasons: reasons.slice(0, 3) };
  }
  const finder = p => SHOES.map(s => finderScore(s, p)).sort((a, b) => b.score - a.score);

  // ======================================================================
  // 3. Similar pairs + aapke liye picks
  // ======================================================================
  function similarity(a, b) {
    const ta = tagsOf(a), tb = tagsOf(b);
    const union = new Set([...ta, ...tb]).size || 1;
    const shared = ta.filter(x => tb.includes(x)).length / union;
    // dono mein value ho to kitne paas hain; ek mein bhi na ho to aadha credit
    const close = (k, f, R) => (k(a) != null && k(b) != null ? 1 - Math.abs(n01(f(a), R) - n01(f(b), R)) : 0.5);
    const sim = (a.type === b.type ? 0.35 : 0)
      + 0.2 * close(Wk, W, WR)
      + 0.15 * close(Dk, D, DR)
      + 0.15 * close(Pk, P, PR)
      + 0.15 * shared
      + (a.brand && a.brand === b.brand ? 0.05 : 0);
    return Math.min(99, Math.round(sim * 100));
  }
  // Note mein sirf woh number jo dono pairs mein sach mein hain
  function diffNote(base, s) {
    const dw = Wk(s) != null && Wk(base) != null ? Wk(s) - Wk(base) : null;
    const dp = hasPrice(s) && hasPrice(base) ? s.price - base.price : null;
    if (dw != null && dw <= -20) return `${Math.abs(dw)} g lighter`;
    if (dp != null && dp <= -1000) return `${rupee(-dp)} less`;
    if (s.brand && s.brand === base.brand) return `Also ${s.brand}`;
    if (s.type === base.type) return `Same ${s.type.toLowerCase()} family`;
    if (Dk(s) != null && Dk(s) === Dk(base)) return `Same ${s.specs.Drop} drop`;
    if (dw == null) return "Similar style";
    return dw > 0 ? "More protective build" : "Lighter, faster feel";
  }
  const similar = (base, n) => SHOES.filter(s => s.id !== base.id)
    .map(s => ({ shoe: s, score: similarity(base, s), note: diffNote(base, s) }))
    .sort((a, b) => b.score - a.score).slice(0, n || 3);

  const VIEW_KEY = "gardus-viewed";
  function getViewed() {
    try { return (JSON.parse(localStorage.getItem(VIEW_KEY)) || []).filter(shoeById); } catch (e) { return []; }
  }
  function markViewed(id) {
    const v = getViewed().filter(x => x !== id);
    v.unshift(id);
    try { localStorage.setItem(VIEW_KEY, JSON.stringify(v.slice(0, 10))); } catch (e) {}
  }
  function editorsPicks(n) {
    const byW = [...SHOES].sort(byKnown(Wk));
    const byP = [...SHOES].sort(byKnown(Pk));
    const trail = SHOES.filter(s => s.type === "Trail").sort(byKnown(Wk))[0];
    const out = [];
    [[byW[0], "Lightest in the lab"], [byP[0], "Best value"], [trail, "Top trail pick"], [byW[1], "Light all-rounder"]]
      .forEach(([s, note]) => { if (s && !out.some(o => o.shoe.id === s.id)) out.push({ shoe: s, note, personal: false }); });
    return out.slice(0, n || 3);
  }
  function picks(n) {
    const seen = [...new Set([...getCompare(), ...getViewed()])].map(shoeById).filter(Boolean);
    if (!seen.length) return editorsPicks(n);
    const ranked = SHOES.filter(s => !seen.includes(s)).map(s => {
      let best = -1, from = seen[0];
      seen.forEach(v => { const sc = similarity(v, s); if (sc > best) { best = sc; from = v; } });
      return { shoe: s, score: best, note: `Because you looked at ${from.name}`, personal: true };
    }).sort((a, b) => b.score - a.score);
    return ranked.length ? ranked.slice(0, n || 3) : editorsPicks(n);
  }

  // ======================================================================
  // 4. On-device answer engine (jab Claude na mile)
  // ======================================================================
  const GLOSSARY = {
    drop: "**Drop** is the height difference between heel and toe. 8–10 mm takes load off your calves and suits heel strikers; 4–6 mm feels closer to the ground.",
    weight: "**Weight** is one shoe's mass. Lighter pairs feel quicker and tire your legs less; under about 280 g is light for an everyday runner.",
    midsole: "The **midsole** is the foam between you and the ground. Supercritical foams and carbon plates return more energy; EVA is firmer and lasts longer.",
    outsole: "The **outsole** is the rubber that grips. Deep lugs bite into dirt, flatter rubber lasts longer on roads and courts.",
    upper: "The **upper** is everything above the sole. Mesh and knit breathe, leather and suede support, waterproof membranes keep wet trails out.",
    carbon: "A **carbon plate** is a stiff plate in the midsole that snaps you forward. Great for racing and fast runs, less needed for easy miles."
  };
  const mention = id => `[[shoe:${id}]]`;

  // Pair ka poora naam ("Nike Air Force 1 '07") ya bolchaal wala ("air force 1") — dono pehchano
  const clean = t => t.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/['’]\d+\b/g, " ").replace(/[^a-z0-9.]+/g, " ").trim();
  const ALIASES = SHOES.map(s => {
    const full = clean(s.name);
    const noBrand = s.brand ? full.replace(new RegExp(`^${clean(s.brand)}\\s+`), "") : full;
    return { s, names: [...new Set([full, noBrand])].filter(n => n.length >= 4 || /[a-z]/.test(n) && n.length >= 3) };
  });
  function mentionedShoes(q) {
    const text = ` ${clean(q)} `;
    const hits = ALIASES.filter(a => a.names.some(n => text.includes(` ${n} `))).map(a => a.s);
    return hits.filter(s => !hits.some(o => o !== s && clean(o.name).includes(clean(s.name))));
  }
  function describe(s) {
    const sim = similar(s, 1)[0];
    const build = [s.specs.Upper && `${s.specs.Upper.toLowerCase()} upper`, s.specs.Midsole && `${s.specs.Midsole.toLowerCase()} midsole`,
      s.specs.Outsole && `${s.specs.Outsole.toLowerCase()} outsole`].filter(Boolean).join(", ");
    const by = s.brand && !s.name.toLowerCase().startsWith(s.brand.toLowerCase()) ? ` by ${s.brand}` : "";
    return `**${s.name}**${by} is a ${s.type.toLowerCase()} pair at ${rupee(s.price)}` +
      `${s.specs.Weight ? `, ${s.specs.Weight}` : ""}${s.specs.Drop ? `, ${s.specs.Drop} drop` : ""}${build ? `: ${build}` : ""}.` +
      `${s.description ? ` ${s.description}` : ""}${s.specs["Best for"] ? ` Best for ${s.specs["Best for"].toLowerCase()}.` : ""}` +
      `\n\nIf you like it, also look at **${sim.shoe.name}** (${sim.note.toLowerCase()}).\n${mention(s.id)}\n${mention(sim.shoe.id)}`;
  }
  function compareTwo(a, b) {
    const row = (label, k) => (a.specs[k] || b.specs[k] ? `- ${label}: ${specText(a, k)} vs ${specText(b, k)}\n` : "");
    let verdict = "";
    if (Wk(a) != null && Wk(b) != null && Wk(a) !== Wk(b)) {
      const lighter = Wk(a) < Wk(b) ? a : b;
      verdict += `**${lighter.name}** is ${Math.abs(Wk(a) - Wk(b))} g lighter. `;
    }
    if (hasPrice(a) && hasPrice(b) && a.price !== b.price) {
      const cheaper = a.price < b.price ? a : b;
      verdict += `**${cheaper.name}** saves you ${rupee(Math.abs(a.price - b.price))}.`;
    }
    return `**${a.name}** vs **${b.name}**\n` + row("Weight", "Weight") + row("Drop", "Drop") +
      `- Price: ${rupee(a.price)} vs ${rupee(b.price)}\n` + row("Upper", "Upper") + row("Midsole", "Midsole") +
      (verdict ? `\n${verdict.trim()}` : "") + `\n${mention(a.id)}\n${mention(b.id)}`;
  }

  function localReply(raw) {
    const q = raw.toLowerCase();

    const term = Object.keys(GLOSSARY).find(k => new RegExp(`\\b${k}\\b`).test(q));
    if (term && /what|mean|explain|how|why|define/.test(q) && !mentionedShoes(q).length) return GLOSSARY[term];

    const said = mentionedShoes(q);
    if (said.length >= 2) return compareTwo(said[0], said[1]);
    if (said.length === 1) return describe(said[0]);

    if (/^(hi|hey|hello|yo|namaste)\b|help|what can you/.test(q)) {
      return "Hi, I'm **Gardus AI**. I can recommend pairs, compare shoes and explain specs. Try:\n" +
        "- \"Lightest running shoe under ₹8,000\"\n- \"Best shoe for wet trails\"\n- \"Compare Runner One and Runner Pace\"\n- \"What does drop mean?\"";
    }

    let pool = [...SHOES];
    const filters = [];
    const TYPE_WORDS = [[/trail|hik|mountain|off.?road|mud|terrain/, "Trail"], [/\brun|road|tempo|marathon|jog|race|racing/, "Running"],
      [/lifestyle|casual|daily|everyday|street|style|office|college|walk/, "Lifestyle"]];
    const types = TYPE_WORDS.filter(([re]) => re.test(q)).map(([, t]) => t);
    if (types.length) { pool = pool.filter(s => types.includes(s.type)); filters.push(types.join(" or ").toLowerCase()); }

    const bm = q.match(/(?:under|below|less than|within|upto|up to|max|budget|<)\s*(?:rs\.?|₹|inr)?\s*([\d,.]+)\s*(k)?/);
    if (bm) {
      const budget = parseFloat(bm[1].replace(/,/g, "")) * (bm[2] ? 1000 : 1);
      if (budget > 0) { pool = pool.filter(s => hasPrice(s) && s.price <= budget); filters.push(`under ${rupee(budget)}`); }
    }
    if (/wet|rain|water|monsoon|gtx/.test(q)) {
      const wet = pool.filter(s => tagsOf(s).includes("waterproof"));
      if (wet.length) { pool = wet; filters.push("waterproof"); }
    }

    // brand ka naam liya ("nike", "new balance"...) → sirf us brand ke pairs
    const brand = [...new Set(SHOES.map(s => s.brand).filter(Boolean))].find(b => new RegExp(`\\b${b.toLowerCase()}\\b`).test(q));
    if (brand) { pool = pool.filter(s => s.brand === brand); filters.push(brand); }

    let sort = null, why = "";
    if (/light|fast|speed|quick/.test(q)) { sort = byKnown(Wk); why = "lightest first"; }
    else if (/cheap|budget|afford|value|lowest price/.test(q)) { sort = byKnown(Pk); why = "best price first"; }
    else if (/premium|expensive|flagship|high.?end/.test(q)) { sort = byKnown(Pk, "desc"); why = "flagship first"; }
    else if (/low drop|natural|minimal/.test(q)) { sort = byKnown(Dk); why = "lowest drop first"; }
    else if (/cushion|soft|comfort|plush|knee/.test(q)) {
      sort = (a, b) => (tagsOf(b).includes("cushion") - tagsOf(a).includes("cushion")) || D(b) - D(a); why = "most cushioned first";
    }

    if (!filters.length && !sort) {
      return "I'm not sure I caught that. Tell me how you'll wear them (running, trails or everyday), a brand, a budget, or what matters most " +
        "(light, cushioned, grippy, good value) and I'll pick pairs. You can also use the **Finder** tab for a guided match.";
    }
    if (!pool.length) {
      const cheapest = [...SHOES].sort(byKnown(Pk))[0];
      return `Nothing in the lab matches ${filters.join(", ")} yet. The closest option is **${cheapest.name}**, ` +
        `our most affordable pair.\n${mention(cheapest.id)}`;
    }
    pool.sort(sort || byKnown(Wk));
    const top = pool.slice(0, 3);
    const lines = top.map(s => `- **${s.name}**: ${facts(s)}.${s.specs["Best for"] ? ` ${s.specs["Best for"]}.` : ""}`);
    return `Here ${top.length === 1 ? "is the pair" : `are ${top.length} pairs`} for ${filters.join(", ") || "you"}${why ? ` (${why})` : ""}:\n` +
      lines.join("\n") + "\n" + top.map(s => mention(s.id)).join("\n");
  }

  // ======================================================================
  // 5. Chat: server.js ke through Claude, warna on-device
  // ======================================================================
  let mode = "device";              // /api/health jawab de to "claude"
  const CHAT_KEY = "gardus-ai-chat";
  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(CHAT_KEY)) || []; } catch (e) {}
  const saveHistory = () => { try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(history.slice(-30))); } catch (e) {} };

  async function detectMode() {
    // Sirf server.js page pe AI meta tag lagata hai; warna check mat karo (404 errors nahi aayenge)
    if (location.protocol === "file:" || !document.querySelector('meta[name="gardus-ai"]')) return paintMode();
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch("/api/health", { cache: "no-store", signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok && (await r.json()).ai) mode = "claude";
    } catch (e) {}
    paintMode();
  }

  async function askClaude(onText) {
    const msgs = history.slice(-16).map(m => ({ role: m.role, content: m.content }));
    while (msgs.length && msgs[0].role !== "user") msgs.shift();
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: msgs })
    });
    if (!res.ok || !res.body) throw new Error("ai-unavailable");
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let full = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      full += dec.decode(value, { stream: true });
      onText(full);
    }
    return full;
  }

  // On-device jawab bhi type hote hue dikhe, taaki dono modes ek jaise lagein
  function typeOut(text, onText) {
    return new Promise(resolve => {
      if (REDUCED) { onText(text); return resolve(text); }
      let i = 0;
      const tick = () => {
        i = Math.min(text.length, i + 4);
        onText(text.slice(0, i));
        if (i < text.length) setTimeout(tick, 12); else resolve(text);
      };
      setTimeout(tick, 380);
    });
  }

  // ======================================================================
  // 6. Panel ka UI (tabs, chat, finder, picks)
  // ======================================================================
  const CHIPS = ["Lightest running shoe", "Best for wet trails", "Everyday pair under ₹5,000", "What does drop mean?"];
  const FINDER_STEPS = [
    { key: "use", q: "How will you wear them?", options: [
      ["run", "Road running", "Daily miles, tempo days"], ["trail", "Trails & hiking", "Dirt, rock and climbs"],
      ["everyday", "Everyday & style", "Campus, office, streets"], ["wet", "Wet weather", "Rain, mud, monsoon"]] },
    { key: "priority", q: "What matters most?", options: [
      ["light", "Feels light", "Quick, low effort"], ["cushion", "Soft cushioning", "Plush, joint-friendly"],
      ["grip", "Grip & stability", "Sure-footed"], ["value", "Best value", "Most for the money"], ["style", "Looks & finish", "Premium materials"]] },
    { key: "budget", q: "What's your budget?" },
    { key: "drop", q: "How should it feel underfoot?", options: [
      ["low", "Close to the ground", "Low drop, 4–6 mm"], ["mid", "Balanced", "Mid drop, 7–9 mm"],
      ["high", "Heel cushioned", "High drop, 10 mm+"], ["any", "Not sure", "Let Gardus decide"]] }
  ];
  let finderState = { step: 0, budget: Math.ceil(PR[1] / 500) * 500 };

  let panel, scrim, log, input, lastFocus = null;

  function build() {
    scrim = document.createElement("div");
    scrim.className = "ai-scrim";
    panel = document.createElement("aside");
    panel.className = "ai-panel glass";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Gardus AI");
    panel.setAttribute("data-lenis-prevent", "");
    panel.innerHTML = `
      <header class="ai-head">
        <span class="ai-orb" aria-hidden="true"></span>
        <div class="ai-title"><b>Gardus AI</b><small id="aiMode">On-device</small></div>
        <button type="button" class="ai-close" aria-label="Close Gardus AI">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </header>
      <div class="ai-tabs" role="tablist">
        <span class="ai-tab-ink" aria-hidden="true"></span>
        <button type="button" role="tab" data-tab="chat" aria-selected="true">Chat</button>
        <button type="button" role="tab" data-tab="finder" aria-selected="false">Finder</button>
        <button type="button" role="tab" data-tab="picks" aria-selected="false">For you</button>
      </div>
      <section class="ai-view" data-view="chat">
        <div class="ai-log" id="aiLog" aria-live="polite"></div>
        <div class="ai-chips" id="aiChips">${CHIPS.map(c => `<button type="button">${esc(c)}</button>`).join("")}</div>
        <form class="ai-input" id="aiForm" autocomplete="off">
          <textarea id="aiText" rows="1" placeholder="Ask Gardus AI" aria-label="Message Gardus AI" maxlength="1000"></textarea>
          <button type="submit" class="ai-send" aria-label="Send">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button>
        </form>
      </section>
      <section class="ai-view" data-view="finder" hidden><div class="ai-finder" id="aiFinder"></div></section>
      <section class="ai-view" data-view="picks" hidden><div class="ai-picks" id="aiPicksPanel"></div></section>`;
    document.body.append(scrim, panel);

    log = panel.querySelector("#aiLog");
    input = panel.querySelector("#aiText");

    scrim.addEventListener("click", close);
    panel.querySelector(".ai-close").addEventListener("click", close);
    panel.querySelector(".ai-tabs").addEventListener("click", e => {
      const b = e.target.closest("[data-tab]");
      if (b) showTab(b.dataset.tab);
    });
    panel.querySelector("#aiChips").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b) send(b.textContent);
    });
    panel.querySelector("#aiForm").addEventListener("submit", e => { e.preventDefault(); send(input.value); });
    input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); }
    });
    input.addEventListener("input", () => {
      input.style.height = "auto";
      input.style.height = Math.min(120, input.scrollHeight) + "px";
    });
    panel.addEventListener("click", onPanelClick);
    panel.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

    renderHistory();
    paintMode();
  }

  function paintMode() {
    const el = document.getElementById("aiMode");
    if (el) el.textContent = mode === "claude" ? "Powered by Claude" : "On-device";
  }

  function moveTabInk() {
    const active = panel.querySelector('[data-tab][aria-selected="true"]');
    const ink = panel.querySelector(".ai-tab-ink");
    if (!active || !ink) return;
    ink.style.width = active.offsetWidth + "px";
    ink.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  function showTab(tab) {
    panel.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-selected", b.dataset.tab === tab));
    panel.querySelectorAll("[data-view]").forEach(v => { v.hidden = v.dataset.view !== tab; });
    moveTabInk();
    const view = panel.querySelector(`[data-view="${tab}"]`);
    if (!REDUCED) gsap.fromTo(view, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" });
    if (tab === "finder") renderFinder();
    if (tab === "picks") renderPicksPanel();
    if (tab === "chat") setTimeout(() => input.focus({ preventScroll: true }), 50);
  }

  function open(tab) {
    if (!panel) build();
    lastFocus = document.activeElement;
    document.documentElement.classList.add("ai-open");
    if (window.lenis) lenis.stop();
    panel.classList.add("open");
    scrim.classList.add("open");
    requestAnimationFrame(() => showTab(tab || "chat"));
  }
  function close() {
    if (!panel) return;
    panel.classList.remove("open");
    scrim.classList.remove("open");
    document.documentElement.classList.remove("ai-open");
    if (window.lenis) lenis.start();
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  // ---- Chat ----
  function format(text) {
    const ids = [];
    let s = text.replace(/\[\[shoe:([a-z0-9-]+)\]\]/gi, (m, id) => {
      if (shoeById(id) && !ids.includes(id)) ids.push(id);
      return "";
    });
    s = s.replace(/\[\[[^\]]*$/, "");                     // aadha aaya [[shoe:...]] token chhupao
    s = esc(s.trim())
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/^\s*[-•*]\s+/gm, "• ")
      .replace(/\n{2,}/g, "<br><br>")
      .replace(/\n/g, "<br>");
    return { html: s, ids };
  }
  function shoeCards(ids) {
    if (!ids.length) return "";
    const picked = getCompare();
    return `<div class="ai-cards">${ids.map(id => {
      const s = shoeById(id);
      const on = picked.includes(id);
      return `<div class="ai-card">
        <a href="${shoeUrl(s)}"><img src="${esc(s.image)}" alt="" loading="lazy" decoding="async" ${IMG_FALLBACK} />
          <span><b>${esc(s.name)}</b><small>${esc(s.brand || s.type)} · ${rupee(s.price)}</small></span></a>
        <button type="button" class="ai-cmp ${on ? "on" : ""}" data-ai-cmp="${esc(id)}" aria-pressed="${on}"
                aria-label="${on ? "Remove from" : "Add to"} compare">${on ? "✓" : "+"}</button>
      </div>`;
    }).join("")}</div>`;
  }
  function bubble(role, text) {
    const el = document.createElement("div");
    el.className = `ai-msg ${role}`;
    if (role === "user") el.textContent = text;
    else { const f = format(text); el.innerHTML = `<div class="ai-text">${f.html}</div>${shoeCards(f.ids)}`; }
    return el;
  }
  function renderHistory() {
    log.innerHTML = "";
    if (!history.length) {
      log.appendChild(bubble("assistant",
        "Hi, I'm **Gardus AI**. How will you wear them, and what's your budget?"));
    }
    history.forEach(m => log.appendChild(bubble(m.role, m.content)));
    panel && panel.querySelector("#aiChips").toggleAttribute("hidden", history.length > 2);
    scrollLog(true);
  }
  function scrollLog(instant) {
    log.scrollTo({ top: log.scrollHeight, behavior: instant || REDUCED ? "auto" : "smooth" });
  }

  let busy = false;
  async function send(raw) {
    const text = String(raw || "").trim().slice(0, 1000);
    if (!text || busy) return;
    busy = true;
    input.value = "";
    input.style.height = "auto";
    panel.querySelector("#aiChips").hidden = true;

    history.push({ role: "user", content: text });
    saveHistory();
    const mine = bubble("user", text);
    log.appendChild(mine);
    if (!REDUCED) gsap.from(mine, { y: 16, opacity: 0, scale: 0.96, duration: 0.4, ease: "back.out(1.6)" });

    const reply = document.createElement("div");
    reply.className = "ai-msg assistant thinking";
    reply.innerHTML = '<div class="ai-text"><span class="ai-dots"><i></i><i></i><i></i></span></div>';
    log.appendChild(reply);
    scrollLog();

    const paint = full => {
      reply.classList.remove("thinking");
      const f = format(full);
      reply.querySelector(".ai-text").innerHTML = f.html || '<span class="ai-dots"><i></i><i></i><i></i></span>';
      scrollLog(true);
    };

    let answer = "";
    try {
      if (mode !== "claude") throw new Error("device");
      answer = await askClaude(paint);
      if (!answer.trim()) throw new Error("empty");
    } catch (e) {
      answer = await typeOut(localReply(text), paint);
    }

    const f = format(answer);
    reply.innerHTML = `<div class="ai-text">${f.html}</div>${shoeCards(f.ids)}`;
    if (!REDUCED) gsap.from(reply.querySelectorAll(".ai-card"), { y: 14, opacity: 0, duration: 0.45, stagger: 0.07, ease: "power3.out" });
    history.push({ role: "assistant", content: answer });
    saveHistory();
    scrollLog();
    busy = false;
  }

  // ---- Finder ----
  function renderFinder() {
    const box = panel.querySelector("#aiFinder");
    const st = finderState;
    if (st.step >= FINDER_STEPS.length) return renderResults(box);
    const step = FINDER_STEPS[st.step];
    const dots = FINDER_STEPS.map((_, i) => `<i class="${i < st.step ? "done" : i === st.step ? "now" : ""}"></i>`).join("");
    let body;
    if (step.key === "budget") {
      const min = Math.floor(PR[0] / 500) * 500, max = Math.ceil(PR[1] / 500) * 500;
      body = `
        <div class="ai-budget">
          <output id="aiBudgetOut">${rupee(st.budget)}</output>
          <input type="range" id="aiBudget" min="${min}" max="${max}" step="500" value="${st.budget}" aria-label="Budget" />
          <div class="ai-budget-scale"><span>${rupee(min)}</span><span>${rupee(max)}</span></div>
          <button type="button" class="pill" data-ai-next>Continue</button>
        </div>`;
    } else {
      body = `<div class="ai-options">${step.options.map(([v, label, hint]) => `
        <button type="button" class="ai-opt ${st[step.key] === v ? "on" : ""}" data-ai-pick="${v}">
          <b>${esc(label)}</b><small>${esc(hint)}</small></button>`).join("")}</div>`;
    }
    box.innerHTML = `
      <div class="ai-step">
        <div class="ai-progress" aria-label="Step ${st.step + 1} of ${FINDER_STEPS.length}">${dots}</div>
        <h3>${esc(step.q)}</h3>
        ${body}
        ${st.step > 0 ? '<button type="button" class="ai-back" data-ai-back>← Back</button>' : ""}
      </div>`;
    const range = box.querySelector("#aiBudget");
    if (range) range.addEventListener("input", () => {
      st.budget = +range.value;
      box.querySelector("#aiBudgetOut").textContent = rupee(st.budget);
    });
    if (!REDUCED) gsap.from(box.querySelectorAll("h3, .ai-opt, .ai-budget"), {
      y: 18, opacity: 0, duration: 0.45, stagger: 0.05, ease: "power3.out"
    });
  }

  function renderResults(box) {
    const st = finderState;
    const top = finder(st).slice(0, 3);
    const picked = getCompare();
    box.innerHTML = `
      <div class="ai-step">
        <h3>Your matches</h3>
        <div class="ai-results">${top.map((r, i) => `
          <article class="ai-res ${i === 0 ? "best" : ""}">
            <div class="ai-ring" style="--p:0" data-p="${r.score}"><span>0%</span></div>
            <img src="${esc(r.shoe.image)}" alt="" loading="lazy" decoding="async" ${IMG_FALLBACK} />
            <div class="ai-res-body">
              <b>${esc(r.shoe.name)}</b><small>${esc(r.shoe.brand || r.shoe.type)} · ${rupee(r.shoe.price)}</small>
              <ul>${r.reasons.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
              <div class="ai-res-actions">
                <a class="pill" href="${shoeUrl(r.shoe)}">View</a>
                <button type="button" class="pill ghost" data-ai-cmp="${esc(r.shoe.id)}">${picked.includes(r.shoe.id) ? "✓ Comparing" : "+ Compare"}</button>
              </div>
            </div>
          </article>`).join("")}</div>
        <div class="ai-finder-foot">
          <button type="button" class="ai-back" data-ai-restart>↺ Restart</button>
          <button type="button" class="pill ghost" data-ai-ask>Ask AI</button>
        </div>
      </div>`;
    box.querySelectorAll(".ai-ring").forEach((ring, i) => {
      const target = +ring.dataset.p, label = ring.querySelector("span");
      if (REDUCED) { ring.style.setProperty("--p", target); label.textContent = target + "%"; return; }
      const t0 = performance.now() + i * 140, dur = 1100;
      const tick = now => {
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        const v = Math.round(target * (1 - Math.pow(1 - k, 3)));
        ring.style.setProperty("--p", v);
        label.textContent = v + "%";
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (!REDUCED) gsap.from(box.querySelectorAll(".ai-res"), { y: 30, opacity: 0, duration: 0.6, stagger: 0.12, ease: "power3.out" });
  }

  // ---- For you (picks) ----
  function picksHTML(list) {
    return list.map(p => tileHTML(p.shoe, { compare: true, picked: getCompare(), note: p.note })).join("");
  }
  function renderPicksPanel() {
    const list = picks(4);
    const personal = list.some(p => p.personal);
    panel.querySelector("#aiPicksPanel").innerHTML = `
      <h3>${personal ? "For you" : "Editor's picks"}</h3>
      <div class="tiles ai-tiles">${picksHTML(list)}</div>`;
    if (!REDUCED) gsap.from(panel.querySelectorAll("#aiPicksPanel .tile"), { y: 24, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power3.out" });
  }

  // ---- Panel ke andar ke common clicks ----
  function onPanelClick(e) {
    const cmp = e.target.closest("[data-ai-cmp], .tile-cmp");
    if (cmp) {
      e.preventDefault();
      const id = cmp.dataset.aiCmp || cmp.dataset.cmp;
      const r = toggleCompare(id);
      if (!r) return;
      panel.querySelectorAll(`[data-ai-cmp="${CSS.escape(id)}"], .tile-cmp[data-cmp="${CSS.escape(id)}"]`).forEach(b => {
        b.classList.toggle("on", r.on);
        b.setAttribute("aria-pressed", r.on);
        if (b.classList.contains("ai-cmp")) b.textContent = r.on ? "✓" : "+";
        else if (b.classList.contains("pill")) b.textContent = r.on ? "✓ Comparing" : "+ Compare";
      });
      gsap.fromTo(cmp, { scale: 0.8 }, { scale: 1, duration: 0.45, ease: "back.out(3)", clearProps: "transform" });
      if (r.on) toast(r.list.length >= 2 ? `${r.list.length} pairs ready to compare` : "Added to compare");
      return;
    }
    const pick = e.target.closest("[data-ai-pick]");
    if (pick) {
      const step = FINDER_STEPS[finderState.step];
      finderState[step.key] = pick.dataset.aiPick;
      pick.classList.add("on");
      finderState.step++;
      setTimeout(renderFinder, REDUCED ? 0 : 220);
      return;
    }
    if (e.target.closest("[data-ai-next]")) { finderState.step++; renderFinder(); return; }
    if (e.target.closest("[data-ai-back]")) { finderState.step = Math.max(0, finderState.step - 1); renderFinder(); return; }
    if (e.target.closest("[data-ai-restart]")) { finderState = { step: 0, budget: finderState.budget }; renderFinder(); return; }
    if (e.target.closest("[data-ai-ask]")) {
      const names = finder(finderState).slice(0, 3).map(r => r.shoe.name);
      showTab("chat");
      send(`Which is best for me: ${names.join(", ")}? I want ${USES[finderState.use].label.toLowerCase()}, ` +
        `${finderState.priority} matters most, budget ${rupee(finderState.budget)}.`);
    }
  }

  // ======================================================================
  // 7. Page se jodna (button, data-ai-open, picks)
  // ======================================================================
  // Har page pe neeche-right "Ask AI" button
  function addLauncher() {
    if (document.querySelector(".ai-fab")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "ai-fab";
    b.dataset.aiOpen = "chat";
    b.setAttribute("aria-label", "Open Gardus AI");
    b.innerHTML = '<span class="ai-orb" aria-hidden="true"></span><span class="ai-fab-label">Ask AI</span>';
    document.body.appendChild(b);
  }

  function renderHomePicks() {
    const box = document.getElementById("aiPicks");
    if (!box) return;
    const list = picks(3);
    box.innerHTML = picksHTML(list);
    const label = document.getElementById("aiPicksLabel");
    if (label) label.textContent = list.some(p => p.personal) ? "Picked from what you've looked at" : "Editor's picks";
  }

  document.addEventListener("click", e => {
    const opener = e.target.closest("[data-ai-open]");
    if (opener) {
      e.preventDefault();
      open(opener.dataset.aiOpen);
      if (opener.dataset.ask) setTimeout(() => send(opener.dataset.ask), REDUCED ? 0 : 450);
      return;
    }
    // homepage ke picks pe compare buttons
    const cmp = e.target.closest("#aiPicks .tile-cmp");
    if (cmp) {
      e.preventDefault();
      const r = toggleCompare(cmp.dataset.cmp);
      if (r && r.on) toast(r.list.length >= 2 ? `${r.list.length} pairs ready to compare` : "Added to compare");
    }
  });
  addEventListener("keydown", e => {
    if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open("chat"); }
  });
  addEventListener("resize", () => panel && panel.classList.contains("open") && moveTabInk());
  addEventListener("gardus:compare", () => { renderHomePicks(); });

  function init() {
    addLauncher();
    renderHomePicks();
    detectMode();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.GardusAI = { similar, markViewed };      // shoe page isse use karta hai
})();
