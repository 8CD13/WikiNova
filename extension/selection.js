// Shows a small "Decode with WikiNova" button when the highlighted text looks like a list of ingredients.
(() => {
  let host = null;
  const hide = () => { if (host) { host.remove(); host = null; } };
  const looksLikeList = (t) => t.length >= 12 && t.length <= 12000 && ((t.match(/[,;\u00b7\u2022]/g) || []).length >= 2 || /ingredients?\s*[:\-]|\bE\s?\d{3}/i.test(t));
  function show() {
    const s = window.getSelection(), t = String(s || "").trim();
    hide();
    if (!s || !s.rangeCount || !looksLikeList(t)) return;
    const r = s.getRangeAt(0).getBoundingClientRect();
    if (!r.width && !r.height) return;
    host = document.createElement("div");
    host.style.cssText = "position:fixed;z-index:2147483647;left:" + Math.max(8, Math.min(r.left, innerWidth - 230)) + "px;top:" + (r.bottom + 46 > innerHeight ? Math.max(8, r.top - 46) : r.bottom + 8) + "px";
    const root = host.attachShadow({ mode: "closed" });
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "Decode with WikiNova";
    b.style.cssText = "all:initial;cursor:pointer;padding:9px 16px;border-radius:999px;background:linear-gradient(95deg,#c4301f,#ff8a4c);color:#fff;font:600 13px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4)";
    b.addEventListener("mousedown", (e) => e.preventDefault()); // keep the highlight
    b.addEventListener("click", () => { try { chrome.runtime.sendMessage({ wikinovaDecode: wikinovaTidy(t) || t }); } catch (e) {} hide(); });
    root.append(b);
    document.documentElement.append(host);
  }
  document.addEventListener("mouseup", (e) => { if (e.target !== host) setTimeout(show, 10); });
  document.addEventListener("keyup", (e) => { if (e.shiftKey || e.key === "Shift") show(); });
  document.addEventListener("scroll", hide, { passive: true, capture: true });
  document.addEventListener("selectionchange", () => { if (!String(window.getSelection() || "").trim()) hide(); });
})();
