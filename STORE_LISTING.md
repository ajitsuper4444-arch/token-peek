# Chrome Web Store listing copy (draft)

Copy and screenshots below are ready. **Not submitted** — submission
itself needs the owner's $5 Chrome Web Store developer registration
(see README "Known blockers" #1), which is deliberately not done yet.

## Title
Token Peek — CSS & Design Token Extractor

## Summary (132 char max)
Hover any element to see its computed styles and CSS custom properties. Export as a Tailwind config or design-tokens JSON.

## Category
Developer Tools

## Description

Token Peek is a small, focused tool for developers and designers who
need to understand the CSS actually driving a page — their own, or
someone else's.

**How it works**
Click the Token Peek icon (or right-click → "Inspect with Token Peek"),
then click any element on the page. A panel shows its computed styles
(color, spacing, typography, shadows) and any CSS custom properties
(design tokens / CSS variables) in effect for that element — with the
real resolved value, not just the variable name.

**Why it's different from "view source"**
Reading a stylesheet by eye doesn't tell you what actually applies to
one specific element after cascade, inheritance, and every var()
resolves. Token Peek shows you the computed result for exactly what you
clicked.

**Free**
- Hover-to-inspect any element
- See computed styles and resolved CSS custom properties
- Click any value to copy it instantly
- Copy the full result as JSON

**Pro ($4/month)**
- One-click export as a ready-to-paste `tailwind.config.js` colors block
- Export as a design-tokens JSON file
- Priority email support

**Privacy**
Token Peek only runs when you ask it to, on the page you're looking at.
It never runs automatically and never reads your browsing history. Full
privacy policy: [link to privacy.html once hosted]

## Permissions justification (for the Store review form)
- `activeTab` — read the current tab's content only after the user
  clicks the icon or the context-menu item.
- `scripting` — inject the inspector UI into the page on that same
  explicit action.
- `storage` — remember Pro activation status locally.
- `contextMenus` — add the right-click "Inspect with Token Peek" item.

No host permissions are requested. No remote code is executed (all
logic ships inside the extension package; the only network call is a
single POST of an email address to our own verification endpoint, and
only when the user explicitly clicks "Activate" in the popup).

## Screenshots — captured (`dist/screenshots/`)
All four captured from the real, unpacked extension running against
real, unmodified third-party production CSS (Bootstrap 5.3.9 + Open
Props 1.7.23) — not mockups:
1. `real-css-bootstrap-openprops.png` — inspector panel open, showing
   both real computed properties and real resolved `--bs-*` custom
   properties
2. `popup-ui.png` — the toolbar popup: "Inspect this page" / "Upgrade"
   / Pro activation
3. `copy-value-feedback.png` — the green "copied" feedback after
   clicking a value row
4. `tailwind-export-pasted.png` — the real `buildTailwindSnippet()`
   output (fed with the real custom-property values the panel actually
   rendered) shown pasted as a `tailwind.config.js` block

Note: screenshot 4 required a Pro-entitled state — simulated locally
via `chrome.storage.local` for this screenshot only; it never touched
billing, Stripe, or any real account.

## Support email
GitHub Issues (https://github.com/ajitsuper4444-arch/token-peek/issues/new)
is the official public support channel — see `privacy.html`'s Contact
section. The owner does not want their personal email published on
public-facing pages or used for business communications without
explicit per-use approval, so no email address is set here. The Chrome
Web Store listing's own support-email field (a separate, not
necessarily public, Google-facing field) needs the owner's explicit
decision on what to put there when the Store submission happens — do
not fill it in with the owner's personal address without asking first.
