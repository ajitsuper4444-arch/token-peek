// Records a ~75-second captioned screen-capture demo of Token Peek
// inspecting a real page (the same real-world Bootstrap + Open Props CSS
// fixture used by test/real-site-test.js), using the real shipped
// extension code via the real chrome.scripting API. Frames are plain
// screenshots at a modest interval (cheap on 2 CPU cores, no GPU) and are
// assembled into an mp4 afterward with ffmpeg -- see the shell command
// that follows this script.

const path = require("path");
const fs = require("fs");
const puppeteer = require("puppeteer");

const EXT_PATH = "/tmp/tp-test-ext"; // test-only copy with host_permissions, to drive automated injection without a real toolbar click
const FRAME_DIR = "/tmp/demo-frames";
const VIEWPORT = { width: 1280, height: 800 };

let frameIndex = 0;
async function shot(page) {
  const file = path.join(FRAME_DIR, `f${String(frameIndex).padStart(6, "0")}.jpg`);
  await page.screenshot({ path: file, type: "jpeg", quality: 85 });
  frameIndex++;
}
async function hold(page, ms, stepMs = 300) {
  const steps = Math.max(1, Math.round(ms / stepMs));
  for (let i = 0; i < steps; i++) {
    await shot(page);
    await new Promise((r) => setTimeout(r, stepMs));
  }
}
async function setCaption(page, text, sub) {
  await page.evaluate((text, sub) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      el.style.cssText =
        "position:fixed;left:0;right:0;bottom:0;padding:22px 32px;background:linear-gradient(transparent,rgba(0,0,0,.85) 40%);" +
        "font:600 26px/1.3 -apple-system,Segoe UI,Roboto,sans-serif;color:#fff;z-index:2147483647;text-shadow:0 2px 6px rgba(0,0,0,.6)";
      document.body.appendChild(el);
    }
    el.innerHTML = sub
      ? `${text}<div style="font-weight:400;font-size:16px;color:#c7c9d1;margin-top:6px">${sub}</div>`
      : text;
  }, text, sub || "");
}
async function clearCaption(page) {
  await page.evaluate(() => {
    const el = document.getElementById("demo-caption");
    if (el) el.remove();
  });
}

(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 120000,
    args: [`--disable-extensions-except=${EXT_PATH}`, `--load-extension=${EXT_PATH}`, "--no-sandbox"]
  });

  let swTarget = null;
  for (let i = 0; i < 20 && !swTarget; i++) {
    swTarget = browser.targets().find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
    if (!swTarget) await new Promise((r) => setTimeout(r, 250));
  }
  const worker = await swTarget.worker();

  const page = await browser.newPage();
  await page.setViewport(VIEWPORT);
  await page.goto("http://127.0.0.1:8743/");
  await new Promise((r) => setTimeout(r, 400));

  // Scene 1: the plain page, question caption
  await setCaption(page, "Ever wonder what CSS is actually driving this?", "No devtools digging — just click.");
  await hold(page, 3000);

  // Inject the real content script via the real chrome.scripting API
  const tabId = await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    return tabs.find((t) => t.url && t.url.includes("127.0.0.1:8743")).id;
  });
  await worker.evaluate(async (tabId) => {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ["content/inspector.css"] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content/inspector.js"] });
  }, tabId);

  await setCaption(page, "Click the Token Peek icon, then click any element.", "Here: a real Bootstrap button.");
  await hold(page, 2200);

  // Hover sweep toward the button, then click it (real DOM event, real code path)
  const btn = await page.$(".btn-primary");
  const bbox = await btn.boundingBox();
  const cx = bbox.x + bbox.width / 2, cy = bbox.y + bbox.height / 2;
  await page.mouse.move(cx - 200, cy - 60, { steps: 6 }); await shot(page);
  await page.mouse.move(cx - 80, cy - 20, { steps: 6 }); await shot(page);
  await page.mouse.move(cx, cy, { steps: 6 }); await shot(page);
  await hold(page, 600);
  await page.mouse.click(cx, cy);
  await new Promise((r) => setTimeout(r, 150));

  await setCaption(page, "Real computed styles. Real resolved CSS variables.", "Not just a variable name — the actual value in effect.");
  await hold(page, 4200);

  // Copy a value (green flash)
  const valueRow = await page.$(".tp-v");
  const vbox = await valueRow.boundingBox();
  await setCaption(page, "Click any value to copy it instantly.");
  await hold(page, 1200);
  await page.mouse.click(vbox.x + vbox.width / 2, vbox.y + vbox.height / 2);
  await hold(page, 1200);
  await clearCaption(page);

  // Second element — a different part of the page, different real tokens
  await setCaption(page, "Works on anything — not just this page's buttons.", "Open Props card: real --gray, --radius, --shadow tokens.");
  const card = await page.$(".op-card h2");
  const cbox = await card.boundingBox();
  await page.mouse.move(cbox.x + cbox.width / 2, cbox.y + cbox.height / 2, { steps: 10 });
  await hold(page, 1000);
  await page.mouse.click(cbox.x + cbox.width / 2, cbox.y + cbox.height / 2);
  await hold(page, 2600);
  await clearCaption(page);

  // Pro export (simulated entitlement, for this demo only — same technique
  // used for the real Store screenshot, never touches real billing)
  await worker.evaluate(async () => {
    await chrome.storage.local.set({ tpProActive: true, tpProCheckedAt: Date.now() });
  });
  await setCaption(page, "Pro: export every resolved token as a Tailwind config.", "One click — no retyping color values by hand.");
  const copyTwBtn = await page.$("#tp-copy-tw");
  const twbox = await copyTwBtn.boundingBox();
  await page.mouse.move(twbox.x + twbox.width / 2, twbox.y + twbox.height / 2, { steps: 8 });
  await hold(page, 800);
  await page.mouse.click(twbox.x + twbox.width / 2, twbox.y + twbox.height / 2);
  await new Promise((r) => setTimeout(r, 150));

  // Show the real generated snippet (pulled from the actual rendered vars + the real shipped function, not hand-typed)
  const src = fs.readFileSync(path.join(EXT_PATH, "content/inspector.js"), "utf8");
  const fnMatch = src.match(/function buildTailwindSnippet\(vars\) \{[\s\S]*?\n  \}/);
  const vars = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll("#tp-body .tp-row"));
    const out = {};
    for (const row of rows) {
      const k = row.querySelector(".tp-k").textContent;
      const v = row.querySelector(".tp-v").textContent;
      if (k.startsWith("--")) out[k] = v;
    }
    return out;
  });
  const snippet = await page.evaluate(
    (fnSrc, vars) => new Function("vars", fnSrc.replace(/^function buildTailwindSnippet\(vars\) \{/, "").replace(/\}$/, ""))(vars),
    fnMatch[0], vars
  );
  await page.evaluate((text) => {
    const pre = document.createElement("pre");
    pre.id = "paste-demo";
    pre.style.cssText =
      "position:fixed;top:40px;left:40px;width:560px;max-height:600px;overflow:hidden;background:#1e1e1e;color:#d4d4d4;" +
      "padding:18px;font:13px/1.5 monospace;border-radius:10px;z-index:999998;box-shadow:0 10px 30px rgba(0,0,0,.5);white-space:pre";
    pre.textContent = text;
    document.body.appendChild(pre);
  }, snippet);
  await hold(page, 3000);
  await clearCaption(page);
  await page.evaluate(() => { const el = document.getElementById("paste-demo"); if (el) el.remove(); });

  // Honest note on current distribution, shown over the main page (no second tab — avoids extension/service-worker contention under screenshot load)
  await setCaption(page, "Free to try today.", "No Chrome Web Store listing yet — manual install, link below.");
  await hold(page, 2600);
  await clearCaption(page);

  // End card
  await page.evaluate(() => {
    document.querySelectorAll("#tp-panel, #paste-demo").forEach((el) => el.remove());
  });
  await setCaption(
    page,
    "Token Peek — see it, inspect it, ship it faster.",
    "github.com/ajitsuper4444-arch/token-peek — free trial ZIP, link in post."
  );
  await hold(page, 4000);

  await browser.close();
  console.log(`Captured ${frameIndex} frames to ${FRAME_DIR}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
