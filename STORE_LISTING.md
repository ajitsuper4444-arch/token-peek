# Chrome Web Store listing copy (draft)

Fill this in once the developer account exists (see README "Known
blockers" #1). Nothing here is published yet.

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

## Screenshots needed (not yet captured)
1. The inspector panel open on a real site, showing both computed
   properties and custom properties
2. The popup, showing "Inspect this page" / "Upgrade" / Pro activation
3. A before/after of copying a value
4. The Tailwind export output pasted into a real `tailwind.config.js`

## Support email
Needs a real address before submission — the placeholder in
`privacy.html` (`support@tokenpeek.example`) must be replaced.
