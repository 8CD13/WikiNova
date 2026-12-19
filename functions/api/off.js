// Cloudflare Pages Function: /api/off
// Server-side proxy for Open Food Facts, so the browser never makes a cross-origin request.
//   /api/off?q=hovis granary   -> { products: [ {code, product_name, brands, nova_group, ingredients_text, additives_tags} ] }
//   /api/off?code=5000169123456 -> { status, product }  (same shape as the OFF product API)
const UA = { "User-Agent": "WikiNova/1.0 (https://wikinova.uk; contact@wikinova.uk)", "Accept": "application/json" };
const F = "code,product_name,brands,nova_group,ingredients_text,additives_tags";
const FS = F + ",unique_scans_n,countries_tags";
const J = (o, s = 200, ttl = 300) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=" + ttl } });
const get = async (u) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(8000), cf: { cacheTtl: 3600, cacheEverything: true } }); if (!r.ok) throw new Error("OFF " + r.status); return r.json(); };
const norm = (a) => (a || []).map(p => ({
  code: String(p.code || p._id || ""),
  product_name: p.product_name || p.product_name_en || "",
  brands: [].concat(p.brands || "").join(",").split(",").map((b) => b.trim().replace(/^[a-z]{2}:/i, "")).filter(Boolean).filter((b, i, x) => x.findIndex((y) => y.toLowerCase() === b.toLowerCase()) === i).join(", "),
  nova_group: p.nova_group,
  ingredients_text: p.ingredients_text || p.ingredients_text_en || "",
  additives_tags: p.additives_tags || [],
  scans: +p.unique_scans_n || 0,
  uk: (p.countries_tags || []).includes("en:united-kingdom")
})).filter(p => p.product_name && /^\d{6,14}$/.test(p.code));

// lower-case, strip accents and punctuation, "&" -> "and"
const flat = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);

// Best match first: how many search words the name/brand contains, exact and prefix matches, shorter names,
// UK products, popular products (scan counts) and products with ingredients rank higher.
function rank(list, q) {
  const qt = flat(q).split(" ").filter(Boolean).map(stem), qf = flat(q);
  const out = list.map((p) => {
    const name = flat(p.product_name), brand = flat(p.brands), all = name + " " + brand;
    const aw = all.split(" ").map(stem), hit = qt.filter((t) => aw.includes(t) || all.includes(t)).length;
    const nameWords = name.split(" ").length;
    let sc = (hit / Math.max(1, qt.length)) * 100;
    if (hit === qt.length) sc += 40;
    if (name === qf) sc += 40; else if (name.startsWith(qf)) sc += 25; else if (name.includes(qf)) sc += 15; else if (all.includes(qf)) sc += 10;
    if (qt.some((t) => brand.includes(t))) sc += 5;
    sc -= Math.max(0, nameWords - qt.length) * 1.5;
    if (p.uk) sc += 14;
    sc += Math.min(12, Math.log10(p.scans + 1) * 3.5);
    if (p.ingredients_text) sc += 4;
    if (p.nova_group > 0) sc += 2;
    return { p, sc, hit };
  });
  const best = Math.max(0, ...out.map((o) => o.hit));
  return out.filter((o) => o.hit > 0 && o.hit >= Math.min(best, Math.ceil(qt.length / 2))).sort((a, b) => b.sc - a.sc).map((o) => o.p);
}

// One round: ask three OFF search endpoints at once (new search, UK-only new search, the legacy search the OFF website itself uses).
async function round(q) {
  const enc = encodeURIComponent(q), err = [];
  const jobs = [
    get("https://search.openfoodfacts.org/search?page_size=30&fields=" + FS + "&q=" + enc).then((j) => norm(j.hits)),
    get("https://search.openfoodfacts.org/search?page_size=30&fields=" + FS + "&q=" + encodeURIComponent(q + ' countries_tags:"en:united-kingdom"')).then((j) => norm(j.hits)),
    get("https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&search_terms=" + enc + "&fields=" + FS).then((j) => norm(j.products))
  ];
  const res = await Promise.allSettled(jobs), seen = new Map();
  res.forEach((r) => { if (r.status === "fulfilled") r.value.forEach((p) => { const o = seen.get(p.code); if (!o) seen.set(p.code, p); else o.uk = o.uk || p.uk; }); else err.push(String(r.reason && r.reason.message || r.reason)); });
  return { items: [...seen.values()], failed: err.length === jobs.length, err };
}

export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const code = (u.searchParams.get("code") || "").replace(/\D/g, "");
  const q = (u.searchParams.get("q") || "").trim().slice(0, 100);
  try {
    if (code) {
      if (code.length < 8 || code.length > 14) return J({ status: 0 }, 400);
      return J(await get("https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=" + F), 200, 3600);
    }
    if (q.length < 2) return J({ products: [] });
    // Round 1 uses the words as typed. If that finds little, retry with fewer words (drop the last one, then the last two).
    const words = flat(q).split(" ").filter(Boolean), tries = [flat(q)];
    if (words.length > 2) tries.push(words.slice(0, -1).join(" "));
    if (words.length > 3) tries.push(words.slice(0, -2).join(" "));
    let best = [], errs = [], allFailed = true;
    for (const t of tries) {
      const r = await round(t);
      if (!r.failed) allFailed = false; else errs.push(...r.err);
      const ranked = rank(r.items, q);
      if (ranked.length > best.length) best = ranked;
      if (best.length >= 5) break;
    }
    // Still nothing and several words: maybe one word is misspelt. Retry leaving out one word at a time (last first).
    if (!best.length && !allFailed && words.length >= 2) {
      for (let i = words.length - 1, n = 0; i >= 0 && n < 3 && !best.length; i--, n++) {
        const r = await round(words.filter((_, k) => k !== i).join(" "));
        best = rank(r.items, q);
      }
    }
    if (allFailed) return J({ products: [], error: errs.join("; ") }, 502, 30);
    const top = best.slice(0, 20).map(({ scans, ...p }) => p);
    return J({ products: top, uk: top.length > 0 && top.slice(0, 5).every((p) => p.uk) }, 200, 3600);
  } catch (e) { return J({ products: [], error: String(e.message || e) }, 502, 30); }
}
