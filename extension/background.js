// Opens the WikiNova decoder with the text in the URL fragment (the part after #, which is not sent to the server).
const decode = (text) => chrome.tabs.create({ url: "https://wikinova.uk/decoder#t=" + encodeURIComponent(text.slice(0, 6000)) });

chrome.runtime.onMessage.addListener((m) => { if (m && m.wikinovaDecode) decode(m.wikinovaDecode); });

chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({ id: "wn", title: "Decode with WikiNova", contexts: ["selection"] }));
chrome.contextMenus.onClicked.addListener((info) => { if (info.selectionText) decode(info.selectionText); });

// Toolbar button: use the highlighted text if there is any, otherwise look for an ingredients list on the page.
chrome.action.onClicked.addListener(async (tab) => {
  const flash = () => { chrome.action.setBadgeText({ tabId: tab.id, text: "?" }); chrome.action.setTitle({ tabId: tab.id, title: "No ingredients list found. Highlight it, then press again." }); };
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["find.js"] });
    const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => wikinovaFind() });
    if (r && r.result) { chrome.action.setBadgeText({ tabId: tab.id, text: "" }); decode(r.result); return; }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => wikinovaNotice("No ingredients list found on this page. Highlight it, then press the WikiNova button again.") });
    flash();
  } catch (e) { flash(); } // browser pages such as chrome:// cannot be read
});
