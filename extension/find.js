// Finds the ingredients list on the current page. Runs only when a WikiNova button is pressed.
// 1) highlighted text, 2) the page itself (open or closed tabs), 3) opening an "Ingredients" tab, 4) data embedded in the page.
var wikinovaFind = function () {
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
  const add = (t, bonus) => {
    t = t.replace(LEAD, "").replace(/^\s*ingredients?(\s*(and|&)\s*(allergens?|allergy)(\s+(information|advice))?)?\s*:?\s*/i, "").trim();
    if (t.length < 10 || t.length > 12000) return;
    const seps = (t.match(/[,;\u00b7\u2022]/g) || []).length;
    const marks = (t.match(/\bE\s?\d{3}|\d+(\.\d+)?%|flour|sugar|salt|water|\boil\b|milk|emulsifier|preservative|starch|flavouring|acid/gi) || []).length;
    if (!marks || (!seps && !/%/.test(t))) return;
    found.push({ t, s: bonus + Math.min(seps, 40) + Math.min(marks, 30) * 2 - t.length / 500 });
  };
  for (const el of document.querySelectorAll("h1,h2,h3,h4,h5,h6,dt,th,strong,b,summary,button,span,p,div,a,legend,caption")) {
    const raw = el.textContent || "";
    if (raw.length <= 70 && HEAD.test(raw)) {
      // a heading: the list is usually just after it, or just after one of its wrappers
      let n = el;
      for (let up = 0; up < 5 && n && n !== document.body; up++, n = n.parentElement) {
        let s = n.nextElementSibling;
        for (let k = 0; k < 3 && s; k++, s = s.nextElementSibling) add(text(s), 60 - up * 5 - k * 5);
        if (up > 0) add(text(n), 30 - up * 5);
      }
      const id = el.getAttribute("aria-controls");
      if (id) add(text(document.getElementById(id)), 60);
    } else if (LEAD.test(raw)) add(text(el), 55);
  }
  found.sort((a, b) => b.s - a.s);
  return found.length ? found[0].t : "";
};
var wikinovaFindDeep = async function () {
  const sel = String(window.getSelection() || "").trim();
  if (sel.length > 15) return sel;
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
  // last resort: the product data shipped inside the page (only if this page was loaded directly, so it isn't a previous product's)
  const nav = performance.getEntriesByType("navigation")[0];
  if (nav && nav.name.split("#")[0] === location.href.split("#")[0]) {
    const res = [/"(?:ingredients?|ingredientsListing|ingredientsText|ingredientStatement)"\s*:\s*"((?:[^"\\]|\\.){20,})"/i,
      /"(?:title|name|label|key|header)"\s*:\s*"ingredients?"\s*,\s*"(?:content|value|text|body|description)"\s*:\s*"((?:[^"\\]|\\.){20,})"/i];
    for (const s of document.querySelectorAll("script:not([src])")) {
      for (const re of res) {
        const m = re.exec(s.textContent);
        if (!m) continue;
        try {
          const v = JSON.parse('"' + m[1] + '"').replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          if (/[,;\u00b7\u2022%]/.test(v)) return v;
        } catch (e) {}
      }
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
