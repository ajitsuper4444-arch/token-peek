// Token Peek — background service worker.
// Injects the inspector only when the user explicitly asks for it
// (toolbar click or context-menu item) — never runs automatically on
// page load, which keeps the extension on activeTab-only permissions.
importScripts("config.js");

// ---- Pro entitlement check ----
// Stripe's own subscription record is the only source of truth; nothing
// is stored here except the last result, cached, so we don't hit the API
// on every single inspection.
async function verifyLicense(email) {
  try {
    const resp = await fetch(`${TOKEN_PEEK_CONFIG.API_BASE_URL}/api/verify-license`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await resp.json();
    const active = resp.ok && data.active === true;
    await chrome.storage.local.set({
      tpProEmail: email,
      tpProActive: active,
      tpProCheckedAt: Date.now()
    });
    return { ok: true, active };
  } catch (err) {
    return { ok: false, active: false, error: "network_error" };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.action === "verifyLicense") {
    verifyLicense(msg.email).then(sendResponse);
    return true; // keep the message channel open for the async response
  }
  if (msg && msg.action === "openUpgradeTab") {
    chrome.tabs.create({ url: TOKEN_PEEK_CONFIG.UPGRADE_URL });
  }
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "token-peek-inspect",
    title: "Inspect with Token Peek",
    contexts: ["all"]
  });
});

function injectInspector(tabId) {
  chrome.scripting.executeScript({
    target: { tabId },
    files: ["content/inspector.js"]
  });
  chrome.scripting.insertCSS({
    target: { tabId },
    files: ["content/inspector.css"]
  });
}

// Note: with a default_popup set on the toolbar action, onClicked never
// fires — the popup (popup/popup.js) injects the inspector directly via
// chrome.scripting using the activeTab permission the popup click grants.
// The context-menu entry point below is the second, independent way in.
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "token-peek-inspect" && tab && tab.id) {
    injectInspector(tab.id);
  }
});
