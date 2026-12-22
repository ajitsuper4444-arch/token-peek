document.getElementById("inspect").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  if (!/^https?:/.test(tab.url || "")) {
    document.getElementById("status").textContent =
      "Can't inspect this type of page (try a normal website).";
    return;
  }
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content/inspector.js"] });
  await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ["content/inspector.css"] });
  window.close();
});

document.getElementById("upgrade").addEventListener("click", () => {
  chrome.tabs.create({ url: TOKEN_PEEK_CONFIG.UPGRADE_URL });
});

// Pre-fill with the last email used, and show whether it's currently
// verified active, so the popup is useful on repeat opens too.
chrome.storage.local.get(["tpProEmail", "tpProActive", "tpProCheckedAt"], (res) => {
  if (res.tpProEmail) document.getElementById("pro-email").value = res.tpProEmail;
  if (res.tpProActive && Date.now() - (res.tpProCheckedAt || 0) < TOKEN_PEEK_CONFIG.ENTITLEMENT_CACHE_MS) {
    const s = document.getElementById("status");
    s.textContent = "Pro is active on this browser.";
    s.className = "status ok";
    document.getElementById("pro-box").open = true;
  }
});

document.getElementById("activate").addEventListener("click", () => {
  const email = document.getElementById("pro-email").value.trim();
  const status = document.getElementById("status");
  if (!email || !email.includes("@")) {
    status.textContent = "Enter the email you paid with.";
    status.className = "status err";
    return;
  }
  status.textContent = "Checking…";
  status.className = "status";
  chrome.runtime.sendMessage({ action: "verifyLicense", email }, (res) => {
    if (!res || !res.ok) {
      status.textContent = "Couldn't reach the activation server — try again shortly.";
      status.className = "status err";
      return;
    }
    status.textContent = res.active
      ? "Pro activated — Tailwind export is unlocked."
      : "No active Pro subscription found for that email.";
    status.className = res.active ? "status ok" : "status err";
  });
});
