// Regenerates docs/screenshots/popup-ui.png from the real, current
// popup/popup.html, so the README's screenshot can never silently drift
// from the shipped UI copy (this replaced a stale, untracked screenshot
// that was missing a popup tip added later in the same day).
//
// This loads the popup's HTML/CSS as a plain page (not inside a real
// extension context), so chrome.* calls in popup.js will throw and are
// ignored — fine, since this only needs the static UI to render, not the
// button to function. The real popup's real click behavior is already
// covered end-to-end by test/test-user-journey.js.

const path = require("path");
const fs = require("fs");
const puppeteer = require("puppeteer");

const OUT_PATH = path.resolve(__dirname, "../docs/screenshots/popup-ui.png");

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    page.on("pageerror", () => {}); // expected: no chrome.* context here
    await page.setViewport({ width: 380, height: 300 });
    await page.goto("file://" + path.resolve(__dirname, "../popup/popup.html"), {
      waitUntil: "domcontentloaded"
    });
    await new Promise((r) => setTimeout(r, 200));

    const body = await page.$("body");
    const box = await body.boundingBox();
    await page.setViewport({ width: 380, height: Math.ceil(box.height) + 10 });

    fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
    await page.screenshot({ path: OUT_PATH });
    console.log("Wrote " + OUT_PATH);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
