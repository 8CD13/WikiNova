(function () {
"use strict";
const app = document.getElementById("app");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PAW = '<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="6" cy="14" rx="3.4" ry="4.4"/><ellipse cx="12" cy="7" rx="3.4" ry="4.6"/><ellipse cx="20" cy="7" rx="3.4" ry="4.6"/><ellipse cx="26" cy="14" rx="3.4" ry="4.4"/><path d="M16 14c5 0 10 6.5 10 11 0 3.5-3 4.5-5 3.5s-3-1.500-5-1.500-3 .5-5 1.500-5 0-5-3.500c0-4.500 5-11 10-11z"/></svg>';
const icon = word => PAW.replace('aria-hidden="true"', `class="pw" role="img" aria-label="${word}"`);
const withIcons = html => html.replace(/\bpaws?\b/g, icon);
const PARTS = [["nutrition", "Nutrition", 4], ["transparency", "Transparency", 2], ["concern", "Ingredients of concern", 2], ["brand", "Brand record", 2]];
let scanner = null;

function stopScan() {
  if (scanner) { scanner.stop(); scanner = null; }
}

function home() {
  app.innerHTML = `<header class="hero"><h1>What\u2019s really in the bowl?</h1><p class="lede">Scan a dog food barcode for a score out of 10 ${icon("paws")}, based on evidence rather than the front of the pack.</p></header>
  <section class="glass card">
    <div class="cam" id="cam" hidden><video id="video" muted playsinline></video><i></i></div>
    <div class="row"><button class="btn" id="scan">Scan a barcode</button><button class="btn ghost" id="stop" hidden>Stop camera</button></div>
    <p class="note" id="msg" role="status"></p>
    <form class="row" id="manual"><label class="sr" for="code">Barcode number</label><input id="code" inputmode="numeric" placeholder="Or type the barcode number" autocomplete="off"><button class="btn ghost">Look up</button></form>
  </section>
  <h2>Try an example</h2><p class="dim">These products and brands are invented, to show how scoring works.</p>
  <div class="grid">${Object.entries(DEMOS).map(([id, p]) => { const r = score(p); return `<a class="glass tile" href="#/p/${id}"><b>${esc(p.name)}</b><span class="pill ${r.grade}">${r.paws} / 10 ${icon("paws")}</span></a>`; }).join("")}</div>`;
  document.getElementById("scan").onclick = startScan;
  document.getElementById("stop").onclick = () => render();
  document.getElementById("manual").onsubmit = e => {
    e.preventDefault();
    const v = document.getElementById("code").value.replace(/\s/g, "");
    if (/^\d{8,14}$/.test(v)) location.hash = "#/p/" + v;
    else document.getElementById("msg").textContent = "A barcode is 8 to 14 digits.";
  };
}

function loadZxing() {
  return window.ZXingBrowser ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement("script");
    s.src = "https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js";
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error("load")); };
    document.head.appendChild(s);
  });
}

async function startScan() {
  const msg = document.getElementById("msg"), cam = document.getElementById("cam"), btn = document.getElementById("scan");
  btn.disabled = true; msg.textContent = "Starting camera\u2026";
  try {
    await loadZxing();
    cam.hidden = false;
    const video = document.getElementById("video");
    const controls = await new ZXingBrowser.BrowserMultiFormatReader().decodeFromConstraints(
      { video: { facingMode: "environment" } }, video,
      (result, err, c) => {
        if (!result) return;
        const code = result.getText();
        if (!/^\d{8,14}$/.test(code)) return;
        c.stop(); scanner = null; location.hash = "#/p/" + code;
      });
    if (!video.isConnected) { controls.stop(); return; }   // left the page while the camera was starting
    scanner = controls;
    msg.textContent = "Hold the barcode inside the frame.";
    btn.hidden = true; document.getElementById("stop").hidden = false;
  } catch (e) {
    cam.hidden = true; btn.disabled = false;
    msg.textContent = e && e.name === "NotAllowedError" ? "Camera access was blocked. Allow it in your browser, or type the number below." : "Couldn\u2019t start the camera. Type the number below instead.";
  }
}

const score = p => Vetted.score(Object.assign({}, p, { brand: BRANDS[p.brandName] || null }));

async function fetchProduct(code) {
  const url = `https://world.openpetfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,brands,ingredients_text_en,ingredients_text,nutriments,categories_tags,image_front_small_url`;
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("HTTP " + res.status);
  const j = await res.json();
  if (!j.product) return null;
  const d = j.product, n = d.nutriments || {}, cats = (d.categories_tags || []).join(" ");
  return {
    name: d.product_name || "Unnamed product", brandName: (d.brands || "").split(",")[0].trim(),
    ingredients: d.ingredients_text_en || d.ingredients_text || "",
    protein: n["crude-protein_100g"], fat: n["crude-fat_100g"], moisture: n["moisture_100g"],
    complete: null, treat: /treat|snack|chew|biscuit/.test(cats),
    cat: /cat-food/.test(cats.replace(/dog-and-cat-food/g, "")) && !/(^|\s)en:(\w+-)*dog-food/.test(cats),
    image: /^https:\/\//.test(d.image_front_small_url || "") ? d.image_front_small_url : "", source: "Open Pet Food Facts"
  };
}

function result(p, code) {
  const r = score(p);
  const line = e => `<li class="${e.level}"><b>${esc(e.title)}</b><span>${esc(e.text)}</span><small>Evidence: ${esc(e.strength)}${e.page ? ` \u00b7 <a href="#/learn/${e.page}">Read more</a>` : ""}</small></li>`;
  const top = r.scored ? `<div class="paws ${r.grade}" role="img" aria-label="${r.paws} out of 10 paws">${Array.from({ length: 10 }, (_, i) => `<span class="${i < r.paws ? "on" : ""}">${PAW}</span>`).join("")}</div>
    <p class="big ${r.grade}">${r.paws} out of 10 ${icon("paws")}</p><p class="dim">Confidence: <b>${r.confidence}</b></p>${r.cap ? `<p class="cap">${withIcons(esc(r.cap))}</p>` : ""}`
    : `<p class="big">Not enough information</p>`;
  app.innerHTML = `<header class="hero"><p class="dim">${esc(p.brandName || "Unknown brand")}</p><h1>${esc(p.name)}</h1>${p.image ? `<img class="shot" src="${esc(p.image)}" alt="">` : ""}</header>
  <section class="glass card center">${top}</section>
  ${r.scored ? `<div class="bars">${PARTS.map(([k, label, max]) => `<div class="glass"><span>${label}</span><b>${+r.parts[k].toFixed(2)} / ${max}</b></div>`).join("")}</div>` : ""}
  ${r.evidence.length ? `<h2>What the evidence says</h2>${PARTS.map(([k, label]) => { const l = r.evidence.filter(e => e.part === k); return l.length ? `<h3>${label}</h3><ul class="ev">${l.map(line).join("")}</ul>` : ""; }).join("")}` : ""}
  ${r.unknown.length ? `<h3>What we don\u2019t know</h3><ul class="plain">${r.unknown.map(u => `<li>${esc(u)}</li>`).join("")}</ul>` : ""}
  <section class="pack"><h4>What the pack says</h4>${r.claims.length ? `<ul>${r.claims.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : "<p>No marketing claims recorded.</p>"}<p>Marketing does not change the score.</p></section>
  ${p.ingredients ? `<details class="glass card"><summary>Ingredient list</summary><p>${esc(p.ingredients)}</p></details>` : ""}
  <p class="note">${p.source ? `Product data from <a href="https://world.openpetfoodfacts.org/product/${encodeURIComponent(code)}" target="_blank" rel="noopener">${esc(p.source)}</a> (ODbL), added by volunteers and not checked by us. ` : "Invented example. "}Method ${Vetted.VERSION}.</p>
  <p><a class="btn ghost" href="#/">Scan another</a></p>`;
}

const wait = t => { app.innerHTML = `<header class="hero"><h1>${t}</h1></header>`; };

async function product(code) {
  if (DEMOS[code]) return result(DEMOS[code], code);
  if (!/^\d{8,14}$/.test(code)) return home();
  wait("Looking it up\u2026");
  const here = location.hash;
  let p, failed = false;
  try { p = await fetchProduct(code); } catch (e) { failed = true; }
  if (location.hash !== here) return;
  if (p && !p.cat) return result(p, code);
  app.innerHTML = `<header class="hero"><h1>${failed ? "Couldn\u2019t reach the database" : p ? "That looks like cat food" : "We don\u2019t have this one yet"}</h1>
    <p class="lede">${failed ? "Check your connection and try again." : p ? "Vetted only scores dog food for now." : `Barcode ${esc(code)} isn\u2019t in the database. Reading the label from a photo is coming next.`}</p>
    <p><a class="btn" href="#/">Scan another</a></p></header>`;
}

function learn(slug) {
  const p = Object.prototype.hasOwnProperty.call(PAGES, slug) && PAGES[slug];
  if (!p) {
    app.innerHTML = `<header class="hero"><h1>Ingredients and myths</h1><p class="lede">The words on dog food packs, in plain English.</p></header>
      <div class="grid">${Object.entries(PAGES).map(([k, v]) => `<a class="glass tile" href="#/learn/${k}"><b>${v.title}</b><span class="dim">${v.blurb}</span></a>`).join("")}</div>`;
    return;
  }
  app.innerHTML = `<header class="hero"><h1>${p.title}</h1><p class="lede">${p.blurb}</p></header>
    <article><section class="pack"><h4>What the pack or the myth says</h4><p>${p.says}</p></section>
    <h2>What we know</h2>${p.body.map(t => `<p>${t}</p>`).join("")}
    <h3>Source</h3><ul class="plain">${p.sources.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join("")}</ul>
    <p><a href="#/learn">All pages</a></p></article>`;
}

function method() {
  app.innerHTML = `<header class="hero"><h1>How ${icon("paws")} work</h1><p class="lede">Method ${Vetted.VERSION}. This is a prototype: the weights are our own judgement and no vet has reviewed them.</p></header><article>
  <p><span class="pill green">6 to 10 ${icon("paws")}</span> <span class="pill orange">4 to 5</span> <span class="pill red">0 to 3</span></p>
  <h2>Four parts</h2><ul class="plain"><li><b>Nutrition, 4 ${icon("paws")}.</b> Protein and fat with the water taken out, and whether the food is complete. It does not yet check vitamins or minerals.</li>
  <li><b>Transparency, 2 ${icon("paws")}.</b> Whether ingredients are named and amounts given.</li><li><b>Ingredients of concern, 2 ${icon("paws")}.</b> Things with evidence against them.</li>
  <li><b>Brand record, 2 ${icon("paws")}.</b> Sourced events. Their weight halves every four years, and halves again if they predate a change of owner or approach. An unresearched brand gets 1.</li></ul>
  <h2>Limits</h2><ul class="plain"><li>One very poor part caps the total at 3 ${icon("paws")}.</li><li>Two very poor parts cap it at 2.</li><li>Very vague or suspect labelling caps it at 7, so it can still be green if everything else is perfect.</li><li>Anything toxic to dogs caps it at 1.</li></ul>
  <h2>Confidence</h2><ul class="plain"><li><b>Low:</b> little more than an ingredient list.</li><li><b>Medium:</b> ingredients and nutrient figures.</li><li><b>Strong:</b> those, plus a researched brand.</li><li><b>Excellent:</b> all of that, checked against the pack by us.</li></ul>
  <p class="dim">Vetted is not affiliated with any vet or veterinary body, and no vet is involved. The name is only a play on words. Vetted is not veterinary advice. Ask your vet about your dog\u2019s diet.</p></article>`;
}

function render() {
  stopScan();
  const [, page, arg] = location.hash.split("/");
  if (page === "p") product(arg || "");
  else if (page === "learn") learn(arg);
  else if (page === "method") method();
  else home();
  document.querySelectorAll("nav a[data-p]").forEach(a => a.classList.toggle("on", a.dataset.p === (page || "")));
  scrollTo(0, 0);
}
addEventListener("hashchange", render);
addEventListener("pagehide", stopScan);
render();
})();
