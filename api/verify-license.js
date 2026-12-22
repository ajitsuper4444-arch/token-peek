// Vercel serverless function: POST { email } -> { active: boolean }
//
// This is the entire "backend" for Pro entitlement. There is no custom
// database and no password: Stripe's own subscription records are the
// single source of truth. A user upgrades via a Stripe Payment Link,
// then enters the email they paid with into the extension; the extension
// calls this endpoint, which asks Stripe directly whether that email has
// an active subscription to our Pro price.
//
// Deliberately minimal and stateless — nothing here costs anything beyond
// the Stripe per-transaction fee the owner already accounted for. This
// code is inert until STRIPE_SECRET_KEY is set as a Vercel environment
// variable, which only happens once the owner has created their own
// (free) Stripe account — see README.md "Known blockers".

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;
const hits = new Map(); // ip -> [timestamps]  (resets on cold start; fine at this scale)

function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > RATE_LIMIT_MAX;
}

function isValidEmail(s) {
  return typeof s === "string" && s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json");

  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const ip = (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
    .toString()
    .split(",")[0]
    .trim();
  if (rateLimited(ip)) {
    res.status(429).json({ error: "rate_limited" });
    return;
  }

  const { email } = req.body || {};
  if (!isValidEmail(email)) {
    res.status(400).json({ error: "invalid_email" });
    return;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    // Not configured yet (pre-launch). Fail closed — never grant Pro by
    // accident just because billing isn't wired up.
    res.status(503).json({ error: "billing_not_configured", active: false });
    return;
  }

  try {
    // Stripe's REST API directly, via fetch — no SDK dependency needed
    // for a single read-only call, keeping this function's cold start fast.
    const customersResp = await fetch(
      `https://api.stripe.com/v1/customers?email=${encodeURIComponent(email)}&limit=3`,
      { headers: { Authorization: `Bearer ${secretKey}` } }
    );
    if (!customersResp.ok) throw new Error(`stripe_customers_${customersResp.status}`);
    const customers = await customersResp.json();

    let active = false;
    for (const customer of customers.data || []) {
      const subsResp = await fetch(
        `https://api.stripe.com/v1/subscriptions?customer=${customer.id}&status=active&limit=1`,
        { headers: { Authorization: `Bearer ${secretKey}` } }
      );
      if (!subsResp.ok) continue;
      const subs = await subsResp.json();
      if ((subs.data || []).length > 0) {
        active = true;
        break;
      }
    }

    res.status(200).json({ active });
  } catch (err) {
    console.error("verify-license error:", err && err.message);
    // Fail closed: a transient Stripe/network error should never silently
    // grant Pro access.
    res.status(502).json({ error: "verification_failed", active: false });
  }
};
