// Records a ~75-80-second captioned screen-capture demo of Token Peek
// inspecting a real page (the same real-world Bootstrap + Open Props CSS
// fixture used by test/real-site-test.js, now extended with a same-origin
// iframe), using the real shipped extension code via the real
// chrome.scripting API. Frames are plain screenshots at a modest interval
// (cheap on 2 CPU cores, no GPU) and are assembled into an mp4 afterward
// with ffmpeg -- see the shell command that follows this script.
//
// Self-contained: builds its own test extension copy and starts its own
// static server, same helpers the E2E tests use. No manual setup needed.
//
// Honesty note: this demo shows only features that actually work today in
// the free, shipped extension (computed styles, resolved custom
// properties incl. inside a same-origin iframe, click-to-copy, copy-JSON).
// It deliberately does NOT stage the Pro/Tailwind-export UI — Pro billing
// isn't wired up yet (see README), and simulating an unlockable feature
// in the primary marketing demo would misrepresent what a real install
// can do today.

const path = require("path");
const fs = require("fs");
const puppeteer = require("puppeteer");
const { buildTestExtension } = require("./helpers/build-test-extension");
const { startStaticServer } = require("./helpers/static-server");

const FIXTURE_DIR = path.resolve(__dirname, "fixtures/real-css-demo");
const PORT = 8743;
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
  fs.rmSync(FRAME_DIR, { recursive: true, force: true });
  fs.mkdirSync(FRAME_DIR, { recursive: true });

  const EXT_PATH = buildTestExtension();
  const server = await startStaticServer(FIXTURE_DIR, PORT);

  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 120000,
    args: [`--disable-extensions-except=${EXT_PATH}`, `--load-extension=${EXT_PATH}`, "--no-sandbox"]
  });

  try {
    let swTarget = null;
    for (let i = 0; i < 20 && !swTarget; i++) {
      swTarget = browser.targets().find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
      if (!swTarget) await new Promise((r) => setTimeout(r, 250));
    }
    const worker = await swTarget.worker();

    const page = await browser.newPage();
    await page.setViewport(VIEWPORT);
    await page.goto(`http://127.0.0.1:${PORT}/`);
    await new Promise((r) => setTimeout(r, 400));

    // Scene 1: the plain page, question caption
    await setCaption(page, "Ever wonder what CSS is actually driving this?", "No devtools digging — just click.");
    await hold(page, 6000);

    // Inject the real content script via the real chrome.scripting API
    const tabId = await worker.evaluate(async () => {
      const tabs = await chrome.tabs.query({});
      return tabs.find((t) => t.url && t.url.includes("127.0.0.1")).id;
    });
    await worker.evaluate(async (tabId) => {
      await chrome.scripting.insertCSS({ target: { tabId }, files: ["content/inspector.css"] });
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content/inspector.js"] });
    }, tabId);

    await setCaption(page, "Click the Token Peek icon, then click any element.", "Here: a real Bootstrap button.");
    await hold(page, 4600);

    // Hover sweep toward the button, then click it (real DOM event, real code path)
    const btn = await page.$(".btn-primary");
    const bbox = await btn.boundingBox();
    const cx = bbox.x + bbox.width / 2, cy = bbox.y + bbox.height / 2;
    await page.mouse.move(cx - 200, cy - 60, { steps: 6 }); await shot(page);
    await page.mouse.move(cx - 80, cy - 20, { steps: 6 }); await shot(page);
    await page.mouse.move(cx, cy, { steps: 6 }); await shot(page);
    await hold(page, 800);
    await page.mouse.click(cx, cy);
    await new Promise((r) => setTimeout(r, 150));

    await setCaption(page, "Real computed styles. Real resolved CSS variables.", "Not just a variable name — the actual value in effect.");
    await hold(page, 8300);

    // Copy a value (green flash)
    const valueRow = await page.$(".tp-v");
    const vbox = await valueRow.boundingBox();
    await setCaption(page, "Click any value to copy it instantly.");
    await hold(page, 2300);
    await page.mouse.click(vbox.x + vbox.width / 2, vbox.y + vbox.height / 2);
    await hold(page, 2300);
    await clearCaption(page);

    // Second element — a different part of the page, different real tokens
    await setCaption(page, "Works on anything — not just this page's buttons.", "Open Props card: real --gray, --radius, --shadow tokens.");
    const card = await page.$(".op-card h2");
    const cbox = await card.boundingBox();
    await page.mouse.move(cbox.x + cbox.width / 2, cbox.y + cbox.height / 2, { steps: 10 });
    await hold(page, 2100);
    await page.mouse.click(cbox.x + cbox.width / 2, cbox.y + cbox.height / 2);
    await hold(page, 4600);
    await clearCaption(page);

    // Scroll to the same-origin iframe and inspect an element INSIDE it —
    // new since the last recording of this demo
    await page.evaluate(() => document.getElementById("widget-frame").scrollIntoView({ block: "center" }));
    await new Promise((r) => setTimeout(r, 300));
    await setCaption(page, "It reaches into same-origin iframes too.", "This box is a separate document, with its own stylesheet.");
    await hold(page, 5500);

    // Use Puppeteer's own Frame#hover/#click rather than manually reading a
    // boundingBox() and clicking at page coordinates — the manual approach
    // intermittently landed the click outside the iframe's content area
    // (confirmed: the inspector showed plain <body> defaults, not the
    // widget's styles), so drive the click scoped to the iframe itself.
    const frame = page.frames().find((f) => f.url().endsWith("widget.html"));
    await frame.hover("#widget-target");
    await hold(page, 2100);
    await frame.click("#widget-target");
    await hold(page, 6400);
    await clearCaption(page);

    // Copy the whole result as JSON — the other real, working (free) export
    const copyJsonBtn = await page.$("#tp-copy-json");
    if (copyJsonBtn) {
      const jbox = await copyJsonBtn.boundingBox();
      await setCaption(page, "Or copy the whole result as JSON.", "Also free — paste it straight into a design-tokens file.");
      await page.mouse.move(jbox.x + jbox.width / 2, jbox.y + jbox.height / 2, { steps: 8 });
      await hold(page, 1600);
      await page.mouse.click(jbox.x + jbox.width / 2, jbox.y + jbox.height / 2);
      await hold(page, 4100);
      await clearCaption(page);
    }

    // Honest note on current distribution
    await setCaption(page, "Free to try today.", "No Chrome Web Store listing yet — manual install, link below.");
    await hold(page, 5500);
    await clearCaption(page);

    // End card
    await page.evaluate(() => {
      document.querySelectorAll("#tp-panel").forEach((el) => el.remove());
    });
    await setCaption(
      page,
      "Token Peek — see it, inspect it, ship it faster.",
      "github.com/ajitsuper4444-arch/token-peek — free ZIP, link on the site."
    );
    await hold(page, 8300);

    console.log(`Captured ${frameIndex} frames to ${FRAME_DIR}`);
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
