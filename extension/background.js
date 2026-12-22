importScripts("find.js"); // for wikinovaTidy
// Opens the WikiNova decoder with the text in the URL fragment (the part after #, which is not sent to the server).
const decode = async (text) => {
  const url = "https://wikinova.uk/decoder#t=" + encodeURIComponent(text.slice(0, 12000));
  try { // open in a normal browser window, not the small supermarket window
    const w = await chrome.windows.getLastFocused({ windowTypes: ["normal"] });
    await chrome.tabs.create({ url, windowId: w.id });
    await chrome.windows.update(w.id, { focused: true });
    return true;
  } catch (e) {
    try { await chrome.windows.create({ url, type: "normal" }); return true; } catch (e2) { return false; } // no normal window open
  }
};

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m && m.wikinovaIsPopup && sender.tab) {
    chrome.windows.get(sender.tab.windowId).then((w) => reply(w.type === "popup"), () => reply(false));
    return true; // the answer comes later
  }
  if (m && m.wikinovaClose && sender.tab) return void chrome.tabs.remove(sender.tab.id);
  if (!m || !m.wikinovaDecode) return;
  decode(m.wikinovaDecode);
});

chrome.runtime.onInstalled.addListener(async () => {
  const { noClean } = await chrome.storage.local.get("noClean");
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: "wn", title: "Decode with WikiNova", contexts: ["selection"] });
  chrome.contextMenus.create({ id: "clean", title: "Clear cookie banners and pop-ups on supermarket and restaurant sites", type: "checkbox", checked: !noClean, contexts: ["action"] });
});
chrome.contextMenus.onClicked.addListener((info) => { if (info.menuItemId === "clean") return chrome.storage.local.set({ noClean: !info.checked }); if (info.selectionText) decode(wikinovaTidy(info.selectionText) || info.selectionText); });

const SHOPS = /^https:\/\/([a-z0-9-]+\.)*(marksandspencer\.com|ocado\.com|tesco\.com|sainsburys\.co\.uk|asda\.com|morrisons\.com|coop\.co\.uk|waitrose\.com|mcdonalds\.com|pret\.co\.uk|jdwetherspoon\.com|starbucks\.co\.uk|subway\.com|kfc\.co\.uk|fiveguys\.co\.uk|dominos\.co\.uk|papajohns\.co\.uk|pizzaexpress\.com|nandos\.co\.uk|chipotle\.co\.uk|leon\.co|caffenero\.com|yosushi\.com|zizzi\.co\.uk)\/|^https:\/\/menus\.tenkites\.com\/yosushi\//;

// Toolbar button: use the highlighted text if there is any, otherwise look for an ingredients list on the page.
chrome.action.onClicked.addListener(async (tab) => {
  const flash = () => { chrome.action.setBadgeText({ tabId: tab.id, text: "?" }); chrome.action.setTitle({ tabId: tab.id, title: "No ingredients list found. Highlight it, then press again." }); };
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["find.js"] });
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => wikinovaFindDeep() });
    if (r && r.result) {
      chrome.action.setBadgeText({ tabId: tab.id, text: "" });
      // on a supermarket page the decoder opens beside the shop; anywhere else it opens in a new tab
      if (SHOPS.test(tab.url || "")) await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: (t) => wikinovaSplit(t), args: [r.result] });
      else await decode(r.result);
      return;
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => wikinovaNotice("No ingredients list found on this page. Highlight it, then press the WikiNova button again.") });
    flash();
  } catch (e) { flash(); } // browser pages such as chrome:// cannot be read
});
