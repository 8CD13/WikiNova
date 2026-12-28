// node vetted/test.js
const assert = require("assert");
const fs = require("fs");
const V = require("./score.js");
const { BRANDS, DEMOS } = new Function(fs.readFileSync(__dirname + "/data.js", "utf8") + ";return{BRANDS,DEMOS}")();
const run = p => V.score(Object.assign({ brand: BRANDS[p.brandName] || null }, p), 2026);
const good = DEMOS["demo-1"];

for (const [id, p] of Object.entries(DEMOS)) { const r = run(p); console.log(id, r.paws, r.grade, r.confidence, JSON.stringify(r.parts), r.cap || ""); }

assert.strictEqual(run(good).grade, "green");
assert.strictEqual(run(good).confidence, "Excellent");
assert.ok(run(DEMOS["demo-4"]).paws <= 1, "toxic cap");
// good brand and labelling cannot rescue dire nutrition plus extreme concerns
const dire = run({ ...good, protein: 5, fat: 1, ingredients: good.ingredients + ", sugar, colourants, BHA" });
assert.ok(dire.paws <= 2 && dire.grade === "red", "double cap");
assert.ok(run({ ...good, protein: 5 }).paws <= 3, "single cap");
for (const s of ["grape seed extract", "blackcurrant", "xylitol-free gum base", "no onion"])
  assert.ok(!run({ ...good, ingredients: good.ingredients + ", " + s }).evidence.some(e => /toxic/.test(e.title)), "false toxic: " + s);
for (const s of ["grapes", "sultanas", "cocoa powder", "dried onion", "xylitol"])
  assert.ok(run({ ...good, ingredients: good.ingredients + ", " + s }).evidence.some(e => /toxic/.test(e.title)), "missed toxic: " + s);
assert.strictEqual(run({ ...good, ingredients: "Has nothing in it that would cause a allergic reaction" }).scored, false);
assert.strictEqual(run({ name: "x", ingredients: good.ingredients }).confidence, "Low");
const old = BRANDS["Old Mill (example)"];
assert.ok(V.brandScore(old, 2026).score > V.brandScore({ events: old.events }, 2026).score, "ownership change softens history");
assert.ok(V.brandScore(old, 2030).score > V.brandScore(old, 2026).score, "history fades");
const vag = run({ ...good, ingredients: "Meat and animal derivatives, cereals, oils and fats, EC permitted additives" });
assert.ok(vag.paws <= 7 && /vague/.test(vag.cap || ""), "labelling cap 7");
assert.ok(!run({ ...good, ingredients: good.ingredients + ", garlic" }).evidence.some(e => /toxic/.test(e.title)), "garlic not toxic");
assert.ok(run({ ...good, ingredients: good.ingredients + ", garlic" }).paws > 1, "garlic trace does not cap at 1");
console.log("all tests passed");
