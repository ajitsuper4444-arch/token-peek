// Functional test: runs the EXACT extraction logic from content/inspector.js
// against a real Chromium engine (via puppeteer), against a known test page,
// and asserts the output is correct. This is the part of the extension most
// likely to have subtle bugs (custom-property resolution via getComputedStyle),
// so it's worth a real-browser check rather than just a syntax check.
const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

(async () => {
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  const testPageUrl = "file://" + path.join(__dirname, "test-page.html");
  await page.goto(testPageUrl);

  // Extract the two functions from inspector.js by source, so the test
  // exercises the real shipped code, not a re-implementation.
  const src = fs.readFileSync(path.join(__dirname, "../content/inspector.js"), "utf8");
  const collectFn = src.match(/function collectCustomPropertyNames\(\) \{[\s\S]*?\n  \}/)[0];
  const inspectFn = src.match(/function inspect\(el\) \{[\s\S]*?\n  \}/)[0];

  const result = await page.evaluate(
    (collectFnSrc, inspectFnSrc) => {
      eval(collectFnSrc);
      eval(inspectFnSrc);
      const COMMON_PROPS = [
        "color", "background-color", "font-family", "font-size", "font-weight",
        "line-height", "letter-spacing", "padding", "margin", "border-radius",
        "border", "box-shadow", "display", "gap"
      ];
      const customPropNames = collectCustomPropertyNames();
      const el = document.getElementById("target");
      return inspect(el);
    },
    collectFn,
    inspectFn
  );

  await browser.close();

  // ---- Assertions ----
  const checks = [
    ["vars.--brand-primary resolves", result.vars["--brand-primary"] === "#6366f1"],
    ["vars.--brand-radius resolves", result.vars["--brand-radius"] === "12px"],
    ["vars.--spacing-md resolves", result.vars["--spacing-md"] === "16px"],
    ["props.background-color picked up (via var())", /99, 102, 241/.test(result.props["background-color"] || "")],
    ["props.border-radius picked up (via var())", result.props["border-radius"] === "12px"],
    ["props.font-family picked up", (result.props["font-family"] || "").includes("Georgia")],
    ["props.font-weight picked up", result.props["font-weight"] === "700"],
    ["props.box-shadow picked up", (result.props["box-shadow"] || "").length > 0],
  ];

  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
    if (!ok) failed++;
  }
  console.log("\nFull extracted result:", JSON.stringify(result, null, 2));

  if (failed > 0) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll checks passed.");
})();
