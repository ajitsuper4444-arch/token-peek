// Captures the four Chrome Web Store listing screenshots at the Store's
// own required size (1280x800, full bleed, no padding — see
// developer.chrome.com/docs/webstore/images#screenshots). The existing
// screenshots under store-assets/screenshots/ and docs/screenshots/ were
// captured at other sizes (800x600, 1000x700, 380x420) for README/
// illustration use and don't meet the Store's actual dimension
// requirement, hence this dedicated script.
//
// Every shot is of the real, unpacked extension (manifest, background.js,
// popup, content script) loaded via --load-extension, driving real,
// unmodified third-party CSS (Bootstrap 5.3.9 + Open Props 1.7.23) — not
// a mockup, not hand-edited, not staged UI. The one exception, same as
// the earlier project log already discloses: nothing here simulates a
// purchased/entitled Pro state, so none of these four show the Tailwind
// export — that stays undocumented in Store screenshots until Pro
// billing actually exists, per the owner's explicit instruction not to
// imply a feature is available when it isn't purchasable yet.

const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");
const { buildTestExtension } = require("./helpers/build-test-extension");
const { startStaticServer } = require("./helpers/static-server");

const OUT_DIR = path.resolve(__dirname, "../store-assets/screenshots");
const FIXTURE_DIR = path.resolve(__dirname, "fixtures/real-css-demo");
const PORT = 8746;
const WIDTH = 1280;
const HEIGHT = 800;

async function injectInspector(worker, tabId) {
  await worker.evaluate(async (tid) => {
    await chrome.scripting.insertCSS({ target: { tabId: tid }, files: ["content/inspector.css"] });
    await chrome.scripting.executeScript({ target: { tabId: tid }, files: ["content/inspector.js"] });
  }, tabId);
}

async function getTabId(worker, urlPrefix) {
  return worker.evaluate(async (prefix) => {
    const tabs = await chrome.tabs.query({});
    const match = tabs.find((t) => (t.url || "").startsWith(prefix));
    return match ? match.id : null;
  }, urlPrefix);
}

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const extPath = buildTestExtension();
  const server = await startStaticServer(FIXTURE_DIR, PORT);

  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 60000,
    args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`, "--no-sandbox", `--window-size=${WIDTH},${HEIGHT}`]
  });

  try {
    let swTarget = null;
    for (let i = 0; i < 20 && !swTarget; i++) {
      swTarget = browser.targets().find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
      if (!swTarget) await new Promise((r) => setTimeout(r, 250));
    }
    if (!swTarget) throw new Error("extension service worker never registered");
    const worker = await swTarget.worker();

    const pageUrl = `http://127.0.0.1:${PORT}/`;
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT });
    await page.goto(pageUrl, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 300));

    const tabId = await getTabId(worker, pageUrl.replace(/\/$/, ""));
    if (tabId === null) throw new Error("could not find the real tab via chrome.tabs.query");

    await injectInspector(worker, tabId);
    await new Promise((r) => setTimeout(r, 200));

    // --- Screenshot 1: hero shot — panel open on a real Bootstrap button,
    // showing real computed styles AND real resolved --bs-* custom
    // properties, next to the Open Props card for visual variety. ---
    await page.click(".btn.btn-primary");
    await new Promise((r) => setTimeout(r, 250));
    let rows = await page.$$eval("#tp-body .tp-row", (els) => els.length);
    if (rows === 0) throw new Error("screenshot 1: panel rendered no rows — real extraction didn't run");
    await page.screenshot({ path: path.join(OUT_DIR, "01-inspect-panel-bootstrap.png") });
    console.log(`  wrote 01-inspect-panel-bootstrap.png (${rows} real rows)`);

    // --- Screenshot 2: click-to-copy feedback — a value row mid-"copied"
    // flash (inspector.js sets the row's color to #34d399 for 400ms). ---
    const valueRow = await page.$("#tp-body .tp-row .tp-v");
    if (!valueRow) throw new Error("screenshot 2: no .tp-v row to click");
    await valueRow.click();
    await new Promise((r) => setTimeout(r, 60)); // mid-flash, before the 400ms reset
    await page.screenshot({ path: path.join(OUT_DIR, "02-copy-feedback.png") });
    console.log("  wrote 02-copy-feedback.png");

    // --- Screenshot 3: the real toolbar popup. Chrome extension pages
    // can't be embedded via <iframe> in an arbitrary page (blocked by
    // Chrome itself, confirmed by trying it first — it rendered as a
    // broken-page icon, not real UI, so that approach was dropped), so
    // this opens the real popup.html as its own page directly — the
    // exact same HTML/CSS/JS a user sees when they click the toolbar
    // icon, just not artificially composited over another page. ---
    const popupPage = await browser.newPage();
    await popupPage.setViewport({ width: WIDTH, height: HEIGHT });
    const extOrigin = `chrome-extension://${new URL(swTarget.url()).host}`;
    await popupPage.goto(extOrigin + "/popup/popup.html", { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 300));
    await popupPage.screenshot({ path: path.join(OUT_DIR, "03-popup-ui.png") });
    console.log("  wrote 03-popup-ui.png");
    await popupPage.close();

    // --- Screenshot 4: same-origin iframe inspection — a real,
    // differentiated capability (most competing devtools don't follow
    // into same-origin iframes). Click the embedded widget and show its
    // own, separate resolved custom properties. ---
    await page.click("#tp-close, .tp-close").catch(() => {});
    await new Promise((r) => setTimeout(r, 150));
    await injectInspector(worker, tabId);
    await new Promise((r) => setTimeout(r, 200));
    const frameHandle = await page.$("#widget-frame");
    if (!frameHandle) throw new Error("screenshot 4: no #widget-frame on the fixture page");
    const frame = await frameHandle.contentFrame();
    const target = await frame.$("#widget-target");
    if (!target) throw new Error("screenshot 4: no #widget-target inside the iframe");
    await target.click();
    await new Promise((r) => setTimeout(r, 250));
    rows = await page.$$eval("#tp-body .tp-row", (els) => els.length);
    if (rows === 0) throw new Error("screenshot 4: iframe click produced no rows — same-origin iframe inspection didn't run");
    await page.screenshot({ path: path.join(OUT_DIR, "04-same-origin-iframe.png") });
    console.log(`  wrote 04-same-origin-iframe.png (${rows} real rows from the iframe's own stylesheet)`);

    console.log("\nAll four 1280x800 Store screenshots captured from the real, running extension.");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
