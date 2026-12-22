# Launch announcement (ready to post, for the owner to send/post themselves)

Plain, truthful, no hype. Same framing as the landing page and README —
this is an early, unproven preview, not a finished commercial product,
and it says so. Suitable for Dev.to, a relevant subreddit, a Discord
dev channel, X/Bluesky, or anywhere else the owner chooses to post it
personally (posting itself needs the owner's own account/identity on
most of these platforms, which is exactly why this is left as a draft
rather than sent).

**Updated 2026-12-22**: revised for Chrome + Microsoft Edge (the
original version only mentioned Chrome). Current status: submitted to
the Microsoft Edge Add-ons store and awaiting Microsoft's review (not
yet live there); not yet submitted to the Chrome Web Store. A real
Edge install was tested today — it installs, activates, and shows
computed styles correctly. Don't post the "two one-click stores" framing
until at least one listing is actually live — see the two ready variants
below for the right one to use depending on what's true when you post.

---

## Short version — use now, before either store listing is live (X / Bluesky / Discord, ~450 chars)

I built Token Peek, a free Chrome + Microsoft Edge extension: hover or
click any element on a page to see its computed CSS styles and resolved
custom properties (design tokens) — the real value, not just the
variable name. Click any value (or "Copy JSON") to copy it instantly.
Early preview, manual install for now (2 minutes, works in both
browsers) — Edge Add-ons listing is submitted and in review:
https://token-peek.vercel.app

Feedback genuinely wanted — what's missing, what would make this worth
using daily: https://github.com/ajitsuper4444-arch/token-peek/issues

## Short version — use once the Edge listing goes live, swap in the real Store link

I built Token Peek, a free Chrome + Microsoft Edge extension: hover or
click any element on a page to see its computed CSS styles and resolved
custom properties (design tokens) — the real value, not just the
variable name. Click any value (or "Copy JSON") to copy it instantly.
Now on the Microsoft Edge Add-ons store: [paste the live Edge Store URL
here once approved]. Still manual install on Chrome for now (no Chrome
Web Store listing yet): https://token-peek.vercel.app

Feedback genuinely wanted: https://github.com/ajitsuper4444-arch/token-peek/issues

## Longer version (Dev.to / Reddit / forum post)

**Title:** Token Peek — a free Chrome + Edge extension for inspecting computed CSS and design tokens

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
skip. Built on Manifest V3 and standard WebExtensions APIs, so it works
the same way in both Chrome and Microsoft Edge.

It's free — hover/inspect, computed styles, resolved custom properties,
copy-any-value, and full JSON export all work with no payment, no
account, no sign-up. There's a Tailwind-config-export feature planned
for a future paid tier, but it isn't purchasable yet; I'm validating
whether this solves a real enough problem before building that out
further.

**Try it:** https://token-peek.vercel.app — 90-second demo, a 2-minute
manual install that works on both Chrome and Edge, and the download
link are all on that page. It's submitted to the Microsoft Edge Add-ons
store and awaiting review; not yet on the Chrome Web Store. Source is
public: https://github.com/ajitsuper4444-arch/token-peek

Genuinely want to know: does this save real time, what's missing, and
would a Tailwind config export be worth paying for? Bug reports,
feature requests, and "I'd pay for X" are all welcome as GitHub issues.

---

## Notes for the owner before posting

- Both versions are honest about "early preview" / store status — don't
  remove that framing to sound more finished than it is; it's also what
  the landing page itself says, so an inconsistent announcement would
  be the first thing a skeptical reader notices. Use the pre-approval
  short version until the Edge listing is actually live, then switch to
  the second short version and fill in the real Store link — don't
  claim a live Store listing before Microsoft actually publishes it.
- Posting to Reddit, Discord, X, or Bluesky needs *your* account on
  each platform — this session can't create accounts or post under your
  identity, per your own standing instructions. This file is the text
  to paste once you're signed in wherever you choose to post it.
- If you post to a specific subreddit or Discord server, skim that
  community's self-promotion rule first (most CSS/frontend dev
  communities allow it if framed as "I built this, feedback wanted,"
  which both versions above already are — but rules vary by server/sub
  and this file can't check that for you).
