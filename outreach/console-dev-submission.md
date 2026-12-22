# Console.dev submission email

**Status: SENT** — 2026-12-22, to hello@console.dev, from the owner's
personal Gmail address (provided once, with explicit approval, for this
single send — redacted here and everywhere else in this repo per the
owner's instruction that it not be published or reused without approval
each time). Gmail message id `1a29d22582cbdb2d`. No reply yet; next
evidence snapshot should check for one.

Per Console.dev's own submission criteria (console.dev/selection-criteria):
a plain email to hello@console.dev, no account needed. Their site also
flags that the "Beta listings" track is for alpha/beta/pre-1.0 tools —
Token Peek's free features are a stable v1, so this is written as a
general submission rather than forcing the beta framing; if they come
back saying it doesn't fit beta, that's a fine, honest outcome.

---

**To:** hello@console.dev
**From:** [owner's personal address — redacted from this file]
**Subject:** Tool submission: Token Peek — CSS & design-token extractor (free, open source)

**Body:**

Hi Console team,

I'd like to submit Token Peek for consideration.

**What it is:** A free, open-source Chrome extension that lets you
hover and click any element on a webpage to see its real computed CSS
styles and resolved CSS custom properties (design tokens) — including
inside same-origin iframes — without opening devtools. Click any value
to copy it, or copy the whole result as JSON.

**The problem it solves:** Getting the *actual resolved value* of a CSS
custom property for a specific element usually means opening devtools,
finding the right rule, and tracing which `--variable` won. Token Peek
does that in one click, right on the page, which is especially useful
when working with design systems (Tailwind, Bootstrap, Open Props, or a
custom token setup) where the interesting values live in `--custom-properties`
rather than literal styles.

**Links:**
- Website / demo: https://token-peek.vercel.app
- GitHub (source, free download): https://github.com/ajitsuper4444-arch/token-peek
- 90-second demo video: https://token-peek.vercel.app/demo.mp4 (also embedded on the site)

It's not yet on the Chrome Web Store (manual install only for now — a
short zip-and-load-unpacked process, documented on the site and in the
README), and free-tier inspection/copy is fully functional. There's an
unreleased Pro tier (Tailwind-config / design-tokens export) that isn't
purchasable yet.

Happy to answer any questions.

Thanks,
Token Peek
[owner's personal address — redacted from this file]

---

Sent as drafted above, signed generically ("Token Peek") rather than
guessing the owner's name, since it wasn't provided. The actual sent
email did include the real address as the reply-to/sign-off, since a
reply address is unavoidable for someone to respond; it is only
redacted from this repository file, per the owner's instruction not to
publish it.
