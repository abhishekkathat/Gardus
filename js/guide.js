/* =============================================================================
 * GARDUS — guide.js  (guide.html: Sneaker Buying Guide)
 * -----------------------------------------------------------------------------
 * Guide ka saara content neeche GUIDE object mein hai (quiz, anatomy, matrix,
 * sizing, checklist, price tiers, care...). Text badalna ho to wahin badlo.
 * Uske neeche ke render functions bas us data se page banate hain.
 * ========================================================================== */

// ============================================================================
// 1. Content (yahan text badlo)
// ============================================================================
const GUIDE = {
  // ---- Quick-match quiz -----------------------------------------------------
  quiz: [
    { key: "use", q: "Primary use", options: [
      ["commute", "Daily commute & office"], ["walk", "All-day walking & travel"],
      ["gym", "Gym & running"], ["street", "Streetwear & rotation"]] },
    { key: "foot", q: "Foot profile", options: [
      ["standard", "Narrow / standard"], ["wide", "Wide toe box"], ["flat", "Flat feet / needs arch support"]] },
    { key: "material", q: "Preferred material", options: [
      ["leather", "Full-grain leather"], ["mesh", "Breathable mesh & knit"], ["suede", "Suede & vintage nylon"]] }
  ],

  // ---- Archetypes (quiz aur matrix dono use karte hain) ----
  archetypes: [
    {
      id: "leather-low", name: "Minimalist leather low-top", short: "Leather low-top",
      bestFor: "Smart-casual, office to weekend", needs: ["office", "versatile"],
      fit: { use: ["commute", "street"], foot: ["standard"], material: ["leather"] },
      midsole: "Stitched cupsole with a removable leather or OrthoLite footbed",
      sizing: "True to size; leather relaxes about half a width over the first 2–3 weeks.",
      care: "Medium: wipe, condition monthly, cedar shoe trees",
      ratings: { cushioning: 2, breathability: 2, weather: 4, longevity: 5, versatility: 5 },
      types: ["Lifestyle"]
    },
    {
      id: "retro-runner", name: "Retro runner / terrace silhouette", short: "Retro runner",
      bestFor: "Lightweight daily wear, low profile", needs: ["everyday", "light"],
      fit: { use: ["commute", "street"], foot: ["standard", "wide"], material: ["suede", "mesh"] },
      midsole: "Low-profile EVA wedge, often with a small heel unit",
      sizing: "True to size; go up half a size if you have a wide forefoot.",
      care: "Medium: suede brush and eraser, hydrophobic spray before first wear",
      ratings: { cushioning: 3, breathability: 4, weather: 2, longevity: 3, versatility: 4 },
      types: ["Running", "Lifestyle"]
    },
    {
      id: "max-cushion", name: "Max-cushion lifestyle runner", short: "Max-cushion runner",
      bestFor: "10,000+ steps, travel, long standing shifts", needs: ["travel", "comfort", "sport"],
      fit: { use: ["walk", "gym"], foot: ["flat", "wide"], material: ["mesh"] },
      midsole: "Dual-density or supercritical foam (Pebax, nitrogen-infused) with a stable base",
      sizing: "True to size; pick a model with a wide (2E) option if your toes press the sides.",
      care: "Low: hand-wash the upper, air-dry away from heat, rotate pairs",
      ratings: { cushioning: 5, breathability: 5, weather: 2, longevity: 3, versatility: 3 },
      types: ["Running"]
    },
    {
      id: "vulc", name: "Vulcanized skate / canvas classic", short: "Vulc canvas",
      bestFor: "Budget-friendly rotation, grip, board feel", needs: ["budget", "everyday"],
      fit: { use: ["street", "commute"], foot: ["standard"], material: ["suede", "mesh"] },
      midsole: "Thin vulcanized rubber sole with a flat insole: firm, flexible, close to the ground",
      sizing: "Often runs long; many people size down half (Converse Chuck 70 especially).",
      care: "Low: brush and spot-clean; canvas handles a gentle hand-wash",
      ratings: { cushioning: 1, breathability: 3, weather: 2, longevity: 3, versatility: 4 },
      types: ["Lifestyle"]
    },
    {
      id: "high-top", name: "High-top & basketball heritage", short: "High-top heritage",
      bestFor: "Ankle structure, heavier build, statement pairs", needs: ["statement", "support"],
      fit: { use: ["street", "gym"], foot: ["flat", "standard"], material: ["leather", "suede"] },
      midsole: "Cupsole with a polyurethane or encapsulated air/foam unit",
      sizing: "True to size; thick padding can feel snug at first and breaks in within a week.",
      care: "Medium: leather care, crease guards optional, store with shoe trees",
      ratings: { cushioning: 3, breathability: 2, weather: 4, longevity: 5, versatility: 3 },
      types: ["Lifestyle", "Trail"]
    }
  ],

  // ---- Matrix ---------------------------------------------------------------
  matrixColumns: [
    ["cushioning", "Cushioning"], ["breathability", "Breathability"], ["weather", "Weather resistance"],
    ["longevity", "Longevity"], ["versatility", "Styling versatility"]
  ],
  matrixFilters: [
    ["all", "All"], ["office", "Office"], ["travel", "Travel"], ["budget", "Budget"],
    ["sport", "Sport"], ["statement", "Statement"]
  ],

  // ---- Anatomy hotspots (x/y diagram ka % hai) ----
  anatomy: [
    {
      id: "upper", label: "Upper", x: 48, y: 30,
      summary: "Everything above the sole. It decides breathability, weather resistance and how the shoe ages.",
      options: [
        { name: "Full-grain leather", durability: 5, note: "Moulds to your foot; light water resistance; creases with character." },
        { name: "Suede / nubuck", durability: 3, note: "Soft and premium; stains and darkens in rain without spray." },
        { name: "Canvas", durability: 2, note: "Light and cheap; breathes well; frays at flex points." },
        { name: "Engineered mesh / knit", durability: 3, note: "Most breathable; zero weather resistance; can sag over time." }
      ],
      breakIn: "Leather: 1–3 weeks. Suede: about a week. Mesh and knit: almost none."
    },
    {
      id: "midsole", label: "Midsole", x: 40, y: 70,
      summary: "The foam layer that absorbs impact. It is the part that wears out first.",
      options: [
        { name: "EVA foam", durability: 2, note: "Light and soft; compresses and flattens after about 500–800 km." },
        { name: "Polyurethane (PU)", durability: 5, note: "Dense and heavy; keeps its shape for years." },
        { name: "Pebax / nitrogen-infused", durability: 3, note: "Lightest and bounciest; pricier; can feel unstable." }
      ],
      breakIn: "Foam feels its best after 2–3 wears; if it still feels flat later, it has packed out."
    },
    {
      id: "outsole", label: "Outsole", x: 70, y: 86,
      summary: "The rubber that touches the ground: grip, flexibility and how long the sole lasts.",
      options: [
        { name: "Vulcanized rubber", durability: 3, note: "Thin and flexible with great board feel; less impact protection." },
        { name: "Cupsole", durability: 5, note: "Moulded tray stitched to the upper; stiff, protective and resoleable." }
      ],
      breakIn: "Cupsoles soften at the forefoot flex line within a week; vulc soles feel flexible from day one."
    },
    {
      id: "heel", label: "Heel counter & collar", x: 14, y: 42,
      summary: "A stiff thermoplastic cup that holds your heel in place and stops the back from collapsing.",
      options: [
        { name: "Thermoplastic counter", durability: 5, note: "Firm support; keeps the shape even when you slip shoes on." },
        { name: "Soft / unstructured", durability: 2, note: "Comfortable and packable; collapses if you step on the heel." }
      ],
      breakIn: "Padded collars can rub for the first few wears; wear thicker socks until they soften."
    },
    {
      id: "insole", label: "Insole / footbed", x: 30, y: 62,
      summary: "The layer under your foot. A removable one lets you add arch support or orthotics.",
      options: [
        { name: "OrthoLite / open-cell foam", durability: 4, note: "Breathable and anti-odour; holds its cushioning well." },
        { name: "Moulded EVA", durability: 3, note: "Shaped arch support; flattens over time." },
        { name: "Glued-in flat board", durability: 2, note: "Cheapest; can't be swapped for orthotics." }
      ],
      breakIn: "Removable insoles settle in 3–5 wears; swap in your own if you need arch support."
    }
  ],

  // ---- Sizing ---------------------------------------------------------------
  sizing: {
    brands: [
      { id: "none", name: "Standard", adjust: 0, note: "Generic men's sizing. Women's US is about 1.5 sizes up." },
      { id: "nike", name: "Nike", adjust: 0, note: "Generally true to size, slightly narrow; go up half if you have wide feet." },
      { id: "adidas", name: "Adidas", adjust: 0, note: "Generally true to size; knit models hug the foot, so choose half up for a roomier fit." },
      { id: "nb", name: "New Balance", adjust: 0, note: "True to size and wide-friendly; many models come in 2E and 4E widths." },
      { id: "asics", name: "Asics", adjust: 0.5, note: "Often reported to run slightly small; consider half a size up." },
      { id: "converse", name: "Converse", adjust: -0.5, note: "Chuck 70 and All Star usually run long; most people size down half." }
    ],
    tips: [
      ["Thumb-width rule", "Leave about 1.25 cm (½ inch), roughly a thumb's width, between your longest toe and the front of the shoe."],
      ["Measure in the evening", "Feet swell through the day. Measure late afternoon, standing, wearing the socks you'll wear with the shoe."],
      ["Leather stretches, synthetics don't", "Full-grain leather relaxes by about half a width. Mesh, knit and synthetic uppers stay the size they are on day one."]
    ]
  },

  // ---- Checklist --------------------------------------------------------------
  checklist: [
    ["Stitching & glue bond", "Check where the midsole meets the upper: clean adhesive lines, no gaps, and real sidewall stitching on a cupsole."],
    ["Heel counter pinch test", "Press the back of the heel cup with your thumb. It should resist and spring back, not fold flat."],
    ["Toe box flex test", "Flex the forefoot gently. Good leather rebounds smoothly; sharp, cardboard-like creases mean cheap material."],
    ["Lining material", "Feel the inside of the collar. Leather or dense padded textile resists friction tears better than thin mesh."],
    ["Symmetry check", "Set both shoes side by side at eye level: matching heel height, toe spring and logo placement."]
  ],

  // ---- Price tiers ------------------------------------------------------------
  tiers: [
    {
      name: "Entry / value", usd: "$50–$90", inr: "₹3,000–₹6,500",
      points: ["Canvas and synthetic leather", "Basic single-density EVA", "Glued soles"],
      verdict: "Great for beaters, seasonal trends and trying a new style."
    },
    {
      name: "The sweet spot", usd: "$100–$180", inr: "₹7,000–₹15,000", best: true,
      points: ["Real suede and nubuck", "Dual-density midsoles (ENCAP, ABZORB, Gel)", "Stitched cupsoles"],
      verdict: "Maximum cost-per-wear: the biggest jump in comfort and lifespan."
    },
    {
      name: "Luxury & artisanal", usd: "$200+", inr: "₹16,000+",
      points: ["Full-grain calfskin uppers", "Leather linings", "Margom or Vibram outsoles, small-batch build"],
      verdict: "Diminishing returns on comfort; you're paying for materials and craft."
    }
  ],

  // ---- Care & authentication ----------------------------------------------------
  care: [
    ["The 24-hour rotation rule", "Give a pair a day off between wears. Foam needs time to decompress and sweat needs time to evaporate; rotating two pairs can roughly double how long each lasts."],
    ["Material-specific cleaning", "Never machine-wash suede or leather. Use a suede brush and eraser, wipe leather with a damp cloth and condition it monthly, keep cedar shoe trees in leather pairs to hold creases, and apply a hydrophobic spray before the first wear."],
    ["Drying the right way", "Stuff wet pairs with newspaper and let them air-dry at room temperature. Heaters and dryers warp glue and shrink leather."],
    ["Spotting fakes", "Compare the box label typography and the size tag with an official photo, check stitching under UV light for stray glowing threads, lift the insole to look for messy glue, and trust your senses: fakes are often lighter and smell strongly of solvent."],
    ["Storing pairs", "Keep them out of direct sun (UV yellows soles and fades suede), away from damp cupboards, and never stacked under other shoes. Breathable bags beat sealed boxes for long storage."],
    ["Fixing creases and odour", "Steam leather creases through a damp cloth, then stuff the toe while it cools. Baking soda or cedar inserts overnight absorb odour; replace insoles rather than washing glued ones."]
  ],

  // ---- Golden rules (top of the page) ------------------------------------------
  rules: [
    ["Buy for the job", "A great running shoe is a poor gym shoe. Decide what the pair is for first."],
    ["Fit beats brand", "Sizes vary between brands and even models. Always check fit, not the number."],
    ["Measure late", "Feet swell through the day. Size in the evening, in your usual socks."],
    ["Mind the thumb", "Leave about a thumb's width (1.25 cm) in front of your longest toe."],
    ["Heel stays put", "Your heel shouldn't lift more than a few millimetres when you walk."],
    ["Weight matters", "Every 100 g per shoe noticeably changes effort over a long day."],
    ["Rotate pairs", "Two pairs on alternate days outlast one pair worn daily."],
    ["Spend on the sole", "Midsole and construction decide comfort and lifespan more than looks."]
  ],

  // ---- Materials deep-dive -------------------------------------------------------
  materialCols: [["breath", "Breathability"], ["dura", "Durability"], ["weather", "Weather"], ["care", "Easy care"]],
  materials: [
    { name: "Full-grain leather", r: { breath: 2, dura: 5, weather: 4, care: 3 }, best: "Everyday, office, cold weather", watch: "Heavier; needs conditioning; 1–3 week break-in." },
    { name: "Suede", r: { breath: 3, dura: 3, weather: 1, care: 1 }, best: "Casual, dry days", watch: "Stains and darkens in rain; spray before first wear." },
    { name: "Nubuck", r: { breath: 3, dura: 4, weather: 2, care: 2 }, best: "Smart-casual, outdoor heritage", watch: "Scuffs show; brush regularly." },
    { name: "Canvas", r: { breath: 4, dura: 2, weather: 1, care: 4 }, best: "Summer, budget rotation", watch: "Frays at flex points; little support." },
    { name: "Engineered mesh", r: { breath: 5, dura: 3, weather: 1, care: 4 }, best: "Running, hot climates", watch: "Cold and wet in rain; can tear at the toe." },
    { name: "Knit (Primeknit, Flyknit)", r: { breath: 5, dura: 3, weather: 1, care: 3 }, best: "All-day comfort, travel", watch: "Stretches over time; less lateral support." },
    { name: "Synthetic leather", r: { breath: 1, dura: 3, weather: 4, care: 5 }, best: "Budget, vegan, wet days", watch: "Doesn't breathe; cracks instead of creasing." },
    { name: "Waterproof membrane (GTX)", r: { breath: 2, dura: 4, weather: 5, care: 3 }, best: "Rain, trails, winter", watch: "Warm in summer; once water gets in, it dries slowly." }
  ],

  // ---- Sole & ride tech glossary -------------------------------------------------------
  tech: [
    ["Stack height", "Total foam between foot and ground. 20–25 mm feels firm and connected; 35 mm+ is max cushion."],
    ["Drop (offset)", "Heel height minus forefoot height. 8–12 mm eases calves; 0–6 mm feels natural and encourages a mid-foot strike."],
    ["Rocker", "A curved sole that rolls you forward. Reduces toe-off effort; great for walking and long runs."],
    ["Plates", "Carbon or TPU plates stiffen the midsole for a snappy, efficient toe-off. Best for racing, not needed for everyday wear."],
    ["Torsional rigidity", "How much the shoe resists twisting. Higher rigidity = more stability on uneven ground or for flat feet."],
    ["Flex grooves", "Cuts in the outsole that let the forefoot bend. Good flex points sit under the ball of the foot, not mid-arch."],
    ["Lug depth", "Taller outsole lugs (4–6 mm) grip mud and loose trails but feel clunky and wear fast on pavement."],
    ["Rubber compound", "Soft, sticky rubber grips wet rock but wears quicker; hard carbon rubber lasts longer on roads."],
    ["Heel bevel", "A rounded heel edge that softens heel-strike landings and smooths the transition to mid-stance."],
    ["Toe spring", "How far the toe curves upward. More spring helps roll-through; too much can strain the toes over time."]
  ],

  // ---- Foot type & fit ------------------------------------------------------------------
  feet: [
    { name: "Flat / low arch", test: "Wet footprint shows almost the whole sole.", need: "Stability or supportive neutral shoes, firm heel counter, wide stable base.", avoid: "Very soft, narrow, unstructured shoes." },
    { name: "Neutral arch", test: "Footprint shows a clear curve with a moderate band connecting heel and forefoot.", need: "Most neutral shoes work; choose by comfort and use.", avoid: "Overly corrective stability shoes." },
    { name: "High arch", test: "Only heel and ball show, with a thin or missing band between.", need: "Extra cushioning, flexible midsoles, a supportive insole to fill the arch.", avoid: "Hard, flat, rigid soles." }
  ],
  fitChecks: [
    ["Length", "A thumb's width in front of the longest toe, standing up."],
    ["Width", "The widest part of your foot sits in the widest part of the shoe, no bulging over the sole."],
    ["Heel", "Minimal lift when you walk; no rubbing at the Achilles."],
    ["Instep / volume", "Laces lie flat without gaps or pressure on the top of your foot."],
    ["Toes", "You can wiggle them freely; nothing presses on the nails."]
  ],

  // ---- Lacing techniques ---------------------------------------------------------------
  lacing: [
    { name: "Heel lock (runner's loop)", fixes: "Heel slipping, black toenails on descents", how: "Use the extra top eyelet: make a loop on each side, cross the laces and thread through the opposite loop, then pull down." },
    { name: "Window lacing", fixes: "Pressure point on the top of the foot", how: "Skip the crossover at the sore spot and run the lace straight up the same side for one eyelet." },
    { name: "Wide forefoot", fixes: "Tight toe box, pinching at the ball", how: "Skip the bottom one or two eyelets so the forefoot can spread, then lace normally above." },
    { name: "Narrow foot", fixes: "Foot sliding side to side", how: "Use the outer, wider-set eyelets and lace snugly; add a thin insole if needed." },
    { name: "Toe relief", fixes: "Hammer toes, toenail pressure", how: "Lace one end straight from the bottom eyelet to the top, then zig-zag the other end so pulling lifts the toe box." }
  ],

  // ---- By activity ---------------------------------------------------------------------
  activities: [
    { name: "Running", tips: ["Replace every 500–800 km or when the midsole creases deeply.", "Neutral, cushioned shoes suit most runners; add stability only if you overpronate.", "Get a half size longer than casual shoes; feet swell on long runs."] },
    { name: "Walking & travel", tips: ["Prioritise a rocker sole and generous cushioning over looks.", "A slip-on or quick-lace pair saves time at airport security.", "Knit uppers pack small and breathe on long days."] },
    { name: "Gym & lifting", tips: ["Use a flat, firm, low-drop sole for squats and deadlifts; soft foam wastes force and wobbles.", "Lateral support matters for classes and HIIT.", "Keep a separate pair for running."] },
    { name: "Court & basketball", tips: ["Look for lateral support, a wide outsole and herringbone traction.", "High-tops support the ankle but don't replace strength work.", "Indoor soles lose grip quickly outdoors."] },
    { name: "Trail & hiking", tips: ["4–6 mm lugs and a rock plate protect on technical ground.", "Waterproof pairs suit cold, wet trails; mesh drains faster in summer.", "Size up slightly for long descents."] },
    { name: "Everyday & streetwear", tips: ["Leather and suede age well and dress up; canvas suits summer.", "A cupsole lasts years; consider resole-able pairs.", "Crease guards and shoe trees keep shape longer."] }
  ],

  // ---- Weather & seasons ----------------------------------------------------------------
  weather: [
    { name: "Summer & heat", pick: "Mesh, knit or canvas uppers with ventilated insoles.", skip: "Waterproof membranes and heavy leather." },
    { name: "Monsoon & rain", pick: "Synthetic or treated leather, GTX membranes, grippy rubber outsoles.", skip: "Suede, nubuck and light canvas." },
    { name: "Winter & cold", pick: "Leather or insulated uppers, thicker soles, wool socks.", skip: "Thin mesh runners for long outdoor time." },
    { name: "Mixed / travel", pick: "A water-resistant leather low-top that dresses up or down.", skip: "Packing more pairs than you'll wear." }
  ],

  // ---- When to replace ------------------------------------------------------------------
  replace: [
    ["Midsole creases", "Deep horizontal wrinkles in the foam that don't spring back mean the cushioning has packed out."],
    ["Outsole worn through", "Smooth patches or exposed foam under the heel or forefoot reduce grip and change your stride."],
    ["Shoe tilts on a table", "If the pair leans inward or outward when set down, the midsole has compressed unevenly."],
    ["New aches", "Shins, knees or arches hurting after familiar walks or runs is often the first sign."],
    ["Upper breakdown", "Holes at the toe, a collapsed heel counter or torn lining mean support is gone."],
    ["Mileage", "Running shoes: about 500–800 km. Everyday pairs: when comfort clearly drops."]
  ]
};

// ============================================================================
// 2. Rendering (data se page banana)
// ============================================================================
(function () {
  const $ = id => document.getElementById(id);
  if (!$("guide")) return;
  const bars = (n, max = 5, label = "") =>
    `<span class="g-bars" role="img" aria-label="${label}${n} out of ${max}">${
      Array.from({ length: max }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
  const animateIn = (els, opts) => { if (!REDUCED) gsap.from(els, Object.assign({ y: 14, opacity: 0, duration: 0.5, stagger: 0.05 }, opts)); };

  // ---- Padhne ka time ----
  const words = $("guide").innerText.split(/\s+/).length + JSON.stringify(GUIDE).split(/\s+/).length;
  $("gRead").textContent = `${Math.max(3, Math.round(words / 220))} min read`;

  // ---- Quick-match quiz --------------------------------------------------------
  const answers = {};
  $("gQuiz").innerHTML = GUIDE.quiz.map((q, i) => `
    <fieldset class="g-q">
      <legend><span>${i + 1}</span>${esc(q.q)}</legend>
      <div class="g-opts">${q.options.map(([v, label]) => `
        <label class="g-opt"><input type="radio" name="q-${q.key}" value="${v}" /><span>${esc(label)}</span></label>`).join("")}
      </div>
    </fieldset>`).join("");

  function bestArchetype() {
    return GUIDE.archetypes.map(a => {
      let score = 0;
      if (answers.use && a.fit.use.includes(answers.use)) score += 3;
      if (answers.foot && a.fit.foot.includes(answers.foot)) score += 2;
      if (answers.material && a.fit.material.includes(answers.material)) score += 2;
      return { a, score };
    }).sort((x, y) => y.score - x.score)[0].a;
  }
  function footNote() {
    if (answers.foot === "wide") return "Wide toe box: look for 2E/4E widths or go up half a size, and avoid narrow knit uppers.";
    if (answers.foot === "flat") return "Flat feet: pick a firm heel counter and a removable insole so you can add arch support.";
    return "Standard fit: start true to size and use the sizing tool below to fine-tune.";
  }
  function renderMatch() {
    const box = $("gMatch");
    const answered = Object.keys(answers).length;
    if (!answered) {
      box.innerHTML = `<p class="g-muted">Pick an answer above to see your archetype.</p>`;
      return;
    }
    const a = bestArchetype();
    const lab = SHOES.filter(s => a.types.includes(s.type)).slice(0, 3);
    box.innerHTML = `
      <div class="g-match-head">
        <span class="g-chip">${answered}/3 answered</span>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.bestFor)}</p>
      </div>
      <dl class="g-match-grid">
        <div><dt>Midsole tech</dt><dd>${esc(a.midsole)}</dd></div>
        <div><dt>Sizing</dt><dd>${esc(a.sizing)}</dd></div>
        <div><dt>Care level</dt><dd>${esc(a.care)}</dd></div>
        <div><dt>Your feet</dt><dd>${esc(footNote())}</dd></div>
      </dl>
      ${lab.length ? `<div class="g-lab"><span class="g-muted">In the Gardus lab</span>
        ${lab.map(s => `<a href="${shoeUrl(s)}">${esc(s.name)} <span class="mono">${rupee(s.price)}</span></a>`).join("")}</div>` : ""}`;
    animateIn(box.children);
    document.querySelectorAll(".g-row").forEach(r => r.classList.toggle("match", r.dataset.id === a.id));
  }
  $("gQuiz").addEventListener("change", e => {
    const [, key] = e.target.name.split("-");
    answers[key] = e.target.value;
    renderMatch();
  });
  renderMatch();

  // ---- Anatomy ---------------------------------------------------------------
  const pins = $("gPins");
  pins.innerHTML = GUIDE.anatomy.map((h, i) => `
    <button type="button" class="g-pin" style="left:${h.x}%;top:${h.y}%" data-i="${i}"
            aria-pressed="${i === 0}" aria-controls="gSpec"><span>${i + 1}</span><b>${esc(h.label)}</b></button>`).join("");
  function showPart(i) {
    const h = GUIDE.anatomy[i];
    pins.querySelectorAll(".g-pin").forEach((p, j) => p.setAttribute("aria-pressed", j === i));
    $("gSpec").innerHTML = `
      <div class="g-spec-head"><span class="mono">0${i + 1}</span><h3>${esc(h.label)}</h3></div>
      <p>${esc(h.summary)}</p>
      <ul class="g-mats">${h.options.map(o => `
        <li><div><b>${esc(o.name)}</b>${bars(o.durability, 5, "Durability ")}</div><p>${esc(o.note)}</p></li>`).join("")}
      </ul>
      <p class="g-breakin"><span class="mono">Break-in</span> ${esc(h.breakIn)}</p>`;
    animateIn($("gSpec").children);
  }
  pins.addEventListener("click", e => {
    const p = e.target.closest(".g-pin");
    if (p) showPart(+p.dataset.i);
  });
  showPart(0);

  // ---- Use-case matrix ----------------------------------------------------------
  let filter = "all";
  $("gFilters").innerHTML = GUIDE.matrixFilters.map(([v, label]) =>
    `<button type="button" data-f="${v}" aria-pressed="${v === "all"}">${esc(label)}</button>`).join("");
  $("gMatrix").innerHTML = `
    <thead><tr><th scope="col">Category</th><th scope="col">Best for</th>${GUIDE.matrixColumns.map(([, l]) => `<th scope="col">${esc(l)}</th>`).join("")}</tr></thead>
    <tbody>${GUIDE.archetypes.map(a => `
      <tr class="g-row" data-id="${a.id}" data-needs="${a.needs.join(" ")}">
        <th scope="row">${esc(a.name)}</th>
        <td>${esc(a.bestFor)}</td>
        ${GUIDE.matrixColumns.map(([k, l]) => `<td>${bars(a.ratings[k], 5, `${l} `)}</td>`).join("")}
      </tr>`).join("")}
    </tbody>`;
  $("gFilters").addEventListener("click", e => {
    const b = e.target.closest("[data-f]");
    if (!b) return;
    filter = b.dataset.f;
    $("gFilters").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    document.querySelectorAll(".g-row").forEach(r => {
      const show = filter === "all" || r.dataset.needs.split(" ").includes(filter);
      r.classList.toggle("dim", !show);
    });
  });

  // ---- Sizing tool ---------------------------------------------------------------
  const cm = $("gCm"), brand = $("gBrand");
  brand.innerHTML = GUIDE.sizing.brands.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
  const half = n => Math.round(n * 2) / 2;
  function renderSizes() {
    const len = parseFloat(cm.value);
    const out = $("gSizes");
    if (!(len >= 20 && len <= 33)) {
      out.innerHTML = `<p class="g-muted">Enter a foot length between 20 and 33 cm.</p>`;
      return;
    }
    const b = GUIDE.sizing.brands.find(x => x.id === brand.value) || GUIDE.sizing.brands[0];
    // Pair ki lambai se men's size (25 cm ≈ US 7). Brand ke hisaab se aadha size upar-neeche.
    const us = half(len - 18 + b.adjust);
    const sizes = [
      ["US M", us], ["US W", us + 1.5], ["UK", us - 1], ["EU", half((len + 1.5) * 1.5 + b.adjust * 0.75)], ["CM", len.toFixed(1)]
    ];
    out.innerHTML = `
      <div class="g-size-grid">${sizes.map(([k, v]) => `<div><span class="mono">${k}</span><b>${v}</b></div>`).join("")}</div>
      <p class="g-brandnote"><b>${esc(b.name)}:</b> ${esc(b.note)}${b.adjust ? ` <span class="mono">(${b.adjust > 0 ? "+" : ""}${b.adjust} applied)</span>` : ""}</p>`;
    animateIn(out.querySelectorAll(".g-size-grid div"), { y: 8, duration: 0.35, stagger: 0.03 });
  }
  cm.addEventListener("input", renderSizes);
  brand.addEventListener("change", renderSizes);
  renderSizes();
  $("gTips").innerHTML = GUIDE.sizing.tips.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("");

  // ---- Checklist (isi device pe yaad rehti hai) ----
  const CK = "gardus-guide-checklist";
  let checked = [];
  try { checked = JSON.parse(localStorage.getItem(CK)) || []; } catch (e) {}
  $("gChecklist").innerHTML = GUIDE.checklist.map(([t, d], i) => `
    <li><label class="g-check">
      <input type="checkbox" data-i="${i}" ${checked.includes(i) ? "checked" : ""} />
      <span class="g-box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span class="g-check-text"><b>${esc(t)}</b><span>${esc(d)}</span></span>
    </label></li>`).join("");
  function paintProgress() {
    const n = $("gChecklist").querySelectorAll("input:checked").length, total = GUIDE.checklist.length;
    $("gProgress").style.setProperty("--p", n / total);
    $("gProgressText").textContent = n === total ? "Passed. This pair is well made." : `${n} / ${total} checks`;
  }
  $("gChecklist").addEventListener("change", () => {
    checked = [...$("gChecklist").querySelectorAll("input:checked")].map(x => +x.dataset.i);
    try { localStorage.setItem(CK, JSON.stringify(checked)); } catch (e) {}
    paintProgress();
  });
  $("gReset").addEventListener("click", () => {
    $("gChecklist").querySelectorAll("input").forEach(x => { x.checked = false; });
    checked = [];
    try { localStorage.removeItem(CK); } catch (e) {}
    paintProgress();
  });
  paintProgress();

  // ---- Price tiers ------------------------------------------------------------------
  $("gTiers").innerHTML = GUIDE.tiers.map((t, i) => `
    <article class="g-tier glass ${t.best ? "best" : ""}">
      <span class="mono">Tier ${i + 1}${t.best ? " · best value" : ""}</span>
      <h3>${esc(t.name)}</h3>
      <p class="g-price"><b>${esc(t.inr)}</b> <span class="mono">${esc(t.usd)}</span></p>
      <ul>${t.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
      <p class="g-verdict">${esc(t.verdict)}</p>
    </article>`).join("");

  // ---- Care accordion --------------------------------------------------------------
  $("gCare").innerHTML = GUIDE.care.map(([t, d], i) => `
    <div class="g-acc">
      <h3><button type="button" aria-expanded="false" aria-controls="gc${i}" id="gch${i}">
        <span>${esc(t)}</span><i aria-hidden="true"></i></button></h3>
      <div class="g-acc-body" id="gc${i}" role="region" aria-labelledby="gch${i}" hidden><p>${esc(d)}</p></div>
    </div>`).join("");
  $("gCare").addEventListener("click", e => {
    const b = e.target.closest("button[aria-expanded]");
    if (!b) return;
    const open = b.getAttribute("aria-expanded") !== "true";
    const body = document.getElementById(b.getAttribute("aria-controls"));
    b.setAttribute("aria-expanded", open);
    if (open) {
      body.hidden = false;
      if (!REDUCED) gsap.fromTo(body, { height: 0, opacity: 0 }, { height: "auto", opacity: 1, duration: 0.45, ease: "power3.out" });
    } else if (REDUCED) {
      body.hidden = true;
    } else {
      gsap.to(body, { height: 0, opacity: 0, duration: 0.35, ease: "power2.in", onComplete: () => { body.hidden = true; gsap.set(body, { clearProps: "all" }); } });
    }
  });

  // ---- Golden rules ---------------------------------------------------------------------
  $("gRules").innerHTML = GUIDE.rules.map(([t, d], i) => `
    <li><span class="mono">${String(i + 1).padStart(2, "0")}</span><b>${esc(t)}</b><p>${esc(d)}</p></li>`).join("");

  // ---- Materials table -------------------------------------------------------------------
  $("gMaterials").innerHTML = `
    <thead><tr><th scope="col">Material</th>${GUIDE.materialCols.map(([, l]) => `<th scope="col">${esc(l)}</th>`).join("")}<th scope="col">Best for</th><th scope="col">Watch out</th></tr></thead>
    <tbody>${GUIDE.materials.map(m => `
      <tr><th scope="row">${esc(m.name)}</th>
        ${GUIDE.materialCols.map(([k, l]) => `<td>${bars(m.r[k], 5, `${l} `)}</td>`).join("")}
        <td>${esc(m.best)}</td><td class="g-muted-cell">${esc(m.watch)}</td></tr>`).join("")}
    </tbody>`;

  // ---- Sole & ride tech -----------------------------------------------------------------
  $("gTech").innerHTML = GUIDE.tech.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("");

  // ---- Foot types + fit checks -------------------------------------------------------------
  $("gFeet").innerHTML = GUIDE.feet.map(f => `
    <article class="g-foot">
      <h3>${esc(f.name)}</h3>
      <p class="g-foot-test"><span class="mono">Wet test</span>${esc(f.test)}</p>
      <dl><dt>Look for</dt><dd>${esc(f.need)}</dd><dt>Avoid</dt><dd>${esc(f.avoid)}</dd></dl>
    </article>`).join("");
  $("gFitChecks").innerHTML = GUIDE.fitChecks.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("");

  // ---- Tabbed panels (lacing, activities) ------------------------------------------------------
  function tabs(listId, panelId, items, renderItem) {
    const list = $(listId), panel = $(panelId);
    list.innerHTML = items.map((it, i) =>
      `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}">${esc(it.name)}</button>`).join("");
    const show = i => {
      list.querySelectorAll("[role=tab]").forEach((b, j) => b.setAttribute("aria-selected", j === i));
      panel.innerHTML = renderItem(items[i]);
      animateIn(panel.children, { y: 10, duration: 0.4 });
    };
    list.addEventListener("click", e => { const b = e.target.closest("[role=tab]"); if (b) show(+b.dataset.i); });
    list.addEventListener("keydown", e => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const cur = [...list.children].findIndex(b => b.getAttribute("aria-selected") === "true");
      const next = (cur + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
      show(next); list.children[next].focus();
    });
    show(0);
  }
  tabs("gLaceTabs", "gLacePanel", GUIDE.lacing, l => `
    <h3>${esc(l.name)}</h3>
    <p><span class="mono">Fixes</span>${esc(l.fixes)}</p>
    <p><span class="mono">How</span>${esc(l.how)}</p>`);
  tabs("gActTabs", "gActPanel", GUIDE.activities, a => `
    <h3>${esc(a.name)}</h3>
    <ul class="g-dots">${a.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`);

  // ---- Weather -------------------------------------------------------------------------
  $("gWeather").innerHTML = GUIDE.weather.map(w => `
    <div class="g-wx"><h3>${esc(w.name)}</h3>
      <p><span class="g-yes">Pick</span>${esc(w.pick)}</p>
      <p><span class="g-no">Skip</span>${esc(w.skip)}</p></div>`).join("");

  // ---- When to replace ----------------------------------------------------------------
  $("gReplace").innerHTML = GUIDE.replace.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("");

  // ---- Table of contents: scroll ke saath active section ----
  const links = [...document.querySelectorAll(".g-toc a, .g-pills a")];
  const sections = [...document.querySelectorAll(".g-sec")];
  const setActive = id => links.forEach(a => {
    const on = a.getAttribute("href") === "#" + id;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    if (on && a.closest(".g-pills")) a.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  });
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: "-35% 0px -60% 0px" });
  sections.forEach(s => spy.observe(s));
})();
