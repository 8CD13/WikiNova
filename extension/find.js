// Finds the ingredients list on the current page. Injected only when the toolbar button is pressed.
var wikinovaFind = function () {
  const sel = String(window.getSelection() || "").trim();
  if (sel.length > 15) return sel;
  const HEAD = /^\s*(full\s+)?ingredients?(\s+list)?(\s*(and|&|\/)\s*allergens?(\s+information)?)?\s*:?\s*$/i, LEAD = /^\s*ingredients?\s*(list)?\s*[:\-–]/i;
  const text = (el) => {
    if (!el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|NAV|FOOTER)$/.test(el.tagName)) return "";
    const c = el.cloneNode(true);
    c.querySelectorAll("script,style,noscript,svg,button,select").forEach((x) => x.remove());
    c.querySelectorAll("br,p,li,div,tr,td,h1,h2,h3,h4,h5,h6").forEach((x) => x.append(" "));
    return (c.textContent || "").replace(/\s+/g, " ").trim();
  };
  const found = [];
  const add = (t, bonus) => {
    t = t.replace(LEAD, "").replace(/^\s*ingredients?\s*(and allergens)?\s*/i, "").trim();
    const commas = (t.match(/[,;\u2022]/g) || []).length;
    if (commas < 1 || t.length < 15 || t.length > 5000) return;
    const marks = (t.match(/\bE\s?\d{3}|\d+(\.\d+)?%|flour|sugar|salt|water|oil|milk|emulsifier|preservative/gi) || []).length;
    if (!marks) return;
    found.push({ t, s: bonus + Math.min(commas, 40) + Math.min(marks, 30) * 2 - t.length / 500 });
  };
  for (const el of document.querySelectorAll("h1,h2,h3,h4,h5,h6,dt,th,strong,b,summary,button,span,p,div,a,legend,caption")) {
    const own = (el.textContent || "").slice(0, 80);
    if (el.textContent.length <= 80 && HEAD.test(own)) {
      // a heading: the list is usually just after it, or just after one of its wrappers
      let n = el;
      for (let up = 0; up < 4 && n && n !== document.body; up++, n = n.parentElement) {
        let s = n.nextElementSibling;
        for (let k = 0; k < 3 && s; k++, s = s.nextElementSibling) add(text(s), 60 - up * 5 - k * 5);
        if (up > 0) add(text(n), 30 - up * 5);
      }
      const id = el.getAttribute("aria-controls");
      if (id) add(text(document.getElementById(id)), 60);
    } else if (LEAD.test(el.textContent || "")) add(text(el), 55);
  }
  found.sort((a, b) => b.s - a.s);
  return found.length ? found[0].t : "";
};
var wikinovaNotice = function (msg) {
  const d = document.createElement("div");
  d.textContent = msg;
  d.style.cssText = "position:fixed;z-index:2147483647;top:16px;right:16px;max-width:320px;padding:14px 16px;border-radius:14px;background:#1c1411;color:#f6ece3;font:14px/1.5 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5);border:1px solid #ff8a4c";
  document.documentElement.append(d);
  setTimeout(() => d.remove(), 5000);
};
