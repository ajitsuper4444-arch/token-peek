# Launch announcement (ready to post, for the owner to send/post themselves)

Plain, truthful, no hype. Same framing as the landing page and README —
this is an early, unproven preview, not a finished commercial product,
and it says so. Suitable for Dev.to, a relevant subreddit, a Discord
dev channel, X/Bluesky, or anywhere else the owner chooses to post it
personally (posting itself needs the owner's own account/identity on
most of these platforms, which is exactly why this is left as a draft
rather than sent).

---

## Short version (X / Bluesky / Discord message, ~400 chars)

I built Token Peek, a free Chrome extension: hover or click any element
on a page to see its computed CSS styles and resolved custom properties
(design tokens) — the real value, not just the variable name. Click any
value (or "Copy JSON") to copy it instantly. Early preview, no Chrome
Web Store listing yet — manual install, 2 minutes:
https://token-peek.vercel.app

Feedback genuinely wanted — what's missing, what would make this worth
using daily: https://github.com/ajitsuper4444-arch/token-peek/issues

## Longer version (Dev.to / Reddit / forum post)

**Title:** Token Peek — a free Chrome extension for inspecting computed CSS and design tokens

I kept running into the same problem: a page's stylesheet doesn't tell
you what's actually applied to one specific element after cascade,
inheritance, and every `var()` resolves. DevTools' own panel gets you
there, but it's a lot of clicking through nested rules for something I
wanted at a glance, especially for CSS custom properties (design
tokens) — I wanted the *resolved* value, not just the variable name.

So I built **Token Peek**: click the toolbar icon (or right-click →
"Inspect with Token Peek"), then click any element. A panel shows its
computed styles and any CSS custom properties in effect, with the real
resolved value. Click any row to copy it, or "Copy JSON" for the whole
result. It also follows same-origin iframes, which most similar tools
skip.

It's free — hover/inspect, computed styles, resolved custom properties,
copy-any-value, and full JSON export all work with no payment, no
account, no sign-up. There's a Tailwind-config-export feature planned
for a future paid tier, but it isn't purchasable yet; I'm validating
whether this solves a real enough problem before building that out
further.

**Try it:** https://token-peek.vercel.app — 90-second demo, a 2-minute
manual install (no Chrome Web Store listing yet), and the download link
are all on that page. Source is public:
https://github.com/ajitsuper4444-arch/token-peek

Genuinely want to know: does this save real time, what's missing, and
would a Tailwind config export be worth paying for? Bug reports,
feature requests, and "I'd pay for X" are all welcome as GitHub issues.

---

## Notes for the owner before posting

- Both versions are honest about "early preview" / "not yet on the
  Chrome Web Store" — don't remove that framing to sound more finished
  than it is; it's also what the landing page itself says, so an
  inconsistent announcement would be the first thing a skeptical reader
  notices.
- Posting to Reddit, Discord, X, or Bluesky needs *your* account on
  each platform — this session can't create accounts or post under your
  identity, per your own standing instructions. This file is the text
  to paste once you're signed in wherever you choose to post it.
- If you post to a specific subreddit or Discord server, skim that
  community's self-promotion rule first (most CSS/frontend dev
  communities allow it if framed as "I built this, feedback wanted,"
  which both versions above already are — but rules vary by server/sub
  and this file can't check that for you).
