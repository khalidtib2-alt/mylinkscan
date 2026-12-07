const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test, mock } = require("node:test");
const ts = require("typescript");

require.extensions[".ts"] = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }, fileName: filename,
  });
  module._compile(outputText, filename);
};

const { verifyPolygonTransfer, verifyTronTransfer, makeProLicense, verifyIssuedProLicense } = require("../src/lib/pro-orders.ts");
const { sendProLicenseEmail } = require("../src/lib/pro-email.ts");
const { POST: submitCrypto } = require("../src/app/api/pro/crypto-verify/route.ts");
const { POST: manageOrder } = require("../src/app/api/admin/orders/route.ts");
const { POST: adminLogin } = require("../src/app/api/admin/auth/route.ts");
const { ADMIN_COOKIE, createAdminSession, requestIsAdmin, verifyAdminSession } = require("../src/lib/admin-auth.ts");
const polygonToken = "0x3c499c542cef5e3811e1192ce70d8cc03d5c3359";
const wallet = "0x1111111111111111111111111111111111111111";
const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const recipientTopic = "0x" + "0".repeat(24) + wallet.slice(2);

function base58(bytes) {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = BigInt("0x" + bytes.toString("hex")); let encoded = "";
  while (n > 0n) { const rem = Number(n % 58n); encoded = alphabet[rem] + encoded; n /= 58n; }
  const leading = bytes.toString("hex").match(/^(00)*/)?.[0].length / 2 || 0;
  return "1".repeat(leading) + encoded;
}

function tronAddress() {
  const crypto = require("node:crypto");
  const body = Buffer.concat([Buffer.from([0x41]), Buffer.alloc(20, 0x11)]);
  const checksum = crypto.createHash("sha256").update(crypto.createHash("sha256").update(body).digest()).digest().subarray(0, 4);
  return base58(Buffer.concat([body, checksum]));
}

test("Polygon verifier accepts confirmed official token transfer meeting amount and wallet", async (t) => {
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const method = JSON.parse(options.body).method;
    if (method === "eth_chainId") return Response.json({ result: "0x89" });
    if (method === "eth_getTransactionReceipt") return Response.json({ result: { status: "0x1", blockNumber: "0x100", logs: [{
      address: polygonToken, topics: [transferTopic, "0x" + "0".repeat(64), recipientTopic], data: "0x895440",
    }] } });
    if (method === "eth_blockNumber") return Response.json({ result: "0x200" });
    throw new Error("Unexpected method");
  });
  assert.deepEqual(await verifyPolygonTransfer("0x" + "a".repeat(64), "USDC", wallet, 9), { status: "verified" });
  mock.restoreAll();
});

test("Tron verifier requires a solidified successful official USDT transfer", async (t) => {
  const address = tronAddress();
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.trongrid.io/walletsolidity/gettransactioninfobyid");
    return Response.json({ id: "b".repeat(64), receipt: { result: "SUCCESS" }, log: [{
      address: "a614f803b6fd780986a42c78ec9c7f77e6ded13",
      topics: [transferTopic.slice(2), "0".repeat(64), "0".repeat(24) + "11".repeat(20)], data: "895440",
    }] });
  });
  assert.deepEqual(await verifyTronTransfer("b".repeat(64), "USDT", address, 9), { status: "verified" });
  assert.equal((await verifyTronTransfer("b".repeat(64), "USDC", address, 9)).status, "invalid");
});

test("Crypto order submission persists pending review and rejects duplicate transaction hashes", async (t) => {
  process.env.SUPABASE_URL = "https://db.example";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "supabase-test";
  process.env.NEXT_PUBLIC_CRYPTO_POLYGON_ADDRESS = wallet;
  let seen = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url).startsWith("https://db.example/rest/v1/pro_orders")) {
      if (options.method === "PATCH") return new Response(null, { status: 204 });
      if (seen) return new Response(null, { status: 409 });
      seen = true;
      const order = JSON.parse(options.body);
      assert.equal(order.status, "pending_review");
      assert.equal(order.amount_usd, 9);
      return Response.json([{ id: order.id }], { status: 201 });
    }
    assert.equal(url, "https://polygon-rpc.com");
    return Response.json({ result: JSON.parse(options.body).method === "eth_chainId" ? "0x89" : null });
  });
  const create = () => submitCrypto(new Request("https://mylinkscan.com/api/pro/crypto-verify", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "buyer@example.com", network: "polygon", asset: "USDC", plan: "month", txHash: "0x" + "a".repeat(64) }),
  }));
  const first = await create();
  assert.equal(first.status, 200);
  assert.equal((await first.json()).status, "pending_review");
  const duplicate = await create();
  assert.equal(duplicate.status, 409);
  assert.match((await duplicate.json()).error, /already been submitted/i);
});

test("Issued license key verifies only while its active order is persisted", async (t) => {
  process.env.CRYPTO_LICENSE_SECRET = "test-secret-with-more-than-thirty-two-characters";
  process.env.SUPABASE_URL = "https://db.example";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "supabase-test";
  const orderId = "fefefefe-fefe-4efe-8efe-fefefefefefe";
  const expiration = new Date(Date.now() + 86400000).toISOString();
  const license = makeProLicense(orderId, expiration);
  let row = { id: orderId };
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.match(String(url), /rest\/v1\/pro_orders\?/);
    return Response.json(row ? [row] : []);
  });
  assert.equal(await verifyIssuedProLicense(license.key), true);
  row = null;
  assert.equal(await verifyIssuedProLicense(license.key), false);
  assert.equal(await verifyIssuedProLicense(license.key + "x"), false);
});

test("Admin login trims configured and submitted secrets, accepts fallback alias, and rejects wrong keys", async (t) => {
  const variables = ["ADMIN_DASHBOARD_SECRET", "ADMIN_SECRET"];
  const previous = Object.fromEntries(variables.map((name) => [name, process.env[name]]));
  t.after(() => variables.forEach((name) => previous[name] === undefined ? delete process.env[name] : process.env[name] = previous[name]));

  const dashboardSecret = "admin-login-secret-with-at-least-32-characters";
  process.env.ADMIN_DASHBOARD_SECRET = `  ${dashboardSecret}  `;
  delete process.env.ADMIN_SECRET;
  const login = (secret) => adminLogin(new Request("https://mylinkscan.com/api/admin/auth", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://mylinkscan.com" }, body: JSON.stringify({ secret }),
  }));

  const success = await login(`  ${dashboardSecret}  `);
  assert.equal(success.status, 200);
  const cookie = success.headers.get("set-cookie");
  assert.match(cookie, new RegExp(`^${ADMIN_COOKIE}=`));
  assert.match(cookie, /Path=\//i);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  const token = cookie.match(new RegExp(`^${ADMIN_COOKIE}=([^;]+)`))[1];
  assert.equal(verifyAdminSession(token), true);
  assert.equal(requestIsAdmin(new Request("https://mylinkscan.com/api/admin/orders", { headers: { Cookie: `${ADMIN_COOKIE}=${token}` } })), true);
  assert.equal((await login("incorrect-admin-secret-that-is-long-enough" )).status, 401);

  process.env.ADMIN_DASHBOARD_SECRET = "different-dashboard-secret-with-32-characters";
  process.env.ADMIN_SECRET = ` ${dashboardSecret} `;
  assert.equal((await login(dashboardSecret)).status, 200);

  process.env.ADMIN_DASHBOARD_SECRET = "   ";
  process.env.ADMIN_SECRET = ` ${dashboardSecret} `;
  assert.equal((await login(dashboardSecret)).status, 200);
});

test("Admin approve, extend, and revoke actions update the persistent order and key", async (t) => {
  process.env.ADMIN_DASHBOARD_SECRET = "admin-secret-with-at-least-thirty-two-characters";
  process.env.CRYPTO_LICENSE_SECRET = "test-secret-with-more-than-thirty-two-characters";
  process.env.SUPABASE_URL = "https://db.example";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "supabase-test";
  const id = "fefefefe-fefe-4efe-8efe-fefefefefefe";
  const session = createAdminSession();
  const headers = { "Content-Type": "application/json", Cookie: `mylinkscan_admin_session=${session.value}`, Origin: "https://mylinkscan.com" };
  let status = "pending_review";
  t.mock.method(globalThis, "fetch", async (url, options = {}) => {
    if (String(url).includes("rest/v1/pro_orders?") && (!options.method || options.method === "GET")) return Response.json([{ id, status, plan: "month", expires_at: null, creem_subscription_id: null }]);
    if (String(url).includes("rest/v1/pro_orders?") && options.method === "PATCH") {
      const update = JSON.parse(options.body);
      status = update.status;
      if (update.status === "active") assert.match(update.license_key, /^MLP\./);
      return new Response(null, { status: 204 });
    }
    throw new Error(`Unexpected request ${options.method} ${url}`);
  });
  const call = (action) => manageOrder(new Request("https://mylinkscan.com/api/admin/orders", { method: "POST", headers, body: JSON.stringify({ action, id }) }));
  assert.equal((await call("approve")).status, 200);
  assert.equal(status, "active");
  assert.equal((await call("extend")).status, 200);
  assert.equal((await call("revoke")).status, 200);
  assert.equal(status, "revoked");
});

test("Pro license email uses Resend and falls back without blocking when unconfigured", async (t) => {
  const variableNames = ["RESEND_API_KEY", "RESEND_FROM_EMAIL", "RESEND_REPLY_TO"];
  const previous = Object.fromEntries(variableNames.map((name) => [name, process.env[name]]));
  t.after(() => variableNames.forEach((name) => previous[name] === undefined ? delete process.env[name] : process.env[name] = previous[name]));

  delete process.env.RESEND_API_KEY;
  let fetchCalled = false;
  t.mock.method(globalThis, "fetch", async () => { fetchCalled = true; return Response.json({ id: "unexpected" }); });
  assert.deepEqual(await sendProLicenseEmail({ email: "buyer@example.com", licenseKey: "MLP.test-key", plan: "month", expiresAt: "2027-01-01T00:00:00.000Z" }), { sent: false, reason: "RESEND_API_KEY not configured" });
  assert.equal(fetchCalled, false);
  mock.restoreAll();

  process.env.RESEND_API_KEY = "resend-test-key";
  process.env.RESEND_FROM_EMAIL = "MyLinkscan Test <test@example.com>";
  process.env.RESEND_REPLY_TO = "help@example.com";
  let requestBody;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, "Bearer resend-test-key");
    requestBody = JSON.parse(options.body);
    return Response.json({ id: "email-test-id" }, { status: 200 });
  });
  assert.deepEqual(await sendProLicenseEmail({ email: "buyer@example.com", licenseKey: "MLP.test-key", plan: "year", expiresAt: "2027-01-01T00:00:00.000Z" }), { sent: true });
  assert.equal(requestBody.from, "MyLinkscan Test <test@example.com>");
  assert.deepEqual(requestBody.to, ["buyer@example.com"]);
  assert.equal(requestBody.reply_to, "help@example.com");
  assert.match(requestBody.subject, /MyLinkscan Pro License Key/);
  assert.match(requestBody.html, /MLP\.test-key/);
  assert.match(requestBody.html, /1 year Pro plan/);
  assert.match(requestBody.html, /January 1, 2027/);
  assert.match(requestBody.html, /https:\/\/mylinkscan\.com\/shield-links/);
  assert.match(requestBody.text, /MLP\.test-key/);
  assert.match(requestBody.text, /https:\/\/mylinkscan\.com\/shield-links/);
});

test("Creem checkout accepts each paid tier and supports a single legacy product", async (t) => {
  const { POST } = require("../src/app/api/pro/checkout/route.ts");
  Object.assign(process.env, {
    CREEM_API_KEY: "test-key", CREEM_PRODUCT_ID_STARTER: "prod_starter",
    CREEM_PRODUCT_ID_PRO: "prod_pro", CREEM_PRODUCT_ID_AGENCY: "prod_agency",
  });
  let sent;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://api.creem.io/v1/checkouts");
    assert.equal(options.headers["x-api-key"], "test-key");
    sent = JSON.parse(options.body);
    return Response.json({ checkout_url: "https://checkout.creem.io/session" });
  });
  const checkout = (plan) => POST(new Request("https://mylinkscan.com/api/pro/checkout", { method: "POST", body: JSON.stringify({ plan }) }));
  for (const plan of ["starter", "pro", "agency"]) {
    assert.equal((await checkout(plan)).status, 200);
    assert.equal(sent.product_id, "prod_" + plan);
    assert.equal(sent.metadata.shield_plan, plan);
    assert.equal(new URL(sent.success_url).pathname, "/shield-links");
  }
  assert.equal((await checkout("free")).status, 400);
  delete process.env.CREEM_PRODUCT_ID_STARTER;
  delete process.env.CREEM_PRODUCT_ID_AGENCY;
  delete process.env.CREEM_PRODUCT_ID_PRO;
  process.env.CREEM_PRODUCT_ID = "prod_legacy";
  assert.equal((await checkout("agency")).status, 200);
  assert.equal(sent.product_id, "prod_legacy");
  assert.equal(sent.metadata.shield_plan, "agency");
});

test("signed Creem events persist tiers and keep the same subscription key at renewal", async (t) => {
  const { createHmac } = require("node:crypto");
  const { POST } = require("../src/app/api/webhooks/creem/route.ts");
  const { getIssuedShieldPlan } = require("../src/lib/pro-orders.ts");
  Object.assign(process.env, {
    CREEM_WEBHOOK_SECRET: "test-webhook-secret", CREEM_PRODUCT_ID: "prod_legacy", CREEM_PRODUCT_ID_AGENCY: "prod_agency",
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "test-key", CRYPTO_LICENSE_SECRET: "an-example-long-enough-signing-secret",
    RESEND_API_KEY: "",
  });
  const subscriptions = new Map();
  const orders = [];
  const seen = new Set();
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const target = new URL(url);
    const row = options.body ? JSON.parse(options.body) : undefined;
    switch (target.pathname.split("/").at(-1)) {
      case "pro_webhook_events":
        if (seen.has(row.event_id)) return new Response(null, { status: 409 });
        seen.add(row.event_id);
        return new Response(null, { status: 201 });
      case "pro_subscriptions":
        if (options.method === "POST") {
          subscriptions.set(row.creem_subscription_id, { ...subscriptions.get(row.creem_subscription_id), ...row });
          return new Response(null, { status: 201 });
        }
        return Response.json([...subscriptions.values()].filter((item) =>
          target.searchParams.get("creem_subscription_id") === "eq." + item.creem_subscription_id ||
          target.searchParams.get("license_hash") === "eq." + item.license_hash));
      case "pro_orders":
        orders.push(row);
        return Response.json([row]);
      default:
        throw new Error("Unexpected fetch: " + url);
    }
  });
  const event = (id, eventType, object) => {
    const body = JSON.stringify({ id, eventType, object });
    const signature = createHmac("sha256", process.env.CREEM_WEBHOOK_SECRET).update(body).digest("hex");
    return POST(new Request("https://mylinkscan.com/api/webhooks/creem", { method: "POST", body, headers: { "creem-signature": signature } }));
  };
  const customer = { id: "cus_1", email: "demo@example.com" };
  assert.equal((await event("evt_1", "checkout.completed", {
    id: "ch_one", customer, product: { id: "prod_agency", price: 12900 },
  })).status, 200);
  assert.equal(orders[0].shield_plan, "agency");
  // The shared legacy product uses checkout metadata to select the tier.
  delete process.env.CREEM_PRODUCT_ID_AGENCY;
  const product = { id: "prod_legacy", price: 1900, billing_period: "every-month" };
  assert.equal((await event("evt_2", "checkout.completed", {
    id: "ch_two", customer, product, subscription: { id: "sub_one", customer: "cus_1" }, metadata: { shield_plan: "starter" },
  })).status, 200);
  const key = subscriptions.get("sub_one").license_key;
  assert.equal(await getIssuedShieldPlan(key), "starter");
  const renewal = { id: "sub_one", customer, product, status: "active", last_transaction_id: "tx_1", current_period_end_date: "2099-03-01" };
  assert.equal((await event("evt_3", "subscription.paid", renewal)).status, 200);
  assert.equal((await event("evt_3", "subscription.paid", renewal)).status, 200);
  assert.equal(orders.length, 2);
  assert.equal(orders[1].shield_plan, "starter");
  assert.equal(orders[1].plan, "month");
  assert.equal(subscriptions.get("sub_one").license_key, key);
  process.env.CREEM_PRODUCT_ID_AGENCY = "prod_agency";
  assert.equal((await event("evt_4", "subscription.active", { ...renewal, product: "prod_agency" })).status, 200);
  assert.equal(await getIssuedShieldPlan(key), "agency");
});

test("Tron tier checkout verifies the advertised amount and issues the selected Shield Links tier", async (t) => {
  const { getIssuedShieldPlan } = require("../src/lib/pro-orders.ts");
  Object.assign(process.env, {
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "supabase-test",
    NEXT_PUBLIC_CRYPTO_TRON_ADDRESS: tronAddress(),
    CRYPTO_LICENSE_SECRET: "test-secret-with-more-than-thirty-two-characters", RESEND_API_KEY: "",
  });
  const orders = new Map();
  let transferred = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === "https://api.trongrid.io/walletsolidity/gettransactioninfobyid") {
      return Response.json({ id: JSON.parse(options.body).value, receipt: { result: "SUCCESS" }, log: [{
        address: "a614f803b6fd780986a42c78ec9c7f77e6ded13",
        topics: [transferTopic.slice(2), "0".repeat(64), "0".repeat(24) + "11".repeat(20)],
        data: (transferred * 1_000_000).toString(16),
      }] });
    }
    const id = new URL(url).searchParams.get("id")?.slice(3);
    if (options.method === "POST") {
      const order = JSON.parse(options.body);
      orders.set(order.id, order);
      return Response.json([order], { status: 201 });
    }
    if (options.method === "PATCH") {
      Object.assign(orders.get(id), JSON.parse(options.body));
      return new Response(null, { status: 204 });
    }
    const order = orders.get(id);
    return Response.json(order?.status === "active" ? [order] : []);
  });
  const submit = (plan, hash, network = "tron") => submitCrypto(new Request("https://mylinkscan.com/api/pro/crypto-verify", {
    method: "POST",
    body: JSON.stringify({ email: "buyer@example.com", network, asset: "USDT", plan, txHash: hash.repeat(64) }),
  }));
  assert.equal((await submit("agency", "0", "polygon")).status, 400);
  transferred = 49;
  assert.equal((await submit("agency", "1")).status, 422);
  for (const [plan, amount, hash] of [["starter", 19, "2"], ["pro", 49, "3"], ["agency", 129, "4"]]) {
    transferred = amount;
    const response = await submit(plan, hash);
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.status, "active");
    assert.equal(await getIssuedShieldPlan(result.licenseKey), plan);
    const order = [...orders.values()].find((row) => row.tx_hash === hash.repeat(64));
    assert.equal(order.amount_usd, amount);
    assert.equal(order.shield_plan, plan);
    assert.equal(order.plan, "month");
  }
});

test("traffic orders match one-time Creem payment and send fulfillment details once", async (t) => {
  const { POST: order } = require("../src/app/api/traffic/order/route.ts");
  const { POST: webhook } = require("../src/app/api/webhooks/creem/route.ts");
  const { createHmac } = require("node:crypto");
  Object.assign(process.env, {
    CREEM_API_KEY: "creem-test", CREEM_WEBHOOK_SECRET: "traffic-webhook-secret", CREEM_TRAFFIC_PRODUCT_TIER1: "prod_traffic_tier1",
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "db-test", RESEND_API_KEY: "resend-test",
    TRAFFIC_ORDERS_EMAIL: "fulfillment@example.com",
  });
  let row;
  let emails = 0;
  let failEmail = true;
  const events = new Set();
  const setup = { package: "tier1", destination: "https://buyer.example/campaign?s1=original", geo: "US and AE", email: "buyer@example.com" };
  t.mock.method(globalThis, "fetch", async (target, options) => {
    const url = new URL(target);
    const body = options.body && JSON.parse(options.body);
    switch (url.pathname) {
      case "/v1/products":
        assert.equal(url.searchParams.get("product_id"), "prod_traffic_tier1");
        return Response.json({ id: "prod_traffic_tier1", price: 3900, currency: "USD", billing_type: "onetime" });
      case "/v1/checkouts":
        assert.equal(body.metadata.traffic_order_id, row.id);
        assert.equal(body.customer.email, setup.email);
        assert.equal(body.product_id, "prod_traffic_tier1");
        return Response.json({ id: "ch_traffic", checkout_url: "https://checkout.creem.io/ch_traffic" });
      case "/rest/v1/traffic_orders":
        if (options.method === "POST") row = body;
        if (options.method === "PATCH") row = { ...row, ...body };
        return Response.json(row ? [row] : []);
      case "/rest/v1/pro_webhook_events":
        if (options.method === "DELETE") {
          events.delete(url.searchParams.get("event_id").slice(3));
          return new Response(null, { status: 204 });
        }
        if (events.has(body.event_id)) return new Response(null, { status: 409 });
        events.add(body.event_id);
        return new Response(null, { status: 201 });
      case "/emails":
        assert.deepEqual(body.to, ["fulfillment@example.com"]);
        assert.equal(body.reply_to, setup.email);
        assert.match(body.text, /US and AE/);
        assert.ok(body.text.includes(setup.destination));
        assert.equal(options.headers["Idempotency-Key"], "traffic/" + row.id + "/paid");
        if (failEmail) return new Response(null, { status: 502 });
        emails++;
        return Response.json({ id: "email_1" });
      default: throw new Error("Unexpected call: " + target);
    }
  });
  const checkout = await order(new Request("https://mylinkscan.com/api/traffic/order", {
    method: "POST", body: JSON.stringify({ ...setup, method: "creem", amount_usd: 1 }),
  }));
  assert.equal(checkout.status, 200);
  assert.equal(row.amount_usd, 39);
  assert.equal(row.status, "awaiting_payment");
  const event = (amount) => {
    const body = JSON.stringify({ id: "event_traffic", eventType: "checkout.completed", object: {
      id: "ch_traffic", product: { id: "prod_traffic_tier1" },
      metadata: { traffic_order_id: row.id }, order: { status: "paid", amount, currency: "USD" },
    } });
    return webhook(new Request("https://mylinkscan.com/api/webhooks/creem", {
      method: "POST", body, headers: { "creem-signature": createHmac("sha256", process.env.CREEM_WEBHOOK_SECRET).update(body).digest("hex") },
    }));
  };
  assert.equal((await event(1900)).status, 500);
  assert.equal(row.status, "awaiting_payment");
  assert.equal((await event(3900)).status, 500);
  assert.equal(row.status, "paid");
  failEmail = false;
  assert.equal((await event(3900)).status, 200);
  assert.equal((await event(3900)).status, 200);
  assert.equal(emails, 1);
  assert.ok(row.notified_at);
});

test("traffic USDT checkout stores the order and notifies fulfillment after confirmation", async (t) => {
  const { POST: order } = require("../src/app/api/traffic/order/route.ts");
  Object.assign(process.env, {
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "db-test",
    RESEND_API_KEY: "resend-test", NEXT_PUBLIC_CRYPTO_TRON_ADDRESS: tronAddress(),
  });
  let row;
  let transferred = null;
  const messages = [];
  t.mock.method(globalThis, "fetch", async (target, options) => {
    const url = new URL(target);
    const body = options.body && JSON.parse(options.body);
    if (url.hostname === "api.trongrid.io") {
      return Response.json(transferred === null ? {} : { id: body.value, receipt: { result: "SUCCESS" }, log: [{
        address: "a614f803b6fd780986a42c78ec9c7f77e6ded13",
        topics: [transferTopic.slice(2), "0".repeat(64), "0".repeat(24) + "11".repeat(20)], data: (transferred * 1_000_000).toString(16),
      }] });
    }
    if (url.hostname === "api.resend.com") {
      messages.push(body.subject);
      return Response.json({ id: "email_1" });
    }
    assert.equal(url.pathname, "/rest/v1/traffic_orders");
    if (options.method === "POST") row = body;
    if (options.method === "PATCH") row = { ...row, ...body };
    return Response.json(row ? [row] : []);
  });
  const submit = (overrides = {}) => order(new Request("https://mylinkscan.com/api/traffic/order", {
    method: "POST", body: JSON.stringify({
      package: "scale", method: "crypto_tron", txHash: "f".repeat(64), destination: "https://buyer.example/campaign",
      geo: "Worldwide, desktop", email: "buyer@example.com", ...overrides,
    }),
  }));
  assert.equal((await submit({ destination: "https://127.0.0.1/" })).status, 400);
  assert.equal((await (await submit()).json()).status, "pending_review");
  assert.equal(row.amount_usd, 89);
  assert.equal((await submit({ package: "starter" })).status, 409);
  transferred = 89;
  assert.equal((await (await submit()).json()).status, "paid");
  assert.equal((await (await submit()).json()).status, "paid");
  assert.deepEqual(messages, ["Traffic payment needs review — Scale Traffic Pack", "Paid traffic order — Scale Traffic Pack"]);
});
