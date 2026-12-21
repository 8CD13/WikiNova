// Cloudflare Pages Function: /api/off
// Server-side proxy for Open Food Facts, so the browser never makes a cross-origin request.
//   /api/off?q=hovis granary   -> { products: [ {code, product_name, brands, nova_group, ingredients_text, additives_tags} ] }
//   /api/off?code=5000169123456 -> { status, product }  (same shape as the OFF product API)
const UA = { "User-Agent": "WikiNova/1.0 (https://wikinova.uk; contact@wikinova.uk)", "Accept": "application/json" };
const F = "code,product_name,brands,nova_group,ingredients_text,additives_tags";
const FS = F + ",unique_scans_n,countries_tags,image_front_small_url,image_small_url";
const J = (o, s = 200, ttl = 300) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=" + ttl } });
const get = async (u) => { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(8000), cf: { cacheTtl: 3600, cacheEverything: true } }); if (!r.ok) throw new Error("OFF " + r.status); return r.json(); };
const norm = (a) => (a || []).map(p => ({
  code: String(p.code || p._id || ""),
  product_name: p.product_name || p.product_name_en || "",
  brands: [].concat(p.brands || "").join(",").split(",").map((b) => b.trim().replace(/^[a-z]{2}:/i, "").replace(/^marks-spencers?$/i, "Marks & Spencer").replace(/^sainsbury-?s$/i, "Sainsbury's")).filter(Boolean).filter((b, i, x) => x.findIndex((y) => y.toLowerCase() === b.toLowerCase()) === i).join(", "),
  nova_group: p.nova_group,
  ingredients_text: p.ingredients_text || p.ingredients_text_en || "",
  additives_tags: p.additives_tags || [],
  scans: +p.unique_scans_n || 0,
  img: ((u) => (/^https:\/\/images\.openfoodfacts\.org\//.test(u || "") ? u : ""))(p.image_front_small_url || p.image_small_url),
  uk: (p.countries_tags || []).includes("en:united-kingdom")
})).filter(p => p.product_name && /^\d{6,14}$/.test(p.code));

// lower-case, strip accents and punctuation, "&" -> "and"
const flat = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
const stem = (w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);

// Edit distance (small strings only).
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// How well does one search word match a product's words? 1 exact, ~0.9 prefix, ~0.8 a close misspelling, 0 none.
function tokHit(t, words, joined) {
  let best = 0;
  for (const w of words) {
    if (w === t) return 1;
    if (t.length >= 3 && w.length >= 4 && (w.startsWith(t) || t.startsWith(w))) best = Math.max(best, 0.9);
    else if (t.length >= 4 && w.includes(t)) best = Math.max(best, 0.85);
    else {
      const tol = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;
      if (tol && Math.abs(w.length - t.length) <= tol && lev(t, w) <= tol) best = Math.max(best, 0.8);
    }
  }
  if (!best && t.length >= 5 && joined.includes(t)) best = 0.85; // "cocacola" vs "coca cola"
  return best;
}

// Best match first. Word order does not matter. Spelling slips are tolerated. Also rewards UK products, popular products
// (scan counts), shorter names and products with ingredients.
function rank(list, q) {
  const qt = flat(q).split(" ").filter(Boolean).map(stem), qf = flat(q), qs = [...qt].sort().join(" ");
  const out = list.map((p) => {
    const name = flat(p.product_name), brand = flat(p.brands), all = name + " " + brand;
    const aw = all.split(" ").map(stem), joined = all.replace(/ /g, "");
    const hit = qt.reduce((n, t) => n + tokHit(t, aw, joined), 0);
    const nw = name.split(" ").filter(Boolean);
    let sc = (hit / Math.max(1, qt.length)) * 100;
    if (hit >= qt.length - 0.01) sc += 40;
    if (name === qf) sc += 40; else if (nw.map(stem).sort().join(" ") === qs) sc += 35; else if (name.startsWith(qf)) sc += 25; else if (name.includes(qf)) sc += 15; else if (all.includes(qf)) sc += 10;
    if (qt.some((t) => brand.includes(t))) sc += 5;
    sc -= Math.max(0, nw.length - qt.length) * 1.5;
    if (p.uk) sc += 14;
    sc += Math.min(12, Math.log10(p.scans + 1) * 3.5);
    if (p.ingredients_text) sc += 4;
    if (p.nova_group > 0) sc += 2;
    if (p.img) sc += 2;
    return { p, sc, hit };
  });
  const best = Math.max(0, ...out.map((o) => o.hit));
  const list2 = out.filter((o) => o.hit > 0.5 && o.hit >= Math.min(best, Math.ceil(qt.length / 2))).sort((a, b) => b.sc - a.sc);
  const res = list2.map((o) => o.p);
  res.topFull = list2.length > 0 && list2[0].hit >= qt.length - 0.01;
  return res;
}

// Common UK brands and food words, used to fix a misspelt search word (e.g. "kitkt" -> "kitkat").
const VOCAB = "hovis warburtons kingsmill allinson genius roberts nestle cadbury mars snickers twix bounty galaxy maltesers kitkat aero smarties celebrations lindt ferrero nutella kinder haribo walkers pringles doritos quavers wotsits munchies hula hoops skips mcvities digestive hobnobs oreo jaffa tunnocks kelloggs cornflakes weetabix shreddies cheerios frosties quaker oats porridge heinz beans ketchup mayonnaise hellmanns branston colmans bisto oxo knorr batchelors ambrosia cravendale anchor lurpak flora clover yeo muller danone activia actimel yakult alpro oatly innocent tropicana ribena robinsons lucozade monster coca cola pepsi fanta sprite tango schweppes nescafe tetley twinings kenco birds eye mccain quorn richmond peperami pizza chicken sausage bacon chocolate biscuit biscuits crisps cereal bread yoghurt yogurt cheese cheddar butter margarine sandwich noodles pasta rice soup sauce baked sliced white brown granola muesli granary wholemeal sourdough toastie baguette croissant muffin crumpet milk zero original salted vinegar onion prawn cocktail tomato tuna tesco sainsburys asda morrisons waitrose aldi lidl nutri grain special flakes sultana bran raisin hummus houmous crackers flapjack brownie cookies cookie flour sugar honey jam marmalade peanut almond cashew walnut".split(" ");
function fixWord(w) {
  if (w.length < 4 || VOCAB.includes(w)) return w;
  let best = w, bd = 9;
  for (const v of VOCAB) {
    if (v[0] !== w[0] || Math.abs(v.length - w.length) > 2) continue;
    const d = lev(w, v), tol = w.length >= 8 ? 2 : 1;
    if (d <= tol && d < bd) { best = v; bd = d; }
  }
  return best;
}

// One round: ask the OFF search endpoints at once (new search, UK-only new search, the legacy search the OFF website uses).
async function round(q) {
  const enc = encodeURIComponent(q), err = [];
  const jobs = [
    get("https://search.openfoodfacts.org/search?page_size=30&fields=" + FS + "&q=" + enc).then((j) => norm(j.hits)),
    get("https://search.openfoodfacts.org/search?page_size=30&fields=" + FS + "&q=" + encodeURIComponent(q + ' countries:"en:united-kingdom"')).then((j) => norm(j.hits)),
    get("https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&search_terms=" + enc + "&fields=" + FS).then((j) => norm(j.products))
  ];
  const res = await Promise.allSettled(jobs), seen = new Map();
  res.forEach((r) => { if (r.status === "fulfilled") r.value.forEach((p) => { const o = seen.get(p.code); if (!o) seen.set(p.code, p); else o.uk = o.uk || p.uk; }); else err.push(String(r.reason && r.reason.message || r.reason)); });
  return { items: [...seen.values()], failed: err.length === jobs.length, err };
}

// Supermarket scanner: /api/off?q=bread&shop=mands -> top 5 products for that supermarket, with picture and ingredients.
// Uses Open Food Facts (own-brand names and "stocked at" tags), limited to UK products.
const SHOPS = {
  mands: { brands: ["Marks & Spencer", "M&S", "Marks and Spencer", "Marks Spencer"], stores: ["Marks & Spencer", "M&S", "Marks and Spencer"], own: /marks and spencer|marks spencer|\bm and s\b/ },
  tesco: { brands: ["Tesco"], stores: ["Tesco"], own: /tesco/ },
  sainsburys: { brands: ["Sainsbury's"], stores: ["Sainsbury's"], own: /sainsbury/ },
  asda: { brands: ["Asda"], stores: ["Asda"], own: /asda/ },
  aldi: { brands: ["Aldi"], stores: ["Aldi"], own: /aldi/ },
  lidl: { brands: ["Lidl"], stores: ["Lidl"], own: /lidl/ },
  morrisons: { brands: ["Morrisons"], stores: ["Morrisons"], own: /morrison/ },
  coop: { brands: ["Co-op"], stores: ["Co-op"], own: /co op/ },
  waitrose: { brands: ["Waitrose"], stores: ["Waitrose"], own: /waitrose/ }
};
async function shopSearch(q, shop) {
  const run = async (t) => {
    const filters = shop.brands.map((b) => 'brands:"xx:' + b + '"').concat(shop.stores.map((x) => 'stores:"' + x + '"'));
    const res = await Promise.allSettled(filters.map((f) => get("https://search.openfoodfacts.org/search?page_size=25&fields=" + FS + "&q=" + encodeURIComponent(t + " " + f + ' countries:"en:united-kingdom"')).then((j) => norm(j.hits))));
    if (res.every((r) => r.status === "rejected")) throw new Error(String(res[0].reason && res[0].reason.message || res[0].reason));
    const seen = new Map();
    res.forEach((r) => { if (r.status === "fulfilled") r.value.forEach((p) => { if (p.ingredients_text.trim() && !seen.has(p.code)) seen.set(p.code, p); }); });
    return rank([...seen.values()], q);
  };
  let list = await run(flat(q));
  const fixed = flat(q).split(" ").map(fixWord).join(" ");
  if (!list.length && fixed !== flat(q)) list = await run(fixed);
  // fewer than five: add looser matches on the main (last) word, after the closer ones
  const words = fixed.split(" ");
  if (list.length < 5 && words.length > 1) {
    const have = new Set(list.map((p) => p.code));
    list = list.concat((await run(words[words.length - 1]).catch(() => [])).filter((p) => !have.has(p.code)));
  }
  // the shop's own products first, then other brands it stocks; products with a picture before those without
  const own = (p) => (shop.own.test(flat(p.brands)) ? 0 : 1);
  const full = new Map(list.map((p, i) => [p.code, rank([p], q).topFull ? 0 : 1]));
  return list.sort((a, b) => full.get(a.code) - full.get(b.code) || !a.img - !b.img || own(a) - own(b)).slice(0, 5).map(({ scans, ...p }) => p);
}

export async function onRequestGet({ request }) {
  const u = new URL(request.url);
  const code = (u.searchParams.get("code") || "").replace(/\D/g, "");
  const q = (u.searchParams.get("q") || "").trim().slice(0, 100);
  try {
    if (code) {
      if (code.length < 8 || code.length > 14) return J({ status: 0 }, 400);
      return J(await get("https://world.openfoodfacts.org/api/v2/product/" + code + ".json?fields=" + F + ",image_front_small_url,image_small_url"), 200, 3600);
    }
    if (q.length < 2) return J({ products: [] });
    const shop = SHOPS[u.searchParams.get("shop") || ""];
    if (shop) return J({ products: await shopSearch(q, shop) }, 200, 3600);
    const words = flat(q).split(" ").filter(Boolean), pool = new Map(), errs = [];
    let anyOk = false;
    const run = async (t) => {
      const r = await round(t);
      if (r.failed) errs.push(...r.err); else anyOk = true;
      r.items.forEach((p) => { const o = pool.get(p.code); if (!o) pool.set(p.code, p); else o.uk = o.uk || p.uk; });
    };
    // 1. the words as typed (order does not matter to the search)
    await run(words.join(" "));
    let ranked = rank([...pool.values()], q);
    // 2. few or loose results: try spelling-corrected words, and fewer words
    if (ranked.length < 5 || !ranked.topFull) {
      const fixed = words.map(fixWord).join(" "), extra = [];
      if (fixed !== words.join(" ")) extra.push(fixed);
      if (words.length > 2) extra.push(words.slice(0, -1).join(" "));
      if (words.length > 3) extra.push(words.slice(0, -2).join(" "));
      await Promise.all(extra.map(run));
      ranked = rank([...pool.values()], q);
    }
    // 3. still no full match: search each word on its own and rank the combined pool (finds misspelt words)
    if (!ranked.topFull && words.length > 1) {
      const toks = [...new Set(words.map(fixWord).concat(words))].filter((w) => w.length >= 3).sort((a, b) => b.length - a.length).slice(0, 3);
      await Promise.all(toks.map(run));
      ranked = rank([...pool.values()], q);
    }
    if (!anyOk) return J({ products: [], error: errs.join("; ") }, 502, 30);
    const top = ranked.filter((p) => String(p.ingredients_text || "").trim()).slice(0, 20).map(({ scans, ...p }) => p);
    return J({ products: top, uk: top.length > 0 && top.slice(0, 5).every((p) => p.uk) }, 200, 3600);
  } catch (e) { return J({ products: [], error: String(e.message || e) }, 502, 30); }
}
