// The round fire button with a search icon on supermarket pages: finds the ingredients list and decodes it.
(() => {
  if (window.top !== window) return;
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;right:22px;bottom:22px;z-index:2147483646";
  const root = host.attachShadow({ mode: "closed" });
  const icon = (d, n) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  // the ring is turned with transform: custom animated properties don't work inside an extension's shadow root
  root.innerHTML = `<style>
    div { display: flex; align-items: center; gap: 12px }
    button { all: unset; box-sizing: border-box; position: relative; display: grid; place-items: center; border-radius: 50%; cursor: pointer; color: #fff; isolation: isolate }
    button:focus-visible { outline: 2px solid #ffc766; outline-offset: 4px }
    .nav { width: 44px; height: 44px; background: #1d1310; border: 1px solid rgba(255,226,200,.22); box-shadow: 0 8px 22px rgba(0,0,0,.4) }
    .nav:hover { background: #38231a }
    .fire { width: 62px; height: 62px }
    .fire::before, .fire i { content: ""; position: absolute; inset: 0; border-radius: 50%; z-index: -2; background: conic-gradient(#c4301f, #ffc766 18%, #c4301f 38%, #ff8a4c 55%, #ffc766 75%, #c4301f); animation: spin 5s linear infinite }
    .fire i { inset: -5px; z-index: -3; filter: blur(12px); opacity: .6 }
    .fire::after { content: ""; position: absolute; inset: 3px; border-radius: 50%; z-index: -1; background: #1d1310 }
    .fire:hover::after { background: #38231a }
    @keyframes spin { to { transform: rotate(360deg) } }
    @media (prefers-reduced-motion: reduce) { .fire::before, .fire i { animation: none } }
  </style>
  <div>
    <button type="button" class="nav" data-a="close" title="Close this window" aria-label="Close this window">${icon('<path d="M6 6l12 12M18 6L6 18"/>', 20)}</button>
    <button type="button" class="nav" data-a="back" title="Back a page" aria-label="Back a page">${icon('<path d="M15 5l-7 7 7 7"/>', 20)}</button>
    <button type="button" class="nav" data-a="fwd" title="Forward a page" aria-label="Forward a page">${icon('<path d="M9 5l7 7-7 7"/>', 20)}</button>
    <button type="button" class="fire" title="Decode this product's ingredients with WikiNova" aria-label="Decode this product's ingredients with WikiNova"><i></i>${icon('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', 26)}</button>
  </div>`;
  root.querySelector('[data-a="close"]').addEventListener("click", () => {
    try { chrome.runtime.sendMessage({ wikinovaClose: true }, () => { if (chrome.runtime.lastError) window.close(); }); } catch (e) { window.close(); }
  });
  root.querySelector('[data-a="back"]').addEventListener("click", () => history.back());
  root.querySelector('[data-a="fwd"]').addEventListener("click", () => history.forward());
  root.querySelector(".fire").addEventListener("click", async () => {
    const text = await wikinovaFindDeep();
    if (!text) return wikinovaNotice("No ingredients list found here. Open a product page, or highlight the list and press again.");
    try { wikinovaSplit(text); }
    catch (e) { wikinovaNotice("The extension was updated. Refresh this page and try again."); }
  });
  document.documentElement.append(host);
  // close, back and forward are only needed in a pop-up window (no toolbar), like the one WikiNova opens
  const navs = root.querySelectorAll(".nav");
  const showNavs = (on) => navs.forEach((b) => { b.style.display = on ? "" : "none"; });
  // the page can tell by itself (a pop-up has no toolbar); the background script is a second check
  const bare = window.toolbar && window.toolbar.visible === false;
  showNavs(bare);
  try {
    chrome.runtime.sendMessage({ wikinovaIsPopup: true }, (popup) => { if (!chrome.runtime.lastError && popup) showNavs(true); });
  } catch (e) {}
  // while the decoder is open, keep these buttons on the shop's half
  new MutationObserver(() => { host.style.right = document.documentElement.getAttribute("data-wn-split") === "half" ? "calc(50% + 22px)" : "22px"; })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-wn-split"] });
})();
