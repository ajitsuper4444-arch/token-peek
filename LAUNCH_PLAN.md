# Launch & validation plan

Goal: find out, as cheaply and quickly as possible, whether real
developers want this — without personal outreach, paid ads, or an
ongoing content-creator commitment. This is a falsifiable test, not a
marketing campaign; the kill criteria at the bottom matter as much as
the launch steps.

## Phase 0 — a zero-cost, zero-new-account read *before* the Store fee

The Chrome Web Store fee and a billing account are both deliberately not
yet committed (per the owner's explicit instruction to validate first).
Everything below needs neither — it's a genuine demand signal obtainable
today, using only what already exists (the live site, the GitHub repo,
the already-built extension ZIP already delivered to the owner):

1. **"Show HN" / relevant-subreddit post pointing at the GitHub repo**,
   with plain "load unpacked" install instructions (the real, working
   ZIP, not a promise) — this is public content the owner posts once,
   not outreach to any specific person. The real test: do strangers
   bother to manually side-load an unpacked extension for this? That's
   a *higher* bar than a one-click Store install, so a positive signal
   here is strong evidence; a weak one isn't yet conclusive (some real
   interest is filtered out by the extra friction of manual installation).
2. **Free traffic signal on the live landing page** — Vercel's Web
   Analytics add-on would show real visitor counts with no code change,
   but enabling it is a billing-adjacent toggle on the account, so this
   stays a recommendation for the owner to flip on (Project → Analytics
   → Enable) rather than something done automatically here.
3. **GitHub signal**: stars/clones/forks on the public repo cost nothing
   to watch and are a (weak but free) proxy for developer interest.

A clear negative here (near-zero engagement after a genuine post) is
itself useful: it suggests the $5 Store fee and a billing account would
be spent testing a question Phase 0 already answered. A positive signal
is the actual justification for spending the $5 and setting up billing
— not enthusiasm alone.

## Pre-launch checklist (owner actions, see README "Known blockers")
- [ ] GitHub repo created, code pushed
- [ ] Vercel project created from that repo, deployed to a free-tier URL
- [ ] `config.js` updated with the real deployed URL
- [ ] Chrome Web Store developer account created ($5, one-time, owner's own payment)
- [ ] Billing account created (Stripe — invite-only in India, registered
      business needed for international sales — or a Merchant-of-Record
      built for unregistered Indian individuals, e.g. Dodo Payments; see
      README "Known blockers" #2), payment link created, wired in
- [ ] Real support email set, replacing the placeholder in `privacy.html`
- [ ] Screenshots captured per `STORE_LISTING.md`
- [ ] Extension submitted for Chrome Web Store review (typically a few days to ~1-2 weeks for a new, low-permission listing)

## Distribution — bounded, self-service, no personal outreach

All of the following are one-time or low-frequency public posts, not
ongoing content creation, and none involve contacting any specific
person or business directly:

1. **Chrome Web Store organic discovery** (the one validated channel) —
   passive once listed; requires nothing further.
2. **One Product Hunt launch**, timed for a weekday. Needs: a tagline,
   the screenshots above, and a first comment explaining the "why" from
   the maker. This is public content, not personal outreach.
3. **One or two relevant subreddit posts** (r/webdev, r/Frontend, r/css,
   r/web_design — pick based on each subreddit's self-promotion rules at
   the time; some require a minimum account karma/age or a specific day
   for "share your project" threads — check and follow each community's
   own rules rather than posting around them).
4. **Basic on-page SEO** on the landing page for terms like "CSS
   variable inspector", "design token extractor chrome extension",
   "export CSS custom properties tailwind" — already reflected in
   `index.html`'s title/description; no ongoing content calendar needed.
5. **Dev.to / Hashnode cross-post** (optional, same effort tier as #3):
   a short "why I built this" post, which doubles as #4's SEO content
   living on a second domain.

Total active effort: a few hours across one or two weeks, once, not a
recurring commitment — consistent with "no full-time content creator."

## What counts as a real signal (decide in advance, before launch)

- **Floor to take seriously at all**: 50+ installs in the first 30 days
  with no paid promotion. Below this, the honest read is "no real pull,"
  not "needs more marketing."
- **Pro-conversion checkpoint**: at least 1 real paying Pro customer
  within 60 days of listing. Given the research basis (CSS Scan-style
  tools: real but modest revenue; most comparable extensions monetize
  weakly), zero conversions after a genuine, well-distributed launch is
  itself a meaningful data point, not a sign to simply wait longer.
- **Engagement quality**: are install numbers accompanied by actual
  reviews/feedback, or installs-with-immediate-uninstall (visible via
  Chrome Web Store's own analytics once listed)? The latter means the
  idea doesn't hold up on contact with real use, whatever the install
  count says.

## Kill / double-down decision point (set a date, don't let this drift)

At 60 days post-listing:
- **Double down** if: 50+ installs AND at least 1 Pro conversion AND
  qualitative feedback suggests a clear, repeatable "why I'd pay for
  this" reason. Then: consider a second, adjacent developer-tool
  extension using the same distribution playbook, cross-promoted from
  this one.
- **Iterate once** if: good installs but zero Pro interest — the free
  tier may be solving the whole problem already; consider a different
  Pro feature (not just more marketing of the same one).
- **Stop and report honestly** if: installs stay under the 50 floor
  despite the full distribution plan above being executed. That's the
  research's own prediction (modest ceiling for unproven niches) playing
  out, not a reason to push harder on the same approach — per the whole
  point of this project, a negative result here should be reported as
  one, not argued around.
