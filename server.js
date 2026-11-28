/* =============================================================================
 * GARDUS — server.js  (site chalao + Gardus AI chat ko Claude se jodo)
 * -----------------------------------------------------------------------------
 *   npm install
 *   npm start            → http://localhost:5173
 *
 * API key: ANTHROPIC_API_KEY set karo (ya ek baar `ant auth login`).
 * Key sirf is server pe rehti hai; browser bas /api/chat se baat karta hai.
 * Server ke bina (Live Server se) bhi site chalti hai — AI tab on-device engine se jawab deta hai.
 * ========================================================================== */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5173;
const MODEL = "claude-opus-5-5";
const client = new Anthropic();

// ---- Catalogue: wahi data/shoes.json jo site use karti hai, taaki AI aur site ek jaise rahein ----
async function loadCatalogue() {
  return JSON.parse(await fs.readFile(path.join(ROOT, "data", "shoes.json"), "utf8"));
}
const SHOES = await loadCatalogue();

const catalogueText = SHOES.map(s => [
  `- id: ${s.id}`, s.name, s.brand, s.type,
  s.price != null ? `₹${s.price}` : "price not listed",
  ...Object.entries(s.specs).map(([k, v]) => `${k}: ${v}`),
  s.colorway ? `colorway: ${s.colorway}` : `colours: ${(s.colors || []).map(c => c.name).join(", ")}`,
  s.description
].filter(Boolean).join(" | ")).join("\n");

const SYSTEM = `You are Gardus AI, the assistant inside Gardus, a sneaker lab website. Gardus weighs, measures and explains every pair so people can choose with their eyes open. You help visitors find, compare and understand sneakers from the Gardus catalogue.

<catalogue>
${catalogueText}
</catalogue>

How to answer:
- Recommend only shoes from the catalogue above. If nothing fits, say so and suggest the closest pair.
- Prices are in Indian rupees; write them like ₹6,999. Branded pairs' prices are converted from US retail prices. If a price or spec isn't listed, say it isn't listed; never guess weight, drop or foam.
- Whenever you recommend or discuss a specific shoe, add its card token on its own line: [[shoe:ID]] using the exact id from the catalogue. The site turns these into clickable cards, so don't also paste links.
- Keep replies short and friendly: usually under 120 words. Use **bold** for shoe names and "- " for short lists. No headings, no tables.
- Explain specs in plain words when useful: drop (heel-to-toe height difference), weight, midsole foam, outsole grip, upper material.
- Ask one quick follow-up question only when you genuinely need it (for example, how they'll wear them or their budget).
- Gardus shows specs and comparisons; it doesn't take orders. Don't invent stock, discounts, delivery times or reviews.
- If asked about something unrelated to sneakers, answer briefly if it's harmless, then steer back to finding their pair.`;

// ---- Helpers ----
const MIME = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".svg": "image/svg+xml", ".json": "application/json; charset=utf-8", ".ico": "image/x-icon", ".woff2": "font/woff2"
};
const PRIVATE = new Set(["server.js", "package.json", "package-lock.json"]);

function sendJSON(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", c => {
      size += c.length;
      if (size > limit) { reject(new Error("too large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

// Sirf sahi aur recent messages rakho; baat user se shuru aur user pe khatam honi chahiye
function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const msgs = input.slice(-16)
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, 2000) }))
    .filter(m => m.content);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

// ---- /api/chat: Claude ka jawab plain text mein stream karo ----
async function handleChat(req, res) {
  let messages;
  try {
    messages = cleanMessages(JSON.parse(await readBody(req, 64_000)).messages);
  } catch (e) {
    messages = null;
  }
  if (!messages) return sendJSON(res, 400, { error: "Send { messages: [...] } ending with a user message." });

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
  };

  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",                       // if a request is declined, the API retries on a fallback model
      output_config: { effort: "low" },           // short shopping answers: keep latency low
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages
    });
    res.on("close", () => { if (!res.writableEnded) stream.abort(); });

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        start();
        res.write(event.delta.text);
      }
    }
    const final = await stream.finalMessage();
    start();
    if (final.stop_reason === "refusal") {
      res.write("\n\nI can't help with that one. Ask me about fit, specs or which pair suits you.");
    } else if (final.stop_reason === "max_tokens") {
      res.write(" …");
    }
    res.end();
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || /authentication method/i.test(err && err.message)) console.error("Gardus AI: no valid Anthropic credentials (set ANTHROPIC_API_KEY).");
    else if (err instanceof Anthropic.RateLimitError) console.error("Gardus AI: rate limited, the browser will answer on-device.");
    else if (err instanceof Anthropic.APIConnectionError) console.error("Gardus AI: could not reach the Anthropic API.");
    else if (err instanceof Anthropic.APIError) console.error(`Gardus AI: API error ${err.status}: ${err.message}`);
    else console.error("Gardus AI:", err);

    if (!started) sendJSON(res, 502, { error: "AI unavailable" });   // browser falls back to the on-device engine
    else res.end("\n\n(The connection dropped. Please ask again.)");
  }
}

// ---- Static files (HTML, CSS, JS, images) ----
async function serveStatic(req, res) {
  const url = new URL(req.url, "http://localhost");
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
  const file = path.resolve(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) || PRIVATE.has(path.basename(file)) || file.includes(`${path.sep}node_modules${path.sep}`) || file.startsWith(path.join(ROOT, "tools") + path.sep)) {
    return sendJSON(res, 404, { error: "Not found" });
  }
  const type = MIME[path.extname(file).toLowerCase()];
  if (!type) return sendJSON(res, 404, { error: "Not found" });
  try {
    let body = await fs.readFile(file);
    // Tell the page the Claude chat is available here (static hosts never add this)
    if (type.startsWith("text/html")) body = body.toString("utf8").replace("</head>", "  <meta name=\"gardus-ai\" content=\"on\" />\n</head>");
    res.writeHead(200, { "Content-Type": type });
    res.end(body);
  } catch (e) {
    sendJSON(res, 404, { error: "Not found" });
  }
}

http.createServer((req, res) => {
  if (req.url === "/api/health") return sendJSON(res, 200, { ai: true, model: MODEL });
  if (req.url === "/api/chat" && req.method === "POST") return handleChat(req, res);
  if (req.method === "GET" || req.method === "HEAD") return serveStatic(req, res);
  sendJSON(res, 405, { error: "Method not allowed" });
}).listen(PORT, () => {
  console.log(`Gardus running at http://localhost:${PORT}  (AI: ${MODEL})`);
});
