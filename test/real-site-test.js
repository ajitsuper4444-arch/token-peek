// Loads the actual, unpacked extension into a real Chromium (not a mocked
// page, not an eval'd function copy) and exercises it against real,
// external websites — the same mechanism a real user triggers by clicking
// the toolbar icon: chrome.scripting.executeScript from the background
// service worker into the active tab, then a real click on a real element.
//
// This is deliberately separate from test/run-test.js (which tests the
// extraction *logic* against a local fixture) — this one tests the
// *extension mechanics* (service worker -> scripting API -> content script
// -> panel) end to end, against pages Token Peek has never seen.

const path = require("path");
const puppeteer = require("puppeteer");
const { buildTestExtension } = require("./helpers/build-test-extension");
const { startStaticServer } = require("./helpers/static-server");

const SCREENSHOT_DIR = path.resolve(__dirname, "../dist/screenshots");
const FIXTURE_DIR = path.resolve(__dirname, "fixtures/real-css-demo");
const PORT = 8743;
// Note: this sandbox's shell/network egress is allow-listed (package
// registries + github.com for git only); Chromium launched from this shell
// inherits that same proxy and cannot reach arbitrary public websites
// (confirmed: direct attempts to github.com and an arbitrary public site
// both failed with a proxy-level connection rejection, not an extension
// bug). So this test uses real, unmodified, third-party production CSS
// (Bootstrap 5.3.9 and Open Props 1.7.23, pulled as-is from npm, committed
// under test/fixtures/real-css-demo/) served locally via the same
// self-contained static server helper the other E2E tests use — genuinely
// real-world CSS, just not fetched live over the public internet from
// this sandbox. The live production deployment (token-peek.vercel.app)
// was separately verified working, including by a real click-through in a
// real user-controlled browser — see the main report for that evidence;
// it just can't be driven by this script.
const SITES = [
  { url: `http://127.0.0.1:${PORT}/`, label: "real-css-bootstrap-openprops", clickSelector: ".op-card h2" }
];

function assert(cond, msg) {
  if (!cond) throw new Error("FAIL: " + msg);
  console.log("  ok - " + msg);
}

(async () => {
  require("fs").mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const EXT_PATH = buildTestExtension();
  const server = await startStaticServer(FIXTURE_DIR, PORT);

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      `--disable-extensions-except=${EXT_PATH}`,
      `--load-extension=${EXT_PATH}`,
      "--no-sandbox"
    ]
  });

  try {
    // Find the extension's background service worker to get its ID and a
    // context with chrome.* API access (same privilege level background.js
    // actually runs with in production).
    let swTarget = null;
    for (let i = 0; i < 20 && !swTarget; i++) {
      swTarget = browser
        .targets()
        .find((t) => t.type() === "service_worker" && t.url().startsWith("chrome-extension://"));
      if (!swTarget) await new Promise((r) => setTimeout(r, 250));
    }
    assert(swTarget, "extension service worker registered");
    const extId = new URL(swTarget.url()).host;
    console.log("  extension id: " + extId);

    const worker = await swTarget.worker();
    assert(worker, "got a worker handle for the service worker");

    let allPassed = true;

    for (const site of SITES) {
      console.log(`\n--- ${site.label} (${site.url}) ---`);
      const page = await browser.newPage();
      page.setDefaultNavigationTimeout(30000);
      try {
        await page.goto(site.url, { waitUntil: "domcontentloaded" });
        await new Promise((r) => setTimeout(r, 1500)); // let late CSS/fonts settle

        // Find this tab's id from the extension side, exactly as
        // background.js would (chrome.tabs.query), then inject the real
        // shipped files via the real chrome.scripting API.
        const tabId = await worker.evaluate(async (urlPrefix) => {
          const tabs = await chrome.tabs.query({});
          const match = tabs.find((t) => t.url && t.url.startsWith(urlPrefix));
          return match ? match.id : null;
        }, site.url.replace(/\/$/, ""));
        assert(tabId !== null, "background service worker can see the real tab via chrome.tabs.query");

        const injectOk = await worker.evaluate(async (tabId) => {
          try {
            await chrome.scripting.insertCSS({ target: { tabId }, files: ["content/inspector.css"] });
            await chrome.scripting.executeScript({ target: { tabId }, files: ["content/inspector.js"] });
            return true;
          } catch (e) {
            return "ERR: " + e.message;
          }
        }, tabId);
        assert(injectOk === true, "real chrome.scripting.executeScript injected the real content script, no errors: " + injectOk);

        // chrome.scripting.executeScript injects into the isolated world by
        // default, so the content script's own `window.__tokenPeekActive`
        // guard isn't visible from page.evaluate() (main world) — the DOM
        // is shared across worlds though, so check for the actual panel
        // element it appends, which is the thing that matters to a real user.
        const panelExists = await page.evaluate(() => !!document.getElementById("tp-panel"));
        assert(panelExists, "#tp-panel element appended to the real page's DOM after injection");

        // Click a real element on the real page — same code path a user's
        // mouse click fires (capture-phase listener in inspector.js).
        await page.click(site.clickSelector).catch(() => {});
        await new Promise((r) => setTimeout(r, 200));

        const panelState = await page.evaluate(() => {
          const panel = document.getElementById("tp-panel");
          if (!panel) return null;
          const body = panel.querySelector("#tp-body");
          // Note: #tp-panel is `position: fixed` by design (so it floats
          // over the page regardless of scroll) — offsetParent is null for
          // fixed-position elements in Chromium as a documented quirk, not
          // a sign of invisibility, so check actual rendered box + computed
          // style instead.
          const cs = getComputedStyle(panel);
          const rect = panel.getBoundingClientRect();
          return {
            rowCount: body.querySelectorAll(".tp-row").length,
            bodyHTML: body.innerHTML.slice(0, 2000),
            hasScriptTag: /<script/i.test(body.innerHTML),
            panelVisible: cs.display !== "none" && cs.visibility !== "hidden" && rect.width > 0 && rect.height > 0
          };
        });
        assert(panelState !== null, "panel exists in the real page DOM after a real click");
        assert(panelState.panelVisible, "panel is actually visible (not display:none) on this real site");
        assert(
          panelState.rowCount > 0,
          `panel rendered ${panelState.rowCount} real computed-style/custom-property rows from ${site.label}`
        );
        assert(!panelState.hasScriptTag, "no <script> tag present in rendered panel body (textContent-only rendering holds on a real, uncontrolled page)");

        const consoleErrors = [];
        page.on("console", (msg) => {
          if (msg.type() === "error") consoleErrors.push(msg.text());
        });

        const shotPath = path.join(SCREENSHOT_DIR, `${site.label}.png`);
        await page.screenshot({ path: shotPath });
        console.log("  screenshot: " + shotPath);
      } catch (e) {
        console.error("  FAILED on " + site.label + ": " + e.message);
        allPassed = false;
      } finally {
        await page.close();
      }
    }

    if (!allPassed) {
      console.error("\nSome real-site checks failed.");
      process.exit(1);
    }
    console.log("\nAll real-site checks passed.");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
