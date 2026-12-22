// End-to-end rehearsal of the real first-time user journey, driving the
// REAL shipped extension (manifest, background.js, popup, content script —
// not an extracted fragment) in a real Chromium via --load-extension.
//
// What this can and can't simulate: Puppeteer has no API to click an
// extension's actual toolbar icon or open its popup as a floating window,
// so this drives the exact same code paths a real click would (popup.js's
// click handler body, executed directly in the popup document; the
// background service worker's chrome.contextMenus handler, invoked
// directly) rather than the physical toolbar click itself. Everything
// downstream of that — the content-script injection, the hover/click UI,
// reading results, and copying — runs exactly as a real user would
// experience it, because it's the same chrome.scripting call and the
// same inspector.js/inspector.css files loaded into a real page.
const puppeteer = require("puppeteer");
const { buildTestExtension } = require("./helpers/build-test-extension");
const { startStaticServer } = require("./helpers/static-server");

const PORT = 8745;
// Served over http://, not file:// — popup.js deliberately refuses to
// inject on non-http(s) pages (the same restriction chrome:// pages get),
// so a file:// fixture would make the real "Inspect this page" button
// correctly refuse to do anything, which isn't the thing under test here.
const TEST_PAGE_URL = `http://127.0.0.1:${PORT}/test-page.html`;

(async () => {
  const extPath = buildTestExtension();
  const server = await startStaticServer(__dirname, PORT);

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
  // Node's URL parser doesn't treat chrome-extension: as an origin-bearing
  // scheme (.origin comes back as the literal string "null"), so build the
  // origin manually from the service worker's own URL instead.
  const swUrl = new URL(swTarget.url());
  const extOrigin = `${swUrl.protocol}//${swUrl.host}`;

  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 700 });
  await page.goto(TEST_PAGE_URL, { waitUntil: "load" });

  // Step 1: popup's "Inspect this page" button. Open the real popup.html
  // as its own page (same effect as Chrome opening it in a floating
  // window) and click the real button — this runs the real popup.js
  // click handler unmodified.
  const popupPage = await browser.newPage();
  await popupPage.goto(`${extOrigin}/popup/popup.html`, { waitUntil: "load" });
  const tabIdBeforeInject = await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    return tabs.find((t) => t.url && t.url.includes("test-page.html")).id;
  });
  // popup.js queries { active: true, currentWindow: true } itself; make
  // sure the test page's tab is the active one in its window first.
  await worker.evaluate(async (tabId) => { await chrome.tabs.update(tabId, { active: true }); }, tabIdBeforeInject);
  // A dispatched-via-evaluate click, not a synthesized Puppeteer mouse
  // click: a real extension popup isn't part of the tab strip at all, so
  // it never competes for "active tab" status the way opening popup.html
  // as an ordinary Puppeteer tab does. Having just forced the test page's
  // tab to be the active one (above, so popup.js's own
  // chrome.tabs.query({active:true}) finds the right target, exactly as
  // it would for a real floating popup), a synthesized OS-level mouse
  // click here would fight over which tab has real input focus. Dispatching
  // the click event directly still runs the exact same real click handler
  // in popup.js — it only skips Puppeteer's redundant pointer-visibility
  // wait, which is irrelevant for a plain DOM click() on a loaded button.
  await popupPage.evaluate(() => document.getElementById("inspect").click());
  await new Promise((r) => setTimeout(r, 400));

  const panelAppeared = await page.evaluate(() => !!document.getElementById("tp-panel"));
  const initialPrompt = await page.evaluate(() => document.querySelector("#tp-body")?.textContent || "");

  // Step 2: hover highlights the element (CSS class applied).
  await page.hover("#target");
  await new Promise((r) => setTimeout(r, 100));
  const hoverOutlineApplied = await page.evaluate(() =>
    document.getElementById("target").classList.contains("tp-hover-outline")
  );

  // Step 3: click selects it and renders real results.
  await page.click("#target");
  await new Promise((r) => setTimeout(r, 150));
  const rows = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll("#tp-body .tp-row").forEach((row) => {
      out.push({
        key: row.querySelector(".tp-k").textContent,
        value: row.querySelector(".tp-v").textContent,
        hasCopyTooltip: row.querySelector(".tp-v").title === "Click to copy"
      });
    });
    return out;
  });
  const actionsVisible = await page.evaluate(() => document.getElementById("tp-actions").style.display === "flex");

  // Step 4: click a value row to copy it. A content script runs in its
  // own isolated JS world (sharing the DOM with the page, but not its
  // globals) — inspector.js's own `window.__tokenPeekActive` double-inject
  // guard depends on exactly this persisting across injections. That means
  // a plain page.evaluate() stub of navigator.clipboard.writeText (which
  // runs in the page's MAIN world) never reaches the isolated world's own
  // copy of navigator.clipboard, and silently appears to do nothing. Stub
  // it the same way inspector.js itself got there: chrome.scripting with
  // world:'ISOLATED' (the default content-script world).
  await worker.evaluate(async (tid) => {
    await chrome.scripting.executeScript({
      target: { tabId: tid }, world: "ISOLATED",
      func: () => {
        window.__tpCopyCalls = [];
        navigator.clipboard.writeText = (text) => { window.__tpCopyCalls.push(text); return Promise.resolve(); };
      }
    });
  }, tabIdBeforeInject);
  await page.evaluate(() => document.querySelector("#tp-body .tp-row .tp-v")?.click());
  await new Promise((r) => setTimeout(r, 100));
  const readIsolatedWorldCopyCalls = async () => {
    const [res] = await worker.evaluate(async (tid) => chrome.scripting.executeScript({
      target: { tabId: tid }, world: "ISOLATED", func: () => window.__tpCopyCalls
    }), tabIdBeforeInject);
    return res.result;
  };
  const clipboardText = (await readIsolatedWorldCopyCalls())[0] || null;

  // Step 5: "Copy JSON" button.
  await page.evaluate(() => document.querySelector("#tp-copy-json")?.click());
  await new Promise((r) => setTimeout(r, 100));
  const jsonCopyText = (await readIsolatedWorldCopyCalls())[1] || null;

  // Step 6: context-menu entry point (the real background.js handler,
  // invoked directly — Puppeteer has no API to literally right-click and
  // choose a native context-menu item).
  await page.evaluate(() => document.querySelector(".tp-close")?.click());
  await new Promise((r) => setTimeout(r, 150));
  const panelClosedAfterX = await page.evaluate(() => !document.getElementById("tp-panel"));
  const tabIdForMenu = await worker.evaluate(async () => {
    const tabs = await chrome.tabs.query({});
    return tabs.find((t) => t.url && t.url.includes("test-page.html")).id;
  });
  await worker.evaluate(async (tabId) => {
    // Exercise the exact same contextMenus.onClicked listener body
    // background.js registers, by firing the event it listens for.
    chrome.contextMenus.onClicked.dispatch({ menuItemId: "token-peek-inspect" }, { id: tabId });
  }, tabIdForMenu);
  await new Promise((r) => setTimeout(r, 400));
  const panelReappearedViaContextMenu = await page.evaluate(() => !!document.getElementById("tp-panel"));

  await browser.close();
  await new Promise((resolve) => server.close(resolve));

  const checks = [
    ["popup 'Inspect this page' click injects the real panel", panelAppeared],
    ["initial prompt mentions hovering (not just clicking)", /hover/i.test(initialPrompt)],
    ["hovering a real element applies the real highlight class", hoverOutlineApplied],
    ["clicking renders real result rows", rows.length > 0],
    ["every value row carries a 'Click to copy' tooltip", rows.length > 0 && rows.every((r) => r.hasCopyTooltip)],
    ["action buttons (Copy JSON / Export) become visible", actionsVisible],
    ["clicking a value calls the real clipboard.writeText with its value", rows.length > 0 && clipboardText === rows[0].value],
    ["'Copy JSON' calls clipboard.writeText with valid parseable JSON", (() => { try { JSON.parse(jsonCopyText); return true; } catch { return false; } })()],
    ["the close (x) button removes the real panel", panelClosedAfterX],
    ["the real context-menu entry point re-injects the panel independently", panelReappearedViaContextMenu],
  ];

  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
    if (!ok) failed++;
  }
  console.log("\nSample extracted row:", JSON.stringify(rows[0], null, 2));

  if (failed > 0) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll first-time-user-journey checks passed.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
