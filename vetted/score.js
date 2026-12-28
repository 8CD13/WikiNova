/* Vetted scoring: pure functions, shared by the page and test.js. Method version is shown to users. */
(function (g) {
"use strict";
const VERSION = "0.2";
const NOW = new Date().getFullYear();

/* Foods toxic to dogs. Any match caps the whole score in the red. */
const TOXIC = [
  [/\bxylitol\b|\bbirch sugar\b/i, "Xylitol", "Can cause a dangerous drop in blood sugar and liver damage."],
  [/\b(grapes?(?![\s-]?seed)|raisins?|sultanas?|currants?)\b/i, "Grapes or dried vine fruit", "Linked to kidney injury, with no known safe amount."],
  [/\b(chocolate|cocoa)\b/i, "Chocolate or cocoa", "Contains theobromine, which dogs clear very slowly."],
  [/\bonions?\b/i, "Onion", "Can damage red blood cells."],
  [/\bmacadamias?\b/i, "Macadamia", "Can cause weakness, vomiting and tremors."]
];

/* Vague label wording: [pattern, cost out of 2, title, explanation, page] */
const VAGUE = [
  [/meat and animal derivatives/i, 1, "Unnamed animals and parts", "\u201cMeat and animal derivatives\u201d does not tell you which animals or parts were used.", "derivatives"],
  [/derivatives of vegetable origin/i, .5, "Unnamed plant material", "\u201cDerivatives of vegetable origin\u201d could be many different by-products.", "derivatives"],
  [/(^|,)\s*cereals\b/i, .5, "Unnamed cereals", "The grains are not named and can change between batches.", "cereals"],
  [/\boils and fats\b/i, .5, "Unnamed fats", "The source of the oils and fats is not given.", "derivatives"],
  [/\bvarious sugars\b/i, .25, "Unnamed sugars", "The sugars are not named.", "sugars"],
  [/\b(ec (permitted )?additives|with antioxidants|antioxidants and preservatives)\b/i, .5, "Unnamed additives", "Additives are mentioned but not listed.", "additives"]
];

/* Other concerns: [pattern, cost out of 2, level, strength, title, explanation, page] */
const CONCERN = [
  [/\b(sugars?|syrup|dextrose|molasses|sucrose|caramel)\b/i, .75, "orange", "Strong", "Added sugar", "Dogs do not need added sugar, and it adds calories.", "sugars"],
  [/\b(colou?rants?|colou?rings?|tartrazine|sunset yellow|allura|e1[0-9]{2})\b/i, .5, "orange", "Limited", "Added colour", "Colour is for the buyer\u2019s benefit, not the dog\u2019s.", "additives"],
  [/\b(bha|bht|e32[01])\b/i, .5, "orange", "Limited", "BHA or BHT", "Permitted antioxidants with debated long-term safety, mostly from high-dose animal studies.", "additives"],
  [/propylene glycol/i, .5, "orange", "Limited", "Propylene glycol", "A permitted humectant in dog food; it is not permitted in cat food.", "additives"],
  [/sodium nitrite|\be250\b/i, .5, "orange", "Limited", "Sodium nitrite", "A preservative that is only safe within tight limits.", "additives"]
];

const PACK_WORDS = [
  [/\bnatural(ly)?\b/i, "Natural"], [/grain[\s-]?free/i, "Grain free"], [/\bpremium\b/i, "Premium"], [/\bholistic\b/i, "Holistic"],
  [/\bgrain[\s-]?fed\b|\bfarm\b/i, "Farm imagery"], [/\bvet(erinary)?[\s-](recommended|approved)\b/i, "Vet recommended"],
  [/\bhuman[\s-]grade\b/i, "Human grade"], [/\bwholesome\b|\bhealthy\b/i, "Healthy"], [/\bwith (chicken|beef|lamb|turkey|duck|salmon)\b/i, "\u201cWith \u2026\u201d flavour wording"]
];

const num = v => (v === 0 || v) && isFinite(+v) ? +v : null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const grade = n => n >= 6 ? "green" : n >= 4 ? "orange" : "red";

/* Drop "no onion", "xylitol-free" and the like before matching. */
const scrub = s => s.replace(/\b(no|without|free from)\s+(added\s+)?[a-z]+/gi, " ").replace(/\b[a-z]+[\s-]free\b/gi, " ");

/* A usable list has several entries; one sentence of chatter does not count. */
const usable = s => !!s && s.split(/[,;]/).filter(x => x.trim()).length >= 3;

function brandScore(brand, now) {
  now = now || NOW;
  if (!brand) return { score: 1, known: false, lines: [] };
  let score = 1;
  const lines = (brand.events || []).map(e => {
    let w = e.weight * Math.pow(.5, Math.max(0, now - e.year) / 4);       // halves every 4 years
    const oldRegime = brand.changes && brand.changes.some(c => e.year < c.year);
    if (oldRegime) w *= .5;                                              // previous owner or approach
    score += e.good ? w : -w;
    return { level: e.good ? "green" : w >= .4 ? "red" : "orange", title: `${e.title} (${e.year})`,
      text: e.text + (oldRegime ? " Counts for half: it predates a change of owner or approach." : ""), strength: e.strength || "Limited" };
  });
  return { score: clamp(score, 0, 2), known: true, lines };
}

/* product: {name, ingredients, protein, fat, moisture, complete: true|false|null, treat, brand, verified, claims[]} */
function score(p, now) {
  const ev = [], unknown = [], parts = {};
  const ing = (p.ingredients || "").trim();
  const claims = (p.claims || []).slice();
  PACK_WORDS.forEach(([re, label]) => { if (re.test(p.name || "") && !claims.includes(label)) claims.push(label); });

  if (!usable(ing)) return { version: VERSION, scored: false, claims, evidence: [], unknown: ["No usable ingredient list, so we can\u2019t check this food."], confidence: "Low" };
  const clean = scrub(ing);
  const add = (part, level, title, text, strength, page) => ev.push({ part, level, title, text, strength, page });

  /* Ingredients of concern (0-2) */
  let c = 2;
  const toxic = TOXIC.filter(t => t[0].test(clean));
  toxic.forEach(t => { add("concern", "red", `${t[1]}: toxic to dogs`, t[2], "Strong", "toxic"); c = 0; });
  CONCERN.forEach(([re, cost, level, strength, title, text, page]) => { if (re.test(clean)) { c -= cost; add("concern", level, title, text, strength, page); } });
  /* Garlic: harm needs a large dose (roughly 15 to 30 g per kg of body weight in studies), so a trace is not toxic; high in the list is a concern. */
  if (/\bgarlic\b/i.test(clean)) {
    const top = clean.replace(/\([^)]*\)/g, "").split(/[,;]/).slice(0, 5).join(",");
    const high = /\bgarlic\b/i.test(top);
    c -= high ? 1 : .25;
    add("concern", high ? "red" : "orange", high ? "Garlic high in the list" : "Garlic", high ? "A large share of garlic could harm a dog\u2019s red blood cells." : "A small amount is generally not thought to harm dogs. Harm needs a large dose, and packs rarely state the amount.", "Limited", "garlic");
  }
  const first = ing.split(/[,;(]/).slice(0, 1).join("") + "," + ing.replace(/\([^)]*\)/g, "").split(/[,;]/).slice(0, 4).join(",");
  if (/grain[\s-]?free/i.test((p.name || "") + " " + claims.join(" ")) && /\b(peas?|lentils?|chickpeas?|pulses?|legumes?)\b/i.test(first)) {
    c -= .5; add("concern", "orange", "Grain-free with pulses high in the list", "The US FDA has investigated reports of heart disease with diets like this. No cause has been proven.", "Limited", "grain-free");
  }
  parts.concern = clamp(c, 0, 2);
  if (parts.concern === 2) add("concern", "green", "No ingredients of concern found", "Nothing in the list matched what we currently check for.", "Limited");

  /* Transparency (0-2) */
  let t = 2;
  VAGUE.forEach(([re, cost, title, text, page]) => { if (re.test(ing)) { t -= cost; add("transparency", cost >= 1 ? "red" : "orange", title, text, "Strong", page); } });
  if (!/\d\s*%/.test(ing)) { t -= .25; add("transparency", "orange", "No amounts given", "The list shows no percentages, so you can only see the order.", "Strong", "percentages"); }
  parts.transparency = clamp(t, 0, 2);
  if (parts.transparency === 2) add("transparency", "green", "Ingredients are named", "No catch-all wording, and at least some amounts are given.", "Strong", "percentages");

  /* Nutrition (0-4), compared as dry matter so wet and dry foods are on equal terms */
  const pr = num(p.protein), fat = num(p.fat), water = num(p.moisture);
  const haveNut = pr !== null && fat !== null && water !== null && water < 95;
  if (p.treat) { parts.nutrition = 2; unknown.push("This is a treat or chew, so it isn\u2019t judged as a meal. Treats should be a small part of the diet."); }
  else if (!haveNut) { parts.nutrition = 2; unknown.push("Protein, fat or moisture is missing, so nutrition gets a neutral 2 out of 4."); }
  else {
    const dm = x => x / (100 - water) * 100, P = dm(pr), F = dm(fat);
    let n = P < 18 ? 0 : P < 21 ? 2 : P < 25 ? 3 : 4;
    add("nutrition", P < 18 ? "red" : P < 25 ? "orange" : "green", `Protein ${P.toFixed(1)}% of dry matter`,
      P < 18 ? "Below the 18% minimum for adult dogs in European industry guidelines (FEDIAF)." : P < 21 ? "Above the 18% minimum, but below the 21% advised for less active dogs." : P < 25 ? "Meets the guideline minimums." : "Comfortably above the guideline minimums.", "Strong", "water");
    if (F < 5.5) { n = 0; add("nutrition", "red", `Fat ${F.toFixed(1)}% of dry matter`, "Below the 5.5% minimum for adult dogs (FEDIAF).", "Strong", "water"); }
    else add("nutrition", "green", `Fat ${F.toFixed(1)}% of dry matter`, "Meets the 5.5% minimum for adult dogs.", "Strong", "water");
    if (p.complete === false) { n = Math.min(n, 1); add("nutrition", "red", "Not a complete food", "Labelled complementary: it should not be the whole diet.", "Strong", "complete"); }
    else if (p.complete !== true) { n = Math.min(n, 3); unknown.push("We don\u2019t know whether the pack says \u201ccomplete\u201d, so nutrition is limited to 3 out of 4."); }
    parts.nutrition = n;
  }

  /* Brand record (0-2) */
  const b = brandScore(p.brand, now);
  parts.brand = b.score;
  b.lines.forEach(l => add("brand", l.level, l.title, l.text, l.strength));
  if (!b.known) unknown.push("We haven\u2019t researched this brand yet, so it gets a neutral 1 out of 2.");

  /* Caps: one really bad part limits the total, two limit it further, toxic ingredients most. */
  const bad = [];
  if (haveNut && !p.treat && parts.nutrition <= 1) bad.push("nutrition");
  if (parts.concern <= .5) bad.push("ingredients of concern");
  if (b.known && parts.brand <= .5) bad.push("brand record");

  const raw = Math.round(parts.nutrition + parts.transparency + parts.concern + parts.brand);
  let paws = raw, cap = null;
  const vague = parts.transparency <= .5;   // very vague or suspect labelling: capped at 7, not counted towards the 3 and 2 limits
  const limit = toxic.length ? 1 : bad.length >= 2 ? 2 : bad.length === 1 ? 3 : vague ? 7 : 10;
  if (raw > limit) {
    paws = limit;
    cap = toxic.length ? `Limited to ${limit} paw because it contains something toxic to dogs.` : `Limited to ${limit} paws because of very poor ${bad.join(" and ")}.`;
    if (!toxic.length && !bad.length) cap = "Limited to 7 paws because the labelling is very vague or suspect.";
  }

  let confidence = "Low";
  if (haveNut || p.treat) confidence = "Medium";
  if (confidence === "Medium" && b.known) confidence = "Strong";
  if (confidence === "Strong" && p.verified) confidence = "Excellent";

  return { version: VERSION, scored: true, paws, raw, cap, grade: grade(paws), parts, evidence: ev, claims, unknown, confidence };
}

const api = { VERSION, score, brandScore, grade, usable };
if (typeof module !== "undefined") module.exports = api; else g.Vetted = api;
})(this);
