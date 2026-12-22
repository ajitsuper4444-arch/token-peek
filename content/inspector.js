// Token Peek — on-demand page inspector.
// Injected only when the user clicks the toolbar icon or the context-menu
// item (see background.js). Runs once, cleans up its own listeners/DOM
// when closed, and never persists anything to the page.
(function () {
  if (window.__tokenPeekActive) {
    // Already running on this page (e.g. user clicked the icon twice) —
    // just bring the panel to front rather than double-inject.
    window.__tokenPeekActive.toast && window.__tokenPeekActive.toast();
    return;
  }

  const COMMON_PROPS = [
    "color", "background-color", "font-family", "font-size", "font-weight",
    "line-height", "letter-spacing", "padding", "margin", "border-radius",
    "border", "box-shadow", "display", "gap"
  ];

  // Collect every custom property (--foo) declared in any same-origin
  // stylesheet on the page, once, up front.
  function collectCustomPropertyNames() {
    const names = new Set();
    for (const sheet of Array.from(document.styleSheets)) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch (e) {
        continue; // cross-origin stylesheet — can't read it, skip quietly
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (rule.style) {
          for (let i = 0; i < rule.style.length; i++) {
            const prop = rule.style.item(i);
            if (prop.startsWith("--")) names.add(prop);
          }
        }
      }
    }
    return Array.from(names);
  }

  const customPropNames = collectCustomPropertyNames();

  function inspect(el) {
    const cs = getComputedStyle(el);
    const data = {};
    for (const p of COMMON_PROPS) {
      const v = cs.getPropertyValue(p);
      if (v && v !== "none" && v !== "normal" && v !== "0px" && !/^0px none/.test(v)) {
        data[p] = v.trim();
      }
    }
    const vars = {};
    for (const name of customPropNames) {
      const v = cs.getPropertyValue(name);
      if (v && v.trim()) vars[name] = v.trim();
    }
    return { props: data, vars };
  }

  function buildTailwindSnippet(vars) {
    // Escape single quotes and backslashes so an unusual value (an
    // apostrophe in a font name, say) can't produce invalid JS in the
    // pasted-into-your-project output.
    const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const lines = Object.entries(vars).map(
      ([k, v]) => `        '${esc(k.replace(/^--/, ""))}': '${esc(v)}',`
    );
    return `// theme.extend.colors / spacing — adjust the bucket per token\nmodule.exports = {\n  theme: {\n    extend: {\n      colors: {\n${lines.join("\n")}\n      }\n    }\n  }\n}`;
  }

  // ---- UI ----
  const panel = document.createElement("div");
  panel.id = "tp-panel";
  panel.innerHTML = `
    <span class="tp-close" title="Close Token Peek">&times;</span>
    <h3>Token Peek</h3>
    <div id="tp-body"><em style="color:#9aa0ad">Click any element on the page…</em></div>
    <div class="tp-actions" style="display:none" id="tp-actions">
      <button id="tp-copy-json">Copy JSON</button>
      <button id="tp-copy-tw" class="tp-primary">Export Tailwind (Pro)</button>
    </div>
  `;
  document.documentElement.appendChild(panel);

  let lastResult = null;
  let hovered = null;

  function onMouseOver(e) {
    if (panel.contains(e.target)) return;
    if (hovered) hovered.classList.remove("tp-hover-outline");
    hovered = e.target;
    hovered.classList.add("tp-hover-outline");
  }

  // Built via DOM APIs (not innerHTML) on purpose: a CSS custom property's
  // raw value is not restricted to valid-CSS-token content — a page could
  // declare `--x: "</span><img src=x onerror=...>"` and have it come back
  // verbatim from getComputedStyle. Using textContent here means that
  // string can never be parsed as markup inside our own panel, whatever
  // it contains.
  function renderResult(result) {
    lastResult = result;
    const body = panel.querySelector("#tp-body");
    body.textContent = "";
    const rows = [
      ...Object.entries(result.props),
      ...Object.entries(result.vars)
    ];
    if (!rows.length) {
      const em = document.createElement("em");
      em.style.color = "#9aa0ad";
      em.textContent = "No notable styles found on that element.";
      body.appendChild(em);
    } else {
      for (const [k, v] of rows) {
        const row = document.createElement("div");
        row.className = "tp-row";
        const kEl = document.createElement("span");
        kEl.className = "tp-k";
        kEl.textContent = k;
        const vEl = document.createElement("span");
        vEl.className = "tp-v";
        vEl.textContent = v;
        vEl.dataset.copy = v;
        row.appendChild(kEl);
        row.appendChild(vEl);
        body.appendChild(row);
      }
    }
    panel.querySelector("#tp-actions").style.display = rows.length ? "flex" : "none";
  }

  function onClick(e) {
    if (panel.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    renderResult(inspect(e.target));
  }

  panel.addEventListener("click", (e) => {
    const copyTarget = e.target.closest(".tp-v");
    if (copyTarget) {
      navigator.clipboard.writeText(copyTarget.dataset.copy).catch(() => {});
      copyTarget.style.color = "#34d399";
      setTimeout(() => (copyTarget.style.color = ""), 400);
      return;
    }
    if (e.target.id === "tp-copy-json" && lastResult) {
      navigator.clipboard.writeText(JSON.stringify(lastResult, null, 2)).catch(() => {});
    }
    if (e.target.id === "tp-copy-tw" && lastResult) {
      chrome.storage.local.get(["tpProActive", "tpProCheckedAt"], (res) => {
        const fresh = Date.now() - (res.tpProCheckedAt || 0) < 24 * 60 * 60 * 1000;
        if (res.tpProActive && fresh) {
          navigator.clipboard.writeText(buildTailwindSnippet(lastResult.vars)).catch(() => {});
        } else {
          // Not entitled (or the cached check is stale) — ask the
          // background page to open the upgrade tab (it owns the config
          // and the tabs API; the content script deliberately doesn't
          // need either).
          chrome.runtime.sendMessage({ action: "openUpgradeTab" });
        }
      });
    }
    if (e.target.classList.contains("tp-close")) {
      teardown();
    }
  });

  document.addEventListener("mouseover", onMouseOver, true);
  document.addEventListener("click", onClick, true);

  function teardown() {
    document.removeEventListener("mouseover", onMouseOver, true);
    document.removeEventListener("click", onClick, true);
    if (hovered) hovered.classList.remove("tp-hover-outline");
    panel.remove();
    window.__tokenPeekActive = null;
  }

  window.__tokenPeekActive = {
    teardown,
    toast: () => {
      panel.style.outline = "2px solid #818cf8";
      setTimeout(() => (panel.style.outline = ""), 300);
    }
  };
})();
