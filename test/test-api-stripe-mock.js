// Exercises the Stripe-integration branch of api/verify-license.js — the
// one path test/test-api.js deliberately doesn't touch (it only tests the
// "no key configured" fail-closed path). This file never contacts Stripe
// and never needs a Stripe account, test or otherwise: global.fetch is
// replaced with a scripted mock for the duration of each case, so we can
// prove the entitlement logic itself is correct (active found, not found,
// multiple customers, Stripe erroring) before any real account exists.
//
// This is a deliberate substitute for "test in Stripe test mode", which
// the project owner asked to defer until the product/business case is
// validated — Stripe test mode still requires creating a Stripe account,
// which touches identity/email on Stripe's side even without payment info.
// Mocking the HTTP boundary gets equivalent coverage of our own code
// without that account existing yet.

process.env.STRIPE_SECRET_KEY = "sk_test_mocked_not_real_never_sent_anywhere";
const handler = require("../api/verify-license.js");

function mockReq(email, ip) {
  return { method: "POST", body: { email }, headers: { "x-forwarded-for": ip }, socket: {} };
}
function mockRes() {
  const res = { statusCode: null, body: null };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.setHeader = () => {};
  return res;
}

// Each test case installs its own global.fetch mock, scripted as a queue
// of responses keyed by call order, then restores the real fetch after.
function mockFetchSequence(responses) {
  let i = 0;
  global.fetch = async (url) => {
    const r = responses[Math.min(i, responses.length - 1)];
    i++;
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.body
    };
  };
}

async function run() {
  const results = [];
  const realFetch = global.fetch;

  try {
    // 1. One customer, that customer HAS an active subscription -> active:true
    mockFetchSequence([
      { status: 200, body: { data: [{ id: "cus_1" }] } },          // customers lookup
      { status: 200, body: { data: [{ id: "sub_1", status: "active" }] } } // subscriptions lookup
    ]);
    let res = mockRes();
    await handler(mockReq("real-pro-user@example.com", "10.0.0.1"), res);
    results.push(["customer with active subscription -> 200 active:true", res.statusCode === 200 && res.body.active === true]);

    // 2. One customer, NO active subscription -> active:false (not an error — a real non-Pro user)
    mockFetchSequence([
      { status: 200, body: { data: [{ id: "cus_2" }] } },
      { status: 200, body: { data: [] } } // no active subs for this customer
    ]);
    res = mockRes();
    await handler(mockReq("lapsed-or-free-user@example.com", "10.0.0.2"), res);
    results.push(["customer exists but no active subscription -> 200 active:false", res.statusCode === 200 && res.body.active === false]);

    // 3. No customer found at all for that email -> active:false, not an error
    mockFetchSequence([
      { status: 200, body: { data: [] } }
    ]);
    res = mockRes();
    await handler(mockReq("never-paid@example.com", "10.0.0.3"), res);
    results.push(["no Stripe customer for email -> 200 active:false", res.statusCode === 200 && res.body.active === false]);

    // 4. Multiple customers for the same email (edge case Stripe allows) —
    //    first has no active sub, second does -> must still find it (loop
    //    doesn't stop at the first non-match).
    mockFetchSequence([
      { status: 200, body: { data: [{ id: "cus_4a" }, { id: "cus_4b" }] } },
      { status: 200, body: { data: [] } },                           // cus_4a: no active sub
      { status: 200, body: { data: [{ id: "sub_4b", status: "active" }] } } // cus_4b: active
    ]);
    res = mockRes();
    await handler(mockReq("duplicate-customer@example.com", "10.0.0.4"), res);
    results.push(["second of multiple Stripe customer records has the active sub -> 200 active:true", res.statusCode === 200 && res.body.active === true]);

    // 5. Stripe customers-lookup call itself fails (e.g. revoked/invalid key,
    //    Stripe outage) -> fails closed, never grants Pro
    mockFetchSequence([
      { status: 401, body: { error: { message: "invalid api key" } } }
    ]);
    res = mockRes();
    await handler(mockReq("during-stripe-outage@example.com", "10.0.0.5"), res);
    results.push(["Stripe customers API errors -> 502, fails closed (active:false)", res.statusCode === 502 && res.body.active === false]);

    // 6. Customers call OK, but the subscriptions call for that customer
    //    fails — should be treated as "not active for this customer" and
    //    keep checking others, not crash or wrongly grant access.
    mockFetchSequence([
      { status: 200, body: { data: [{ id: "cus_6" }] } },
      { status: 500, body: {} } // subscriptions lookup errors
    ]);
    res = mockRes();
    await handler(mockReq("subs-lookup-fails@example.com", "10.0.0.6"), res);
    results.push(["subscriptions lookup errors for a customer -> treated as not active, not a crash", res.statusCode === 200 && res.body.active === false]);

    // 7. Network-level throw (fetch rejects entirely, e.g. DNS/timeout) ->
    //    fails closed via the try/catch, 502
    global.fetch = async () => { throw new Error("simulated network failure"); };
    res = mockRes();
    await handler(mockReq("network-down@example.com", "10.0.0.7"), res);
    results.push(["fetch throws (network failure) -> 502, fails closed", res.statusCode === 502 && res.body.active === false]);

  } finally {
    global.fetch = realFetch;
  }

  let failed = 0;
  for (const [name, ok] of results) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
    if (!ok) failed++;
  }
  if (failed) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll mocked-Stripe entitlement checks passed (no real or test Stripe account used).");
}

run();
