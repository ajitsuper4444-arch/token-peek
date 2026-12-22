# Chrome Web Store listing package (ready to copy-paste)

Copy, privacy disclosures, and screenshots below are all ready.
**Not submitted.** Submission itself needs the owner's $5 Chrome Web
Store developer registration (a real, one-time, Google-charged fee —
see `README.md`'s "Known blockers" #1 and `HANDOVER.md` §7), which this
project is not authorized to pay. Nothing below requires payment to
prepare; only the actual submit step does.

## Store listing tab

### Title
Token Peek — CSS & Design Token Extractor

### Summary (132 char max — this is the one-line blurb shown in search results)
Hover any element to see its computed styles and CSS custom properties. Copy any value or the whole result as JSON — free.
*(124 characters — within the limit.)*

### Category
Developer Tools

### Language
English

### Description (the long-form listing body)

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
clicked — including inside same-origin iframes, which most inspection
tools skip entirely.

**Free**
- Hover-to-inspect any element
- See computed styles and resolved CSS custom properties
- Follows same-origin iframes, scanning their own stylesheets separately
- Click any value to copy it instantly
- Copy the full result as JSON

**Pro ($4/month — not yet available for purchase)**
- One-click export as a ready-to-paste `tailwind.config.js` colors block

(Support for free and Pro alike is via GitHub Issues — see below — not a Pro-exclusive perk.)

**Privacy**
Token Peek only runs when you ask it to, on the page you're looking at.
It never runs automatically and never reads your browsing history.
Full privacy policy: https://token-peek.vercel.app/privacy.html

**This is an early, unproven preview** — not yet widely used. Feedback
(bug reports, feature requests, or "I'd pay for X") is genuinely
wanted: https://github.com/ajitsuper4444-arch/token-peek/issues/new

---

## Privacy practices tab (the Store's actual required disclosure fields)

### Single purpose description
Token Peek has one job: when the user explicitly asks it to, it reads
the computed CSS styles and CSS custom properties of one element on
the current page and displays them in an on-page panel, so the user can
copy them. It does nothing else — no browsing-history access, no
background activity, no data collection beyond that one on-demand
inspection.

### Permission justifications (per-permission, as the Store form asks)
- **activeTab** — read the current tab's content only after the user
  clicks the toolbar icon or the right-click "Inspect with Token Peek"
  menu item. Not used at any other time.
- **scripting** — inject the on-page inspector panel into the page on
  that same explicit user action. Never runs on page load.
- **storage** — remember, locally in the browser, whether this install
  has an activated Pro subscription (so the popup doesn't have to
  re-check on every use). No page content or browsing data is stored.
- **contextMenus** — add the one right-click entry point, "Inspect with
  Token Peek."

No host permissions are requested, and no broader access is requested
than these four narrow, purpose-specific permissions.

### Remote code
None. All logic ships inside the extension package reviewed by the
Store. The only network call the extension ever makes is a single POST
of an email address to Token Peek's own `/api/verify-license` endpoint,
and only when a user explicitly clicks "Activate" in the Pro-activation
section of the popup — this is a data request/response, not remotely
hosted or remotely executed code.

### Data usage disclosure (what to check in the Store form's checkboxes)
**Data collected:** None of the standard categories (personally
identifiable information, health info, financial info, authentication
info, personal communications, location, web browsing activity, user
activity, or website content) are collected, stored, or transmitted by
Token Peek, **except**: if a user explicitly activates Pro, the single
email address they type is transmitted once to Token Peek's own
verification endpoint to check Stripe subscription status, and is not
stored beyond that one check.

**Certification statements this listing can truthfully check:**
- ✅ I do not sell or transfer user data to third parties, outside of
  the approved use cases.
- ✅ I do not use or transfer user data for purposes that are unrelated
  to my item's single purpose.
- ✅ I do not use or transfer user data to determine creditworthiness or
  for lending purposes.

### Privacy policy URL
https://token-peek.vercel.app/privacy.html (live, hosted, publicly
reachable — confirmed serving correctly as of this report).

---

## Screenshots (store-assets/screenshots/ — all four exactly 1280×800 PNG,
## the Chrome Web Store's required screenshot size, full bleed, no padding)

All four captured today directly from the real, unpacked extension
running in a real Chromium — not mockups, not hand-edited, not a copy
of the source rewritten for appearance — against real, unmodified
third-party production CSS (Bootstrap 5.3.9 + Open Props 1.7.23) and a
real same-origin iframe. Verified with `node test/capture-store-screenshots.js`
(script committed — re-run it any time the UI changes, to regenerate
screenshots that can't silently drift from the shipped product):

1. **`01-inspect-panel-bootstrap.png`** — the inspector panel open on a
   real Bootstrap button, showing real computed styles and real
   resolved `--bs-*` custom properties (784 real rows rendered).
2. **`02-copy-feedback.png`** — the exact same state, mid-click, showing
   the real green "copied" flash on the `color` value row.
3. **`03-popup-ui.png`** — the real toolbar popup: "Inspect this page,"
   the right-click tip, the collapsed Pro-activation section, and the
   feedback link — exactly as shipped, nothing composited or staged.
4. **`04-same-origin-iframe.png`** — a real, differentiated capability:
   inspecting an element inside a same-origin `<iframe>` with its own,
   separate stylesheet (34 real rows, visibly different values —
   purple/`rgb(124,58,237)` — from the top page's blue Bootstrap theme,
   proving the frame's own stylesheet was read independently).

**Deliberately not included:** a Tailwind-export/Pro screenshot. Pro
isn't purchasable yet, and showing it would risk implying a feature is
available for purchase when it isn't — the earlier draft of this file
had one (simulated locally via `chrome.storage.local`, never touching
real billing), but it's been dropped from the actual submission set for
that reason. It can be added back once Pro billing is real.

*(Superseded screenshots: `store-assets/screenshots/real-css-bootstrap-openprops.png`,
`popup-ui.png`, `copy-value-feedback.png`, `real-css-button-click.png`, and
`tailwind-export-pasted.png` were captured earlier at non-Store-compliant
sizes (800×600 / 1000×700 / 380×420) for use in `README.md` and are kept
for that purpose — they are not part of this Store submission package.)*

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
