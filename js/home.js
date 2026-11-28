/* =============================================================================
 * GARDUS — home.js  (index.html ka page)
 * -----------------------------------------------------------------------------
 * "Find your pair" search aur "Read the specs" decoder (catalogue se bana).
 * ========================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const link = shoeUrl;

  // Search submit → gallery khulegi, usi search ke saath
  const form = $("homeSearch");
  if (form) form.addEventListener("submit", e => {
    e.preventDefault();
    const q = $("homeSearchInput").value.trim();
    if (!q) {
      gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.5, ease: "elastic.out(1, .3)", clearProps: "transform" });
      $("homeSearchInput").focus();
      return;
    }
    location.href = "gallery.html?q=" + encodeURIComponent(q);
  });
  if (!$("decodeTabs") || !SHOES.length) return;

  // sirf woh pairs jinka weight / drop pata hai
  const byWeight = SHOES.filter(s => specNum(s, "Weight") != null).sort(byKnown(s => specNum(s, "Weight")));
  const byDrop = SHOES.filter(s => specNum(s, "Drop") != null).sort(byKnown(s => specNum(s, "Drop")));
  const first = a => a[0], last = a => a[a.length - 1];

  // ---- Spec decoder (Weight, Drop, Midsole... ka matlab) ----
  const list = key => [...new Set(SHOES.map(s => s.specs[key]).filter(Boolean))];
  const nameList = arr => arr.slice(0, 4).map(esc).join(", ") + (arr.length > 4 ? "…" : "");
  const TERMS = [
    {
      key: "Weight", title: "Weight",
      body: "How heavy one shoe is. Lighter pairs feel quicker and tire your legs less. Under about 280 g is light for an everyday runner; trail and court shoes run heavier for protection and support.",
      insight: `Lightest here: <a href="${link(first(byWeight))}">${esc(first(byWeight).name)}</a> at ${esc(first(byWeight).specs.Weight)}. Heaviest: ${esc(last(byWeight).name)} at ${esc(last(byWeight).specs.Weight)}.`
    },
    {
      key: "Drop", title: "Drop",
      body: "The height difference between heel and toe. 8–10 mm takes load off your calves and suits heel strikers; 4–6 mm feels closer to the ground and encourages a mid-foot landing.",
      insight: `Lowest drop: <a href="${link(first(byDrop))}">${esc(first(byDrop).name)}</a> (${esc(first(byDrop).specs.Drop)}). Highest: ${esc(last(byDrop).name)} (${esc(last(byDrop).specs.Drop)}).`
    },
    {
      key: "Midsole", title: "Midsole",
      body: "The foam between you and the ground. It decides cushioning and bounce. Supercritical foams and carbon plates give back more energy; EVA is firmer and lasts longer.",
      insight: `${list("Midsole").length} midsole builds in the lab: ${nameList(list("Midsole"))}.`
    },
    {
      key: "Outsole", title: "Outsole",
      body: "The rubber that touches the ground. Deep lugs bite into dirt and mud, flatter rubber wears longer on roads and courts, and softer compounds grip wet rock.",
      insight: `${list("Outsole").length} outsoles across the range: ${nameList(list("Outsole"))}.`
    },
    {
      key: "Upper", title: "Upper",
      body: "Everything above the sole. Mesh and knit breathe and flex, leather and suede hold your foot and age well, and waterproof membranes keep wet trails out.",
      insight: `${list("Upper").length} upper materials: ${nameList(list("Upper"))}.`
    }
  ];

  const tabs = $("decodeTabs"), panel = $("decodePanel");
  tabs.innerHTML = TERMS.map((t, i) =>
    `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}">${t.title}</button>`).join("");
  function show(i) {
    const t = TERMS[i];
    tabs.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-selected", j === i));
    panel.innerHTML = `
      <div class="decode-term">${esc(t.title)}</div>
      <p>${esc(t.body)}</p>
      <div class="decode-insight"><small>In the Gardus lab</small>${t.insight}</div>`;
    if (window.gsap) gsap.fromTo(panel.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power3.out" });
  }
  tabs.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) show(+b.dataset.i);
  });
  show(0);
})();
