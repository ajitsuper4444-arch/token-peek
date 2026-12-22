// Verifies the same-origin iframe support added to content/inspector.js:
// loads the REAL shipped extension in a real Chromium, against a page with
// a same-origin iframe (served over http://127.0.0.1, not file://, since
// file:// URLs each get a unique opaque origin in Chromium and would make
// even a same-site iframe look cross-origin — a fixture-correctness detail,
// not a product behavior), and checks that clicking an element inside the
// iframe produces a correctly-resolved result (proving the iframe's own
// document, not the top page's, was scanned for custom properties).
const puppeteer = require("puppeteer");
const path = require("path");
const { buildTestExtension } = require("./helpers/build-test-extension");
const { startStaticServer } = require("./helpers/static-server");

const PORT = 8744;
const FIXTURE_URL = `http://127.0.0.1:${PORT}/parent.html`;

(async () => {
  const extPath = buildTestExtension();
  const server = await startStaticServer(path.join(__dirname, "fixtures", "iframe"), PORT);

  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: 60000,
    args: [`--disable-extensions-except=${extPath}`, `--load-extension=${extPath}`, "--no-sandbox"]
  });

  let swTarget = null;
  for (let i = 0; i < 20 && !swTarget; i++) {
    swTarget = browser.targets().find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
    if (!swTarget) await new Promise((r) => setTimeout(r, 250));
  }
  const worker = await swTarget.worker();

  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 700 });
  await page.goto(FIXTURE_URL, { waitUntil: "load" });
  await new Promise((r) => setTimeout(r, 300));

  const tabId = await worker.evaluate(async (port) => {
    const tabs = await chrome.tabs.query({});
    return tabs.find((t) => t.url && t.url.includes(`127.0.0.1:${port}`)).id;
  }, PORT);
  await worker.evaluate(async (tabId) => {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ["content/inspector.css"] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content/inspector.js"] });
  }, tabId);
  await new Promise((r) => setTimeout(r, 2200)); // let the first rescanFrames() interval tick find the iframe

  // Click the top-level element first — sanity check the baseline still works.
  await page.click("#top-target");
  await new Promise((r) => setTimeout(r, 150));
  const topResult = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll("#tp-body .tp-row"));
    const out = {};
    for (const row of rows) out[row.querySelector(".tp-k").textContent] = row.querySelector(".tp-v").textContent;
    return out;
  });

  // Now click inside the same-origin iframe.
  const frame = page.frames().find((f) => f.url().includes("child.html"));
  if (!frame) throw new Error("Could not find the child iframe's frame in Puppeteer's frame tree");
  await frame.click("#iframe-target");
  await new Promise((r) => setTimeout(r, 150));
  const iframeResult = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll("#tp-body .tp-row"));
    const out = {};
    for (const row of rows) out[row.querySelector(".tp-k").textContent] = row.querySelector(".tp-v").textContent;
    return out;
  });

  await browser.close();
  await new Promise((resolve) => server.close(resolve));

  const checks = [
    ["top element: --top-accent resolves", topResult["--top-accent"] === "#e11d48"],
    ["top element: --iframe-accent is NOT present (no cross-contamination)", topResult["--iframe-accent"] === undefined],
    ["iframe element: panel updated at all (not stuck on top result)", Object.keys(iframeResult).length > 0],
    ["iframe element: --iframe-accent resolves (from the IFRAME's own stylesheet)", iframeResult["--iframe-accent"] === "#0ea5e9"],
    ["iframe element: --top-accent is NOT present (no cross-contamination)", iframeResult["--top-accent"] === undefined],
    ["iframe element: background-color picked up", /14, 165, 233/.test(iframeResult["background-color"] || "")],
    ["iframe element: font-weight picked up", iframeResult["font-weight"] === "600"],
  ];

  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
    if (!ok) failed++;
  }
  console.log("\nTop-level result:", JSON.stringify(topResult, null, 2));
  console.log("Iframe result:", JSON.stringify(iframeResult, null, 2));

  if (failed > 0) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll same-origin iframe checks passed.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
