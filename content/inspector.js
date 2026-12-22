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
    "color", "background-color", "background-image", "font-family", "font-size",
    "font-weight", "font-style", "line-height", "letter-spacing", "text-align",
    "text-decoration-line", "text-transform", "white-space", "padding", "margin",
    "border-radius", "border", "border-width", "border-style", "border-color",
    "outline", "box-shadow", "display", "position", "top", "right", "bottom",
    "left", "z-index", "width", "height", "min-width", "max-width", "min-height",
    "max-height", "gap", "flex-direction", "flex-wrap", "justify-content",
    "align-items", "grid-template-columns", "grid-template-rows", "overflow",
    "cursor", "opacity", "transform", "transition", "object-fit", "aspect-ratio",
    "vertical-align", "list-style-type", "filter", "backdrop-filter"
  ];

  // Collect every custom property (--foo) declared in any same-origin
  // stylesheet of the given document. Cached per-document so a same-origin
  // iframe's own stylesheets are scanned separately from the top page's.
  const customPropNamesByDoc = new WeakMap();
  function collectCustomPropertyNames(doc) {
    if (customPropNamesByDoc.has(doc)) return customPropNamesByDoc.get(doc);
    const names = new Set();
    for (const sheet of Array.from(doc.styleSheets)) {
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
    const list = Array.from(names);
    customPropNamesByDoc.set(doc, list);
    return list;
  }

  // Recursively find every iframe document Token Peek can actually reach.
  // A cross-origin iframe throws on .contentDocument access (or returns an
  // inaccessible document) — caught and skipped silently. Chrome's own
  // sandboxing is what enforces this, not anything Token Peek does, so
  // cross-origin iframes stay unsupported by design rather than by bug.
  function findAccessibleFrameDocuments(root) {
    const found = [];
    for (const frame of Array.from(root.querySelectorAll("iframe"))) {
      let doc;
      try {
        doc = frame.contentDocument;
      } catch (e) {
        continue;
      }
      if (!doc) continue;
      found.push(doc);
      found.push(...findAccessibleFrameDocuments(doc));
    }
    return found;
  }

  function inspect(el) {
    const view = el.ownerDocument.defaultView || window;
    const cs = view.getComputedStyle(el);
    const customPropNames = collectCustomPropertyNames(el.ownerDocument);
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
    <div id="tp-body"><em style="color:#9aa0ad">Hover to highlight, click any element on the page…</em></div>
    <div class="tp-actions" style="display:none" id="tp-actions">
      <button id="tp-copy-json" title="Copy all results as JSON">Copy JSON</button>
      <button id="tp-copy-tw" class="tp-primary" title="Requires Pro">Export Tailwind (Pro)</button>
    </div>
  `;
  document.documentElement.appendChild(panel);

  let lastResult = null;
  let hovered = null;

  // Same-origin iframes get their own hover/click listeners (events never
  // cross a document boundary on their own), plus a locally-injected copy
  // of the hover-outline style, since insertCSS from the background page
  // only reaches the top frame. Cross-origin iframes are left untouched —
  // Chrome's own sandboxing makes them unreachable here, not a bug.
  const HOVER_STYLE = ".tp-hover-outline{outline:2px solid #6366f1 !important;outline-offset:-1px !important;cursor:crosshair !important;}";
  function ensureHoverStyle(doc) {
    if (doc.getElementById("tp-hover-style")) return;
    const style = doc.createElement("style");
    style.id = "tp-hover-style";
    style.textContent = HOVER_STYLE;
    (doc.head || doc.documentElement).appendChild(style);
  }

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
        vEl.title = "Click to copy";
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

  // Attach to the top document plus every same-origin iframe document we
  // can reach, recursively. A page's iframes can change after load (lazy
  // ads, dynamically-added embeds), so this is re-run on an interval while
  // active rather than only once at injection time.
  const attachedDocs = new Set();
  function attach(doc) {
    if (attachedDocs.has(doc)) return;
    attachedDocs.add(doc);
    doc.addEventListener("mouseover", onMouseOver, true);
    doc.addEventListener("click", onClick, true);
    if (doc !== document) ensureHoverStyle(doc);
  }
  function rescanFrames() {
    attach(document);
    for (const doc of findAccessibleFrameDocuments(document)) attach(doc);
  }
  rescanFrames();
  const frameRescanTimer = setInterval(rescanFrames, 2000);

  function teardown() {
    clearInterval(frameRescanTimer);
    for (const doc of attachedDocs) {
      doc.removeEventListener("mouseover", onMouseOver, true);
      doc.removeEventListener("click", onClick, true);
    }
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
