// Cloudflare Pages Function: /api/off
// Server-side proxy for Open Food Facts, so the browser never makes a cross-origin request.
//   /api/off?q=hovis granary   -> { products: [ {code, product_name, brands, nova_group, ingredients_text, additives_tags} ] }
//   /api/off?code=5000169123456 -> { status, product }  (same shape as the OFF product API)
const UA = { "User-Agent": "WikiNova/1.0 (https://wikinova.uk; contact@wikinova.uk)", "Accept": "application/json" };
const F = "code,product_name,brands,nova_group,ingredients_text,additives_tags";
const J = (o, s = 200, ttl = 300) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=" + ttl } });
const get = async (u) => { const r = await fetch(u, { headers: UA, cf: { cacheTtl: 3600, cacheEverything: true } }); if (!r.ok) throw new Error("OFF " + r.status); return r.json(); };
const norm = (a) => (a || []).map(p => ({
  code: String(p.code || p._id || ""),
  product_name: p.product_name || p.product_name_en || "",
  brands: [].concat(p.brands || "").join(", "),
  nova_group: p.nova_group,
  ingredients_text: p.ingredients_text || p.ingredients_text_en || "",
  additives_tags: p.additives_tags || []
})).filter(p => p.product_name && /^\d{6,14}$/.test(p.code));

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
    const enc = encodeURIComponent(q), err = [];
    const tries = [
      async () => norm((await get("https://search.openfoodfacts.org/search?page_size=20&q=" + encodeURIComponent(q + ' countries_tags:"en:united-kingdom"'))).hits),
      async () => norm((await get("https://search.openfoodfacts.org/search?page_size=20&q=" + enc)).hits),
      async () => norm((await get("https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&search_terms=" + enc + "&fields=" + F)).products)
    ];
    for (let i = 0; i < tries.length; i++) {
      try { const r = await tries[i](); if (r.length) return J({ products: r, uk: i === 0 }, 200, 3600); } catch (e) { err.push(String(e.message || e)); }
    }
    if (err.length === tries.length) return J({ products: [], error: err.join("; ") }, 502, 30);
    return J({ products: [] });
  } catch (e) { return J({ products: [], error: String(e.message || e) }, 502, 30); }
}
