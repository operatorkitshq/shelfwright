// Shelfwright : vérifie si une boutique est lisible par les assistants d'achat IA (ChatGPT, Perplexity, Copilot, Google IA).
const UA = "Mozilla/5.0 (compatible; ShelfwrightBot/1.0; +https://shelfwright.user-d79.workers.dev/bot/)";

export const BOTS = [
  ["OAI-SearchBot", "ChatGPT search and shopping", 4],
  ["ChatGPT-User", "ChatGPT reading a page for a user", 4],
  ["PerplexityBot", "Perplexity search and shopping", 4],
  ["bingbot", "Bing and Microsoft Copilot", 4],
  ["Googlebot", "Google Search, AI Overviews, AI Mode", 4],
  ["Claude-SearchBot", "Claude search", 0],
  ["Applebot", "Siri and Spotlight", 0],
  ["GPTBot", "OpenAI model training (optional)", 0],
];

async function get(url, ms = 8000) {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/json,text/plain,*/*" }, redirect: "follow", signal: AbortSignal.timeout(ms) });
    const t = r.ok ? (await r.text()).slice(0, 1_500_000) : "";
    return { ok: r.ok, status: r.status, text: t, url: r.url, type: r.headers.get("content-type") || "" };
  } catch (e) { return { ok: false, status: 0, text: "", url, type: "" }; }
}

// --- robots.txt ---
function parseRobots(txt) {
  const groups = []; let cur = null, lastUA = false;
  for (let line of txt.split(/\r?\n/)) {
    line = line.replace(/#.*/, "").trim(); if (!line) continue;
    const i = line.indexOf(":"); if (i < 0) continue;
    const k = line.slice(0, i).trim().toLowerCase(), v = line.slice(i + 1).trim();
    if (k === "user-agent") { if (!lastUA || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(v.toLowerCase()); lastUA = true; }
    else { lastUA = false; if (cur && (k === "allow" || k === "disallow")) cur.rules.push([k, v]); }
  }
  return groups;
}
function allowed(groups, bot, path) {
  const b = bot.toLowerCase();
  let g = groups.filter(x => x.agents.some(a => a !== "*" && b.includes(a)));
  if (!g.length) g = groups.filter(x => x.agents.includes("*"));
  const rules = g.flatMap(x => x.rules).filter(([, v]) => v !== "");
  let best = null;
  for (const [k, v] of rules) {
    const end = v.endsWith("$"), body = end ? v.slice(0, -1) : v;
    const re = new RegExp("^" + body.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + (end ? "$" : ""));
    if (re.test(path) && (!best || v.length > best[1].length || (v.length === best[1].length && k === "allow"))) best = [k, v];
  }
  return !best || best[0] === "allow";
}

// --- JSON-LD ---
function jsonld(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try { const j = JSON.parse(m[1].trim()); (function walk(x) { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === "object") { out.push(x); if (x["@graph"]) walk(x["@graph"]); } })(j); } catch (e) {}
  }
  return out;
}
// Microdata (anciens thèmes) : objet approximatif à partir des itemprop présents.
function microdata(html) {
  const i = html.search(/itemtype=["']https?:\/\/schema\.org\/Product["']/i); if (i < 0) return null;
  const h = html.slice(i), has = n => new RegExp(`itemprop=["']${n}["']`, "i").test(h);
  const o = { "@type": "Product", _micro: true };
  for (const n of ["name", "image", "brand", "sku", "gtin", "gtin8", "gtin12", "gtin13", "gtin14", "mpn", "aggregateRating", "review"]) if (has(n)) o[n] = true;
  if (has("description")) o.description = "x".repeat(50);
  const off = {}; for (const n of ["price", "lowPrice", "priceCurrency", "availability", "shippingDetails", "hasMerchantReturnPolicy"]) if (has(n)) off[n] = true;
  if (Object.keys(off).length) o.offers = off;
  return o;
}
const isType = (o, t) => [].concat(o["@type"] || []).some(x => String(x).toLowerCase() === t.toLowerCase());
const arr = x => (x == null ? [] : [].concat(x));

function productLinks(html, origin) {
  const s = new Set();
  for (const m of html.matchAll(/href=["']([^"'#?]+)["']/gi)) {
    let h = m[1]; if (!/\/(products?|produit|p|shop|item)\//i.test(h)) continue;
    try { const u = new URL(h, origin); if (u.origin === origin && u.pathname.split("/").filter(Boolean).length >= 2) s.add(u.href); } catch (e) {}
    if (s.size > 5) break;
  }
  return [...s];
}

export async function check(input) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(input) ? input : "https://" + input); } catch (e) { return { error: "That does not look like a web address." }; }
  if (!/^https?:$/.test(u.protocol) || /^(localhost|[\d.]+|\[.*\])$/i.test(u.hostname) || !u.hostname.includes(".")) return { error: "Please enter a public store address, like mystore.com." };
  const home = await get(u.origin + "/");
  if (!home.ok) return { error: `We could not open ${u.hostname} (status ${home.status || "timeout"}). A password page or bot wall can also stop AI assistants. Try again with the address of one product page.` };
  const origin = new URL(home.url).origin;
  const platform = /cdn\.shopify\.com|Shopify\.theme/i.test(home.text) ? "Shopify" : /woocommerce|wp-content/i.test(home.text) ? "WooCommerce" : /wixstatic|squarespace|bigcommerce/i.test(home.text) ? (home.text.match(/wixstatic|squarespace|bigcommerce/i)[0]) : "Other";

  const [robots, llms, sitemap] = await Promise.all([get(origin + "/robots.txt"), get(origin + "/llms.txt"), get(origin + "/sitemap.xml")]);
  const groups = robots.ok ? parseRobots(robots.text) : [];

  // page produit
  let prodUrl = u.pathname.length > 1 ? u.href : null;
  if (!prodUrl && platform === "Shopify") {
    const pj = await get(origin + "/products.json?limit=3");
    try { const h = JSON.parse(pj.text).products?.[0]?.handle; if (h) prodUrl = origin + "/products/" + h; } catch (e) {}
  }
  if (!prodUrl) prodUrl = productLinks(home.text, origin)[0] || null;
  const prod = prodUrl ? await get(prodUrl) : { ok: false, text: "" };
  const prodPath = prodUrl ? new URL(prodUrl).pathname : "/products/";

  const items = [];
  const add = (group, label, pts, ok, fix, detail = "") => items.push({ group, label, pts, ok: !!ok, got: ok ? pts : 0, fix, detail });

  // 1. accès des robots IA
  for (const [bot, what, pts] of BOTS) {
    const ok = allowed(groups, bot, prodPath) && allowed(groups, bot, "/");
    if (pts) add("Can AI assistants get in?", `${bot} (${what})`, pts, ok, `Your robots.txt blocks ${bot}. Remove the Disallow rule for it, or products will not show up in ${what}.`);
    else items.push({ group: "Can AI assistants get in?", label: `${bot} (${what})`, pts: 0, got: 0, ok, info: true, fix: ok ? "" : `${bot} is blocked. Fine if that is a choice; it does not affect shopping answers much.` });
  }
  add("Can AI assistants get in?", "Sitemap", 5, sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.text) || /sitemap:/i.test(robots.text), "Publish /sitemap.xml and list it in robots.txt so crawlers find every product.");
  add("Can AI assistants get in?", "llms.txt", 5, llms.ok && !/<html/i.test(llms.text.slice(0, 200)), "Add /llms.txt: a short plain-text guide to your store (what you sell, best sellers, shipping, returns) written for AI assistants.");

  // 2. identité de la boutique
  const hl = jsonld(home.text);
  add("Does AI know who you are?", "Organization data (name, logo, contact)", 5, hl.some(o => ["Organization","Corporation","OnlineStore","OnlineBusiness","Store","LocalBusiness"].some(t => isType(o, t))) || /itemtype=["']https?:\/\/schema\.org\/(Organization|Corporation|Store|OnlineStore)["']/i.test(home.text), "Add Organization structured data on the home page: name, logo, URL, contact and social profiles.");

  // 3. fiches produit
  const G = "Can AI read your products?";
  if (!prodUrl || !prod.ok) {
    add(G, "Product page found", 70, false, "We could not find a product page. Paste the address of one product page to test it.");
  } else {
    const pl = jsonld(prod.text);
    const p = pl.find(o => isType(o, "Product")) || pl.find(o => isType(o, "ProductGroup")) || microdata(prod.text);
    const offers = p ? arr(p.offers).concat(arr(p.hasVariant).flatMap(v => arr(v.offers))).flatMap(o => (isType(o, "AggregateOffer") ? [o, ...arr(o.offers)] : [o])) : [];
    const variants = p ? [p, ...arr(p.hasVariant)] : [];
    const any = f => offers.some(f);
    add(G, "Product structured data (schema.org Product)", 10, p, "Your product pages have no Product structured data. AI shopping assistants rely on it to read price, stock and brand.", prodUrl);
    if (p && p._micro) items.push({ group: G, label: "Format: old microdata", pts: 0, got: 0, ok: false, info: true, fix: "Your theme uses microdata. It works, but JSON-LD is what Google and AI assistants read most reliably. Switch to a JSON-LD block." });
    add(G, "Name, image and description", 5, p && p.name && p.image && (p.description || "").length > 40, "Fill name, image and a real description (40+ characters) in the Product data.");
    add(G, "Price and currency", 10, any(o => (o.price != null || o.lowPrice != null) && o.priceCurrency), "Add offers.price and offers.priceCurrency. Without a price, assistants skip the product in shopping answers.");
    add(G, "Stock availability", 8, any(o => o.availability), "Add offers.availability (InStock, OutOfStock). Assistants avoid recommending products they cannot confirm are in stock.");
    add(G, "Brand", 5, p && p.brand, "Add brand. Shoppers often ask for a brand by name.");
    add(G, "GTIN / barcode or MPN", 8, variants.some(v => v.gtin || v.gtin8 || v.gtin12 || v.gtin13 || v.gtin14 || v.mpn || v.isbn) || any(o => o.gtin || o.gtin13 || o.gtin12), "Add gtin (barcode) or mpn. It lets assistants match your product to the same item elsewhere and compare prices.");
    add(G, "SKU", 2, variants.some(v => v.sku) || any(o => o.sku), "Add sku for each variant.");
    add(G, "Ratings and reviews", 7, p && (p.aggregateRating || p.review), "Add aggregateRating (and a few reviews) to the Product data. Assistants answer \"which is best\" with ratings.");
    add(G, "Shipping details", 5, any(o => o.shippingDetails) || /OfferShippingDetails/.test(prod.text), "Add shippingDetails (cost, countries, delivery time). \"Ships to France in 3 days\" wins the answer.");
    add(G, "Return policy", 5, any(o => o.hasMerchantReturnPolicy) || /MerchantReturnPolicy/.test(prod.text) || hl.some(o => o.hasMerchantReturnPolicy), "Add hasMerchantReturnPolicy (days, free or paid returns).");
  }
  const score = items.reduce((s, i) => s + (i.got || 0), 0);
  return { site: origin, platform, product: prodUrl, score, items, checked: new Date().toISOString() };
}
