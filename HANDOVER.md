# Token Peek — Handover Report

**Date:** 2026-12-22
**Status:** V1.0.0, feature-frozen, publicly live. Not yet on the Chrome Web Store (see Known limitations).

This is the single-document handover for the project: what's live, what's been verified, what's
left, and who needs to do what next. `README.md` has the full day-by-day history (audit findings,
distribution attempts, evidence log); this file is the operational summary.

---

## 1. Where everything is

| What | Where |
|---|---|
| Production landing page | **https://token-peek.vercel.app** |
| Downloadable release (.zip) | **https://token-peek.vercel.app/token-peek-extension.zip** |
| GitHub repository | **https://github.com/ajitsuper4444-arch/token-peek** (public, `main` branch) |
| Hosting | Vercel, project `token-peek`, team `examsolves` (separate from `xyrello`/`examsolves`/`neetjeerankpredictor` — none of those were touched) |
| Demo video | https://token-peek.vercel.app/demo.mp4 (90 seconds, real screen-captured usage, not staged) |
| Privacy policy | https://token-peek.vercel.app/privacy.html |
| Distribution so far | PR #168 (`gendotnew/chrome-extensions`), Issue #307 (`awesome-css-group/awesome-css`) — both open, unmerged, 0 comments as of this report |

## 2. What's genuinely complete (verified today, not assumed)

- **The product.** Hover/click inspection, custom-property resolution, same-origin iframe
  support, "Copy any value," and "Copy JSON" all work. 37/37 fast unit/integration tests pass.
- **A real bug fixed:** `manifest.json` — the one file Chrome actually shows a user before they
  install — still claimed JSON export was a paid feature. It isn't; only the Tailwind export is
  Pro-gated. Fixed, and the version bumped from `0.1.0` to `1.0.0` to match the "V1, done" status.
- **The actual downloadable zip, not just source files.** Added `test/verify-release-zip.js`,
  which unzips the real `token-peek-extension.zip` (unmodified manifest) into a clean temp
  directory, loads it into a real Chromium exactly as "Load unpacked" would, and drives the whole
  install → inject → hover/click → inspect → Copy JSON flow against it. All checks pass. This is
  the test that would have caught the manifest bug above if it had existed before today.
- **The production deployment, not just local files.** Fetched the live site directly: landing
  page text is accurate and matches the fixed free/Pro copy; the live `.zip` download is
  **byte-for-byte identical** (SHA-256 verified) to the freshly rebuilt, freshly tested zip; the
  demo video serves correctly (200, `video/mp4`, correct size); the privacy policy serves
  correctly and contains no email address; all three README screenshots render with real pixel
  dimensions (not broken links).
- **Documentation accuracy pass.** Found and fixed several stale claims in `README.md` that would
  have misled anyone picking this project up: a "config.js has placeholder URLs" note that was
  no longer true, a project-file list missing half the actual test files, and two "Known
  blockers" entries marked as still-blocked when they'd actually been resolved earlier the same
  day (GitHub repo topics/description, and the PR-to-a-third-party-repo restriction).
- **First-time user experience reviewed.** Install steps (landing page and README, worded
  identically) are a plain 6-step list assuming no prior familiarity with the product. The popup
  UI leads with one clear action ("Inspect this page"), mentions the right-click alternative, and
  keeps Pro-related UI visually de-emphasized and collapsed so it doesn't confuse a free user.
  No gaps found that needed fixing.
- **Privacy/safety standing rules held throughout:** no personal email published anywhere
  public-facing; no DNS changes; no spending; Xyrello/ExamSolves/NEET-JEE untouched.

## 3. Verified test results

```
npm test                 → 37/37 passing (extraction logic, same-origin iframes, full user
                            journey against a patched test-build, billing/entitlement API,
                            mocked-Stripe entitlement checks — no real/test Stripe account used)
npm run test:real-site   → real extraction code (not a copy) against 7 live third-party sites/
                            frameworks (Bootstrap, Open Props, Tailwind's own site, github.com,
                            w3schools.com iframes, a Shadow-DOM web component, linear.app) —
                            previously run 2026-12-22, see README's "Real-world compatibility
                            testing" section for the full per-site results table
npm run test:release-zip → NEW. The actual shipped .zip, unmodified manifest, loaded in a real
                            Chromium exactly as a user would ("Load unpacked"). Confirms: zip
                            structure, manifest correctness (no test-only permissions leaked
                            into it, description length/accuracy), the extension actually loads
                            without error, injection works, a real click produces real computed-
                            style output (756 rows on the test fixture), and Copy JSON writes
                            valid parseable JSON. All checks pass.
```

Production fetch verification (not a local test — done live against `token-peek.vercel.app`):
zip SHA-256 matches the locally rebuilt/tested zip exactly; demo video, privacy policy, and all
three README screenshots all serve correctly.

## 4. Known limitations (honest, not glossed over)

- **Not on the Chrome Web Store.** Requires a $5 one-time developer registration, charged by
  Google directly — I'm not authorized to spend money. Install is manual ("Load unpacked") until
  the owner does this. `STORE_LISTING.md` has the listing copy ready to paste in when that
  happens.
- **Pro billing isn't wired up.** The Tailwind-export feature's UI exists but there's no way to
  actually pay for it. Blocked on a business decision only the owner can make: Stripe is
  invite-only in India and requires a registered business for international card payments; Dodo
  Payments/Polar/Creem are built for unregistered individuals selling internationally and are the
  recommended alternative. See `README.md`'s "Known blockers" #2 for the full detail and the
  specific code change needed once a provider is chosen.
- **No confirmed real-world demand signal yet.** As of the last evidence snapshot: 2 lifetime
  Dev.to reads, 0 GitHub stars/forks/issues, 0 Pro-interest signals. This is a small, early
  sample on one platform, not a verdict either way — see `README.md`'s evidence log for the full,
  honestly-reported history. (Per the owner's latest instruction, active distribution-experiment
  monitoring has been stopped — the 7 scheduled daily check-ins were deleted — in favor of
  finishing and handing over the product itself.)
- **Product scope limitations, by design, not bugs:** cross-origin iframes and open Shadow DOM
  subtrees aren't inspectable (browser sandboxing + a deliberate choice not to request broader
  host permissions); the computed-properties list (~50 properties) is curated, not an exhaustive
  CSSOM dump.
- **PR #168 and Issue #307 are both still open and unmerged** as of this report — track their own
  outcomes going forward; neither should ever be described as an "accepted listing" until a
  maintainer actually merges/approves it.

## 5. Deployment instructions (for the next person, or future-you)

- **Landing page / API:** auto-deploys from `main` on every push via Vercel's GitHub integration.
  No manual deploy step. Project: `token-peek` under the `examsolves` Vercel team.
- **The extension zip is not auto-built.** After any change to `manifest.json`, `background.js`,
  `config.js`, `content/`, `popup/`, or `icons/`, rebuild it manually and commit the result:
  ```
  rm -f token-peek-extension.zip
  zip -r token-peek-extension.zip manifest.json background.js config.js content/ popup/ icons/
  npm run test:release-zip   # confirms the rebuilt zip actually works before you push it
  ```
- **Chrome Web Store submission** (once the owner creates the $5 developer account): use
  `STORE_LISTING.md` for the listing copy, and the same `token-peek-extension.zip` as the
  package. The four screenshots it references are not yet captured (open item, see below).
- **Billing activation** (once the owner picks a provider): set the relevant API key as a Vercel
  environment variable for the `token-peek` project, and update `api/verify-license.js` if
  switching away from Stripe's API shape. No code changes needed for Stripe itself — the fail-
  closed verification logic is already written and tested against a mocked Stripe account.

## 6. Maintenance instructions

- **V1 is feature-frozen.** Per explicit instruction, only a real, material defect reported by an
  actual user should trigger a code change — not redesigns, not speculative features.
- **Before any release-affecting change:** run `npm test` (fast, every time) and
  `npm run test:release-zip` (before actually shipping a new zip — it catches exactly the class
  of bug found today, a difference between source and what's actually in the shipped package).
- **The evidence log in `README.md`** is append-only and dated — keep that pattern if anything
  further gets logged, so the history stays honest and auditable.
- **Standing rules that remain in force regardless of who continues this project:** never publish
  the owner's personal email anywhere public-facing or use it for new business communication
  without fresh explicit approval each time; no DNS changes to the `xyrello.com` domain; no
  changes to Xyrello/ExamSolves/NEET-JEE; no paid services/accounts without explicit authorization.

## 7. Unfinished items — need the owner's decision or action

1. **Chrome Web Store developer registration** ($5, one-time, Google-charged) — only the owner
   can pay this.
2. **Billing provider decision** (Stripe via a registered business vs. Dodo Payments/Polar/Creem
   for an unregistered individual selling internationally) — a business/legal choice, not a
   technical one; the code is ready to adapt either way.
3. **Four Store-listing screenshots** (per `STORE_LISTING.md`) — not yet captured; low effort,
   can be done anytime, doesn't block anything else.
4. **A real support email** — `privacy.html` currently and deliberately points to GitHub Issues
   instead of a placeholder address, per the explicit instruction never to publish a fake one.
   Swap it in once a real one exists.
5. **PR #168 / Issue #307 outcomes** — outside anyone's control; just needs occasional checking,
   not active daily monitoring.
6. **Whether to keep pursuing distribution at all** — the owner's most recent instruction paused
   the formal validation experiment in favor of completing the product; if/when distribution work
   resumes, `README.md`'s evidence log and "Known blockers" list are the starting point.
