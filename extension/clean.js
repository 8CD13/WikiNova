// Rejects cookie banners and closes marketing pop-ups. It never presses "accept".
(() => {
  const REJECT_IDS = [
    "#onetrust-reject-all-handler", ".ot-pc-refuse-all-handler", "#CybotCookiebotDialogBodyButtonDecline", "#CybotCookiebotDialogBodyLevelButtonLevelOptinDeclineAll",
    "#didomi-notice-disagree-button", "#truste-consent-required", ".qc-cmp2-summary-buttons button[mode='secondary']", ".fc-cta-do-not-consent",
    "[data-testid='uc-deny-all-button']", "[data-testid='reject-all']", "button[data-test='reject-all']", ".cky-btn-reject", ".cmplz-deny", ".cc-deny",
    ".osano-cm-denyAll", ".iubenda-cs-reject-btn", "#sp-cc-rejectall-link", "#W0wltc"
  ];
  const REJECT = /^(reject|decline|deny|refuse)( all)?( the)?( (optional|non[- ]?essential|additional|unnecessary))?( cookies?)?$|^((use|allow|accept|keep|save) )?(only )?(strictly )?(necessary|essential|required)( cookies?)?( only)?$|^(only )?(strictly )?(necessary|essential|required) cookies?( only)?$|^continue without accepting$/i;
  const CLOSE = /^(×|✕|x|close|no,? thanks?|not now|maybe later|dismiss)$/i;
  const PROMO = /newsletter|subscribe|sign up (for|to) (our|the)? ?(emails?|offers?)|join our (mailing|email) list|download (our|the) app|get \d+% off|take (our|a) (short )?survey|give (us )?feedback/i;
  const label = (el) => (el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  // real links would take the visitor to another page
  const safe = (el) => !(el.tagName === "A" && /^https?:|^\/(?!\/?#)/.test(el.getAttribute("href") || ""));
  const clicked = new WeakSet();
  const press = (el) => { if (clicked.has(el) || !shown(el) || !safe(el)) return false; clicked.add(el); el.click(); return true; };
  // is this button part of a cookie / consent notice?
  const inConsent = (el) => {
    for (let n = el.parentElement, i = 0; n && n !== document.body && i < 8; n = n.parentElement, i++) {
      if (/cookie|consent|gdpr|onetrust|cmp\b/i.test(n.id + " " + (typeof n.className === "string" ? n.className : ""))) return true;
      const t = n.textContent || "";
      if (t.length < 4000 && /cookie/i.test(t)) return true;
    }
    return false;
  };
  // Some OneTrust banners (Ocado) offer only "Accept" and "Manage preferences": "Reject all" is one screen further in.
  let opened = 0, later = () => {};
  function oneTrust() {
    const manage = document.querySelector("#onetrust-pc-btn-handler");
    if (!opened && manage && shown(manage) && press(manage)) { opened = Date.now(); setTimeout(later, 500); setTimeout(later, 1500); return true; }
    if (opened && Date.now() - opened < 15000) {
      // no "Reject all" in there: optional cookies are off unless ticked, so saving as it stands refuses them
      const save = document.querySelector("#onetrust-pc-sdk .save-preference-btn-handler");
      if (save && Date.now() - opened > 1200 && !document.querySelector("#onetrust-pc-sdk input[type='checkbox']:checked:not(:disabled)") && press(save)) return true;
    }
    return false;
  }
  function sweep() {
    for (const s of REJECT_IDS) { const el = document.querySelector(s); if (el && press(el)) return; }
    for (const el of document.querySelectorAll("button,[role='button'],input[type='button'],a")) {
      const t = label(el);
      if (t.length < 45 && REJECT.test(t) && inConsent(el) && press(el)) return;
    }
    if (oneTrust()) return;
    for (const box of document.querySelectorAll("[role='dialog'],[aria-modal='true'],[class*='modal' i],[class*='popup' i],[class*='pop-up' i]")) {
      // leave anything that looks like sign-in, payment or checkout alone
      if (!shown(box) || box.querySelector("input[type='password'],input[autocomplete^='cc-']") || !PROMO.test(box.textContent || "")) continue;
      const x = [...box.querySelectorAll("button,[role='button'],a")].find((b) => CLOSE.test(label(b)) || /close|dismiss/i.test(b.getAttribute("aria-label") || ""));
      if (x && press(x)) return;
    }
  }
  function start() {
    let pending = 0;
    later = () => { if (!pending) pending = setTimeout(() => { pending = 0; sweep(); }, 350); };
    const watch = new MutationObserver(later);
    watch.observe(document.documentElement, { childList: true, subtree: true });
    later();
    setTimeout(later, 2500);
    setTimeout(() => watch.disconnect(), 30000); // banners appear early; don't keep watching forever
  }
  // switched off from the toolbar button's right-click menu
  if (typeof chrome !== "undefined" && chrome.storage) chrome.storage.local.get("noClean").then((v) => { if (!v.noClean) start(); });
  else start();
})();
