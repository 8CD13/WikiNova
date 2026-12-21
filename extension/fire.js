// The round fire button with a search icon on supermarket pages: finds the ingredients list and decodes it.
(() => {
  if (window.top !== window) return;
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;right:22px;bottom:22px;z-index:2147483646";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `<style>
    @property --a { syntax: "<angle>"; inherits: false; initial-value: 0deg }
    button { all: unset; position: relative; display: grid; place-items: center; width: 62px; height: 62px; border-radius: 50%; cursor: pointer; color: #fff; isolation: isolate }
    button::before, button i { content: ""; position: absolute; inset: 0; border-radius: 50%; z-index: -2; background: conic-gradient(from var(--a), #c4301f, #ffc766 18%, #c4301f 38%, #ff8a4c 55%, #ffc766 75%, #c4301f); animation: spin 5s linear infinite }
    button i { inset: -5px; z-index: -3; filter: blur(12px); opacity: .6 }
    button::after { content: ""; position: absolute; inset: 3px; border-radius: 50%; z-index: -1; background: #1d1310 }
    button:hover::after { background: #38231a }
    button:focus-visible { outline: 2px solid #ffc766; outline-offset: 4px }
    @keyframes spin { to { --a: 360deg } }
    @media (prefers-reduced-motion: reduce) { button::before, button i { animation: none } }
  </style>
  <button type="button" title="Decode this product's ingredients with WikiNova" aria-label="Decode this product's ingredients with WikiNova"><i></i>
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>
  </button>`;
  root.querySelector("button").addEventListener("click", () => {
    const text = wikinovaFind();
    if (!text) return wikinovaNotice("No ingredients list found here. Open a product page (and its Ingredients section), or highlight the list and press again.");
    try { chrome.runtime.sendMessage({ wikinovaDecode: text }); }
    catch (e) { wikinovaNotice("The extension was updated. Refresh this page and try again."); }
  });
  document.documentElement.append(host);
})();
