// Finds the ingredients list on the current page. Runs only when a WikiNova button is pressed.
// 1) highlighted text, 2) the page itself (open or closed tabs), 3) opening an "Ingredients" tab, 4) data embedded in the page.
var wikinovaFind = function (doc) {
  doc = doc || document;
  const HEAD = /^\s*(full\s+|product\s+)?ingredients?\b[\s:]*((and|&|\/|,)\s*[a-z &]{0,40})?:?\s*$/i, LEAD = /^\s*ingredients?\s*(list)?\s*[:\-–]/i;
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|NAV|FOOTER|HEADER)$/;
  const text = (el) => {
    if (!el || SKIP.test(el.tagName)) return "";
    const c = el.cloneNode(true);
    c.querySelectorAll("script,style,noscript,svg,button,select").forEach((x) => x.remove());
    c.querySelectorAll("br,p,li,div,tr,td,h1,h2,h3,h4,h5,h6").forEach((x) => x.append(" "));
    return (c.textContent || "").replace(/\s+/g, " ").trim();
  };
  const found = [];
  // With no "Ingredients" heading to go on, a block must be shaped like a list, not a description or product details
  const listLike = (t) => {
    const items = t.replace(/\([^()]*\)|\[[^\]]*\]/g, "").split(/[,;]/);
    const words = items.reduce((n, x) => n + x.trim().split(/\s+/).length, 0);
    return items.length >= 4 && words / items.length <= 4 && !/\b(the|our|your|you|we|is|are|was|this|these|with|enjoy|perfect|delicious)\b|£|\bper\b|pack size/i.test(t);
  };
  const add = (t, bonus) => {
    if (/ingredients?\s*:/i.test(t)) bonus += 100; // a labelled list beats surrounding text
    t = wikinovaTidy(t);
    t = t.replace(LEAD, "").replace(/^\s*ingredients?(\s*(and|&)\s*(allergens?|allergy)(\s+(information|advice))?)?\s*:?\s*/i, "").trim();
    if (t.length < 10 || t.length > 12000) return;
    const seps = (t.match(/[,;\u00b7\u2022]/g) || []).length;
    const marks = (t.match(/\bE\s?\d{3}|\d+(\.\d+)?%|flour|sugar|salt|water|\boil\b|milk|emulsifier|preservative|starch|flavouring|acid/gi) || []).length;
    if (!marks || (!seps && !/%/.test(t))) return;
    found.push({ t, s: bonus + Math.min(seps, 40) + Math.min(marks, 30) * 2 - t.length / 500 });
  };
  for (const el of doc.querySelectorAll("h1,h2,h3,h4,h5,h6,dt,th,strong,b,summary,button,span,p,div,a,legend,caption")) {
    const raw = el.textContent || "";
    if (raw.length <= 70 && HEAD.test(raw)) {
      // a heading: the list is usually just after it, or just after one of its wrappers
      let n = el;
      for (let up = 0; up < 5 && n && n !== doc.body; up++, n = n.parentElement) {
        let s = n.nextElementSibling;
        for (let k = 0; k < 3 && s; k++, s = s.nextElementSibling) add(text(s), 60 - up * 5 - k * 5);
        if (up > 0) add(text(n), 30 - up * 5);
      }
      const id = el.getAttribute("aria-controls");
      if (id) add(text(doc.getElementById(id)), 60);
    } else if (LEAD.test(raw) || /^\s*(INGREDIENTS|Ingredients)\s*(?=[A-Z0-9(])/.test(raw)) add(text(el).replace(/^\s*ingredients\s*/i, ""), 55);
  }
  // no heading found: look for a block of text that reads like an ingredients list
  if (!found.length) {
    for (const el of doc.querySelectorAll("p,div,li,td,dd,span,section")) {
      if (el.querySelector("p,div,li,table,ul,ol,h1,h2,h3,h4") || el.closest("nav,header,footer,script,style")) continue;
      const t = text(el);
      if (t.length < 30 || t.length > 6000 || (t.match(/,/g) || []).length < 3) continue;
      if ((t.match(/\bE\s?\d{3}|\(\d+(\.\d+)?%\)|flour|sugar|salt|water|\boil\b|milk|emulsifier|preservative|starch|flavouring|acid/gi) || []).length >= 3 && listLike(t)) add(t, 0);
    }
  }
  found.sort((a, b) => b.s - a.s);
  return found.length ? found[0].t : "";
};
// Keeps the ingredients only: cuts off nutrition and storage text, and drops allergy and dietary notes.
var wikinovaTidy = function (t) {
  const outside = (s, i) => { let d = 0; for (let k = 0; k < i; k++) { if (s[k] === "(" || s[k] === "[") d++; else if ((s[k] === ")" || s[k] === "]") && d) d--; } return !d; };
  // everything from here on belongs to another section
  const END = /nutrition(al)?\s*(information|values|facts|declaration|table)|\bnutrition\b(?=\s*(each|typical|per|energy))|typical values|\benergy\s*\(?\s*k(j|cal)|reference intake|\beach (serving|pack|slice|portion)\b[^.]{0,40}\bcontains\b|storage( instructions| advice| information)?\s*:|\bstore in\b|\bstorage\b(?=\s+(keep|store))|keep refrigerated|allergy advice|preparation (instructions|guidelines)|cooking instructions|additives?\s+free from|\bfree from (artificial|msg|cereals|added)|allergy advice\s+free from|\blifestyle\s+(gluten|dairy|milk|egg|nut|suitable|vegetarian|vegan|halal|kosher|organic|free)|dietary (information|advice|lifestyle)/gi;
  // an "Ingredients:" label marks where the list starts: descriptions and nutrition tables before it are dropped
  const label = /ingredients?\s*:\s*/i.exec(t);
  if (label) t = t.slice(label.index + label[0].length);
  // "Cadbury Fudge Ingredients Sugar, …": drop a product name and heading in front of the list
  else t = t.replace(/^.{0,80}?\bIngredients\b\s*(?=[A-Z0-9(])/, "");
  // headings that are never part of an ingredients list: cut there even if a bracket was left open
  const HARD = /nutrition(al)?\s*(information|values|facts|declaration)|typical values|reference intake|dietary information|allergy information|health\s*(and|&)?\s*safety|preparation and (safety|usage)|country of origin|manufacturer'?s? address/i.exec(t);
  if (HARD) t = t.slice(0, HARD.index);
  for (const m of t.matchAll(END)) if (m.index > 10 && outside(t, m.index)) { t = t.slice(0, m.index); break; }
  // notes that can sit between or after lists: remove just that sentence
  const NOTE = /(for allergens?\b|allergens?,? (advice|information)|allergy (advice|information)|see (the )?ingredients (highlighted |listed |shown )?in bold|not suitable for|(may|also) contains?\b|contains alcohol|contains\s*:|suitable for (vegetarians|vegans)|(made|produced|packed) in a\b|warning\s*:|although every care)[^.!]*([.!]+|$)/gi;
  t = t.replace(NOTE, (m, ...a) => { const i = a[a.length - 2]; return outside(a[a.length - 1], i) ? " " : m; });
  return t.replace(/\s+/g, " ").replace(/[\s:;,\-]+$/, "").trim();
};
var wikinovaFindDeep = async function () {
  const sel = String(window.getSelection() || "").trim();
  if (sel.length > 15) return wikinovaTidy(sel);
  let out = wikinovaFind();
  if (out) return out;
  // some shops only build the list once its tab or accordion is opened
  const tabs = [...document.querySelectorAll('button,summary,[role="tab"],[role="button"],a[href^="#"]')]
    .filter((x) => /ingredient/i.test(x.textContent || "") && x.textContent.length <= 70 && x.getAttribute("aria-expanded") !== "true");
  for (const t of tabs.slice(0, 3)) {
    t.click();
    for (let i = 0; i < 6 && !out; i++) { await new Promise((r) => setTimeout(r, 250)); out = wikinovaFind(); }
    if (out) return out;
  }
  // product data shipped inside the page (only if this page was loaded directly, so it isn't a previous product's)
  const nav = performance.getEntriesByType("navigation")[0];
  if (nav && nav.name.split("#")[0] === location.href.split("#")[0] && (out = wikinovaData(document))) return out;
  // last resort: shops that swap products without reloading may be showing stale data, so read this address again
  if (/^https?:$/.test(location.protocol)) {
    try {
      const res = await fetch(location.href, { credentials: "include" });
      if (res.ok) {
        const doc = new DOMParser().parseFromString(await res.text(), "text/html");
        return wikinovaFind(doc) || wikinovaData(doc);
      }
    } catch (e) {}
  }
  return "";
};
var wikinovaData = function (doc) {
  const res = [/"(?:ingredients?|ingredientsListing|ingredientsText|ingredientStatement)"\s*:\s*"((?:[^"\\]|\\.){20,})"/i,
    /"(?:title|name|label|key|header)"\s*:\s*"ingredients?"\s*,\s*"(?:content|value|text|body|description)"\s*:\s*"((?:[^"\\]|\\.){20,})"/i];
  for (const s of doc.querySelectorAll("script:not([src])")) {
    for (const re of res) {
      const m = re.exec(s.textContent);
      if (!m) continue;
      try {
        const v = JSON.parse('"' + m[1] + '"').replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        if (/[,;\u00b7\u2022%]/.test(v)) return wikinovaTidy(v);
      } catch (e) {}
    }
  }
  return "";
};
var wikinovaNotice = function (msg) {
  const d = document.createElement("div");
  d.textContent = msg;
  d.style.cssText = "position:fixed;z-index:2147483647;top:16px;right:16px;max-width:320px;padding:14px 16px;border-radius:14px;background:#1c1411;color:#f6ece3;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5);border:1px solid #ff8a4c";
  document.documentElement.append(d);
  setTimeout(() => d.remove(), 5000);
};
