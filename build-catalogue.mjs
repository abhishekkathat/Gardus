/* Builds data/shoes.json for the site from:
 *   - the 8 original Gardus pairs (photos in Images/), and
 *   - data/sources/popular_sneakers_curated.json (real sneakers, images linked from retailers).
 *
 *   node tools/build-catalogue.mjs
 *
 * Prices in the source are US dollars; they are converted to rupees at USD_TO_INR.
 * Fields the source doesn't have (weight, drop, midsole, outsole) are left out on
 * purpose: the site shows "–" for them rather than guessing. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(ROOT, "data", "sources", "popular_sneakers_curated.json");
const OUT = path.join(ROOT, "data", "shoes.json");
const USD_TO_INR = 88;          // one fixed rate; change it here and re-run

const slug = s => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const https = u => (u ? u.replace(/^http:\/\//i, "https://") : u);

// ---- the original eight --------------------------------------------------------
const IMG = n => `Images/shoe${n}.png`;
const ORIGINALS = [
  { id: "runner-one", name: "Runner One", type: "Running", price: 6999, image: IMG(1),
    colors: [{ name: "Onyx", hex: "#111111", image: IMG(1) }, { name: "Cloud", hex: "#e8e8ea", image: IMG(1) }, { name: "Stone", hex: "#9a9a9f", image: IMG(1) }],
    gallery: [IMG(1)],
    specs: { Weight: "270 g", Drop: "8 mm", Upper: "Engineered mesh", Midsole: "Responsive foam", Outsole: "Carbon rubber", "Best for": "Road running" } },
  { id: "runner-pace", name: "Runner Pace", type: "Running", price: 8499, image: IMG(1),
    colors: [{ name: "Graphite", hex: "#3a3a3d", image: IMG(1) }, { name: "Frost", hex: "#dfe3ea", image: IMG(1) }],
    gallery: [IMG(1)],
    specs: { Weight: "235 g", Drop: "6 mm", Upper: "Knit mono-mesh", Midsole: "Supercritical foam", Outsole: "Blown rubber", "Best for": "Tempo runs" } },
  { id: "court-low", name: "Court Low", type: "Lifestyle", price: 3499, image: IMG(2),
    colors: [{ name: "Chalk", hex: "#f1f1ee", image: IMG(2) }, { name: "Graphite", hex: "#3a3a3d", image: IMG(2) }],
    gallery: [IMG(2)],
    specs: { Weight: "340 g", Drop: "10 mm", Upper: "Full-grain leather", Midsole: "EVA", Outsole: "Vulcanised rubber", "Best for": "Daily wear" } },
  { id: "court-mid", name: "Court Mid", type: "Lifestyle", price: 4999, image: IMG(2),
    colors: [{ name: "Bone", hex: "#e9e4d8", image: IMG(2) }, { name: "Night", hex: "#1b1d24", image: IMG(2) }],
    gallery: [IMG(2)],
    specs: { Weight: "395 g", Drop: "10 mm", Upper: "Suede + leather", Midsole: "Cupsole EVA", Outsole: "Herringbone rubber", "Best for": "Street style" } },
  { id: "trail-x", name: "Trail X", type: "Trail", price: 4499, image: IMG(3),
    colors: [{ name: "Slate", hex: "#55575c", image: IMG(3) }, { name: "Sand", hex: "#c9c3b6", image: IMG(3) }],
    gallery: [IMG(3)],
    specs: { Weight: "310 g", Drop: "6 mm", Upper: "Ripstop + TPU", Midsole: "Dual-density foam", Outsole: "Lugged rubber", "Best for": "Trails & hiking" } },
  { id: "trail-x-gtx", name: "Trail X GTX", type: "Trail", price: 7999, image: IMG(3),
    colors: [{ name: "Moss", hex: "#5d6650", image: IMG(3) }, { name: "Slate", hex: "#55575c", image: IMG(3) }],
    gallery: [IMG(3)],
    specs: { Weight: "345 g", Drop: "6 mm", Upper: "Waterproof membrane", Midsole: "Dual-density foam", Outsole: "5 mm lugs", "Best for": "Wet trails" } },
  { id: "air-max", name: "Air Max", type: "Lifestyle", price: 10499, image: IMG(1),
    colors: [{ name: "Ice", hex: "#e4ecf2", image: IMG(1) }, { name: "Onyx", hex: "#111111", image: IMG(1) }],
    gallery: [IMG(1)],
    specs: { Weight: "360 g", Drop: "10 mm", Upper: "Mesh + synthetic", Midsole: "Visible air unit", Outsole: "Waffle rubber", "Best for": "All-day comfort" } },
  { id: "summit-pro", name: "Summit Pro", type: "Trail", price: 12999, image: IMG(3),
    colors: [{ name: "Ember", hex: "#8a4b36", image: IMG(3) }, { name: "Sand", hex: "#c9c3b6", image: IMG(3) }],
    gallery: [IMG(3)],
    specs: { Weight: "290 g", Drop: "4 mm", Upper: "Matryx-style weave", Midsole: "Carbon plate + foam", Outsole: "Sticky rubber", "Best for": "Mountain racing" } }
];

// ---- real sneakers from the curated file ------------------------------------------------
// Swatch for the main colour of each colorway (first colour named in it)
const BASE_COLORS = [
  [/white/i, "White", "#f2f2ef"], [/black/i, "Black", "#16171a"], [/gr[ae]y|slate|silver/i, "Grey", "#9a9a9f"],
  [/green/i, "Green", "#2f6b45"], [/red/i, "Red", "#b8272f"], [/beige|sand|egret/i, "Beige", "#d9cbb0"],
  [/navy|blue/i, "Navy", "#1f2a44"]
];
const baseColor = colorway => {
  const first = String(colorway || "").split("/")[0];
  const hit = BASE_COLORS.find(([re]) => re.test(first)) || BASE_COLORS.find(([re]) => re.test(colorway || ""));
  return hit ? { name: hit[1], hex: hit[2] } : { name: "Colourway", hex: "#9a9a9f" };
};
// The site groups pairs as Running / Lifestyle / Trail: the first part of the category decides
const typeOf = category => (/running/i.test(String(category).split("/")[0]) ? "Running" : "Lifestyle");

const source = JSON.parse(fs.readFileSync(SOURCE, "utf8"));
const used = new Set(ORIGINALS.map(s => s.id));
const real = source.shoes.map(s => {
  let id = slug(s.model);
  while (used.has(id)) id += "-2";
  used.add(id);
  const image = https(s.image_url);
  const c = baseColor(s.colorway);
  const specs = {};
  if (s.upper_material) specs.Upper = s.upper_material;
  if (s.category) specs.Category = s.category;
  return {
    id, name: s.model, brand: s.brand, type: typeOf(s.category),
    price: s.retail_price_usd != null ? Math.round((s.retail_price_usd * USD_TO_INR) / 10) * 10 : null,
    priceUSD: s.retail_price_usd ?? null,
    image, colors: [{ name: c.name, hex: c.hex, image }], gallery: [image],
    colorway: s.colorway || null, styleCode: s.style_code || null, description: s.description || null,
    productUrl: s.product_url || null, referenceUrl: s.reference_url || null,
    specs
  };
});

const shoes = [...real, ...ORIGINALS];
fs.writeFileSync(OUT, JSON.stringify(shoes, null, 1) + "\n");
console.log(`${shoes.length} shoes → data/shoes.json (${real.length} from the curated file, ${ORIGINALS.length} originals). Rate: ₹${USD_TO_INR}/$`);
