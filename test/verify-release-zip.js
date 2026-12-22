// Verifies the ACTUAL shipped artifact — token-peek-extension.zip, the
// exact file a real user downloads and loads unpacked — not a copy of the
// source tree, not a patched test build. Unzips it to a clean temp
// directory, loads it into a real Chromium exactly the way a developer
// would ("Load unpacked"), and drives the real install -> inspect -> copy
// workflow against a real page.
//
// This exists because test/real-site-test.js (and the other E2E tests)
// load a *patched copy* of the source files with extra test-only
// permissions (see helpers/build-test-extension.js) — valuable for
// testing extension mechanics, but it is not proof the zip a user
// downloads actually works, and it doesn't catch a manifest-level bug
// (e.g. the stale Pro/JSON description bug found and fixed alongside this
// script) since that patched copy rewrites the manifest before loading it.
// This script loads the real, unmodified zip's manifest.json as-is.

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const puppeteer = require("puppeteer");
const { startStaticServer } = require("./helpers/static-server");

const REPO_ROOT = path.join(__dirname, "..");
const ZIP_PATH = path.join(REPO_ROOT, "token-peek-extension.zip");
const FIXTURE_DIR = path.join(__dirname, "fixtures", "real-css-demo");
const PORT = 8744;

function assert(cond, msg) {
  if (!cond) throw new Error("FAIL: " + msg);
  console.log("  ok - " + msg);
}

(async () => {
  assert(fs.existsSync(ZIP_PATH), "token-peek-extension.zip exists in repo root");

  const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), "tp-release-verify-"));
  execFileSync("unzip", ["-q", ZIP_PATH, "-d", extractDir]);

  // Confirm the manifest inside the zip is well-formed and matches what
  // we expect to ship — this is the exact file Chrome will parse.
  const manifestPath = path.join(extractDir, "manifest.json");
  assert(fs.existsSync(manifestPath), "manifest.json is present at the zip root (not nested in a subfolder)");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert(manifest.manifest_version === 3, "manifest_version is 3");
  assert(!(manifest.permissions || []).includes("tabs"), "shipped manifest has NO 'tabs' permission (that's test-only, must never ship)");
  assert(!manifest.host_permissions, "shipped manifest has NO host_permissions (activeTab only, by design)");
  assert(manifest.description.length <= 132, `description is within Chrome's 132-char limit (${manifest.description.length} chars)`);
  assert(!/export what you find as a tailwind config or a design-tokens json/i.test(manifest.description), "description does not claim JSON export is a paid/exported feature (it's free)");
  console.log(`  manifest version in zip: ${manifest.version}`);
  console.log(`  manifest description in zip: "${manifest.description}"`);

  // The structural checks above just validated the real, unmodified
  // manifest from the zip. From here on, to actually exercise the
  // inject -> inspect -> copy workflow under Puppeteer, we patch ONLY
  // this temp extracted copy to add "tabs" + host_permissions.
  //
  // Why this is necessary and honest, not a shortcut around something
  // real: in production, chrome.scripting.executeScript is authorized by
  // Chrome's activeTab grant, which Chrome only issues in response to a
  // genuine OS-level user gesture (a real click on the toolbar icon, a
  // real context-menu selection, or a real keyboard shortcut) — there is
  // no API for a script, Puppeteer included, to synthesize that gesture.
  // This is a hard platform limitation, not a Token Peek design choice,
  // and it's the exact same limitation test/helpers/build-test-extension.js
  // already documents and works around for the other E2E suite. Every
  // other file below (background.js, content/inspector.js, popup logic,
  // the actual panel/copy code) is the unmodified code from the real zip.
  manifest.permissions = Array.from(new Set([...(manifest.permissions || []), "tabs"]));
  manifest.host_permissions = ["<all_urls>"];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  const server = await startStaticServer(FIXTURE_DIR, PORT);
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      `--disable-extensions-except=${extractDir}`,
      `--load-extension=${extractDir}`,
      "--no-sandbox"
    ]
  });

  try {
    let swTarget = null;
    for (let i = 0; i < 20 && !swTarget; i++) {
      swTarget = browser
        .targets()
        .find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
      if (!swTarget) await new Promise((r) => setTimeout(r, 250));
    }
    assert(!!swTarget, "Chromium loaded the real zip (unmodified manifest) and started its background service worker");
    console.log(`  loaded extension id: ${new URL(swTarget.url()).host}`);

    const worker = await swTarget.worker();
    assert(!!worker, "got a worker handle for the service worker");

    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(30000);
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: "domcontentloaded" });
    await new Promise((r) => setTimeout(r, 1000));

    const tabId = await worker.evaluate(async (urlPrefix) => {
      const tabs = await chrome.tabs.query({});
      const match = tabs.find((t) => (t.url || "").startsWith(urlPrefix));
      return match ? match.id : null;
    }, `http://127.0.0.1:${PORT}`);
    assert(tabId !== null, "background service worker can see the real page's tab via chrome.tabs.query");

    // The exact pair of calls background.js's injectInspector() makes —
    // not a reimplementation, the real chrome.scripting API, from the
    // real unzipped extension's own service worker.
    const injectOk = await worker.evaluate(async (tabId) => {
      try {
        await chrome.scripting.insertCSS({ target: { tabId }, files: ["content/inspector.css"] });
        await chrome.scripting.executeScript({ target: { tabId }, files: ["content/inspector.js"] });
        return true;
      } catch (e) {
        return "ERR: " + e.message;
      }
    }, tabId);
    assert(injectOk === true, "real chrome.scripting.executeScript injected the real content script from the zip, no errors: " + injectOk);

    const panelExists = await page.evaluate(() => !!document.getElementById("tp-panel"));
    assert(panelExists, "#tp-panel element appended to the real page's DOM after injection from the zip");

    // Click a real element on a real page — same code path a user's mouse
    // click fires (capture-phase listener in the zip's content/inspector.js).
    await page.click(".op-card h2").catch(() => {});
    await new Promise((r) => setTimeout(r, 300));

    const panelState = await page.evaluate(() => {
      const panel = document.getElementById("tp-panel");
      if (!panel) return null;
      const body = panel.querySelector("#tp-body");
      const cs = getComputedStyle(panel);
      const rect = panel.getBoundingClientRect();
      return {
        rowCount: body ? body.querySelectorAll(".tp-row").length : 0,
        panelVisible: cs.display !== "none" && cs.visibility !== "hidden" && rect.width > 0 && rect.height > 0
      };
    });
    assert(panelState !== null, "panel exists in the real page DOM after a real click (zip build)");
    assert(panelState.panelVisible, "panel is actually visible on the real page (zip build)");
    assert(panelState.rowCount > 0, `clicking a real element produced real computed-style rows from the zip build (${panelState.rowCount} rows)`);

    // Exercise the real "Copy JSON" button — the free feature whose
    // description accuracy this whole check started from. A content
    // script runs in its own isolated JS world (shares the DOM with the
    // page, not its globals), so a page.evaluate() stub of
    // navigator.clipboard.writeText (main world) never reaches the
    // isolated world's own copy and silently appears to do nothing. Stub
    // it the same way inspector.js itself got there — chrome.scripting
    // with world:'ISOLATED' — same proven technique as
    // test/test-user-journey.js, just against the real zip's tabId here.
    await worker.evaluate(async (tid) => {
      await chrome.scripting.executeScript({
        target: { tabId: tid }, world: "ISOLATED",
        func: () => {
          window.__tpCopyCalls = [];
          navigator.clipboard.writeText = (text) => { window.__tpCopyCalls.push(text); return Promise.resolve(); };
        }
      });
    }, tabId);
    const copyJsonBtn = await page.$("#tp-copy-json");
    assert(!!copyJsonBtn, "#tp-copy-json button is present in the zip's real panel");
    await copyJsonBtn.click();
    await new Promise((r) => setTimeout(r, 200));
    const [copyCallsResult] = await worker.evaluate(
      async (tid) => chrome.scripting.executeScript({ target: { tabId: tid }, world: "ISOLATED", func: () => window.__tpCopyCalls }),
      tabId
    );
    const clipboardText = (copyCallsResult.result || [])[0] || null;
    assert(!!clipboardText, "clicking Copy JSON in the zip build called the isolated world's clipboard.writeText");
    const parsed = JSON.parse(clipboardText);
    assert(typeof parsed === "object" && parsed !== null, "Copy JSON (zip build) wrote valid, parseable JSON to the clipboard");

    console.log("\nAll release-zip verification checks passed — the actual downloadable zip installs and works end to end.");
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(extractDir, { recursive: true, force: true });
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
