// Rebuilds the test-only extension copy at /tmp/tp-test-ext from the real
// repo files, every time it's called — so test runs can never silently use
// a stale copy again (that exact bug cost real debugging time earlier: the
// same-origin iframe feature appeared broken only because this copy hadn't
// been refreshed after a content/inspector.js change).
//
// The copy differs from the shipped extension in exactly one way: it adds
// the "tabs" permission and "<all_urls>" host_permissions, which exist
// ONLY so Puppeteer's automated tests can call chrome.scripting against an
// arbitrary tab without the real activeTab click-to-grant flow a human
// triggers in normal use. This patched manifest is never published,
// zipped for distribution, or committed outside this test helper.
const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.join(__dirname, "..", "..");
const TEST_EXT_PATH = "/tmp/tp-test-ext";

const FILES_TO_COPY = [
  "manifest.json",
  "background.js",
  "config.js",
  "content/inspector.js",
  "content/inspector.css",
  "popup/popup.html",
  "popup/popup.js",
  "icons/icon16.png",
  "icons/icon48.png",
  "icons/icon128.png"
];

function buildTestExtension() {
  for (const rel of FILES_TO_COPY) {
    const src = path.join(REPO_ROOT, rel);
    const dest = path.join(TEST_EXT_PATH, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "manifest.json"), "utf8"));
  manifest.name += " (TEST BUILD — tabs permission added only to drive automated E2E tests, never shipped)";
  manifest.permissions = Array.from(new Set([...(manifest.permissions || []), "tabs"]));
  manifest.host_permissions = ["<all_urls>"];
  fs.writeFileSync(path.join(TEST_EXT_PATH, "manifest.json"), JSON.stringify(manifest, null, 2));

  return TEST_EXT_PATH;
}

if (require.main === module) {
  const p = buildTestExtension();
  console.log(`Test extension rebuilt at ${p} from current repo files.`);
}

module.exports = { buildTestExtension, TEST_EXT_PATH };
