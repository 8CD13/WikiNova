// Splits the supermarket page in two: the shop on the left, WikiNova's decoder on the right.
var wikinovaSplit = (() => {
  let host = null, before = null, frameBox = null;
  const root = document.documentElement;
  const shut = () => {
    if (!host) return;
    host.remove(); host = null;
    root.style.cssText = before;
    root.removeAttribute("data-wn-split");
    window.dispatchEvent(new Event("resize"));
  };
  return (text) => {
    if (!host) {
      host = document.createElement("div");
      const narrow = innerWidth < 800;
      host.style.cssText = "position:fixed;top:0;right:0;height:100%;width:" + (narrow ? "100%" : "50%") + ";z-index:2147483645;background:#0d0908";
      const sh = host.attachShadow({ mode: "closed" });
      sh.innerHTML = `<style>
        .box, iframe { width: 100%; height: 100%; border: 0; display: block }
        .line { position: absolute; left: 7px; top: 7%; bottom: 7%; width: 2px; border-radius: 2px; background: rgba(255,226,200,.22); pointer-events: none }
        button { all: unset; box-sizing: border-box; position: absolute; top: 14px; right: 22px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; cursor: pointer; color: #fff; background: #1d1310; border: 1px solid rgba(255,226,200,.22); box-shadow: 0 8px 22px rgba(0,0,0,.4) }
        button:hover { background: #38231a }
        button:focus-visible { outline: 2px solid #ffc766; outline-offset: 3px }
      </style>
      <div class="box"></div><div class="line"></div>
      <button type="button" title="Close the decoder" aria-label="Close the decoder"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      sh.querySelector("button").addEventListener("click", shut);
      frameBox = sh.querySelector(".box");
      before = root.style.cssText;
      if (!narrow) { root.style.setProperty("width", "50%", "important"); root.style.setProperty("overflow-x", "auto", "important"); }
      root.setAttribute("data-wn-split", narrow ? "full" : "half");
      root.append(host);
      window.dispatchEvent(new Event("resize"));
    }
    const f = document.createElement("iframe");
    f.title = "WikiNova decoder";
    f.src = chrome.runtime.getURL("panel.html") + "#" + encodeURIComponent(text.slice(0, 12000));
    frameBox.replaceChildren(f);
  };
})();
