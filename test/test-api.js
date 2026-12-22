// Unit test for api/verify-license.js — exercises it directly (no live
// Stripe key needed) to check the fail-closed and validation paths that
// matter most for a billing-adjacent endpoint: we never want a bug here
// to silently grant free Pro access.
delete process.env.STRIPE_SECRET_KEY;
const handler = require("../api/verify-license.js");

function mockReq(method, body, ip = "1.2.3.4") {
  return { method, body, headers: { "x-forwarded-for": ip }, socket: {} };
}
function mockRes() {
  const res = { statusCode: null, body: null, headers: {} };
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (b) => { res.body = b; return res; };
  res.setHeader = () => {};
  return res;
}

async function run() {
  const results = [];

  // 1. Wrong method -> 405
  let res = mockRes();
  await handler(mockReq("GET"), res);
  results.push(["GET rejected with 405", res.statusCode === 405]);

  // 2. Missing/invalid email -> 400
  res = mockRes();
  await handler(mockReq("POST", {}), res);
  results.push(["missing email -> 400", res.statusCode === 400]);

  res = mockRes();
  await handler(mockReq("POST", { email: "not-an-email" }), res);
  results.push(["malformed email -> 400", res.statusCode === 400]);

  // 3. No STRIPE_SECRET_KEY configured -> fails closed (503, active:false)
  res = mockRes();
  await handler(mockReq("POST", { email: "dev@example.com" }), res);
  results.push([
    "no Stripe key configured -> fails closed (active:false)",
    res.statusCode === 503 && res.body.active === false
  ]);

  // 4. Rate limiting: 11 requests from the same IP in the same window
  //    should trip the limiter on the 11th.
  let lastStatus;
  for (let i = 0; i < 11; i++) {
    res = mockRes();
    await handler(mockReq("POST", { email: "dev@example.com" }, "9.9.9.9"), res);
    lastStatus = res.statusCode;
  }
  results.push(["11th request from same IP is rate-limited (429)", lastStatus === 429]);

  let failed = 0;
  for (const [name, ok] of results) {
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
    if (!ok) failed++;
  }
  if (failed) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll API checks passed.");
}

run();
