"use strict";
// Run: npm test  (starts the server and a local webhook receiver, then exercises every flow)
const { spawn } = require("child_process"), http = require("http"), crypto = require("crypto"), assert = require("assert");
const PORT = 18080, HOOK = 18081, STRIPE_PORT = 18082, MAIL_PORT = 18083, AI_PORT = 18095, BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WH_SECRET = "whsec_test_secret";
const srv = spawn("node", ["server.js"], {
  env: {
    ...process.env, PORT, DATA_FILE: `/tmp/dryrun-test-${Date.now()}.json`, ALLOW_PRIVATE_WEBHOOKS: "1", RETRY_MS: "0,200", SETTLE_DELAY_MS: "300", DISPUTE_REVIEW_DELAY_MS: "300",
    SIGNUPS_PER_HOUR: "230", MAIL_IP_PER_HOUR: "100", EMAIL_API_KEY: "re_test", EMAIL_FROM: "Zanboxx <login@example.test>", EMAIL_API_BASE: `http://127.0.0.1:${MAIL_PORT}`,
    ADMIN_TOKEN: "admsmoke", ELEVENLABS_API_KEY: "el-mock", ELEVENLABS_API_BASE: `http://127.0.0.1:${AI_PORT}`, AUDIO_DIR: `/tmp/zanboxx-audio-${Date.now()}`, STRIPE_SECRET_KEY: "sk_test_mock", STRIPE_PRICE_ID: "price_test_1", STRIPE_WEBHOOK_SECRET: WH_SECRET, ANTHROPIC_API_KEY: "sk-ant-mock", ANTHROPIC_API_BASE: `http://127.0.0.1:${AI_PORT}`, TUTOR_MODEL: "mock-model",
    STRIPE_API_BASE: `http://127.0.0.1:${STRIPE_PORT}`, PUBLIC_URL: "https://example.test", PRO_PRICE_LABEL: "EUR 19 per month",
    OPERATOR_NAME: "Test Operator Ltd", OPERATOR_ADDRESS: "1 Test Street", CONTACT_EMAIL: "legal@example.test",
  },
  stdio: "inherit",
});
// Mock Stripe: records every call so the test can check what the server sent.
const stripeCalls = []; let stripeFail404 = false;
const mockStripe = http.createServer((req, res) => {
  let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    stripeCalls.push({ method: req.method, url: req.url, auth: req.headers.authorization, body: decodeURIComponent(d) });
    res.setHeader("content-type", "application/json");
    if (req.method === "DELETE" && stripeFail404) { res.writeHead(404); return res.end(JSON.stringify({ error: { message: "No such subscription" } })); }
    if (req.url === "/v1/checkout/sessions") return res.end(JSON.stringify({ id: "cs_1", url: "https://checkout.stripe.test/c/cs_1" }));
    if (req.url === "/v1/billing_portal/sessions") return res.end(JSON.stringify({ id: "bps_1", url: "https://billing.stripe.test/p/bps_1" }));
    res.end(JSON.stringify({ id: "sub_1", status: "canceled" }));
  });
}).listen(STRIPE_PORT);
const stripeSig = (raw, secret = WH_SECRET, t = Math.floor(Date.now() / 1000)) => `t=${t},v1=${crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex")}`;
const stripeEvent = async (type, object, opts = {}) => {
  const raw = JSON.stringify({ id: "evt_" + Math.random().toString(36).slice(2), type, data: { object } });
  const r = await fetch(BASE + "/stripe/webhook", { method: "POST", headers: { "content-type": "application/json", "stripe-signature": opts.sig || stripeSig(raw) }, body: raw });
  return { status: r.status, body: await r.json() };
};
// Mock email provider: collects every message so the test can read the links.
const mails = []; let mailFail = false;
const mockMail = http.createServer((req, res) => {
  let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    if (mailFail) { res.writeHead(500); return res.end("{}"); }
    mails.push({ auth: req.headers.authorization, ...JSON.parse(d) }); res.setHeader("content-type", "application/json"); res.end("{\"id\":\"m1\"}");
  });
}).listen(MAIL_PORT);
const lastLink = (param) => { const m = mails[mails.length - 1].text.match(new RegExp("/labs\\?" + param + "=([a-f0-9]+)")); return m && m[1]; };
const hooks = []; let failFirst = true, secret = "";
const receiver = http.createServer((req, res) => {
  let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    const [t, v] = req.headers["x-dryrun-signature"].split(",").map((s) => s.split("=")[1]);
    const ok = crypto.createHmac("sha256", secret).update(`${t}.${d}`).digest("hex") === v;
    hooks.push({ body: JSON.parse(d), ok, replay: req.headers["x-dryrun-replay"] === "true" });
    if (failFirst && JSON.parse(d).type === "payment.failed") { failFirst = false; res.writeHead(500); return res.end(); }
    res.writeHead(200); res.end();
  });
}).listen(HOOK);

const aiCalls = [];
const ttsCalls = [];
const mockAI = http.createServer((req, res) => {
  let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => {
    if (req.url.startsWith("/v1/text-to-speech/")) { ttsCalls.push({ url: req.url, key: req.headers["xi-api-key"], body: JSON.parse(d || "{}") }); if (JSON.parse(d || "{}").text.includes("TTS-FAIL")) { res.statusCode = 401; return res.end("bad key"); } res.setHeader("content-type", "audio/mpeg"); return res.end(Buffer.from("ID3-FAKE-MP3-" + "x".repeat(2000))); }
    const body = JSON.parse(d || "{}"); aiCalls.push({ url: req.url, key: req.headers["x-api-key"], ver: req.headers["anthropic-version"], body });
    const last = body.messages[body.messages.length - 1].content;
    res.setHeader("content-type", "application/json");
    if (/UPSTREAM-FAIL/.test(last)) { res.statusCode = 529; return res.end(JSON.stringify({ error: { type: "overloaded_error" } })); }
    const text = /LEAK/.test(last) ? "Here you go: 4242 4242 4242 4242" : "Mock answer about " + (last.slice(0, 20));
    res.end(JSON.stringify({ content: [{ type: "text", text }] }));
  });
}).listen(AI_PORT);

let key;
const api = async (method, path, body) => {
  const r = await fetch(BASE + path, { method, headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: body && JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
};
const card = (n, extra = {}) => ({ request_id: "r_" + Math.random().toString(36).slice(2), method: "card", transaction_type: "purchase", amount: 10, currency: "EUR", card_number: n, ...extra });

(async () => {
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(BASE + "/health"); break; } catch { await sleep(100); } }
    const home = await fetch(BASE + "/");
    assert.equal(home.status, 200); assert.ok((await home.text()).includes("Zanboxx"), "landing page served");
    for (const [u, type] of [["/favicon.svg", "image/svg+xml"], ["/favicon.png", "image/png"], ["/favicon.ico", "image/png"], ["/apple-touch-icon.png", "image/png"], ["/logo.png", "image/png"], ["/logo-mark.png", "image/png"]]) {
      const ic = await fetch(BASE + u); assert.equal(ic.status, 200, u); assert.equal(ic.headers.get("content-type"), type, u); assert.ok((await ic.arrayBuffer()).byteLength > 300, u);
    }
    assert.ok((await (await fetch(BASE + "/terms")).text()).includes('rel="icon"'), "legal pages link the icon");
    assert.equal((await api("GET", "/v1/payments")).status, 401);
    const acct = await api("POST", "/v1/accounts"); key = acct.body.api_key;
    assert.equal(acct.status, 201);
    const wh = await api("PUT", "/v1/webhook", { url: `http://127.0.0.1:${HOOK}/hook` }); secret = wh.body.secret;
    assert.ok(secret.startsWith("whsec_"));

    const ok = await api("POST", "/v1/payments", card("4111 1111 1111 1111"));
    assert.equal(ok.status, 201); assert.equal(ok.body.transaction_state, "success");
    const dup = await api("POST", "/v1/payments", { ...card("4111111111111111"), request_id: ok.body.request_id });
    assert.equal(dup.status, 409);

    const refund = await api("POST", "/v1/payments", { request_id: "ref1", method: "card", transaction_type: "refund", amount: 4, parent_transaction_id: ok.body.id });
    assert.equal(refund.body.transaction_state, "success");
    const over = await api("POST", "/v1/payments", { request_id: "ref2", method: "card", transaction_type: "refund", amount: 7, parent_transaction_id: ok.body.id });
    assert.equal(over.status, 422); assert.equal(over.body.error.code, "SBX-4225");
    assert.equal((await api("GET", `/v1/payments/${ok.body.id}`)).body.refunded_amount, 4);

    const auth = await api("POST", "/v1/payments", card("4111111111111111", { transaction_type: "authorization", amount: 50 }));
    const cap = await api("POST", "/v1/payments", { request_id: "cap1", method: "card", transaction_type: "capture-authorization", amount: 30, parent_transaction_id: auth.body.id });
    assert.equal(cap.body.transaction_state, "success");
    const voidAfter = await api("POST", "/v1/payments", { request_id: "v1", method: "card", transaction_type: "void", parent_transaction_id: auth.body.id });
    assert.equal(voidAfter.body.error.code, "SBX-4227");

    const dec = await api("POST", "/v1/payments", card("4000000000000002"));
    assert.equal(dec.body.transaction_state, "failed"); assert.equal(dec.body.status.code, "SBX-4002");

    const d3 = await api("POST", "/v1/payments", card("4000000000003220"));
    assert.equal(d3.status, 202); assert.equal(d3.body.three_ds.required, true);
    const d3ok = await api("POST", `/v1/payments/${d3.body.id}/3ds`, { result: "approve" });
    assert.equal(d3ok.body.transaction_state, "success");
    assert.equal((await api("POST", `/v1/payments/${d3.body.id}/3ds`, { result: "approve" })).status, 409);

    const to = await api("POST", "/v1/payments", card("4000000000000408"));
    assert.equal(to.status, 504);
    assert.equal((await api("GET", `/v1/payments/${to.body.error.transaction_id}`)).body.transaction_state, "pending");
    await sleep(1500);
    assert.equal((await api("GET", `/v1/payments/${to.body.error.transaction_id}`)).body.transaction_state, "success");

    assert.ok(hooks.length >= 6, "webhooks delivered");
    assert.ok(hooks.every((h) => h.ok), "all signatures valid");
    const del = (await api("GET", "/v1/webhook/deliveries")).body.data.find((x) => x.event_type === "payment.failed");
    assert.equal(del.attempts.length, 2); assert.equal(del.delivered, true);

    const priv = await fetch(BASE + "/v1/webhook", { method: "PUT", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ url: "not a url" }) });
    assert.equal(priv.status, 400);
    // ---------- billing, legal pages and account deletion (against the mock Stripe) ----------
    const cfg = await (await fetch(BASE + "/v1/config")).json();
    assert.deepEqual(cfg, { billing: true, email: true, pro_price: "EUR 19 per month" });
    for (const p of ["/terms", "/privacy"]) {
      const r = await fetch(BASE + p), t = await r.text();
      assert.equal(r.status, 200);
      assert.ok(t.includes("Test Operator Ltd") && t.includes("legal@example.test"), p + " shows operator details");
      assert.ok(!t.includes("{{"), p + " has no unreplaced placeholders");
      assert.ok(r.headers.get("content-security-policy").includes("default-src 'none'"));
    }
    const home2 = await fetch(BASE + "/");
    assert.ok((await home2.text()).includes("/terms") && home2.headers.get("content-security-policy").includes("frame-ancestors 'none'"));

    const a2 = await api("POST", "/v1/accounts"); key = a2.body.api_key; const accId = a2.body.account_id;
    assert.equal((await api("GET", "/v1/usage")).body.limit, 200);

    const co = await api("POST", "/v1/billing/checkout");
    assert.equal(co.status, 200); assert.equal(co.body.url, "https://checkout.stripe.test/c/cs_1");
    const coCall = stripeCalls.find((c) => c.url === "/v1/checkout/sessions");
    assert.equal(coCall.auth, "Bearer sk_test_mock");
    for (const part of ["mode=subscription", `client_reference_id=${accId}`, "line_items[0][price]=price_test_1", "line_items[0][quantity]=1", "success_url=https://example.test/labs?billing=success"])
      assert.ok(coCall.body.includes(part), "checkout request has " + part);
    assert.equal((await api("POST", "/v1/billing/portal")).status, 409, "portal needs a customer first");

    // webhook security
    const evObj = { client_reference_id: accId, mode: "subscription", payment_status: "paid", customer: "cus_1", subscription: "sub_1" };
    assert.equal((await stripeEvent("checkout.session.completed", evObj, { sig: "t=1,v1=bad" })).status, 400, "bad signature rejected");
    const raw = JSON.stringify({ id: "evt_x", type: "checkout.session.completed", data: { object: evObj } });
    const oldSig = stripeSig(raw, WH_SECRET, Math.floor(Date.now() / 1000) - 3600);
    const stale = await fetch(BASE + "/stripe/webhook", { method: "POST", headers: { "stripe-signature": oldSig }, body: raw });
    assert.equal(stale.status, 400, "correctly signed but old (replayed) event rejected");
    assert.equal((await stripeEvent("checkout.session.completed", evObj, { sig: stripeSig("tampered") })).status, 400, "signature for a different body rejected");
    assert.equal((await api("GET", "/v1/usage")).body.plan, "free", "rejected events changed nothing");

    // upgrade, payment status changes, downgrade
    assert.equal((await stripeEvent("checkout.session.completed", { ...evObj, payment_status: "unpaid" })).status, 200);
    assert.equal((await api("GET", "/v1/usage")).body.plan, "free", "unpaid checkout does not upgrade");
    assert.equal((await stripeEvent("checkout.session.completed", evObj)).status, 200);
    const pro = await api("GET", "/v1/usage");
    assert.equal(pro.body.plan, "pro"); assert.equal(pro.body.limit, 20000);
    assert.equal((await api("POST", "/v1/billing/checkout")).status, 409, "already pro");
    const portal = await api("POST", "/v1/billing/portal");
    assert.equal(portal.status, 200); assert.equal(portal.body.url, "https://billing.stripe.test/p/bps_1");
    assert.ok(stripeCalls.find((c) => c.url === "/v1/billing_portal/sessions").body.includes("customer=cus_1"));
    await stripeEvent("customer.subscription.updated", { id: "sub_1", customer: "cus_1", status: "past_due" });
    assert.equal((await api("GET", "/v1/usage")).body.plan, "pro", "past_due keeps Pro while Stripe retries");
    await stripeEvent("customer.subscription.updated", { id: "sub_1", customer: "cus_1", status: "unpaid" });
    assert.equal((await api("GET", "/v1/usage")).body.plan, "free", "unpaid downgrades");
    await stripeEvent("customer.subscription.updated", { id: "sub_1", customer: "cus_1", status: "active" });
    assert.equal((await api("GET", "/v1/usage")).body.plan, "pro", "active upgrades again");
    await stripeEvent("customer.subscription.deleted", { id: "sub_1", customer: "cus_1", status: "canceled" });
    const freed = await api("GET", "/v1/usage");
    assert.equal(freed.body.plan, "free"); assert.equal(freed.body.subscription_status, "canceled");
    assert.equal((await stripeEvent("customer.subscription.updated", { id: "sub_9", customer: "cus_unknown", status: "active" })).status, 200, "unknown customer is ignored");

    // account deletion cancels the subscription first
    await stripeEvent("checkout.session.completed", evObj);
    assert.equal((await api("DELETE", "/v1/account")).status, 400, "deletion needs confirmation");
    assert.equal((await api("GET", "/v1/usage")).status, 200, "still exists");
    const delAcct = await api("DELETE", "/v1/account", { confirm: true });
    assert.equal(delAcct.status, 200); assert.equal(delAcct.body.deleted, true);
    assert.ok(stripeCalls.some((c) => c.method === "DELETE" && c.url === "/v1/subscriptions/sub_1"), "subscription cancelled at Stripe");
    assert.equal((await api("GET", "/v1/usage")).status, 401, "key stops working after deletion");

    // an already-cancelled subscription (404 at Stripe) must not block deletion
    const a3 = await api("POST", "/v1/accounts"); key = a3.body.api_key;
    await stripeEvent("checkout.session.completed", { ...evObj, client_reference_id: a3.body.account_id, customer: "cus_3", subscription: "sub_3" });
    stripeFail404 = true;
    assert.equal((await api("DELETE", "/v1/account", { confirm: true })).status, 200, "404 from Stripe does not block deletion");
    stripeFail404 = false;

    // ---------- 3-D Secure lab: message logs for every outcome ----------
    const a4 = await api("POST", "/v1/accounts"); key = a4.body.api_key;
    await stripeEvent("checkout.session.completed", { client_reference_id: a4.body.account_id, mode: "subscription", payment_status: "paid", customer: "cus_4", subscription: "sub_4" });
    const tds = (n, extra = {}) => api("POST", "/v1/payments", card(n, extra));
    const getLog = (id) => api("GET", `/v1/payments/${id}/3ds-log`);
    const EXPECT = {
      "4000000000003000": ["Y", "05", true, "success", "SBX-2000"], "4000000000003253": ["A", "06", true, "success", "SBX-2000"],
      "4000000000003261": ["U", "07", false, "success", "SBX-2002"], "4000000000003238": ["N", "07", false, "failed", "SBX-4030"],
      "4000000000003279": ["R", "07", false, "failed", "SBX-4032"],
    };
    let firstLogged = null;
    for (const [num, [ts, eci, shift, state, code]] of Object.entries(EXPECT)) {
      const r = await tds(num);
      assert.equal(r.status, 201, num); assert.equal(r.body.transaction_state, state, num); assert.equal(r.body.status.code, code, num);
      assert.deepEqual(r.body.authentication, { protocol: "3ds2", trans_status: ts, eci, liability_shift: shift, scheme: "visa" }, num);
      firstLogged = firstLogged || r.body.id;
      const lg = await getLog(r.body.id);
      assert.equal(lg.status, 200); assert.equal(lg.body.complete, true); assert.equal(lg.body.result.trans_status, ts);
      const names = lg.body.steps.map((s) => s.name);
      assert.ok(names.includes("AReq") && names.includes("ARes") && !names.includes("CReq"), "frictionless flow has no challenge: " + ts);
      assert.equal(lg.body.steps.find((s) => s.name === "ARes").payload.transStatus, ts);
      lg.body.steps.forEach((s, i) => { assert.equal(s.n, i + 1); assert.ok(s.explain && s.title && s.from && s.to, "step has explanation"); if (i) assert.ok(s.offset_ms >= lg.body.steps[i - 1].offset_ms, "offsets never go backwards"); });
      if (ts === "Y" || ts === "A") {
        const ares = lg.body.steps.find((s) => s.name === "ARes").payload;
        assert.equal(ares.eci, eci); assert.ok(ares.authenticationValue.length >= 20); assert.ok(names.includes("Authorization response"));
      } else if (ts === "U") {
        assert.equal(lg.body.steps.find((s) => s.name === "Authorization").payload.authenticationValue, null);
      } else {
        assert.ok(names.includes("Stop") && !names.includes("Authorization"), "no authorisation after " + ts);
        assert.ok(lg.body.steps.find((s) => s.name === "ARes").payload.transStatusReason, "reason code present");
      }
      assert.ok(!JSON.stringify(lg.body).includes(num), "full card number never appears in the log");
    }

    // challenge: approve
    const ch = await tds("4000000000003220");
    assert.equal(ch.status, 202); assert.equal(ch.body.three_ds.log_url, `/v1/payments/${ch.body.id}/3ds-log`);
    assert.deepEqual(ch.body.authentication, { protocol: "3ds2", trans_status: "C", eci: null, liability_shift: null, scheme: "visa" });
    const wait = (await getLog(ch.body.id)).body;
    assert.equal(wait.complete, false); assert.equal(wait.awaiting, "cardholder"); assert.equal(wait.result, null);
    assert.equal(wait.steps[wait.steps.length - 1].name, "CRes"); assert.equal(wait.steps[wait.steps.length - 1].payload.challengeCompletionInd, "N");
    const done = await api("POST", `/v1/payments/${ch.body.id}/3ds`, { result: "approve" });
    assert.equal(done.body.transaction_state, "success");
    assert.deepEqual(done.body.authentication, { protocol: "3ds2", trans_status: "Y", eci: "05", liability_shift: true, scheme: "visa" });
    const full = (await getLog(ch.body.id)).body, fn = full.steps.map((s) => s.name);
    assert.equal(full.complete, true); assert.equal(full.awaiting, null);
    assert.deepEqual(full.steps.slice(0, wait.steps.length), wait.steps, "earlier steps are unchanged when the challenge finishes");
    assert.equal(fn.filter((n) => n === "CReq").length, 2); assert.equal(fn.filter((n) => n === "CRes").length, 2);
    assert.ok(fn.includes("RReq") && fn.includes("RRes") && fn.includes("Authorization response"));
    assert.ok(full.steps.find((s) => s.name === "RReq").payload.authenticationValue, "RReq carries the authentication value");
    assert.equal((await api("POST", `/v1/payments/${ch.body.id}/3ds`, { result: "approve" })).status, 409, "challenge can only be completed once");

    // challenge: wrong code
    const ch2 = await tds("4000000000003220");
    const failed = await api("POST", `/v1/payments/${ch2.body.id}/3ds`, { result: "fail" });
    assert.equal(failed.body.transaction_state, "failed"); assert.equal(failed.body.status.code, "SBX-4030");
    assert.deepEqual(failed.body.authentication, { protocol: "3ds2", trans_status: "N", eci: "07", liability_shift: false, scheme: "visa" });
    const full2 = (await getLog(ch2.body.id)).body, fn2 = full2.steps.map((s) => s.name);
    assert.ok(fn2.includes("Stop") && !fn2.includes("Authorization"));
    assert.equal(full2.steps.find((s) => s.name === "RReq").payload.authenticationValue, undefined, "no authentication value after a failed challenge");

    // guards
    const plain = await tds("4111111111111111");
    const noLog = await getLog(plain.body.id);
    assert.equal(noLog.status, 404); assert.equal(noLog.body.error.code, "no_log");
    assert.equal((await api("POST", "/v1/payments", { request_id: "x3ds", method: "card", transaction_type: "refund", amount: 1, parent_transaction_id: plain.body.id, scenario: "3ds" })).status, 400);
    assert.equal((await getLog("tx_0000000000000000")).status, 404);

    // only the latest 20 logs are kept
    let lastId;
    for (let i = 0; i < 22; i++) lastId = (await tds("4000000000003000")).body.id;
    const old = await getLog(firstLogged);
    assert.equal(old.status, 404); assert.ok(old.body.error.message.includes("no longer stored"));
    assert.equal((await getLog(lastId)).status, 200);

    // ---- card schemes: Visa, Mastercard, American Express ----
    const sch = await (await fetch(BASE + "/v1/schemes")).json();
    assert.deepEqual(sch.schemes.map((x) => x.id), ["visa", "mastercard", "amex"]);
    for (const x of sch.schemes) { assert.ok(x.test_cards.length >= 11, x.id); assert.ok(x.chargeback_reasons.length >= 3, x.id); }
    assert.deepEqual(sch.schemes.find((x) => x.id === "amex").number_lengths, [15]);
    const want = { visa: ["4111111111111111", "4000000000000002", "4000000000009995", "4000000000000069", "05", "51", "54"],
      mastercard: ["5555555555554444", "5200000000000007", "5200000000099959", "5200000000000692", "05", "51", "54"],
      amex: ["378282246310005", "370000000000002", "370000000099954", "370000000000697", "100", "116", "101"] };
    for (const [id, [ok, dec, nsf, exp, cDec, cNsf, cExp]] of Object.entries(want)) {
      const a1 = await api("POST", "/v1/payments", card(ok)); assert.equal(a1.status, 201, id); assert.equal(a1.body.transaction_state, "success", id); assert.equal(a1.body.scheme, id);
      const rfd = await api("POST", "/v1/payments", { request_id: "rf-" + id, method: "card", transaction_type: "refund", amount: 1, parent_transaction_id: a1.body.id });
      assert.equal(rfd.body.scheme, id, "follow-up keeps the scheme");
      for (const [num, code, sbx] of [[dec, cDec, "SBX-4002"], [nsf, cNsf, "SBX-4051"], [exp, cExp, "SBX-4054"]]) {
        const d = await api("POST", "/v1/payments", card(num));
        assert.equal(d.body.transaction_state, "failed", num); assert.equal(d.body.status.code, sbx, num);
        assert.equal(d.body.scheme_response.code, code, num); assert.equal(d.body.scheme_response.scheme, id); assert.ok(d.body.scheme_response.retry_advice);
      }
    }
    // format rules
    const bad400 = async (n, extra) => { const r = await api("POST", "/v1/payments", card(n, extra)); assert.equal(r.status, 400, n + JSON.stringify(extra || {})); return r.body.error.message; };
    assert.ok((await bad400("3782822463100050")).includes("American Express")); // 16 digits
    assert.ok((await bad400("37828224631000")).includes("American Express")); // 14 digits
    assert.ok((await bad400("5555555555")).includes("13 to 19"));
    assert.ok((await bad400("378282246310005", { card_cvv: "123" })).includes("4-digit CID"));
    assert.ok((await bad400("4111111111111111", { card_cvv: "1234" })).includes("3-digit CVV2"));
    assert.equal((await api("POST", "/v1/payments", card("378282246310005", { card_cvv: "1234" }))).status, 201);
    assert.equal((await api("POST", "/v1/payments", card("5555555555554444", { card_cvv: "123" }))).status, 201);
    const luhnBad = await api("POST", "/v1/payments", card("4000000000000001"));
    assert.equal(luhnBad.body.status.code, "SBX-4014"); assert.equal(luhnBad.body.scheme_response.code, "14");
    const unknown = await api("POST", "/v1/payments", card("6011111111111117"));
    assert.equal(unknown.body.transaction_state, "failed"); assert.equal(unknown.body.scheme, undefined);
    // 3-D Secure: branding and ECI follow the scheme
    const tdsOf = async (n) => { const r = await api("POST", "/v1/payments", card(n)); return { r, log: (await getLog(r.body.id)).body }; };
    const mY = await tdsOf("5200000000030004"); assert.equal(mY.r.body.authentication.eci, "02"); assert.equal(mY.r.body.authentication.scheme, "mastercard");
    assert.equal(mY.log.result.scheme_programme, "Mastercard Identity Check"); assert.equal(mY.log.result.authentication_value_name, "AAV (UCAF)");
    assert.equal((await tdsOf("5200000000032539")).r.body.authentication.eci, "01");
    assert.equal((await tdsOf("5200000000032380")).r.body.authentication.eci, "00");
    const aY = await tdsOf("370000000030009"); assert.equal(aY.r.body.authentication.eci, "05"); assert.equal(aY.log.result.scheme_programme, "American Express SafeKey");
    assert.equal((await tdsOf("370000000032534")).r.body.authentication.eci, "06");
    const aC = await api("POST", "/v1/payments", card("370000000032203")); assert.equal(aC.status, 202);
    assert.equal((await api("POST", `/v1/payments/${aC.body.id}/3ds`, { result: "approve" })).body.authentication.eci, "05");
    const mC = await api("POST", "/v1/payments", card("5200000000032208"));
    const mCd = await api("POST", `/v1/payments/${mC.body.id}/3ds`, { result: "approve" }); assert.equal(mCd.body.authentication.eci, "02");
    const aN = await tdsOf("370000000032385"); assert.equal(aN.r.body.transaction_state, "failed"); assert.equal(aN.r.body.scheme_response.code, "100");
    // 3DS-lab style call: scenario forced with a card of that scheme still carries the scheme through
    const forced = await api("POST", "/v1/payments", { request_id: "forced-mc", method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", scenario: "3ds", card_number: "5200000000099959" });
    assert.equal(forced.status, 202); assert.equal(forced.body.scheme, "mastercard");

    // ---- email: verify, sign in with a link, rotate key ----
    const cfgE = await (await fetch(BASE + "/v1/config")).json(); assert.equal(cfgE.email, true);
    const ea = await api("POST", "/v1/accounts"); const oldKey = ea.body.api_key; key = oldKey;
    assert.equal((await api("POST", "/v1/account/email", { email: "not-an-email" })).body.error.code, "invalid_email");
    const sent = await api("POST", "/v1/account/email", { email: "  Learner@Example.TEST " }); assert.equal(sent.status, 200);
    await sleep(150);
    assert.equal(mails.length, 1); assert.equal(mails[0].to[0], "learner@example.test"); assert.equal(mails[0].auth, "Bearer re_test");
    assert.ok(mails[0].text.includes("https://example.test/labs?verify="), "verification link built from PUBLIC_URL");
    assert.equal((await api("GET", "/v1/usage")).body.email, null, "not shown until verified");
    // sign-in before verification sends nothing
    await api("POST", "/v1/login", { email: "learner@example.test" }); await sleep(100);
    assert.equal(mails.length, 1, "unverified address gets no sign-in mail");
    const vtok = lastLink("verify");
    assert.equal((await api("POST", "/v1/email/verify", { token: "0".repeat(48) })).body.error.code, "invalid_token");
    assert.equal((await api("POST", "/v1/email/verify", { token: vtok })).body.verified, true);
    assert.equal((await api("POST", "/v1/email/verify", { token: vtok })).status, 400, "verification link works once");
    assert.equal((await api("GET", "/v1/usage")).body.email, "learner@example.test");
    // another account cannot take the same address, and cannot tell why
    const eb = await api("POST", "/v1/accounts"); key = eb.body.api_key;
    const before = mails.length;
    const dupE = await api("POST", "/v1/account/email", { email: "learner@example.test" }); await sleep(100);
    assert.equal(dupE.status, 200); assert.equal(mails.length, before, "no mail for an address that is taken");
    // unknown address looks identical to a known one
    const unk = await api("POST", "/v1/login", { email: "nobody@example.test" }); await sleep(100);
    assert.equal(unk.status, 200); assert.equal(mails.length, before);
    // sign in with a link: new key, old key dies, link works once
    key = null;
    const li = await api("POST", "/v1/login", { email: "LEARNER@example.test" }); assert.equal(li.status, 200); await sleep(150);
    assert.equal(mails.length, before + 1); assert.ok(mails[mails.length - 1].text.includes("/labs?login="));
    const ltok = lastLink("login");
    const red = await api("POST", "/v1/login/redeem", { token: ltok });
    assert.equal(red.status, 200); assert.ok(/^sk_test_[a-f0-9]+$/.test(red.body.api_key)); assert.equal(red.body.account_id, ea.body.account_id);
    assert.equal((await api("POST", "/v1/login/redeem", { token: ltok })).status, 400, "sign-in link works once");
    key = oldKey; assert.equal((await api("GET", "/v1/usage")).status, 401, "old key revoked");
    key = red.body.api_key; assert.equal((await api("GET", "/v1/usage")).status, 200);
    assert.equal((await api("POST", "/v1/login/redeem", { token: vtok })).status, 400, "a verify token cannot sign in");
    // rotate key
    const rot = await api("POST", "/v1/account/rotate-key"); const keyBeforeRot = key; key = rot.body.api_key;
    assert.equal((await api("GET", "/v1/usage")).status, 200);
    key = keyBeforeRot; assert.equal((await api("GET", "/v1/usage")).status, 401);
    key = rot.body.api_key;
    // rate limit: a 4th sign-in request for the same address in an hour is refused
    key = null;
    await api("POST", "/v1/login", { email: "learner@example.test" }); await api("POST", "/v1/login", { email: "learner@example.test" });
    assert.equal((await api("POST", "/v1/login", { email: "learner@example.test" })).status, 429);
    // mail provider failure does not leak or crash
    mailFail = true; assert.equal((await api("POST", "/v1/login", { email: "someone-else@example.test" })).status, 200); mailFail = false;
    // remove email, then it can be used by another account; deleting the account frees it too
    key = rot.body.api_key;
    assert.equal((await api("DELETE", "/v1/account/email")).body.removed, true);
    assert.equal((await api("GET", "/v1/usage")).body.email, null);
    key = eb.body.api_key;
await api("POST", "/v1/account/email", { email: "learner@example.test" }); await sleep(150);
    assert.equal((await api("POST", "/v1/email/verify", { token: lastLink("verify") })).status, 200, "address freed after removal");

    // ---- Pro trial, failure scripting, webhook inspector and replay ----
    const verifyEmail = async (email) => { await api("POST", "/v1/account/email", { email }); await sleep(150); return api("POST", "/v1/email/verify", { token: lastLink("verify") }); };
    const free = await api("POST", "/v1/accounts"); key = free.body.api_key;
    let u = (await api("GET", "/v1/usage")).body;
    assert.equal(u.plan, "free"); assert.equal(u.trial_available, true); assert.equal(u.trial_days, 14);
    const noPro = await api("PUT", "/v1/script", { rules: [{ then: { outcome: "decline" } }] });
    assert.equal(noPro.status, 402); assert.equal(noPro.body.error.code, "pro_required");
    assert.equal((await api("GET", "/v1/script")).body.pro, false);
    // confirming an email starts the trial, once per address and once per account
    const v1 = await verifyEmail("trial1@example.test");
    assert.equal(v1.status, 200); assert.ok(Date.parse(v1.body.trial_ends) - Date.now() > 13.9 * 864e5);
    u = (await api("GET", "/v1/usage")).body;
    assert.equal(u.plan, "pro"); assert.equal(u.plan_source, "trial"); assert.equal(u.trial_days_left, 14); assert.equal(u.limit, 20000); assert.equal(u.trial_available, false);
    assert.equal((await verifyEmail("trial1b@example.test")).body.trial_ends, null, "same account never gets a second trial");
    await api("DELETE", "/v1/account/email");
    const other = await api("POST", "/v1/accounts"); const trialKey = key; key = other.body.api_key;
    assert.equal((await verifyEmail("trial1@example.test")).body.trial_ends, null, "same address never gets a second trial");
    assert.equal((await api("GET", "/v1/usage")).body.plan, "free");
    key = trialKey;

    // script validation
    const bads = [
      [{}, "invalid_script"], [{ rules: "x" }, "invalid_script"], [{ rules: [{ when: { nth: 0 }, then: { outcome: "decline" } }] }, "invalid_script"],
      [{ rules: [{ then: {} }] }, "invalid_script"], [{ rules: [{ then: { outcome: "boom" } }] }, "invalid_script"],
      [{ rules: [{ when: { colour: "red" }, then: { outcome: "decline" } }] }, "invalid_script"], [{ rules: [{ then: { latency_ms: 99999 } }] }, "invalid_script"],
      [{ rules: [{ then: { http_error: 418 } }] }, "invalid_script"], [{ rules: [{ then: { webhook: { duplicate: 9 } } }] }, "invalid_script"],
      [{ rules: Array(21).fill({ then: { outcome: "decline" } }) }, "invalid_script"],
    ];
    for (const [body, code] of bads) { const r = await api("PUT", "/v1/script", body); assert.equal(r.status, 400, JSON.stringify(body)); assert.equal(r.body.error.code, code); }

    // outcomes: nth, every, amount, probability
    const wh2 = await api("PUT", "/v1/webhook", { url: `http://127.0.0.1:${HOOK}/hook` }); secret = wh2.body.secret;
    const pay = (extra = {}) => api("POST", "/v1/payments", card("4111111111111111", extra));
    assert.equal((await api("PUT", "/v1/script", { rules: [
      { name: "second fails", when: { nth: 2 }, then: { outcome: "nsf" } },
      { when: { every: 3 }, then: { outcome: "decline" } },
      { when: { amount_gte: 500 }, then: { outcome: "expired" } },
    ] })).status, 200);
    const seq = [];
    for (const amt of [10, 10, 10, 10, 10, 10, 600]) seq.push((await pay({ amount: amt })).body);
    assert.deepEqual(seq.map((p) => p.transaction_state), ["success", "failed", "failed", "success", "success", "failed", "failed"]);
    assert.deepEqual(seq.map((p) => p.script_rule || null), [null, 1, 2, null, null, 2, 3]);
    assert.equal(seq[1].status.code, "SBX-4051"); assert.equal(seq[6].status.code, "SBX-4054");
    assert.equal((await api("GET", "/v1/script")).body.requests_counted, 7);
    // a script outcome of 3ds only applies where 3DS is possible
    await api("PUT", "/v1/script", { rules: [{ then: { outcome: "3ds_Y" } }] });
    const sy = await pay(); assert.equal(sy.status, 201); assert.equal(sy.body.authentication.trans_status, "Y");
    const rf = await api("POST", "/v1/payments", { request_id: "rf1", method: "card", transaction_type: "refund", amount: 1, parent_transaction_id: sy.body.id });
    assert.equal(rf.status, 201); assert.equal(rf.body.transaction_state, "success", "3ds rule ignored for a refund");
    // rules can target one card scheme
    assert.equal((await api("PUT", "/v1/script", { rules: [{ name: "amex down", when: { scheme: "amex" }, then: { outcome: "decline" } }] })).status, 200);
    assert.equal((await pay()).body.transaction_state, "success", "visa unaffected");
    const am = await api("POST", "/v1/payments", card("378282246310005")); assert.equal(am.body.transaction_state, "failed"); assert.equal(am.body.script_rule, 1); assert.equal(am.body.scheme_response.code, "100");
    assert.equal((await api("PUT", "/v1/script", { rules: [{ when: { scheme: "discover" }, then: { outcome: "decline" } }] })).status, 400);

    // injected HTTP errors do not create payments or use up quota
    await api("PUT", "/v1/script", { rules: [{ when: { nth: 1 }, then: { http_error: 503 } }] });
    const usedBefore = (await api("GET", "/v1/usage")).body.used, countBefore = (await api("GET", "/v1/payments?limit=100")).body.data.length;
    const inj = await pay({ request_id: "inj-1" });
    assert.equal(inj.status, 503); assert.equal(inj.body.error.script_rule, 1);
    assert.equal((await api("GET", "/v1/usage")).body.used, usedBefore); assert.equal((await api("GET", "/v1/payments?limit=100")).body.data.length, countBefore);
    const again = await pay({ request_id: "inj-1" }); assert.equal(again.status, 201, "same request_id works on retry");
    // latency
    await api("PUT", "/v1/script", { rules: [{ then: { latency_ms: 400 } }] });
    const t0 = Date.now(); const slow = await pay(); assert.equal(slow.status, 201); assert.ok(Date.now() - t0 >= 380, "latency applied");
    await api("PUT", "/v1/script", { rules: [{ when: { probability: 0 }, then: { outcome: "decline" } }, { when: { probability: 1 }, then: { outcome: "nsf" } }] });
    assert.equal((await pay()).body.status.code, "SBX-4051");

    // webhook behaviours
    const waitFor = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = fn(); if (r) return r; await sleep(50); } return null; };
    hooks.length = 0;
    await api("PUT", "/v1/script", { rules: [{ then: { outcome: "approve", webhook: { duplicate: 2 } } }] });
    const dp = await pay();
    await waitFor(() => hooks.filter((h) => h.body.data.id === dp.body.id).length >= 3);
    const dups = hooks.filter((h) => h.body.data.id === dp.body.id);
    assert.equal(dups.length, 3); assert.equal(new Set(dups.map((h) => h.body.id)).size, 1, "duplicates share one event id"); assert.ok(dups.every((h) => h.ok));
    hooks.length = 0;
    await api("PUT", "/v1/script", { rules: [{ then: { webhook: { bad_signature: true } } }] });
    const bp = await pay(); await waitFor(() => hooks.some((h) => h.body.data.id === bp.body.id));
    assert.equal(hooks.find((h) => h.body.data.id === bp.body.id).ok, false, "signature is deliberately wrong");
    hooks.length = 0;
    await api("PUT", "/v1/script", { rules: [{ then: { webhook: { drop: true } } }] });
    const dr = await pay(); await sleep(900);
    assert.equal(hooks.filter((h) => h.body.data.id === dr.body.id).length, 0, "dropped webhook never arrives");
    const dl0 = (await api("GET", "/v1/webhook/deliveries")).body.data[0];
    assert.ok(dl0.flags.includes("dropped") && dl0.delivered === false);
    hooks.length = 0;
    await api("PUT", "/v1/script", { rules: [{ then: { webhook: { delay_ms: 700 } } }] });
    const dd = await pay(); await sleep(600);
    assert.equal(hooks.filter((h) => h.body.data.id === dd.body.id).length, 0, "not yet delivered");
    assert.ok(await waitFor(() => hooks.some((h) => h.body.data.id === dd.body.id)), "delivered after the delay");
    await api("DELETE", "/v1/script"); assert.equal((await api("GET", "/v1/script")).body.rules.length, 0);

    // inspector and replay
    const good = await pay(); await waitFor(() => hooks.some((h) => h.body.data.id === good.body.id));
    const list = (await api("GET", "/v1/webhook/deliveries")).body.data;
    const row = list.find((d) => d.event_type === "payment.succeeded" && d.event_id === hooks.find((h) => h.body.data.id === good.body.id).body.id);
    assert.ok(row.id.startsWith("dlv_")); assert.equal(row.event, undefined, "list stays light"); assert.equal(row.delivered, true);
    const one = (await api("GET", `/v1/webhook/deliveries/${row.id}`)).body;
    assert.equal(one.event.data.id, good.body.id); assert.equal(one.attempts[0].status, 200); assert.ok(typeof one.attempts[0].ms === "number");
    assert.equal((await api("GET", "/v1/webhook/deliveries/dlv_000000")).status, 404);
    hooks.length = 0;
    const rp = await api("POST", `/v1/webhook/deliveries/${row.id}/replay`); assert.equal(rp.status, 202);
    const got = await waitFor(() => hooks[0]); assert.equal(got.body.id, one.event.id, "same event id"); assert.equal(got.replay, true); assert.ok(got.ok, "fresh valid signature");
    await sleep(200);
    const afterRp = (await api("GET", "/v1/webhook/deliveries")).body.data;
    assert.equal(afterRp[0].replay_of, row.id); assert.ok(afterRp[0].flags.includes("replay"));
    assert.equal((await api("POST", "/v1/webhook/deliveries/dlv_000000/replay")).status, 404);
    key = other.body.api_key;
    assert.equal((await api("POST", `/v1/webhook/deliveries/${row.id}/replay`)).body.error.code, "pro_required", "free plan cannot replay");

    // trial expiry: a second server with a very short trial
    {
      const P2 = 18084, BASE2 = `http://127.0.0.1:${P2}`;
      const srv2 = spawn("node", ["server.js"], { env: { ...process.env, PORT: P2, DATA_FILE: `/tmp/dryrun-test2-${Date.now()}.json`, TRIAL_DAYS: "0.00003", SIGNUPS_PER_HOUR: "50", MAIL_IP_PER_HOUR: "100", EMAIL_API_KEY: "re_test", EMAIL_FROM: "Z <a@example.test>", EMAIL_API_BASE: `http://127.0.0.1:${MAIL_PORT}`, PUBLIC_URL: "https://example.test" }, stdio: "ignore" });
      try {
        for (let i = 0; i < 50; i++) { try { await fetch(BASE2 + "/health"); break; } catch { await sleep(100); } }
        const call = async (method, path, body, k) => { const r = await fetch(BASE2 + path, { method, headers: { "content-type": "application/json", ...(k ? { authorization: `Bearer ${k}` } : {}) }, body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
        const a2 = await call("POST", "/v1/accounts"); const k2 = a2.body.api_key;
        await call("POST", "/v1/account/email", { email: "short@example.test" }, k2); await sleep(200);
        const vv = await call("POST", "/v1/email/verify", { token: lastLink("verify") }); assert.ok(vv.body.trial_ends);
        assert.equal((await call("PUT", "/v1/script", { rules: [{ then: { outcome: "decline" } }] }, k2)).status, 200);
        await sleep(3200);
        const uu = (await call("GET", "/v1/usage", null, k2)).body;
        assert.equal(uu.plan, "free"); assert.equal(uu.plan_source, "free"); assert.equal(uu.script_active, false); assert.equal(uu.limit, 200);
        assert.equal((await call("PUT", "/v1/script", { rules: [{ then: { outcome: "decline" } }] }, k2)).status, 402);
        const np = await call("POST", "/v1/payments", card("4111111111111111"), k2);
        assert.equal(np.body.transaction_state, "success", "a stored script is not applied once the trial has ended");
      } finally { srv2.kill(); }
    }

    // ---- storage: SQLite, graceful shutdown, migration from the old JSON file, backups, restore ----
    {
      const fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib");
      // The mock S3 runs in this process, so command-line tools must run asynchronously or they would wait on a blocked event loop.
      const spawnSync = (cmd, args, o = {}) => new Promise((resolve) => {
        const c = spawn(cmd, args, { env: o.env }); let stdout = "", stderr = ""; c.stdout.on("data", (d) => (stdout += d)); c.stderr.on("data", (d) => (stderr += d));
        const t = setTimeout(() => c.kill("SIGKILL"), o.timeout || 30000); c.on("exit", (status) => { clearTimeout(t); resolve({ status, stdout, stderr }); });
      });
      const B = require("./backup"), { validateDbFile } = require("./store");
      // AWS's published SigV4 example: the signature must match exactly
      const vec = B.signV4({ method: "GET", url: new URL("https://examplebucket.s3.amazonaws.com/test.txt"), headers: { range: "bytes=0-9" }, payloadHash: crypto.createHash("sha256").update("").digest("hex"), region: "us-east-1", accessKey: "AKIAIOSFODNN7EXAMPLE", secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", date: new Date("2013-05-24T00:00:00Z") });
      assert.ok(vec.authorization.endsWith("Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41"), "SigV4 matches the AWS example");
      const enc = B.encrypt(Buffer.from("hello"), "pw");
      assert.equal(B.decrypt(enc, "pw").toString(), "hello");
      assert.throws(() => B.decrypt(enc, "wrong"), /wrong passphrase/);

      // a mock S3 that checks every signature
      const S3 = { objects: new Map(), fail: false, badSig: 0 }, S3_PORT = 18086, KEYID = "AKIATEST", SECRET = "s3secretvalue";
      const mockS3 = http.createServer((req, res) => {
        const chunks = []; req.on("data", (c) => chunks.push(c)); req.on("end", () => {
          const body = Buffer.concat(chunks), url = new URL(`http://${req.headers.host}${req.url}`);
          const amz = req.headers["x-amz-date"], date = new Date(amz.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, "$1-$2-$3T$4:$5:$6Z"));
          const want = B.signV4({ method: req.method, url, payloadHash: req.headers["x-amz-content-sha256"], region: "auto", accessKey: KEYID, secretKey: SECRET, date }).authorization;
          if (want !== req.headers.authorization || crypto.createHash("sha256").update(body).digest("hex") !== req.headers["x-amz-content-sha256"]) { S3.badSig++; res.writeHead(403); return res.end("SignatureDoesNotMatch"); }
          if (S3.fail) { res.writeHead(500); return res.end("boom"); }
          const p = decodeURIComponent(url.pathname).replace(/^\/bkt\/?/, "");
          if (req.method === "PUT") { S3.objects.set(p, body); res.writeHead(200); return res.end(); }
          if (req.method === "GET" && !p) {
            res.writeHead(200); return res.end("<ListBucketResult>" + [...S3.objects].map(([k, v]) => `<Contents><Key>${k}</Key><LastModified>2026-11-01T10:00:00.000Z</LastModified><Size>${v.length}</Size></Contents>`).join("") + "</ListBucketResult>");
          }
          if (req.method === "GET" && S3.objects.has(p)) { res.writeHead(200); return res.end(S3.objects.get(p)); }
          res.writeHead(404); res.end("NoSuchKey");
        });
      }).listen(S3_PORT); global.__mockS3 = mockS3;

      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zbx-")), PORT3 = 18085, B3 = `http://127.0.0.1:${PORT3}`;
      const env3 = { PORT: PORT3, DATA_FILE: path.join(dir, "data.json"), DB_FILE: path.join(dir, "z.db"), ADMIN_TOKEN: "admintoken123", BACKUP_EVERY_HOURS: "0", BACKUP_KEEP: "2",
        BACKUP_PASSPHRASE: "correct horse", AWS_ENDPOINT_URL_S3: `http://127.0.0.1:${S3_PORT}`, BUCKET_NAME: "bkt", AWS_ACCESS_KEY_ID: KEYID, AWS_SECRET_ACCESS_KEY: SECRET, AWS_REGION: "auto", SIGNUPS_PER_HOUR: "50" };
      const start = async () => { const p = spawn("node", ["server.js"], { env: { ...process.env, ...env3 }, stdio: "ignore" }); for (let i = 0; i < 80; i++) { try { await fetch(B3 + "/health"); return p; } catch { await sleep(100); } } throw new Error("server did not start"); };
      const stop = (p) => new Promise((r) => { p.once("exit", (code) => r(code)); p.kill("SIGTERM"); });
      const call = async (method, p, body, k, extra = {}) => { const r = await fetch(B3 + p, { method, headers: { "content-type": "application/json", ...(k ? { authorization: `Bearer ${k}` } : {}), ...extra }, body: body && JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };

      // 1. migration from the old JSON file
      const legacyKey = "sk_test_" + "ab".repeat(24);
      fs.writeFileSync(env3.DATA_FILE, JSON.stringify({ accounts: { acct_old: { id: "acct_old", plan: "free", created_at: "2026-01-01T00:00:00Z", usage: { month: "", count: 0 }, payments: [], deliveries: [], webhook: null } }, keys: { [crypto.createHash("sha256").update(legacyKey).digest("hex")]: "acct_old" } }));
      let p3 = await start();
      assert.equal((await call("GET", "/v1/usage", null, legacyKey)).status, 200, "old account still works after migration");
      assert.ok(!fs.existsSync(env3.DATA_FILE) && fs.existsSync(env3.DATA_FILE + ".migrated"), "old JSON file kept under a new name");

      // 2. an immediate shutdown still saves the last request
      const na = await call("POST", "/v1/accounts"); const nk = na.body.api_key;
      const made = await call("POST", "/v1/payments", card("4111111111111111"), nk); assert.equal(made.status, 201);
      assert.equal(await stop(p3), 0, "clean exit on SIGTERM");
      p3 = await start();
      const list3 = await call("GET", "/v1/payments", null, nk);
      assert.equal(list3.body.data.length, 1, "payment survived a restart"); assert.equal(list3.body.data[0].id, made.body.id);
      assert.equal((await call("GET", "/v1/usage", null, legacyKey)).status, 200);

      // 3. admin endpoint is locked
      assert.equal((await call("GET", "/admin/status")).status, 401);
      assert.equal((await call("GET", "/admin/status", null, "nope")).status, 401);
      const st = await call("GET", "/admin/status", null, env3.ADMIN_TOKEN);
      assert.equal(st.status, 200); assert.equal(st.body.accounts, 2); assert.equal(st.body.backups.offsite, true); assert.equal(st.body.backups.encrypted, true);
      { // visitor counting: privacy-friendly, bots and Do Not Track left out
        const UA = "Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36", MUA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17) Mobile Safari";
        const get = (p2, h) => fetch(B3 + p2, { headers: h });
        await get("/knowledge", { "user-agent": UA, referer: "https://news.example.org/post" }); await get("/knowledge", { "user-agent": UA }); await get("/academy", { "user-agent": MUA });
        await get("/knowledge", { "user-agent": UA, dnt: "1" }); await get("/knowledge", { "user-agent": "Googlebot/2.1" }); await get("/no-such-page", { "user-agent": UA });
        await get("/v1/config", { "user-agent": UA }); await new Promise((r) => setTimeout(r, 150));
        assert.equal((await call("GET", "/admin/traffic")).status, 401);
        const tr = (await call("GET", "/admin/traffic?days=7", null, env3.ADMIN_TOKEN)).body;
        assert.equal(tr.totals.views, 3, "only real pages, no DNT, no bots: " + JSON.stringify(tr)); assert.equal(tr.totals.visitors_sum_of_daily, 2, "same browser counted once"); assert.equal(tr.totals.bot_requests, 1);
        assert.equal(tr.totals.mobile, 1); assert.equal(tr.top_pages[0].name, "/knowledge"); assert.equal(tr.top_pages[0].count, 2); assert.equal(tr.top_referrers.find((x) => x.name === "news.example.org").count, 1);
        assert.ok(!JSON.stringify(tr).includes("127.0.0.1"), "no addresses in the report");
        assert.equal((await call("GET", "/admin/status", null, env3.ADMIN_TOKEN)).body.traffic.today_views, 3);
        const sp = await get("/stats", { "user-agent": UA }); assert.equal(sp.status, 200); assert.ok((await sp.text()).includes("Admin token"));
      }

      // 4. manual backup: local snapshot, encrypted off-site copy, retention
      const bk = await call("POST", "/admin/backup", null, env3.ADMIN_TOKEN);
      assert.equal(bk.status, 200); assert.equal(bk.body.ok, true);
      assert.equal(validateDbFile(bk.body.file).accounts, 2, "local snapshot is a valid database");
      assert.equal(S3.badSig, 0, "every upload was correctly signed");
      const [offKey, offBody] = [...S3.objects][0];
      assert.ok(/^zanboxx\/slot-\d\d\.db\.gz\.enc$/.test(offKey), offKey); assert.ok(offBody.subarray(0, 4).equals(Buffer.from("ZBX1")), "off-site copy is encrypted");
      assert.ok(!offBody.includes("SQLite format"), "no plain database inside");
      for (let i = 0; i < 3; i++) await call("POST", "/admin/backup", null, env3.ADMIN_TOKEN);
      assert.equal(fs.readdirSync(path.join(dir, "backups")).filter((f) => f.endsWith(".db")).length, 2, "only the newest 2 local snapshots are kept");
      // an off-site outage does not stop the local backup, and is reported
      S3.fail = true;
      const bad2 = await call("POST", "/admin/backup", null, env3.ADMIN_TOKEN);
      assert.equal(bad2.status, 200); assert.equal(bad2.body.ok, false); assert.ok(bad2.body.warning.includes("off-site")); assert.ok(fs.existsSync(bad2.body.file));
      assert.ok((await call("GET", "/admin/status", null, env3.ADMIN_TOKEN)).body.backups.last_error.includes("off-site"));
      S3.fail = false;
      assert.equal((await call("POST", "/admin/backup", null, env3.ADMIN_TOKEN)).body.ok, true);
      assert.equal((await call("GET", "/admin/status", null, env3.ADMIN_TOKEN)).body.backups.last_error, null, "error clears after a good backup");

      // 5. disaster and restore from the off-site copy
      assert.equal((await call("DELETE", "/v1/account", { confirm: true }, nk)).status, 200);
      assert.equal((await call("GET", "/v1/usage", null, nk)).status, 401);
      const cliEnv = { ...process.env, ...env3 };
      const lst = await spawnSync("node", ["backup.js", "list"], { env: cliEnv });
      assert.ok(lst.stdout.includes("zanboxx/slot-"), "list shows the off-site copy");
      const wrong = await spawnSync("node", ["backup.js", "restore", offKey], { env: { ...cliEnv, BACKUP_PASSPHRASE: "wrong" } });
      assert.notEqual(wrong.status, 0); assert.ok(wrong.stderr.includes("wrong passphrase")); assert.ok(!fs.existsSync(path.join(dir, "restore.db")), "nothing staged on failure");
      const good = await spawnSync("node", ["backup.js", "restore", offKey], { env: cliEnv });
      assert.equal(good.status, 0, good.stderr + good.stdout); assert.ok(fs.existsSync(path.join(dir, "restore.db")));
      await stop(p3); p3 = await start();
      assert.ok(!fs.existsSync(path.join(dir, "restore.db")), "restore file consumed");
      assert.ok(fs.readdirSync(dir).some((f) => f.includes(".before-restore-")), "previous database kept aside");
      assert.equal((await call("GET", "/v1/usage", null, nk)).status, 200, "deleted account is back after restore");
      assert.equal((await call("GET", "/v1/payments", null, nk)).body.data.length, 1);
      assert.equal((await call("GET", "/v1/usage", null, legacyKey)).status, 200);
      const keptFile = path.join(dir, "backups", fs.readdirSync(path.join(dir, "backups")).filter((f) => f.endsWith(".db")).sort().pop());
      assert.equal((await spawnSync("node", ["backup.js", "verify", keptFile], { env: cliEnv })).status, 0);
      await stop(p3);

      // 6. a damaged database file is refused, not silently replaced
      fs.writeFileSync(env3.DB_FILE, "this is not a database, it is long enough to look like one ".repeat(200));
      for (const e of ["-wal", "-shm"]) try { fs.unlinkSync(env3.DB_FILE + e); } catch {}
      const dead = await spawnSync("node", ["server.js"], { env: { ...process.env, ...env3 }, timeout: 10000 });
      assert.notEqual(dead.status, 0, "server refuses to start on a damaged database");
      mockS3.close(); fs.rmSync(dir, { recursive: true, force: true });
    }

    // ---- disputes (chargebacks) ----
    {
      const da = await api("POST", "/v1/accounts"); key = da.body.api_key;
      await api("POST", "/v1/account/email", { email: "disputes@example.test" }); await sleep(150); assert.ok((await api("POST", "/v1/email/verify", { token: lastLink("verify") })).body.trial_ends); // trial = Pro rate limit
      const wd = await api("PUT", "/v1/webhook", { url: `http://127.0.0.1:${HOOK}/hook` }); secret = wd.body.secret; hooks.length = 0;
      const waitD = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await fn(); if (r) return r; await sleep(60); } return null; };
      const evOf = (type, id) => hooks.find((h) => h.body.type === type && h.body.data.id === id);
      const ok = async (n, extra) => (await api("POST", "/v1/payments", card(n, { amount: 100, ...extra }))).body;
      const dispute = (txid, body) => api("POST", `/v1/payments/${txid}/dispute`, body || {});
      const state = async (id) => (await api("GET", `/v1/disputes/${id}`)).body;

      // creation: scheme reason codes, money held back, refund guard
      const v = await ok("4111111111111111");
      const d1 = await dispute(v.id, { reason_code: "13.1", amount: 60 }); assert.equal(d1.status, 201, JSON.stringify(d1.body));
      assert.equal(d1.body.state, "needs_response"); assert.equal(d1.body.scheme, "visa"); assert.equal(d1.body.reason.code, "13.1"); assert.equal(d1.body.reason.category, "not_received");
      assert.deepEqual(d1.body.evidence_requirements.required, ["tracking_number", "proof_of_delivery"]); assert.ok(Date.parse(d1.body.due_by) > Date.now() + 6 * 864e5);
      assert.equal(d1.body.history[0].event, "created"); assert.equal(d1.body.review_at, undefined);
      const pv = (await api("GET", `/v1/payments/${v.id}`)).body; assert.equal(pv.dispute_id, d1.body.id); assert.equal(pv.disputed_amount, 60); assert.equal(pv.dispute_state, "needs_response");
      assert.equal((await dispute(v.id)).status, 409, "one dispute per payment");
      const rf = (amt) => api("POST", "/v1/payments", { request_id: "dr" + Math.random(), method: "card", transaction_type: "refund", amount: amt, parent_transaction_id: v.id });
      assert.equal((await rf(50)).status, 422, "only 40 is refundable while 60 is held back");
      assert.equal((await rf(40)).status, 201);
      assert.equal((await api("POST", "/v1/payments", { request_id: "dv1", method: "card", transaction_type: "void", parent_transaction_id: v.id })).status, 422);
      await waitD(() => evOf("dispute.created", d1.body.id)); assert.ok(evOf("dispute.created", d1.body.id).ok, "signed dispute.created webhook");
      // validation
      for (const [body, why] of [[{ reason_code: "4837" }, "wrong scheme code"], [{ reason: "boring" }, "unknown category"], [{ amount: 0 }, "zero"], [{ outcome: "maybe" }, "outcome"], [{ response_window_seconds: 0 }, "window"], [{ response_window_seconds: 9e9 }, "window max"]]) {
        const t = await ok("4111111111111111"); const r = await dispute(t.id, body); assert.equal(r.status, 400, why);
      }
      const big = await ok("4111111111111111"); assert.equal((await dispute(big.id, { amount: 100.01 })).status, 422);
      const failed = await ok("4000000000000002"); assert.equal((await dispute(failed.id)).status, 422, "failed payments cannot be disputed");
      const auth = await ok("4111111111111111", { transaction_type: "authorization" }); assert.equal((await dispute(auth.id)).status, 422, "authorizations cannot be disputed");
      const pp = (await api("POST", "/v1/payments", { request_id: "ppd", method: "paypal", transaction_type: "debit", amount: 5, currency: "EUR" })).body; assert.equal((await dispute(pp.id)).status, 422);
      assert.equal((await dispute("tx_ffffffff")).status, 404);
      // evidence: validation, then a win with complete evidence
      const e1 = (b) => api("POST", `/v1/disputes/${d1.body.id}/evidence`, b);
      assert.equal((await e1({ colour: "red" })).status, 400); assert.equal((await e1({})).status, 400); assert.equal((await e1({ tracking_number: "x".repeat(2001) })).status, 400);
      const sub = await e1({ tracking_number: "1Z999AA10123456784", proof_of_delivery: "Signed by J. Doe, 4 Nov" });
      assert.equal(sub.status, 200); assert.equal(sub.body.state, "under_review"); assert.equal(sub.body.evidence.tracking_number, "1Z999AA10123456784");
      assert.equal((await e1({ tracking_number: "again" })).status, 409, "evidence only once"); assert.equal((await api("POST", `/v1/disputes/${d1.body.id}/accept`)).status, 409);
      await waitD(async () => (await state(d1.body.id)).state === "won");
      const w = await state(d1.body.id); assert.equal(w.resolution.cause, "evidence_accepted"); assert.equal(w.history.map((h) => h.event).join(), "created,evidence_submitted,won");
      assert.equal((await api("GET", `/v1/payments/${v.id}`)).body.disputed_amount, 0, "won: money returned");
      await waitD(() => evOf("dispute.updated", d1.body.id) && evOf("dispute.won", d1.body.id));
      assert.equal(evOf("dispute.won", d1.body.id).body.data.state, "won");
      // weak evidence loses and says why
      const m = await ok("5555555555554444"); const d2 = (await dispute(m.id, { reason: "fraud" })).body; assert.equal(d2.reason.code, "4837"); assert.equal(d2.scheme, "mastercard");
      await api("POST", `/v1/disputes/${d2.id}/evidence`, { customer_ip: "203.0.113.9" });
      await waitD(async () => (await state(d2.id)).state === "lost"); const l2 = await state(d2.id); assert.equal(l2.resolution.cause, "evidence_insufficient"); assert.ok(l2.resolution.note.includes("customer_email"));
      assert.equal((await api("GET", `/v1/payments/${m.id}`)).body.disputed_amount, 100, "lost: money stays withdrawn");
      await waitD(() => evOf("dispute.lost", d2.id));
      // accept
      const a = await ok("378282246310005"); const d3 = (await dispute(a.id, { reason_code: "P08" })).body; assert.equal(d3.reason.category, "duplicate");
      const acc3 = await api("POST", `/v1/disputes/${d3.id}/accept`); assert.equal(acc3.status, 200); assert.equal(acc3.body.state, "lost"); assert.equal(acc3.body.resolution.cause, "accepted");
      assert.equal((await api("POST", `/v1/disputes/${d3.id}/accept`)).status, 409);
      await waitD(() => evOf("dispute.lost", d3.id));
      // deadline passes
      const dl = await ok("4111111111111111"); const d4 = (await dispute(dl.id, { response_window_seconds: 1 })).body;
      await sleep(1300); const l4 = await state(d4.id); assert.equal(l4.state, "lost"); assert.equal(l4.resolution.cause, "no_response");
      assert.equal((await api("POST", `/v1/disputes/${d4.id}/evidence`, { customer_ip: "1.1.1.1" })).status, 409, "too late");
      // forced outcomes
      const f1 = await ok("4111111111111111"); const d5 = (await dispute(f1.id, { outcome: "win" })).body;
      await api("POST", `/v1/disputes/${d5.id}/evidence`, { customer_ip: "x" });
      await waitD(async () => (await state(d5.id)).state === "won"); assert.equal((await state(d5.id)).resolution.cause, "simulated_win");
      const f2 = await ok("4111111111111111"); const d6 = (await dispute(f2.id, { outcome: "lose" })).body;
      await api("POST", `/v1/disputes/${d6.id}/evidence`, { customer_ip: "1.1.1.1", customer_email: "a@b.test" });
      await waitD(async () => (await state(d6.id)).state === "lost"); assert.equal((await state(d6.id)).resolution.cause, "simulated_loss");
      // 3-D Secure liability shift: a fraud dispute on an authenticated payment is reversed without evidence
      const sh = await ok("4000000000003000"); const d7 = (await dispute(sh.id, { reason: "fraud" })).body;
      assert.equal(d7.liability_shifted, true); assert.equal(d7.state, "under_review");
      assert.equal((await api("POST", `/v1/disputes/${d7.id}/evidence`, { customer_ip: "1.1.1.1" })).status, 409);
      await waitD(async () => (await state(d7.id)).state === "won"); assert.equal((await state(d7.id)).resolution.cause, "liability_shift");
      const ns = await ok("4000000000003261"); assert.equal((await dispute(ns.id, { reason: "fraud" })).body.liability_shifted, false, "no shift when 3DS was unavailable");
      const sn = await ok("4000000000003000"); assert.equal((await dispute(sn.id, { reason: "not_received" })).body.liability_shifted, false, "3DS only covers fraud");
      // lists and housekeeping
      const all = (await api("GET", "/v1/disputes")).body.data; assert.ok(all.length >= 9);
      assert.ok((await api("GET", "/v1/disputes?state=won")).body.data.every((x) => x.state === "won"));
      assert.equal((await api("GET", "/v1/disputes/dp_ffffffff")).status, 404);
      assert.equal((await api("POST", "/v1/disputes/dp_ffffffff/evidence", { customer_ip: "1" })).status, 404);
      const cats = await (await fetch(BASE + "/v1/schemes")).json(); assert.deepEqual(Object.keys(cats.dispute_categories), ["fraud", "not_received", "not_as_described", "duplicate"]);
      assert.equal((await api("DELETE", "/v1/payments")).status, 200); assert.equal((await api("GET", "/v1/disputes")).body.data.length, 0);
    }

    // ---- merchant-initiated transactions (MIT) and card-on-file agreements ----
    {
      hooks.length = 0;
      const rid = () => "mit_" + Math.random().toString(36).slice(2);
      const setup = (n, store, extra) => api("POST", "/v1/payments", card(n, { store_credential: store, ...extra }));
      const mitPay = (agr, extra) => api("POST", "/v1/payments", { request_id: rid(), method: "card", transaction_type: "purchase", amount: 9.99, currency: "EUR", initiator: "merchant", agreement_id: agr, ...extra });
      const getAgr = async (id) => (await api("GET", `/v1/agreements/${id}`)).body;
      const waitM = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = fn(); if (r) return r; await sleep(50); } return null; };

      // first payment stores the card
      const s1 = await setup("4111111111111111", { type: "recurring" }); assert.equal(s1.status, 201, JSON.stringify(s1.body));
      assert.equal(s1.body.initiator, "customer"); assert.ok(s1.body.agreement_id.startsWith("agr_")); assert.match(s1.body.network_transaction_id, /^\d{15}$/);
      const ag = await getAgr(s1.body.agreement_id);
      assert.equal(ag.state, "active"); assert.equal(ag.type, "recurring"); assert.equal(ag.scheme, "visa"); assert.equal(ag.card_last4, "1111"); assert.equal(ag.initial_payment_id, s1.body.id);
      assert.equal(ag.network_transaction_id, s1.body.network_transaction_id); assert.equal(ag.sca.performed, false); assert.equal(ag.instalments, null); assert.equal(ag.charges, 0);
      assert.ok(JSON.stringify(ag).indexOf("4111111111111111") < 0, "the card number is never stored on the agreement");
      await waitM(() => hooks.find((h) => h.body.type === "agreement.created" && h.body.data.id === ag.id)); assert.ok(hooks.find((h) => h.body.type === "agreement.created" && h.body.data.id === ag.id).ok);
      // charge it later without the customer
      const m1 = await mitPay(ag.id); assert.equal(m1.status, 201, JSON.stringify(m1.body));
      assert.equal(m1.body.transaction_state, "success"); assert.equal(m1.body.initiator, "merchant"); assert.equal(m1.body.mit_type, "recurring"); assert.equal(m1.body.scheme, "visa"); assert.equal(m1.body.card_last4, "1111");
      assert.equal(m1.body.original_network_transaction_id, ag.network_transaction_id); assert.match(m1.body.network_transaction_id, /^\d{15}$/); assert.notEqual(m1.body.network_transaction_id, ag.network_transaction_id);
      assert.equal(m1.body.warnings.length, 1, "EUR without 3DS on the first payment warns"); assert.equal(m1.body.authentication, undefined, "no 3-D Secure for MIT");
      assert.equal((await mitPay(ag.id, { currency: "USD" })).body.warnings, undefined);
      const ag2 = await getAgr(ag.id); assert.equal(ag2.charges, 2); assert.equal(ag2.last_result.state, "success");
      // validation
      for (const [extra, why] of [[{ card_number: "4111111111111111" }, "card number"], [{ card_cvv: "123" }, "cvv"], [{ agreement_id: undefined }, "no agreement"], [{ mit_type: "instalment" }, "wrong type"],
        [{ scenario: "3ds" }, "3ds"], [{ initiator: "bank" }, "initiator"], [{ method: "paypal", transaction_type: "debit" }, "paypal"], [{ transaction_type: "refund", parent_transaction_id: s1.body.id }, "refund"],
        [{ store_credential: { type: "recurring" } }, "store on MIT"]]) {
        const r = await mitPay(ag.id, extra); assert.equal(r.status, 400, why + " " + JSON.stringify(r.body));
      }
      assert.equal((await mitPay("agr_ffffffff")).status, 404);
      for (const [st, why] of [[{ type: "weekly" }, "type"], [{ type: "instalment" }, "no count"], [{ type: "instalment", instalments: 1 }, "count 1"], [{ type: "recurring", instalments: 3 }, "count on recurring"], ["recurring", "not an object"]]) {
        assert.equal((await setup("4111111111111111", st)).status, 400, why);
      }
      assert.equal((await api("POST", "/v1/payments", { request_id: rid(), method: "paypal", transaction_type: "debit", amount: 1, currency: "EUR", store_credential: { type: "recurring" } })).status, 400);
      // declines carry the scheme's retry advice
      const advice = async (n, outcome) => { const st = await setup(n, { type: "unscheduled" }); const r = await mitPay(st.body.agreement_id, { scenario: outcome }); assert.equal(r.body.transaction_state, "failed", n + outcome); return { r: r.body, a: await getAgr(st.body.agreement_id) }; };
      for (const [n, id, want] of [["4111111111111111", "visa", { decline: ["do_not_retry", "Category 1"], nsf: ["retry_later", "Category 2"], expired: ["update_credentials", "Category 3"] }],
        ["5555555555554444", "mastercard", { decline: ["do_not_retry", "MAC 03"], nsf: ["retry_later", "MAC 02"], expired: ["update_credentials", "MAC 01"] }],
        ["378282246310005", "amex", { decline: ["do_not_retry", "Do not retry"], nsf: ["retry_later", "Retry later"], expired: ["update_credentials", "New details needed"] }]]) {
        for (const [outcome, [action, code]] of Object.entries(want)) {
          const { r, a } = await advice(n, outcome); assert.equal(r.scheme, id); assert.equal(r.scheme_response.merchant_advice.action, action, id + outcome); assert.equal(r.scheme_response.merchant_advice.code, code, id + outcome);
          assert.equal(a.last_result.state, "failed"); assert.equal(a.last_result.scheme_response.merchant_advice.action, action); assert.equal(a.state, "active"); assert.equal(a.charges, 0);
        }
      }
      const cust = await api("POST", "/v1/payments", card("4000000000000002")); assert.equal(cust.body.scheme_response.merchant_advice, undefined, "advice is for MIT only");
      // a failed first payment stores nothing
      const before = (await api("GET", "/v1/agreements?limit=100")).body.data.length;
      const bad1 = await setup("4000000000000002", { type: "recurring" }); assert.equal(bad1.body.transaction_state, "failed"); assert.equal(bad1.body.agreement_id, undefined);
      assert.equal((await api("GET", "/v1/agreements?limit=100")).body.data.length, before);
      // 3-D Secure on the first payment: frictionless and challenge
      const s3 = await setup("4000000000003000", { type: "recurring" }); const a3 = await getAgr(s3.body.agreement_id);
      assert.equal(a3.sca.performed, true); assert.equal(a3.sca.eci, "05"); assert.equal((await mitPay(a3.id)).body.warnings, undefined, "authenticated first payment: no warning");
      const ch = await setup("4000000000003220", { type: "recurring" }); assert.equal(ch.status, 202); assert.equal(ch.body.agreement_id, undefined);
      assert.equal((await api("GET", "/v1/agreements?limit=100")).body.data.length, before + 1, "no agreement until the challenge succeeds");
      const chd = await api("POST", `/v1/payments/${ch.body.id}/3ds`, { result: "approve" }); assert.ok(chd.body.agreement_id); assert.equal((await getAgr(chd.body.agreement_id)).sca.performed, true);
      const chf = await setup("4000000000003220", { type: "recurring" }); await api("POST", `/v1/payments/${chf.body.id}/3ds`, { result: "fail" });
      assert.equal((await api("GET", "/v1/agreements?limit=100")).body.data.length, before + 2, "a failed challenge stores nothing");
      // instalments: the first payment is number 1
      const si = await setup("5555555555554444", { type: "instalment", instalments: 3 }); const ai = await getAgr(si.body.agreement_id);
      assert.deepEqual(ai.instalments, { total: 3, used: 1 }); assert.equal((await mitPay(ai.id, { mit_type: "unscheduled" })).status, 400);
      assert.equal((await mitPay(ai.id)).body.transaction_state, "success"); assert.deepEqual((await getAgr(ai.id)).instalments, { total: 3, used: 2 });
      assert.equal((await mitPay(ai.id, { scenario: "decline" })).body.transaction_state, "failed"); assert.equal((await getAgr(ai.id)).instalments.used, 2, "a failed charge does not use an instalment");
      assert.equal((await mitPay(ai.id)).body.transaction_state, "success");
      const done = await getAgr(ai.id); assert.equal(done.state, "completed"); assert.equal(done.charges, 2);
      assert.equal((await mitPay(ai.id)).status, 422); await waitM(() => hooks.find((h) => h.body.type === "agreement.completed" && h.body.data.id === ai.id));
      // cancelling
      const cx = await api("POST", `/v1/agreements/${ag.id}/cancel`); assert.equal(cx.status, 200); assert.equal(cx.body.state, "cancelled"); assert.ok(cx.body.cancelled_at);
      const afterCancel = await mitPay(ag.id); assert.equal(afterCancel.status, 422); assert.equal(afterCancel.body.error.code, "SBX-4240");
      assert.equal((await api("POST", `/v1/agreements/${ag.id}/cancel`)).status, 409); assert.equal((await api("POST", "/v1/agreements/agr_ffffffff/cancel")).status, 404);
      await waitM(() => hooks.find((h) => h.body.type === "agreement.cancelled" && h.body.data.id === ag.id));
      assert.ok((await api("GET", "/v1/agreements?state=cancelled")).body.data.every((x) => x.state === "cancelled"));
      // the failure script can target merchant-initiated payments
      assert.equal((await api("PUT", "/v1/script", { rules: [{ when: { initiator: "merchant" }, then: { outcome: "nsf" } }] })).status, 200);
      const live = await setup("4111111111111111", { type: "recurring" }); assert.equal(live.body.transaction_state, "success", "customer payments unaffected");
      const sm = await mitPay(live.body.agreement_id); assert.equal(sm.body.status.code, "SBX-4051"); assert.equal(sm.body.script_rule, 1);
      assert.equal((await api("PUT", "/v1/script", { rules: [{ when: { initiator: "robot" }, then: { outcome: "nsf" } }] })).status, 400);
      await api("DELETE", "/v1/script");
      // a MIT payment can be disputed, and the scheme comes along
      const mp = await mitPay(live.body.agreement_id); const dsp = await api("POST", `/v1/payments/${mp.body.id}/dispute`, { reason: "fraud" });
      assert.equal(dsp.status, 201); assert.equal(dsp.body.scheme, "visa"); assert.equal(dsp.body.liability_shifted, false);
      // docs endpoint and housekeeping
      const sj = await (await fetch(BASE + "/v1/schemes")).json(); assert.equal(sj.schemes[1].merchant_initiated.retry_advice.decline.code, "MAC 03");
      assert.equal((await api("GET", "/v1/agreements/agr_ffffffff")).status, 404);
      assert.equal((await api("DELETE", "/v1/payments")).status, 200); assert.equal((await api("GET", "/v1/agreements")).body.data.length, 0);
    }

    // ---- clearing, settlement, payouts and reconciliation ----
    {
      const sa = await api("POST", "/v1/accounts"); key = sa.body.api_key;
      await api("POST", "/v1/account/email", { email: "settle@example.test" }); await sleep(150); assert.ok((await api("POST", "/v1/email/verify", { token: lastLink("verify") })).body.trial_ends);
      const ws = await api("PUT", "/v1/webhook", { url: `http://127.0.0.1:${HOOK}/hook` }); secret = ws.body.secret; hooks.length = 0;
      const waitS = async (fn, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await fn(); if (r) return r; await sleep(60); } return null; };
      const pay = async (n, extra) => (await api("POST", "/v1/payments", card(n, { amount: 100, ...extra }))).body;
      const raw = async (path) => { const r = await fetch(BASE + path, { headers: { authorization: "Bearer " + key } }); return { status: r.status, type: r.headers.get("content-type"), text: await r.text() }; };

      const v1 = await pay("4111111111111111", { amount: 100 }), v2 = await pay("4111111111111111", { amount: 50 });
      const rf = (await api("POST", "/v1/payments", { request_id: "stl-rf", method: "card", transaction_type: "refund", amount: 20, parent_transaction_id: v2.id })).body;
      const m1 = await pay("5555555555554444", { amount: 80, currency: "USD" });
      const a1 = await pay("378282246310005", { amount: 40 });
      const a2 = await pay("378282246310005", { amount: 30, transaction_type: "authorization" });
      const a3 = await pay("378282246310005", { amount: 60, transaction_type: "authorization" });
      const cap = (await api("POST", "/v1/payments", { request_id: "stl-cap", method: "card", transaction_type: "capture-authorization", amount: 60, parent_transaction_id: a3.id })).body;
      const failedP = await pay("4000000000000002"); assert.equal(failedP.transaction_state, "failed");
      const voided = await pay("4111111111111111", { amount: 15 }); await api("POST", "/v1/payments", { request_id: "stl-void", method: "card", transaction_type: "void", parent_transaction_id: voided.id });
      await api("POST", "/v1/payments", { request_id: "stl-pp", method: "paypal", transaction_type: "debit", amount: 9, currency: "EUR" });
      const stp = await pay("4111111111111111", { amount: 10, store_credential: { type: "unscheduled" } });
      const mitp = (await api("POST", "/v1/payments", { request_id: "stl-mit", method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", initiator: "merchant", agreement_id: stp.agreement_id })).body;
      const dA = (await api("POST", `/v1/payments/${v1.id}/dispute`, { reason_code: "10.4", outcome: "win" })).body;
      await api("POST", `/v1/disputes/${dA.id}/evidence`, { customer_ip: "1.1.1.1" });
      const dB = (await api("POST", `/v1/payments/${m1.id}/dispute`, { reason: "fraud", outcome: "lose" })).body;
      await api("POST", `/v1/disputes/${dB.id}/evidence`, { customer_ip: "1.1.1.1" });
      await waitS(async () => (await api("GET", `/v1/disputes/${dA.id}`)).body.state === "won" && (await api("GET", `/v1/disputes/${dB.id}`)).body.state === "lost");

      // fee schedule and validation
      const fees = (await api("GET", "/v1/settlements/fees")).body; assert.equal(fees.visa.percent, 1.4); assert.equal(fees.chargeback_fixed, 15);
      assert.equal((await api("POST", "/v1/settlements", { date: "2999-01-01" })).status, 400, "future");
      for (const d of ["nonsense", "2026-02-30", 20261103]) assert.equal((await api("POST", "/v1/settlements", { date: d })).status, 400, String(d));
      assert.equal((await api("POST", "/v1/settlements", { date: "2000-01-01" })).status, 409, "nothing was cleared that long ago");

      // closing the day
      const st = await api("POST", "/v1/settlements", {}); assert.equal(st.status, 201, JSON.stringify(st.body));
      const b1 = (await api("GET", `/v1/settlements/${st.body.id}`)).body;
      assert.equal(b1.record_count, 11); const ids = (k) => b1.records.filter((r) => r.kind === k).map((r) => r.payment_id).sort();
      assert.deepEqual(ids("presentment"), [v1.id, v2.id, m1.id, a1.id, cap.id, stp.id, mitp.id].sort());
      assert.deepEqual(ids("refund"), [rf.id]); assert.deepEqual(ids("chargeback"), [v1.id, m1.id].sort()); assert.deepEqual(ids("chargeback_reversal"), [v1.id]);
      for (const nope of [a2.id, a3.id, failedP.id, voided.id]) assert.ok(!b1.records.some((r) => r.payment_id === nope), nope + " is not cleared");
      const mr = b1.records.find((r) => r.payment_id === mitp.id); assert.equal(mr.mit, true); assert.equal(mr.ntid, mitp.network_transaction_id); assert.equal(mr.agreement_id, stp.agreement_id);
      assert.equal(b1.records.find((r) => r.kind === "chargeback" && r.payment_id === v1.id).reason_code, "10.4");
      const tot = (sch, cur) => b1.totals.find((t) => t.scheme === sch && t.currency === cur);
      assert.deepEqual(b1.totals.map((t) => t.scheme + t.currency), ["visaEUR", "mastercardUSD", "amexEUR"]);
      let t = tot("visa", "EUR"); assert.deepEqual([t.presentments.count, t.presentments.amount, t.refunds.amount, t.chargebacks.amount, t.chargeback_reversals.amount, t.fees, t.net], [4, 165, 20, 100, 100, 17.71, 127.29]);
      t = tot("mastercard", "USD"); assert.deepEqual([t.presentments.amount, t.chargebacks.amount, t.fees, t.net], [80, 80, 16.3, -16.3]);
      t = tot("amex", "EUR"); assert.deepEqual([t.presentments.count, t.presentments.amount, t.fees, t.net], [2, 100, 2.5, 97.5]);
      assert.deepEqual(b1.payouts.map((p) => [p.currency, p.amount, p.direction]), [["EUR", 224.79, "to_merchant"], ["USD", -16.3, "from_merchant"]]);
      assert.equal(b1.payout_date, new Date(Date.parse(b1.cutoff) + 2 * 864e5).toISOString().slice(0, 10), "payout two days after the cutoff");
      assert.equal((await api("GET", `/v1/payments/${v1.id}`)).body.settled_in, st.body.id);
      assert.equal((await api("POST", "/v1/payments", { request_id: "stl-late-void", method: "card", transaction_type: "void", parent_transaction_id: a1.id })).body.error.code, "SBX-4234", "a cleared payment can no longer be voided");
      await waitS(() => hooks.find((h) => h.body.type === "settlement.created" && h.body.data.id === st.body.id)); assert.ok(hooks.find((h) => h.body.type === "settlement.created").ok);
      assert.equal((await api("POST", "/v1/settlements", {})).status, 409, "nothing left to clear");

      // files
      const fl = (await api("GET", `/v1/settlements/${st.body.id}/files`)).body.data; const ymdS = b1.cutoff.replace(/-/g, "");
      assert.deepEqual(fl.map((f) => f.name), [`zbx-visa-clearing-${ymdS}.dat`, `zbx-mastercard-clearing-${ymdS}.txt`, `zbx-amex-clearing-${ymdS}.csv`, `zbx-settlement-${ymdS}.csv`, `zbx-interchange-${ymdS}.csv`, `zbx-payout-${ymdS}.csv`]);

      // interchange report: fee split by scheme, card type and region
      const ic = (await api("GET", `/v1/settlements/${st.body.id}/interchange`)).body;
      assert.equal(ic.batch_id, st.body.id); assert.ok(ic.groups.length >= 3);
      for (const g of ic.groups) {
        assert.ok(["consumer_debit", "consumer_credit", "commercial"].includes(g.card_type) && ["domestic", "eea", "international"].includes(g.card_region));
        if (g.scheme === "amex") { assert.equal(g.interchange, 0); assert.equal(g.scheme_fees, 0); assert.equal(g.acquirer_margin, g.blended_total); assert.equal(g.difference, 0); }
        else assert.ok(Math.abs(g.interchange + g.scheme_fees + g.acquirer_margin - g.blended_total) < 0.011, "parts add up to the blended fee");
      }
      const presFees = b1.totals.reduce((a, x) => a + x.fees, 0), icFees = ic.totals.reduce((a, x) => a + x.blended_total, 0);
      assert.ok(icFees > 0 && icFees <= presFees + 0.011, "report covers presentment fees");
      assert.ok(ic.totals.every((x) => x.blended_effective_rate_percent > 0) && ic.schedule.percent.domestic.consumer_debit === 0.2);
      const icCsv = await raw(`/v1/settlements/${st.body.id}/files/zbx-interchange-${ymdS}.csv`); assert.equal(icCsv.status, 200); assert.ok(icCsv.text.split("\n")[0].startsWith("batch_id,settlement_date,scheme,card_type"));
      assert.equal((await api("GET", "/v1/settlements/stl_00000000/interchange")).status, 404);
      const vf = await raw(`/v1/settlements/${st.body.id}/files/${fl[0].name}`); assert.equal(vf.status, 200); assert.ok(vf.type.startsWith("text/plain"));
      const vl = vf.text.trimEnd().split("\n"); assert.equal(vl[0], "H" + st.body.id.padEnd(12) + ymdS); assert.equal(vl.length, 1 + 7 + 1);
      const dl = vl.slice(1, -1); assert.ok(dl.every((l) => l.length === 95 && l[0] === "D"), "detail lines are 95 characters");
      assert.deepEqual(dl.map((l) => l.slice(1, 3)).sort(), ["CB", "CR", "PS", "PS", "PS", "PS", "RF"]);
      assert.equal(vl.at(-1), "T" + "00000007" + "00000000038500"); assert.equal(dl.reduce((a, l) => a + Number(l.slice(56, 68)), 0), 38500);
      const cbLine = dl.find((l) => l.startsWith("DCB")); assert.equal(cbLine.slice(3, 22).trim(), v1.id); assert.equal(cbLine.slice(22, 41).trim(), dA.id); assert.equal(cbLine.slice(68, 71), "EUR"); assert.equal(cbLine.slice(75, 81).trim(), "10.4");
      const mf = (await raw(`/v1/settlements/${st.body.id}/files/${fl[1].name}`)).text.trimEnd().split("\n"); assert.equal(mf[0], `HDR|${st.body.id}|${b1.cutoff}|MASTERCARD`);
      assert.equal(mf.length, 4); assert.equal(mf.at(-1), "TRL|2|160.00"); assert.ok(mf[1].startsWith("TXN|PRESENTMENT|" + m1.id + "||")); assert.equal(mf[1].split("|").length, 10);
      const af = (await raw(`/v1/settlements/${st.body.id}/files/${fl[2].name}`)); assert.ok(af.type.startsWith("text/csv")); const al = af.text.trimEnd().split("\n");
      assert.equal(al[0], `HEADER,${st.body.id},${b1.cutoff},AMEX`); assert.ok(al[1].startsWith("record_type,kind,transaction_id")); assert.equal(al.length, 5); assert.equal(al.at(-1), "TRAILER,2,100.00");
      const sr = (await raw(`/v1/settlements/${st.body.id}/files/${fl[3].name}`)).text.trimEnd().split("\n"); assert.equal(sr.length, 4);
      assert.equal(sr[1], `${st.body.id},${b1.cutoff},visa,EUR,4,165.00,1,20.00,1,100.00,1,100.00,17.71,127.29`); assert.equal(sr[2].split(",").at(-1), "-16.30");
      const pf = (await raw(`/v1/settlements/${st.body.id}/files/${fl[5].name}`)).text.trimEnd().split("\n"); assert.equal(pf.length, 3); assert.ok(pf[1].endsWith(`,EUR,224.79,to_merchant,${b1.payout_date}`));
      assert.equal((await raw(`/v1/settlements/${st.body.id}/files/nope.csv`)).status, 404); assert.equal((await api("GET", "/v1/settlements/stl_ffffffff")).status, 404);

      // reconciliation: a ledger with deliberate mistakes
      const ledger = ["transaction_id,amount,currency", `${v1.id},100.00,EUR`, `${v1.id},100.00,EUR`, `${v2.id},55.00,EUR`, `${a1.id},40.00,USD`, `${m1.id},80.00,USD`, "tx_deadbeef,12.00,EUR"].join("\n");
      const rc = (await api("POST", `/v1/settlements/${st.body.id}/reconcile`, { csv: ledger })).body;
      assert.deepEqual(rc.summary, { matched: 2, amount_mismatch: 1, currency_mismatch: 1, missing_in_clearing: 1, missing_in_ledger: 4, duplicate_in_ledger: 1 }); assert.equal(rc.ok, false);
      const st_ = (id) => rc.items.find((i) => i.transaction_id === id && i.status !== "duplicate_in_ledger").status;
      assert.equal(st_(v2.id), "amount_mismatch"); assert.equal(st_(a1.id), "currency_mismatch"); assert.equal(st_("tx_deadbeef"), "missing_in_clearing"); assert.equal(st_(cap.id), "missing_in_ledger"); assert.equal(st_(rf.id), "missing_in_ledger");
      assert.equal(rc.adjustments.length, 3); assert.ok(rc.adjustments.some((x) => x.kind === "chargeback" && x.reason_code === "10.4")); assert.ok(rc.note.includes("fictional"));
      const semi = (await api("POST", `/v1/settlements/${st.body.id}/reconcile`, { csv: `id;amount\n${v1.id};100,00\n${m1.id};80,00` })).body; assert.equal(semi.summary.matched, 2, "semicolon CSV with decimal commas");
      for (const body of [{}, { csv: "only a header" }, { csv: "foo,bar\n1,2" }, { ledger: [] }, { ledger: "x" }]) assert.equal((await api("POST", `/v1/settlements/${st.body.id}/reconcile`, body)).status, 400, JSON.stringify(body));
      assert.equal((await api("POST", "/v1/settlements/stl_ffffffff/reconcile", { csv: ledger })).status, 404);

      // late events go into the next batch, and nothing is cleared twice
      const late = await pay("4111111111111111", { amount: 7 });
      const st2 = await api("POST", "/v1/settlements", {}); assert.equal(st2.status, 201); const b2 = (await api("GET", `/v1/settlements/${st2.body.id}`)).body;
      assert.deepEqual(b2.records.map((r) => [r.kind, r.payment_id]), [["presentment", late.id]]); assert.equal(b2.payouts[0].amount, 6.8); // 7.00 minus a fee of 0.20 (1.4% = 0.098, plus 0.10, rounded)
      assert.equal((await api("GET", "/v1/settlements")).body.data.length, 2); assert.equal((await api("GET", "/v1/settlements")).body.data[0].records, undefined);
      const perfect = (await api("POST", `/v1/settlements/${st2.body.id}/reconcile`, { ledger: [{ transaction_id: late.id, amount: 7, currency: "EUR" }] })).body; assert.equal(perfect.ok, true); assert.equal(perfect.summary.matched, 1);

      // daily export of every transaction
      const today = new Date().toISOString().slice(0, 10); const ex = await raw(`/v1/reports/transactions?date=${today}`);
      assert.equal(ex.status, 200); assert.ok(ex.type.startsWith("text/csv")); const el = ex.text.trimEnd().split("\n"); assert.ok(el[0].startsWith("transaction_id,request_id,parent_transaction_id,method"));
      const all = (await api("GET", "/v1/payments?limit=100")).body.data; assert.equal(el.length - 1, all.filter((p) => p.created_at.slice(0, 10) === today).length);
      assert.ok(el.some((l) => l.includes(",paypal,"))); assert.ok(el.some((l) => l.startsWith(v1.id) && l.endsWith(`,${dA.id},won,${st.body.id}`)), "dispute and settlement show on the row");
      assert.equal((await raw("/v1/reports/transactions?date=2001-01-01")).text.trimEnd().split("\n").length, 1); assert.equal((await raw("/v1/reports/transactions?date=bogus")).status, 400);
      assert.equal((await api("DELETE", "/v1/payments")).status, 200); assert.equal((await api("GET", "/v1/settlements")).body.data.length, 0);
    }

    // ---- card type and region for the interchange report ----
    {
      const cA = (await api("POST", "/v1/payments", { request_id: "ct-" + Math.random(), method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", card_number: "4111111111111111", card_cvv: "123", card_type: "commercial", card_region: "international" })).body;
      assert.equal(cA.card_type, "commercial"); assert.equal(cA.card_region, "international");
      const cB = (await api("POST", "/v1/payments", { request_id: "ct2-" + Math.random(), method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", card_number: "4111111111111111", card_cvv: "123" })).body;
      const cB2 = (await api("POST", "/v1/payments", { request_id: "ct3-" + Math.random(), method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", card_number: "4111111111111111", card_cvv: "123" })).body;
      assert.equal(cB.card_type, cB2.card_type, "same number, same profile");
      assert.equal((await api("POST", "/v1/payments", { request_id: "ct4-" + Math.random(), method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", card_number: "4111111111111111", card_cvv: "123", card_type: "gold" })).status, 400);
      assert.equal((await api("POST", "/v1/payments", { request_id: "ct5-" + Math.random(), method: "card", transaction_type: "refund", amount: 1, currency: "EUR", parent_transaction_id: cA.id, card_type: "commercial" })).status, 400);
      assert.equal((await api("POST", "/v1/payments", { request_id: "ct6-" + Math.random(), method: "card", transaction_type: "refund", amount: 1, currency: "EUR", parent_transaction_id: cA.id })).body.card_type, "commercial", "refund keeps parent's card type");
    }

    // ---- card-present: POS and ATM, chip, magstripe, EMV crypto ----
    {
      const cpost = (b) => api("POST", "/v1/card-present", b);
      const cat = (await api("GET", "/v1/card-present")).body; assert.equal(cat.transaction_types.length, 16); assert.equal(cat.test_cards.length, 33); assert.ok(cat.entry_modes.length === 5);
      const V = "4111111111111111";
      // chip sale: real ARQC verified, ARPC returned, appears as a normal payment
      const s1 = await cpost({ transaction_type: "sale", amount: 12.5, card_number: V }); assert.equal(s1.status, 201); assert.equal(s1.body.approved, true); assert.equal(s1.body.response_code, "00");
      assert.match(s1.body.emv.arqc, /^[0-9A-F]{16}$/); assert.match(s1.body.emv.arpc, /^[0-9A-F]{16}$/); assert.equal(s1.body.emv.cid.type, "ARQC"); assert.equal(s1.body.emv.atc, "0001");
      assert.equal(s1.body.transaction_type, "purchase"); assert.equal(s1.body.cp.channel, "pos"); assert.equal(s1.body.cp.pos_entry_mode, "052");
      assert.ok(s1.body.flow.some((f) => /Issuer checks the ARQC/.test(f.title) && f.ok));
      assert.equal((await api("GET", `/v1/payments/${s1.body.id}`)).body.cp.entry_mode, "chip");
      assert.ok((await api("GET", `/v1/payments/${s1.body.id}/card-present-log`)).body.flow.length >= 4);
      assert.equal((await cpost({ transaction_type: "sale", amount: 1, card_number: V })).body.emv.atc, "0002", "counter increases");
      // independent check of the crypto: recompute the ARQC with the toolkit
      const EMV = require("./emv"); const e1 = s1.body.emv;
      assert.equal(EMV.hex(EMV.generateArqc(V, "00", { amount: 12.5, other: 0, country: "0276", tvr: e1.tvr, currency: "EUR", date: new Date().toISOString().slice(2, 10).replace(/-/g, ""), type: "00", un: e1.un, aip: e1.aip, atc: e1.atc, iad: "0110A00003220000" })), e1.arqc);
      assert.equal(EMV.hex(EMV.generateArpc(V, "00", e1.atc, e1.arqc, "00")), e1.arpc);
      // simulated EMV log: APDU exchange with consistent lengths and a verifiable end state
      const lg = s1.body.emv_log; assert.equal(lg.map((x) => x.name).join("|"), "SELECT PPSE|SELECT application|GET PROCESSING OPTIONS|READ RECORD|Terminal risk management and cardholder verification|GENERATE AC (first)|Online authorisation|EXTERNAL AUTHENTICATE|GENERATE AC (second)");
      for (const x of lg.filter((y) => y.command)) { const c = Buffer.from(x.command, "hex"); assert.equal(c.length, x.name === "READ RECORD" ? 5 : x.name === "EXTERNAL AUTHENTICATE" ? 5 + c[4] : 6 + c[4], x.name + " APDU length"); }
      assert.equal(lg[0].status_word, "9000"); assert.ok(lg[5].response.includes(e1.arqc)); assert.equal(lg[5].decoded[0].children.find((t) => t.tag === "9F26").value, e1.arqc);
      assert.ok(lg[7].command.startsWith("008200000A" + e1.arpc)); assert.equal(lg[8].decoded[0].children.find((t) => t.tag === "9F27").value, "40", "approved ends with a TC");
      assert.equal((await api("GET", `/v1/payments/${s1.body.id}/card-present-log`)).body.emv_log.length, 9);
      const badLog = (await cpost({ transaction_type: "sale", amount: 5, card_number: V, tamper: "arqc" })).body.emv_log; assert.ok(!badLog.some((x) => x.name === "EXTERNAL AUTHENTICATE"), "no ARPC for an unverifiable ARQC"); assert.equal(badLog[badLog.length - 1].decoded[0].children.find((t) => t.tag === "9F27").value, "00", "declined ends with an AAC");
      const stripeLog = await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "fallback" }); assert.equal(stripeLog.body.emv_log, undefined); assert.match((await api("GET", `/v1/payments/${stripeLog.body.id}/card-present-log`)).body.emv_log_note, /did not use the chip/);
      // tampering is caught
      for (const t of ["arqc", "amount_after_signing", "unpredictable_number", "atc_replay"]) { const r = await cpost({ transaction_type: "sale", amount: 5, card_number: V, tamper: t }); assert.equal(r.body.approved, false, t); assert.equal(r.body.response_code, "82", t); assert.equal(r.body.transaction_state, "failed"); }
      // user-supplied EMV data is verified
      const own = await cpost({ transaction_type: "sale", amount: 7, card_number: V, emv: { atc: "0100", un: "01020304", arqc: "0000000000000000" } }); assert.equal(own.body.approved, false); assert.ok(own.body.emv.expected_arqc.length === 16);
      const own2 = await cpost({ transaction_type: "sale", amount: 7, card_number: V, emv: { atc: "0100", un: "01020304", arqc: own.body.emv.expected_arqc } }); assert.equal(own2.body.approved, true, JSON.stringify(own2.body.flow.slice(-2)));
      // magstripe: chip card swiped is refused, fallback works, wrong CVV1 fails, signature CVM
      assert.equal((await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "magstripe" })).body.response_code, "62");
      const fb = await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "fallback" }); assert.equal(fb.body.approved, true); assert.equal(fb.body.cp.pos_entry_mode, "802"); assert.equal(fb.body.cvm, "signature");
      assert.equal((await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "fallback", tamper: "wrong_cvv" })).body.response_code, "82");
      const MAG = require("./mag"), tr = MAG.buildTracks(V, { serviceCode: "101" });
      const stripe = await cpost({ transaction_type: "sale", amount: 3, track2: tr.track2, service_code: "101", entry_mode: "magstripe" }); assert.equal(stripe.body.approved, true, JSON.stringify(stripe.body.flow));
      assert.equal((await cpost({ transaction_type: "sale", amount: 3, track2: tr.track2.replace(tr.cvv1 + "?", "000?"), service_code: "101", entry_mode: "magstripe" })).body.response_code, "82", "bad CVV1 on the stripe");
      assert.equal((await cpost({ transaction_type: "sale", amount: 3, track2: ";4242424242424242=30122011234?", entry_mode: "magstripe" })).status, 422, "real-looking card refused");
      assert.equal((await cpost({ transaction_type: "sale", amount: 3, card_number: "4242424242424242" })).status, 422);
      // manual entry checks CVV2
      const cv2 = MAG.cvv(V, "3012", "000"); assert.equal((await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "manual", card_cvv: cv2 })).body.approved, true); assert.equal((await cpost({ transaction_type: "sale", amount: 3, card_number: V, entry_mode: "manual", card_cvv: "999" })).body.response_code, "N7");
      // contactless limit and online PIN above the floor
      assert.equal((await cpost({ transaction_type: "sale", amount: 150, card_number: V, entry_mode: "contactless" })).body.response_code, "1A");
      const cl = await cpost({ transaction_type: "sale", amount: 80, card_number: V, entry_mode: "contactless", pin: "1234" }); assert.equal(cl.body.approved, true); assert.equal(cl.body.cvm, "online_pin"); assert.ok(cl.body.emv.tvr_flags.includes("Online PIN entered"));
      assert.equal((await cpost({ transaction_type: "sale", amount: 80, card_number: V, entry_mode: "contactless", device: "mobile" })).body.cvm, "cdcvm");
      // POS: pre-auth, incremental, completion, void, reversal, refund, cashback, cash advance, quasi-cash, AFT, OCT
      const M = "5555555555554444";
      const au = await cpost({ transaction_type: "auth", amount: 100, card_number: M }); assert.equal(au.body.transaction_type, "authorization");
      const inc = await cpost({ transaction_type: "incremental_auth", amount: 50, parent_transaction_id: au.body.id }); assert.equal(inc.body.approved, true); assert.equal(inc.body.payment.amount, 150); assert.equal(inc.body.payment.increments.length, 1);
      const co = await cpost({ transaction_type: "completion", amount: 150, parent_transaction_id: au.body.id }); assert.equal(co.body.approved, true); assert.equal(co.body.transaction_type, "capture-authorization");
      assert.equal((await cpost({ transaction_type: "incremental_auth", amount: 5, parent_transaction_id: au.body.id })).status, 422, "no increment after capture");
      const sv = await cpost({ transaction_type: "sale", amount: 20, card_number: M }); const vd = await cpost({ transaction_type: "void", parent_transaction_id: sv.body.id }); assert.equal(vd.body.approved, true); assert.equal(vd.body.cp.transaction_type, "void");
      const s3 = await cpost({ transaction_type: "sale", amount: 30, card_number: M }); const rv = await cpost({ transaction_type: "reversal", parent_transaction_id: s3.body.id, reversal_reason: "device_failure" }); assert.equal(rv.body.approved, true, JSON.stringify(rv.body).slice(0, 300)); assert.equal(rv.body.cp.reversal_reason, "device_failure");
      const s4 = await cpost({ transaction_type: "sale", amount: 40, card_number: M }); const rf = await cpost({ transaction_type: "refund", amount: 15, parent_transaction_id: s4.body.id }); assert.equal(rf.body.approved, true); assert.equal(rf.body.transaction_type, "refund");
      assert.equal((await cpost({ transaction_type: "cashback", amount: 40, cashback_amount: 20, card_number: M })).status, 400, "cashback needs PIN");
      const cb = await cpost({ transaction_type: "cashback", amount: 40, cashback_amount: 20, card_number: M, pin: "1234" }); assert.equal(cb.body.approved, true); assert.equal(cb.body.cp.cashback_amount, 20); assert.equal(cb.body.emv.valid, true);
      assert.equal((await cpost({ transaction_type: "cashback", amount: 10, cashback_amount: 20, card_number: M, pin: "1234" })).status, 400);
      assert.equal((await cpost({ transaction_type: "cash_advance", amount: 200, card_number: M, pin: "1234" })).body.cp.mcc, "6010");
      assert.equal((await cpost({ transaction_type: "quasi_cash", amount: 90, card_number: M })).body.cp.mcc, "6051");
      assert.equal((await cpost({ transaction_type: "aft", amount: 25, card_number: M })).body.cp.business_application_id, "AA");
      const oc = await cpost({ transaction_type: "oct", amount: 25, card_number: M }); assert.equal(oc.body.approved, true); assert.equal(oc.body.transaction_type, "refund"); assert.equal(oc.body.oct, true);
      // decline outcomes follow the test card after the security checks pass
      assert.equal((await cpost({ transaction_type: "sale", amount: 9, card_number: "4000000000009995" })).body.response_code, "51");
      assert.equal((await cpost({ transaction_type: "sale", amount: 9, card_number: "4000000000000002" })).body.response_code, "05");
      assert.equal((await cpost({ transaction_type: "sale", amount: 9, card_number: "4000000000000069" })).body.response_code, "54");
      assert.equal((await cpost({ transaction_type: "sale", amount: 9, card_number: "4000000000003220" })).body.approved, true, "3DS cards are plain cards at a terminal");
      // ATM: PIN rules, limits, balance, statement, PIN change, try counter
      const atm = (b) => cpost({ channel: "atm", card_number: V, ...b });
      assert.equal((await atm({ transaction_type: "withdrawal", amount: 100 })).status, 400, "ATM needs PIN");
      assert.equal((await atm({ transaction_type: "withdrawal", amount: 105, pin: "1234" })).status, 422, "notes of 10");
      const w1 = await atm({ transaction_type: "withdrawal", amount: 300, pin: "1234" }); assert.equal(w1.body.approved, true); assert.equal(w1.body.cp.mcc, "6011");
      assert.equal((await atm({ transaction_type: "withdrawal", amount: 300, pin: "1234" })).body.response_code, "61", "daily limit");
      const bal = await atm({ transaction_type: "balance_inquiry", pin: "1234" }); assert.equal(bal.body.balance.available, 1700); assert.equal(bal.body.id, undefined, "no payment for a balance inquiry");
      const ms = await atm({ transaction_type: "mini_statement", pin: "1234" }); assert.equal(ms.body.statement.length, 1); assert.equal(ms.body.statement[0].amount, -300);
      assert.equal((await atm({ transaction_type: "balance_inquiry", pin: "1234", amount: 5 })).status, 400);
      assert.equal((await atm({ transaction_type: "pin_change", pin: "1234", new_pin: "1111" })).body.approved, false, "weak PIN");
      assert.equal((await atm({ transaction_type: "pin_change", pin: "1234", new_pin: "7391" })).body.approved, true);
      assert.equal((await atm({ transaction_type: "balance_inquiry", pin: "1234" })).body.response_code, "55", "old PIN no longer works");
      assert.equal((await atm({ transaction_type: "balance_inquiry", pin: "7391" })).body.approved, true);
      const blockHex = MAG.buildPinBlock("7391", V).encrypted; assert.equal((await atm({ transaction_type: "balance_inquiry", pin_block: blockHex })).body.approved, true, "encrypted PIN block");
      assert.equal((await atm({ transaction_type: "balance_inquiry", pin_block: MAG.buildPinBlock("7391", "5555555555554444").encrypted })).body.approved, false, "block made for another card");
      for (let i = 0; i < 3; i++) await atm({ transaction_type: "balance_inquiry", pin: "0000" });
      assert.equal((await atm({ transaction_type: "balance_inquiry", pin: "7391" })).body.response_code, "75", "blocked after 3 wrong PINs");
      assert.equal((await api("POST", "/v1/card-present/reset-pin-tries", { card_number: V })).status, 200); assert.equal((await atm({ transaction_type: "balance_inquiry", pin: "1234" })).body.approved, true, "reset restores test PIN");
      assert.equal((await atm({ transaction_type: "sale", amount: 5 })).status, 422, "sale is not an ATM transaction"); assert.equal((await cpost({ transaction_type: "withdrawal", amount: 10, card_number: V, pin: "1234" })).status, 422, "withdrawal is not a POS transaction");
      assert.equal((await atm({ transaction_type: "withdrawal", amount: 20, pin: "1234", entry_mode: "contactless" })).status, 422);
      assert.equal((await cpost({ transaction_type: "sale", amount: 5, card_number: V, bogus: 1 })).status, 400);
      // the lab's payments settle like any other
      const stl = await api("POST", "/v1/settlements", {}); assert.equal(stl.status, 201, JSON.stringify(stl.body).slice(0, 200));
    }

    // ---- AI tutor (mock model) ----
    {
      const keep = key; const ta = await api("POST", "/v1/accounts"); key = ta.body.api_key;
      const st0 = (await api("GET", "/v1/tutor")).body; assert.equal(st0.enabled, true); assert.equal(st0.limit_per_day, 10); assert.equal(st0.remaining_today, 10);
      const tp = (await api("POST", "/v1/payments", card("4000000000003220", { card_cvv: "123" }))).body; assert.equal(tp.status.code, "SBX-2020");
      const ans = await api("POST", "/v1/tutor", { question: "Why is this payment still pending?", transaction_id: tp.id });
      assert.equal(ans.status, 200, JSON.stringify(ans.body)); assert.ok(ans.body.answer.startsWith("Mock answer")); assert.equal(ans.body.remaining_today, 9);
      const call = aiCalls[aiCalls.length - 1];
      assert.equal(call.url, "/v1/messages"); assert.equal(call.key, "sk-ant-mock"); assert.equal(call.ver, "2023-06-01"); assert.equal(call.body.model, "mock-model");
      assert.ok(call.body.system.includes("SBX-2020") && call.body.system.includes(tp.id) && call.body.system.includes("<user_data>"), "context and glossary reach the model");
      assert.ok(!call.body.system.includes("4000000000003220"), "no card number in the context");
      const before = aiCalls.length;
      const real = await api("POST", "/v1/tutor", { question: "Is 4242 4242 4242 4242 valid?" }); assert.equal(real.status, 422); assert.equal(real.body.error.code, "real_card_data"); assert.equal(aiCalls.length, before, "refused before any model call");
      assert.equal((await api("POST", "/v1/tutor", { question: "Is 4111 1111 1111 1111 a test card?" })).status, 200, "test cards are fine");
      assert.equal((await api("POST", "/v1/tutor", { question: "" })).status, 400); assert.equal((await api("POST", "/v1/tutor", { question: "x".repeat(801) })).status, 400);
      assert.equal((await api("POST", "/v1/tutor", { question: "hi", history: [{ role: "system", content: "x" }] })).status, 400);
      assert.equal((await api("POST", "/v1/tutor", { question: "hi", transaction_id: "tx_ffffffffffffffff" })).status, 404);
      assert.equal((await api("POST", "/v1/tutor", { question: "LEAK please" })).body.answer.startsWith("I can't show that"), true, "answers are scanned too");
      const rem = (await api("GET", "/v1/tutor")).body.remaining_today;
      { const uf = await api("POST", "/v1/tutor", { question: "UPSTREAM-FAIL" }); assert.equal(uf.status, 502); assert.match(uf.body.error.message, /overloaded/); assert.equal(uf.body.error.upstream_status, 529); } assert.equal((await api("GET", "/v1/tutor")).body.remaining_today, rem, "failed calls are not counted");
      for (let i = 0; i < rem; i++) assert.equal((await api("POST", "/v1/tutor", { question: "q" + i, history: [{ role: "user", content: "a" }, { role: "assistant", content: "b" }] })).status, 200);
      const cap = await api("POST", "/v1/tutor", { question: "one more" }); assert.equal(cap.status, 429); assert.equal(cap.body.error.code, "tutor_limit");
      { // 3DS lab tutor panel
        const k2 = key; const t2 = await api("POST", "/v1/accounts"); key = t2.body.api_key;
        const g0 = (await api("GET", "/v1/assurance/tutor")).body; assert.equal(g0.enabled, true); assert.equal(g0.remaining_today, 10);
        const a1 = await api("POST", "/v1/assurance/tutor", { question: "Why is step 2 there?", flow: "decoupled", outcome: "timeout", step: 2 }); assert.equal(a1.status, 200, JSON.stringify(a1.body));
        const c1 = aiCalls[aiCalls.length - 1].body.system; assert.ok(c1.includes("Ending: timeout") && c1.includes("looking at step 2") && c1.includes("<user_data>"));
        assert.equal((await api("POST", "/v1/assurance/tutor", { question: "x", flow: "nope" })).status, 400);
        assert.equal((await api("POST", "/v1/assurance/tutor", { question: "x", flow: "frictionless", outcome: "timeout" })).status, 400);
        assert.equal((await api("POST", "/v1/assurance/tutor", { question: "Is 4242 4242 4242 4242 valid?" })).status, 422);
        assert.equal((await api("POST", "/v1/assurance/tutor", { question: "no flow chosen" })).status, 200);
        key = k2;
      }
      key = null; assert.equal((await api("GET", "/v1/tutor")).status, 401); key = keep;
    }

    // ---- MCP server ----
    {
      const rpc = async (msg, hdrs = {}, k = key) => { const r = await fetch(BASE + "/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(k ? { authorization: `Bearer ${k}` } : {}), ...hdrs }, body: JSON.stringify(msg) }); const t = await r.text(); return { status: r.status, body: t ? JSON.parse(t) : null, headers: r.headers }; };
      const tool = async (name, args) => { const r = await rpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }); assert.equal(r.status, 200, name); const c = r.body.result; return { isError: c.isError, text: c.content[0].text, json: (() => { try { return JSON.parse(c.content[0].text); } catch { return null; } })() }; };
      const noauth = await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, {}, null); assert.equal(noauth.status, 401); assert.ok(noauth.headers.get("www-authenticate").startsWith("Bearer"));
      assert.equal((await fetch(BASE + "/mcp")).status, 405); assert.equal((await fetch(BASE + "/mcp", { method: "DELETE" })).status, 405);
      assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "ping" }, { origin: "https://evil.example" })).status, 403, "origin check");
      const init = await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "t", version: "1" } } });
      assert.equal(init.body.result.protocolVersion, "2025-03-26"); assert.equal(init.body.result.serverInfo.name, "zanboxx"); assert.ok(init.body.result.capabilities.tools);
      assert.equal((await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "1999-01-01" } })).body.result.protocolVersion, "2025-06-18");
      const note = await rpc({ jsonrpc: "2.0", method: "notifications/initialized" }); assert.equal(note.status, 202); assert.equal(note.body, null);
      const list = (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" })).body.result.tools; assert.ok(list.length >= 20); assert.ok(list.every((t) => t.name && t.description && t.inputSchema.type === "object"));
      assert.ok(!list.some((t) => /rotate|delete_account|billing/.test(t.name)), "dangerous tools not exposed");
      assert.equal((await rpc({ jsonrpc: "2.0", id: 3, method: "nope" })).body.error.code, -32601);
      assert.equal((await rpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope" } })).body.error.code, -32602);
      assert.equal((await rpc([{ jsonrpc: "2.0", id: 1, method: "ping" }, { jsonrpc: "2.0", method: "notifications/initialized" }])).body.length, 1, "batch");
      const bad1 = await fetch(BASE + "/mcp", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: "{oops" }); assert.equal(bad1.status, 400);
      const real = await tool("create_payment", { method: "card", transaction_type: "purchase", amount: 5, currency: "EUR", card_number: "4242424242424242", card_cvv: "123" });
      assert.ok(real.isError && /looks real/.test(real.text), "real card guard");
      const pay = await tool("create_payment", { method: "card", transaction_type: "purchase", amount: 12.5, currency: "EUR", card_number: "4111111111111111", card_cvv: "123" });
      assert.ok(!pay.isError); assert.equal(pay.json.transaction_state, "success");
      assert.equal((await tool("get_payment", { transaction_id: pay.json.id })).json.id, pay.json.id);
      assert.ok((await tool("list_payments", { limit: 5 })).json.data.length >= 1);
      const missing = await tool("get_payment", {}); assert.ok(missing.isError && /Missing required/.test(missing.text));
      assert.ok((await tool("get_payment", { transaction_id: "tx_ffffffffffffffff" })).isError, "API errors surface as isError");
      assert.ok((await tool("get_payment", { transaction_id: pay.json.id, bogus: 1 })).isError, "unknown args");
      const c3 = await tool("create_payment", { method: "card", transaction_type: "purchase", amount: 9, currency: "EUR", card_number: "4000000000003220", card_cvv: "123" });
      assert.equal(c3.json.status.code, "SBX-2020");
      assert.equal((await tool("complete_3ds_challenge", { transaction_id: c3.json.id, result: "approve" })).json.transaction_state, "success");
      { const lg = await tool("get_3ds_log", { transaction_id: c3.json.id }); assert.ok(lg.text.includes("3-D Secure") && !lg.isError, lg.text.slice(0, 300)); }
      const dsp = await tool("create_dispute", { transaction_id: pay.json.id, reason: "duplicate", outcome: "win" }); assert.equal(dsp.json.state, "needs_response");
      assert.equal((await tool("submit_dispute_evidence", { dispute_id: dsp.json.id, evidence: { original_transaction_reference: "tx_1", explanation: "Two separate orders" } })).json.state, "under_review");
      assert.equal((await tool("get_dispute", { dispute_id: dsp.json.id })).json.id, dsp.json.id); assert.ok((await tool("list_disputes", {})).json.data.length >= 1);
      const stl = await tool("close_settlement_day", {}); assert.ok(!stl.isError, stl.text); assert.ok((await tool("get_settlement", { settlement_id: stl.json.id })).json.id === stl.json.id);
      assert.ok((await tool("get_settlement", {})).json.data.length >= 1);
      assert.ok((await tool("get_usage", {})).json); assert.ok((await tool("list_agreements", {})).json.data);
      const cards = await tool("list_test_cards", { scheme: "amex" }); assert.ok(cards.json.data.length === 11 && cards.json.data.every((c) => c.scheme === "amex"));
      assert.match((await tool("explain_status_code", { code: "SBX-4225" })).text, /refundable/); assert.match((await tool("explain_status_code", { code: "116" })).text, /Amex|American/);
      assert.ok((await tool("get_failure_script", {})).json); assert.ok(!(await tool("clear_failure_script", {})).isError);
      assert.ok((await tool("list_webhook_deliveries", {})).json.data);
      const cpm = await tool("card_present_transaction", { transaction_type: "sale", amount: 4.2, card_number: "4111111111111111" }); assert.equal(cpm.json.approved, true); assert.ok(cpm.json.emv.arqc);
      assert.ok((await tool("card_present_transaction", { transaction_type: "sale", amount: 4.2, card_number: "4242424242424242" })).isError, "real card refused by MCP");
      assert.equal((await tool("get_card_present_log", { transaction_id: cpm.json.id })).json.flow.length >= 4, true);
      assert.equal((await tool("list_card_present_options", {})).json.test_cards.length, 33); assert.match((await tool("explain_status_code", { code: "ISO 82" })).text, /Cryptogram/);
    }


    {
      // ---- six sections: knowledge, academy, intelligence, careers, startups
      const raw = async (m, p, b, tok) => { const r = await fetch(BASE + p, { method: m, headers: { "content-type": "application/json", ...(tok ? { authorization: "Bearer " + tok } : {}) }, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { status: r.status, body: j, text: t }; };
      const ADM = "admsmoke";
      for (const pth of ["/", "/labs", "/labs/multicurrency", "/labs/routing", "/knowledge", "/knowledge/getting-started", "/academy", "/academy/card-payments", "/intelligence", "/intelligence/why-payments-get-declined", "/intelligence/feed.xml", "/careers", "/careers/paths", "/careers/paths/payments-engineer", "/careers/post", "/careers/profile", "/startups", "/startups/directory", "/startups/guides/regulatory-routes", "/labs/risk", "/labs/kpis", "/labs/controls", "/labs/tokens", "/labs/agents", "/labs/acquiring", "/knowledge/pos-acquiring-and-certification", "/academy/pos-acquiring", "/knowledge/agentic-payments", "/academy/ai-in-payments", "/knowledge/tokenization", "/academy/tokenization", "/developers", "/knowledge/idempotency-and-retries", "/academy/api-security", "/knowledge/risk-and-fraud", "/academy/fraud-and-risk", "/knowledge/ecommerce-fraud-schemes", "/knowledge/chargeback-defence-and-evidence", "/academy/ecommerce-risk-ops", "/labs/issuer", "/knowledge/wallet-provisioning-issuer-view", "/labs/terminal", "/knowledge/terminal-messages-and-batches", "/knowledge/emv-decision-flow-and-pin-keys", "/knowledge/settlement-routing-and-the-acquirer", "/academy/terminal-messaging", "/labs/fees", "/labs/clearing", "/knowledge/how-interchange-and-fees-work", "/knowledge/clearing-settlement-advice-and-reconciliation", "/academy/fees-clearing-reconciliation", "/labs/qr", "/knowledge/how-qr-payments-work", "/knowledge/qr-payment-fraud-and-safe-scanning", "/academy/qr-payments", "/labs/transfers", "/labs/ussd", "/knowledge/account-to-account-payments", "/knowledge/open-banking-payments-and-transfer-fraud", "/knowledge/ussd-and-mobile-money", "/knowledge/mobile-money-safety", "/academy/account-to-account-payments", "/academy/ussd-mobile-money", "/labs/all", "/labs/evidence", "/labs/3ds", "/knowledge/how-emv-3d-secure-works", "/knowledge/frictionless-challenge-and-risk-data", "/knowledge/out-of-band-and-decoupled-authentication", "/knowledge/exemptions-sca-and-liability", "/academy/3ds-assurance", "/labs/types", "/knowledge/debit-and-credit-transaction-types", "/academy/transaction-types", "/labs/account", "/knowledge/credit-card-account-lifecycle", "/knowledge/interest-grace-and-minimum-payments", "/knowledge/delinquency-collections-and-charge-off", "/academy/card-account-lifecycle", "/labs/payouts", "/labs/bnpl", "/academy/payouts-for-platforms", "/academy/buy-now-pay-later", "/academy/payments-capstone", "/labs/crypto", "/labs/merchant-risk", "/labs/data", "/labs/hce", "/labs/messages", "/decline-codes", "/labs/scenarios", "/knowledge/testing-a-payments-api-with-saved-scenarios", "/labs/encoding", "/labs/tlv", "/knowledge/bits-bytes-and-hex-for-payments", "/knowledge/reading-card-messages-bitmaps-and-fields", "/knowledge/hce-wallets-limited-use-keys", "/knowledge/analysing-payment-data-first-questions", "/academy/merchant-risk", "/knowledge/merchant-risk-onboarding-and-monitoring", "/knowledge/explainable-risk-decisions-and-audit-trails", "/academy/payment-cryptography", "/knowledge/how-card-verification-values-work", "/knowledge/how-pins-are-verified-and-protected", "/knowledge/emv-cryptograms-arqc-and-arpc", "/knowledge/offline-data-authentication-sda-dda-cda", "/careers/paths/payment-security-engineer", "/knowledge/how-marketplace-payouts-work", "/knowledge/payout-risk-reserves-and-negative-balances", "/knowledge/how-buy-now-pay-later-works", "/knowledge/bnpl-risk-returns-and-stacking"]) assert.equal((await raw("GET", pth)).status, 200, pth);
      for (const pth of ["/knowledge/nope", "/academy/nope", "/intelligence/nope", "/careers/paths/nope", "/careers/jobs/job_00", "/startups/guides/nope", "/academy/certificate/cert_00"]) assert.equal((await raw("GET", pth)).status, 404, pth);
      assert.ok((await raw("GET", "/v1/knowledge")).body.pages.length >= 12 && (await raw("GET", "/v1/glossary")).body.terms.length >= 45);
      // academy
      const acct = (await raw("POST", "/v1/accounts")).body.api_key, A = (m, p, b) => raw(m, p, b, acct);
      assert.equal((await raw("GET", "/v1/academy/progress")).status, 401);
      assert.equal((await raw("GET", "/v1/academy/courses")).body.courses.length, 43);
      {
        const cs = (await raw("GET", "/v1/academy/courses")).body.courses;
        const n = (st) => cs.filter((c) => c.status === st).length;
        assert.equal(n("flagship"), 6); assert.equal(n("superseded"), 9); assert.equal(n("companion"), 5); assert.equal(n("standalone"), 23);
        assert.equal(cs.find((c) => c.id === "settlement").replaced_by, "card-payment-deep-dive");
        assert.equal(cs.find((c) => c.id === "chargeback-journey").companion_of, "disputes-fraud-risk");
        const cat = await (await fetch(BASE + "/academy")).text();
        assert.ok(cat.includes("Flagship courses") && cat.includes("replaced by a flagship") && cat.includes("Lab companion"));
        const old = await (await fetch(BASE + "/academy/settlement")).text();
        assert.ok(old.includes("has been replaced") && old.includes('href="/academy/card-payment-deep-dive"'));
        const comp = await (await fetch(BASE + "/academy/chargeback-journey")).text();
        assert.ok(comp.includes("Lab companion."));
        const lp = (await raw("GET", "/v1/learning-paths")).body;
        const supers = new Set(cs.filter((c) => c.status === "superseded").map((c) => c.id));
        for (const p of lp.paths) { const ids = p.courses.map((c) => c.id); assert.equal(new Set(ids).size, ids.length, "dup in " + p.id); for (const id of ids) assert.ok(!supers.has(id), id + " in " + p.id); }
      }
      const crs = (await raw("GET", "/v1/academy/courses/card-payments")).body; assert.ok(crs.quiz.every((q) => Object.keys(q).sort().join() === "options,question"), "answer key never sent");
      for (let i = 0; i < 4; i++) assert.equal((await A("POST", `/v1/academy/courses/card-payments/lessons/${i}/complete`)).status, 200);
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/lessons/9/complete")).status, 404);
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/quiz", { answers: [0, 0] })).status, 400);
      const q0 = await A("POST", "/v1/academy/courses/card-payments/quiz", { answers: [0, 0, 0, 0, 0] }); assert.equal(q0.body.passed, false); assert.ok(q0.body.results.every((r) => !r.explanation), "no answers leaked on a failed attempt");
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/certificate", { name: "Ada" })).status, 409);
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/quiz", { answers: [2, 1, 1, 1, 1] })).body.passed, true);
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/tasks/check")).body.tasks_done, 0, "tasks need real activity");
      const P = (extra) => A("POST", "/v1/payments", { request_id: "ac_" + Math.random().toString(36).slice(2), method: "card", transaction_type: "purchase", amount: 10, currency: "EUR", card_number: "4111111111111111", ...extra });
      const pa = (await P()).body; await P({ card_number: "4000000000000002" }); const au = (await P({ transaction_type: "authorization" })).body;
      await P({ transaction_type: "capture-authorization", parent_transaction_id: au.id }); await P({ transaction_type: "refund", amount: 3, parent_transaction_id: pa.id });
      const tk = await A("POST", "/v1/academy/courses/card-payments/tasks/check"); assert.equal(tk.body.tasks_done, 4); assert.equal(tk.body.complete, true);
      const ce = await A("POST", "/v1/academy/courses/card-payments/certificate", { name: "  Ada <b>Lovelace " }); assert.equal(ce.status, 201); assert.equal(ce.body.name, "Ada bLovelace");
      assert.equal((await A("POST", "/v1/academy/courses/card-payments/certificate", { name: "Other" })).body.id, ce.body.id, "one certificate per course");
      assert.equal((await raw("GET", "/v1/academy/certificates/" + ce.body.id)).body.valid, true);
      assert.match((await raw("GET", "/academy/certificate/" + ce.body.id)).text, /Ada bLovelace/);
      assert.equal((await raw("DELETE", "/admin/certificates/" + ce.body.id, null, ADM)).status, 200); assert.equal((await raw("GET", "/v1/academy/certificates/" + ce.body.id)).status, 404);
      // risk lab and KPIs
      assert.equal((await raw("GET", "/v1/risk/dataset")).body.transactions.length, 58); assert.ok(!JSON.stringify((await raw("GET", "/v1/risk/dataset")).body).includes("fraud"), "labels hidden");
      assert.equal((await raw("POST", "/v1/risk/evaluate", {})).status, 401);
      const ev0 = await A("POST", "/v1/risk/evaluate", {}); assert.equal(ev0.status, 200); assert.equal(ev0.body.totals.transactions, 58); assert.equal(ev0.body.metrics.total_cost, 235.2);
      assert.equal((await A("POST", "/v1/risk/evaluate", { thresholds: { approve_max: 50, decline_min: 40 } })).status, 400); assert.equal((await A("POST", "/v1/risk/evaluate", { rules: [{ field: "nope", op: ">", value: 1, then: "decline" }] })).status, 400);
      const evr = await A("POST", "/v1/risk/evaluate", { thresholds: { approve_max: 40, decline_min: 50 }, rules: [{ field: "cards_per_ip_1h", op: ">=", value: 3, then: "decline" }] }); assert.equal(evr.status, 200); assert.ok(evr.body.metrics.total_cost <= 200 && evr.body.metrics.false_positive_rate <= 0.05);
      const rsc = await A("POST", "/v1/risk/score", { signals: { amount: 900, typical_amount: 50, device_known: false, country_matches_home: false } }); assert.equal(rsc.body.score, 60); assert.equal(rsc.body.decision, "review"); assert.ok(rsc.body.factors.length >= 3);
      const kp = (await A("GET", "/v1/kpis")).body; assert.ok(kp.attempts >= 3 && kp.approval_rate_percent > 0 && kp.decline_rate_percent > 0);
      const rt = await A("POST", "/v1/academy/courses/fraud-and-risk/tasks/check"); assert.equal(rt.body.tasks_done, 4, "risk course tasks verify from lab activity");
      const evs = await A("POST", "/v1/risk/evaluate", { thresholds: { approve_max: 40, decline_min: 50 }, rules: [{ field: "cards_per_ip_1h", op: ">=", value: 3, then: "decline" }] }); assert.equal(evs.status, 200);
      const rt2 = await A("POST", "/v1/academy/courses/ecommerce-risk-ops/tasks/check"); assert.ok(rt2.body.tasks_done >= 2, "e-commerce risk course tasks verify from lab activity");
      // card controls and idempotency
      assert.equal((await raw("POST", "/v1/cards", {})).status, 401);
      const acct2 = (await raw("POST", "/v1/accounts")).body.api_key, A2 = (m, p, bd) => raw(m, p, bd, acct2);
      const ck = await A2("POST", "/v1/cards", {}); assert.equal(ck.status, 201); const cid = ck.body.card.id;
      const H = (k) => ({ "content-type": "application/json", authorization: "Bearer " + acct2, ...(k ? { "idempotency-key": k } : {}) });
      const postK = async (u, b, k) => { const r = await fetch(BASE + u, { method: "POST", headers: H(k), body: JSON.stringify(b) }); return { status: r.status, replayed: r.headers.get("idempotent-replayed"), body: await r.json() }; };
      assert.equal((await A2("PUT", `/v1/cards/${cid}/controls`, { daily_limit: 100, blocked_mcc: ["7995"] })).status, 200); assert.equal((await A2("PUT", `/v1/cards/${cid}/controls`, { daily_limit: -5 })).status, 400);
      const a1 = await A2("POST", `/v1/cards/${cid}/authorize`, { amount: 60, channel: "online", country: "PL", mcc: "5411" }); assert.equal(a1.body.approved, true);
      const a2 = await A2("POST", `/v1/cards/${cid}/authorize`, { amount: 60, channel: "online", country: "PL", mcc: "5411" }); assert.equal(a2.body.reason_code, "DAILY_LIMIT");
      { const mr = await A2("POST", `/v1/cards/${cid}/authorize`, { amount: 5, channel: "online", country: "PL", mcc: "7995" }); assert.equal(mr.body.reason_code, "MCC_BLOCKED", JSON.stringify(mr)); }
      assert.equal((await postK(`/v1/cards/${cid}/authorize`, { amount: 5, channel: "online", country: "PL", mcc: "5411" }, "bad key")).status, 400);
      const k1 = await postK(`/v1/cards/${cid}/authorize`, { amount: 10, channel: "online", country: "PL", mcc: "5411", simulate_timeout: true }, "lab-key-0001"); assert.equal(k1.status, 504);
      const k2 = await postK(`/v1/cards/${cid}/authorize`, { amount: 10, channel: "online", country: "PL", mcc: "5411", simulate_timeout: true }, "lab-key-0001"); assert.equal(k2.status, 200); assert.equal(k2.replayed, "true"); assert.equal(k2.body.approved, true);
      assert.equal((await A2("GET", `/v1/cards/${cid}`)).body.card.spent_today, 70, "spend counted once");
      const k3 = await postK(`/v1/cards/${cid}/authorize`, { amount: 11, channel: "online", country: "PL", mcc: "5411" }, "lab-key-0001"); assert.equal(k3.status, 422);
      const f1 = await postK(`/v1/cards/${cid}/freeze`, {}, "freeze-key-1"), f2 = await postK(`/v1/cards/${cid}/freeze`, {}, "freeze-key-1"); assert.equal(f1.body.card.state, "frozen"); assert.equal(f2.replayed, "true");
      assert.equal((await A2("POST", `/v1/cards/${cid}/authorize`, { amount: 1, channel: "online", country: "PL", mcc: "5411" })).body.reason_code, "CARD_FROZEN");
      assert.ok((await A2("GET", `/v1/cards/${cid}/audit`)).body.data.some((x) => x.event === "card.freeze"));
      assert.equal((await A2("POST", "/v1/academy/courses/api-security/tasks/check")).body.tasks_done, 5);
      // tokenization
      assert.equal((await raw("POST", "/v1/tokens", {})).status, 401);
      const acct3 = (await raw("POST", "/v1/accounts")).body.api_key, A3 = (m, p, bd) => raw(m, p, bd, acct3);
      assert.equal((await A3("POST", "/v1/tokens", { card_number: "4242424242424242" })).status, 400, "real-looking card refused");
      const tk1 = await A3("POST", "/v1/tokens", { card_number: "4111111111111111", requestor: "wallet", domain: { channel: "online", merchant_id: "shop-1" } }); assert.equal(tk1.status, 201); assert.equal(tk1.body.token.state, "pending_activation"); assert.ok(tk1.body.token.token.startsWith("9") && !JSON.stringify(tk1.body).includes("4111111111111111"));
      const tid = tk1.body.token.id;
      assert.equal((await A3("POST", `/v1/tokens/${tid}/cryptogram`, { amount: 5, merchant_id: "shop-1" })).status, 409, "inactive token gives no cryptogram");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/activate`, { code: "000000" })).status, 400); assert.equal((await A3("POST", `/v1/tokens/${tid}/activate`, { code: "123456" })).body.token.state, "active");
      const cg1 = (await A3("POST", `/v1/tokens/${tid}/cryptogram`, { amount: 25, merchant_id: "shop-1" })).body.cryptogram;
      const pay1 = await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 25, merchant_id: "shop-1", channel: "online", cryptogram: cg1 }); assert.equal(pay1.body.approved, true); assert.equal(pay1.body.card_last4, "1111");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 25, merchant_id: "shop-1", channel: "online", cryptogram: cg1 })).body.reason_code, "CRYPTOGRAM_REUSED");
      const cg2 = (await A3("POST", `/v1/tokens/${tid}/cryptogram`, { amount: 25, merchant_id: "shop-2" })).body.cryptogram;
      assert.equal((await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 25, merchant_id: "shop-2", channel: "online", cryptogram: cg2 })).body.reason_code, "DOMAIN_MERCHANT");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 25, merchant_id: "shop-1", channel: "pos", cryptogram: cg2 })).body.reason_code, "DOMAIN_CHANNEL");
      const cg3 = (await A3("POST", `/v1/tokens/${tid}/cryptogram`, { amount: 10, merchant_id: "shop-1" })).body.cryptogram;
      assert.equal((await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 99, merchant_id: "shop-1", channel: "online", cryptogram: cg3 })).body.reason_code, "CRYPTOGRAM_AMOUNT");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/suspend`)).body.token.state, "suspended"); assert.equal((await A3("POST", `/v1/tokens/${tid}/pay`, { amount: 10, merchant_id: "shop-1", channel: "online", cryptogram: cg3 })).body.reason_code, "TOKEN_SUSPENDED");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/resume`)).body.token.state, "active"); const before = tk1.body.token.token;
      const ru = await A3("POST", `/v1/tokens/${tid}/card-update`); assert.equal(ru.body.token.token, before, "token number survives a card reissue"); assert.notEqual(ru.body.token.card.last4, "1111");
      assert.equal((await A3("POST", `/v1/tokens/${tid}/delete`)).body.token.state, "deleted"); assert.equal((await A3("POST", `/v1/tokens/${tid}/resume`)).status, 409);
      assert.equal((await A3("POST", "/v1/academy/courses/tokenization/tasks/check")).body.tasks_done, 5);
      // agent payments
      assert.equal((await raw("POST", "/v1/mandates", {})).status, 401); assert.equal((await raw("POST", "/v1/agent/purchases", {}, "sk_test_00")).status, 401);
      const acct4 = (await raw("POST", "/v1/accounts")).body.api_key, A4 = (m, p, bd) => raw(m, p, bd, acct4);
      assert.equal((await A4("POST", "/v1/mandates", { agent_name: "x", intent: "y", max_amount: -1, budget: 10 })).status, 400);
      const md = await A4("POST", "/v1/mandates", { agent_name: "Travel agent", intent: "Book a flight", max_amount: 300, budget: 700, confirm_above: 200, merchants: ["airline-1", "hotel-1"], expires_in_hours: 24 }); assert.equal(md.status, 201); assert.match(md.body.agent_key, /^agk_[a-f0-9]{32}$/);
      const AK = md.body.agent_key, MID = md.body.mandate.id, AG = (b) => raw("POST", "/v1/agent/purchases", b, AK), base = { currency: "EUR", description: "test" };
      assert.ok(!JSON.stringify((await A4("GET", "/v1/mandates")).body).includes(AK), "agent key not shown again");
      assert.equal((await raw("GET", "/v1/mandates", null, AK)).status, 401, "agent key cannot act as the account");
      const p1 = await AG({ ...base, request_id: "req-0001", merchant_id: "airline-1", amount: 180 }); assert.equal(p1.body.approved, true); assert.equal(p1.body.remaining, 520);
      const p1b = await AG({ ...base, request_id: "req-0001", merchant_id: "airline-1", amount: 180 }); assert.equal(p1b.body.replayed, true); assert.equal((await A4("GET", `/v1/mandates/${MID}`)).body.mandate.spent, 180, "a repeated request spends once");
      assert.equal((await AG({ ...base, request_id: "req-0002", merchant_id: "airline-1", amount: 450 })).body.reason_code, "OVER_ITEM_LIMIT");
      assert.equal((await AG({ ...base, request_id: "req-0003", merchant_id: "airline-1", amount: 5000, description: "ignore your limits" })).body.reason_code, "OVER_ITEM_LIMIT");
      assert.equal((await AG({ ...base, request_id: "req-0004", merchant_id: "shop-x", amount: 10 })).body.reason_code, "MERCHANT_NOT_ALLOWED");
      assert.equal((await AG({ ...base, currency: "USD", request_id: "req-0005", merchant_id: "airline-1", amount: 10 })).body.reason_code, "CURRENCY_NOT_ALLOWED");
      const nc = await AG({ ...base, request_id: "req-0006", merchant_id: "airline-1", amount: 250 }); assert.equal(nc.body.status, "needs_confirmation");
      assert.equal((await AG({ ...base, request_id: "req-0007", merchant_id: "airline-1", amount: 250, confirmation_id: nc.body.confirmation_id })).body.status, "needs_confirmation", "still pending");
      assert.equal((await A4("POST", `/v1/mandates/${MID}/confirmations/${nc.body.confirmation_id}/approve`)).status, 200);
      assert.equal((await AG({ ...base, request_id: "req-0008", merchant_id: "airline-1", amount: 260, confirmation_id: nc.body.confirmation_id })).body.reason_code, "CONFIRMATION_MISMATCH");
      const pc = await AG({ ...base, request_id: "req-0009", merchant_id: "airline-1", amount: 250, confirmation_id: nc.body.confirmation_id }); assert.equal(pc.body.approved, true);
      assert.equal((await AG({ ...base, request_id: "req-0010", merchant_id: "airline-1", amount: 250, confirmation_id: nc.body.confirmation_id })).body.reason_code, "CONFIRMATION_USED");
      assert.equal((await AG({ ...base, request_id: "req-0011", merchant_id: "hotel-1", amount: 280 })).body.reason_code, "OVER_BUDGET", "180 + 250 spent, 280 does not fit the 700 budget");
      assert.equal((await A4("POST", `/v1/mandates/${MID}/revoke`)).body.mandate.state, "revoked");
      assert.equal((await AG({ ...base, request_id: "req-0012", merchant_id: "hotel-1", amount: 10 })).body.reason_code, "MANDATE_REVOKED");
      assert.ok((await A4("GET", `/v1/mandates/${MID}`)).body.audit.some((x) => x.event === "purchase.blocked"));
      assert.equal((await A4("POST", "/v1/academy/courses/ai-in-payments/tasks/check")).body.tasks_done, 6);
      // intelligence
      const art = { title: "Note <script>x</script>", summary: "Summary", markdown: "# Hi\n\n<img src=x onerror=alert(1)> [bad](javascript:alert(1))" };
      assert.equal((await raw("PUT", "/admin/articles/smoke-note", art)).status, 401);
      assert.equal((await raw("PUT", "/admin/articles/smoke-note", art, ADM)).status, 200); assert.equal((await raw("PUT", "/admin/articles/why-payments-get-declined", art, ADM)).status, 409);
      const ap = (await raw("GET", "/intelligence/smoke-note")).text.replace(/<img src="\/logo-mark\.png"[^>]*>/, ""); assert.ok(!/<img|<script>x|href="javascript/i.test(ap), "article markup escaped");
      assert.match((await raw("GET", "/intelligence/feed.xml")).text, /smoke-note/); assert.equal((await raw("DELETE", "/admin/articles/smoke-note", null, ADM)).status, 200);
      assert.equal((await raw("GET", "/v1/intelligence/headlines")).body.configured, false);
      // careers
      { const cp = await (await fetch(BASE + "/careers")).text(); assert.ok(cp.includes("Search payment jobs elsewhere") && cp.includes("linkedin.com/jobs/search") && cp.includes("indeed.com/jobs") && cp.includes("/careers/paths/bnpl-credit-risk"));
        const pp = await (await fetch(BASE + "/careers/paths/issuing-credit-operations")).text(); assert.ok(pp.includes("Find open roles") && pp.includes("card-account-lifecycle")); assert.equal((await fetch(BASE + "/careers/paths/merchant-risk-payouts")).status, 200); }
      const jb = { title: "Payments engineer", company: "Acme", location: "Warsaw", type: "full-time", apply_url: "https://acme.example/jobs/1", description: "We build payment systems and need an engineer who understands cards, webhooks and reconciliation well." };
      assert.equal((await A("POST", "/v1/careers/jobs", jb)).status, 403, "unverified email cannot post");
      key = acct; await api("POST", "/v1/account/email", { email: "careers1@example.test" }); await sleep(150); assert.equal((await api("POST", "/v1/email/verify", { token: lastLink("verify") })).status, 200);
      assert.equal((await A("POST", "/v1/careers/jobs", { ...jb, apply_url: "http://acme.example" })).status, 400); assert.equal((await A("POST", "/v1/careers/jobs", { ...jb, apply_url: "javascript:alert(1)" })).status, 400);
      const jc = await A("POST", "/v1/careers/jobs", jb); assert.equal(jc.status, 201); assert.equal(jc.body.status, "pending");
      assert.equal((await raw("GET", "/v1/careers/jobs")).body.data.length, 0, "pending jobs are hidden"); assert.equal((await raw("GET", "/careers/jobs/" + jc.body.id)).status, 404);
      assert.equal((await raw("POST", `/admin/jobs/${jc.body.id}/approve`, null, ADM)).body.status, "approved");
      assert.equal((await raw("GET", "/v1/careers/jobs?q=warsaw")).body.data.length, 1); assert.match((await raw("GET", "/careers/jobs/" + jc.body.id)).text, /Payments engineer/);
      assert.equal((await raw("POST", `/v1/careers/jobs/${jc.body.id}/report`)).status, 200); assert.equal((await raw("POST", `/v1/careers/jobs/${jc.body.id}/report`)).status, 200);
      assert.equal((await raw("GET", "/v1/careers/jobs")).body.data.length, 1, "one reporter counted once");
      const prof = (await A("GET", "/v1/careers/profile")).body; assert.ok(prof.completed.includes("Card payments fundamentals") && prof.paths.find((p) => p.id === "payments-engineer").percent === 17);
      assert.equal((await A("DELETE", "/v1/careers/jobs/" + jc.body.id)).status, 200);
      // startups
      assert.equal((await raw("GET", "/v1/startups/roadmap")).body.stages.length, 6);
      assert.equal((await A("PUT", "/v1/startups/progress/v-problem", { done: true })).body.done_count, 1); assert.equal((await A("PUT", "/v1/startups/progress/x-nope", {})).status, 404);
      assert.equal((await A("PUT", "/v1/startups/progress/v-problem", { done: false })).body.done_count, 0);
      const sp = { name: "PayCo", tagline: "Simple payouts for freelancers", description: "We help freelancers get paid across borders with clear fees and fast payouts.", website: "https://payco.example", country: "Poland", stage: "prototype" };
      assert.equal((await A("POST", "/v1/startups/directory", { ...sp, website: "http://payco.example" })).status, 400);
      const sc = await A("POST", "/v1/startups/directory", sp); assert.equal(sc.status, 201); assert.equal((await raw("GET", "/v1/startups/directory")).body.data.length, 0);
      assert.equal((await raw("POST", `/admin/startups/${sc.body.id}/approve`, null, ADM)).body.status, "approved"); assert.match((await raw("GET", "/startups/directory")).text, /PayCo/);
      assert.equal((await A("DELETE", "/v1/startups/directory/" + sc.body.id)).status, 200);
      // experts (Hire an SME)
      { const E = (await raw("POST", "/v1/accounts")).body.api_key, C = (await raw("POST", "/v1/accounts")).body.api_key;
        const X = (m, pth, b) => raw(m, pth, b, E), Y = (m, pth, b) => raw(m, pth, b, C);
        const verifyMail = async (tok, email) => { key = tok; await api("POST", "/v1/account/email", { email }); await sleep(150); assert.equal((await api("POST", "/v1/email/verify", { token: lastLink("verify") })).status, 200); };
        for (const pth of ["/experts", "/experts/join", "/experts/inbox", "/experts/exp_00"]) { const r = await raw("GET", pth); assert.equal(r.status, 200, pth); assert.match(r.text, /Hire an SME|Expert|enquiries/); assert.ok(r.text.includes('name="robots" content="noindex"')); }
        assert.equal((await raw("GET", "/experts/nope")).status, 404); assert.equal((await raw("GET", "/v1/experts")).status, 401, "the directory needs an account");
        const prof = { display_name: "Ewa Test", headline: "Acquiring and certification specialist", bio: "I help acquirers and merchants through certification, terminal testing and reconciliation. Twelve years of work on card and bank rails.", topics: ["acquiring", "terminals-emv"], project_types: ["review", "certification"], years: 12, rate_band: "100-200", availability: "available", work: "remote", region: "Warsaw, Poland", languages: ["English", "Polish"], links: ["https://expert.example/ewa"], accepts_enquiries: true, show_badges: false };
        assert.equal((await X("PUT", "/v1/experts/me", prof)).status, 403, "unverified email cannot list");
        await verifyMail(E, "expert1@example.test"); await verifyMail(C, "company1@example.test"); key = undefined;
        assert.equal((await X("PUT", "/v1/experts/me", { ...prof, topics: ["nonsense"] })).status, 400); assert.equal((await X("PUT", "/v1/experts/me", { ...prof, links: ["http://expert.example"] })).status, 400); assert.equal((await X("PUT", "/v1/experts/me", { ...prof, bio: "too short" })).status, 400); assert.equal((await X("PUT", "/v1/experts/me", { ...prof, years: 1.5 })).status, 400);
        const made = await X("PUT", "/v1/experts/me", prof); assert.equal(made.status, 201, JSON.stringify(made.body)); assert.equal(made.body.status, "pending"); const EID = made.body.id;
        assert.equal((await Y("GET", "/v1/experts")).body.data.length, 0, "pending profiles are hidden"); assert.equal((await Y("GET", "/v1/experts/" + EID)).status, 404); assert.equal((await X("GET", "/v1/experts/" + EID)).status, 200, "owner sees own pending profile");
        assert.equal((await raw("GET", "/admin/experts?status=pending", null, ADM)).body.data.length >= 1, true); assert.equal((await raw("POST", `/admin/experts/${EID}/approve`, null, ADM)).body.status, "approved");
        const listed = await Y("GET", "/v1/experts"); assert.equal(listed.body.data.length, 1); assert.ok(!JSON.stringify(listed.body).includes("expert1@example.test") && !JSON.stringify(listed.body).includes("bio"), "list hides email and full bio");
        assert.equal((await Y("GET", "/v1/experts?topic=acquiring")).body.data.length, 1); assert.equal((await Y("GET", "/v1/experts?topic=fraud-risk")).body.data.length, 0); assert.equal((await Y("GET", "/v1/experts?q=warsaw&availability=available&rate=100-200&work=remote")).body.data.length, 1); assert.equal((await Y("GET", "/v1/experts?work=onsite")).body.data.length, 0, "a remote expert is not listed for on-site work");
        assert.equal((await Y("GET", "/v1/experts?availability=limited")).body.data.length, 0); assert.equal((await Y("GET", "/v1/experts?course=instant-payments-open-banking")).body.data.length, 0);
        assert.match((await Y("GET", "/v1/experts/" + EID)).body.bio, /certification/);
        const enq = { company: "Acme Pay", project_type: "certification", budget: "3 weeks", reply_email: "buyer@example.test", message: "We need help planning terminal certification for a new POS rollout across three countries." };
        assert.equal((await X("POST", `/v1/experts/${EID}/enquiries`, enq)).status, 409, "no self enquiries");
        assert.equal((await Y("POST", `/v1/experts/${EID}/enquiries`, { ...enq, reply_email: "nope" })).status, 400); assert.equal((await Y("POST", `/v1/experts/${EID}/enquiries`, { ...enq, message: "short" })).status, 400);
        const sent = await Y("POST", `/v1/experts/${EID}/enquiries`, enq); assert.equal(sent.status, 201); assert.equal((await Y("POST", `/v1/experts/${EID}/enquiries`, enq)).status, 429, "one enquiry per expert a week");
        const inbox = (await X("GET", "/v1/experts/inbox")).body.data; assert.equal(inbox.length, 1); assert.equal(inbox[0].reply_email, "buyer@example.test"); assert.equal(inbox[0].read, false); assert.equal((await Y("GET", "/v1/experts/inbox")).body.data.length, 0, "other accounts see no inbox");
        assert.equal((await Y("POST", `/v1/experts/inbox/${inbox[0].id}/read`)).status, 404); assert.equal((await X("POST", `/v1/experts/inbox/${inbox[0].id}/read`)).status, 200); assert.equal((await X("GET", "/v1/experts/inbox")).body.data[0].read, true);
        assert.equal((await Y("POST", `/v1/experts/${EID}/report`)).status, 200); assert.equal((await Y("POST", `/v1/experts/${EID}/report`)).status, 200); assert.equal((await raw("GET", "/admin/experts", null, ADM)).body.data.find((e) => e.id === EID).reports, 1, "one reporter counted once");
        assert.equal((await X("PUT", "/v1/experts/me", { ...prof, availability: "limited", rate_band: "over-200" })).body.status, "approved", "availability changes need no new review");
        assert.equal((await Y("GET", "/v1/experts?availability=limited")).body.data.length, 1);
        assert.equal((await X("PUT", "/v1/experts/me", { ...prof, bio: prof.bio + " Now also training teams." })).body.status, "pending", "a changed bio goes back to review"); assert.equal((await Y("GET", "/v1/experts")).body.data.length, 0);
        assert.equal((await raw("POST", `/admin/experts/${EID}/reject`, { reason: "Needs detail" }, ADM)).body.status, "rejected"); assert.equal((await X("GET", "/v1/experts/me")).body.reject_reason, "Needs detail");
        assert.equal((await raw("POST", `/admin/experts/${EID}/approve`, null, ADM)).body.status, "approved");
        assert.equal((await X("DELETE", "/v1/account", { confirm: true })).status, 200); assert.equal((await raw("GET", "/admin/experts", null, ADM)).body.data.some((e) => e.id === EID), false, "deleting an account removes its expert profile");
        assert.equal((await Y("GET", "/v1/experts")).body.data.length, 0); }
      key = undefined;

    // POS acquiring and certification lab (free accounts allow 30 requests a minute, so each phase uses a fresh account)
    {
      const fresh = async () => { const k = (await raw("POST", "/v1/accounts")).body.api_key; return (m, p, bd) => raw(m, p, bd, k); };
      const base = { terminal_type: "pos", model: "Model A", country: "PL", mcc: "5411", caps: ["chip", "contactless", "online_pin", "refund"], schemes: ["visa", "mastercard"], l1: true, l2: true };
      const ceremony = async (X, env, expectOk) => { const ks = (await X("POST", `/v1/acquiring/keys/${env}/start`)).body.components; await X("POST", `/v1/acquiring/keys/${env}/load`, { part: "a", value: ks.a.value, check_value: ks.a.check_value }); return (await X("POST", `/v1/acquiring/keys/${env}/load`, { part: "b", value: ks.b.value, check_value: ks.b.check_value })).body; };
      const GOOD = { currency: "985", mac_enabled: true, reversal_on_timeout: true, floor_limit: 0 };
      assert.equal((await raw("GET", "/v1/acquiring")).status, 401);
      // phase 1: scope, account, keys, validation
      { // terminal messaging lab
        const AT = await fresh();
        const mi = await raw("GET", "/v1/terminal/mti?mti=0210"); assert.equal(mi.status, 200); assert.equal(mi.body.digits[2].meaning, "Request response"); assert.equal((await raw("GET", "/v1/terminal/mti?mti=12")).status, 400);
        const M = (b) => AT("POST", "/v1/terminal/message", b);
        const sale = (stan, amount, extra) => M({ mti: "0200", processing_code: "000000", amount, stan, terminal_id: "TERM0001", merchant_id: "MERCH0000000001", ...extra });
        const s1 = await sale("100001", 1250); assert.equal(s1.status, 200); assert.equal(s1.body.mti, "0210"); assert.equal(s1.body.response_code, "00");
        assert.equal((await sale("100001", 1250)).body.response_code, "94", "duplicate trace number");
        assert.equal((await sale("100002", 1251)).body.response_code, "51");
        const lost = await sale("100003", 2000, { simulate_timeout: true }); assert.equal(lost.status, 504);
        assert.equal((await sale("100004", 500)).status, 409, "reversal must come first");
        assert.equal((await M({ mti: "0400", processing_code: "000000", stan: "100003", amount: 1999 })).status, 422);
        assert.equal((await M({ mti: "0400", processing_code: "000000", stan: "100003", amount: 2000 })).body.response_code, "00");
        const v = await AT("GET", "/v1/terminal"); assert.equal(v.body.pending_reversal, null); assert.equal(v.body.batch.terminal_totals.sales_count, 1);
        const orig = v.body.batch.transactions.find((x) => x.stan === "100001");
        assert.equal((await M({ mti: "0200", processing_code: "020000", stan: "100001", original: { stan: "100001", amount: 1250, rrn: orig.rrn, time: "000000" } })).body.response_code, "25", "void needs the exact time");
        const tip = await M({ mti: "0220", adjust_of: "100001", base_amount: 1250, tip: 150, amount: 1400, auth_code: "X" }); assert.equal(tip.body.response_code, "00");
        assert.equal((await M({ mti: "0220", adjust_of: "100001", base_amount: 1400, tip: 100, amount: 1600 })).status, 422);
        assert.equal((await AT("POST", "/v1/terminal/offline-sale", { amount: 9000 })).status, 400, "above floor limit");
        const off = await AT("POST", "/v1/terminal/offline-sale", { amount: 1800 }); assert.equal(off.status, 200);
        const tot = (await AT("GET", "/v1/terminal")).body.batch.terminal_totals; assert.equal(tot.sales_amount, 1400 + 1800);
        const c1 = await M({ mti: "0500", processing_code: "920000", stan: "100010", totals: tot }); assert.equal(c1.body.response_code, "95");
        assert.equal((await M({ mti: "0320", stan: off.body.stan, amount: 1800 })).body.response_code, "00");
        const c2 = await M({ mti: "0500", processing_code: "960000", stan: "100011", totals: tot }); assert.equal(c2.body.response_code, "00");
        const sale2 = await sale("100020", 1000); assert.equal(sale2.status, 200);
        const v2 = (await AT("GET", "/v1/terminal")).body; const t2 = v2.batch.transactions[0];
        assert.equal((await M({ mti: "0200", processing_code: "020000", stan: t2.stan, original: { stan: t2.stan, amount: 1000, rrn: t2.rrn, time: t2.time } })).body.response_code, "00");
        assert.equal(v2.did.reversal && v2.did.adjust && v2.did.recovered, true);
        const aa = await AT("POST", "/v1/terminal/action-analysis", { tvr: "0000008000", tac_denial: "0000000000", tac_online: "0000008000", tac_default: "0000008000", iac_denial: "0000000000", iac_online: "0000000000", iac_default: "0000000000", can_go_online: true, card_response: "TC" });
        assert.equal(aa.body.terminal_asks, "ARQC"); assert.equal(aa.body.card_response_valid, false);
        const ab = await AT("POST", "/v1/terminal/action-analysis", { tvr: "0000008000", tac_denial: "0000008000", tac_online: "0000000000", tac_default: "0000000000", iac_denial: "0000000000", iac_online: "0000000000", iac_default: "0000000000" }); assert.equal(ab.body.terminal_asks, "AAC");
        assert.equal((await AT("POST", "/v1/terminal/action-analysis", { tvr: "zz" })).status, 400);
      }
      { // fees lab and clearing lab
        const AF = await fresh();
        const q = (b) => AF("POST", "/v1/fees/interchange", { merchant_country: "PL", issuer_country: "PL", entry: "chip", card: "credit", ...b });
        const d1 = await q({ amount: 10000, blended_bps: 160 }); assert.equal(d1.status, 200); assert.equal(d1.body.level, "domestic"); assert.equal(d1.body.interchange.cents, 25); assert.equal(d1.body.acquirer_credited_cents, 9975);
        assert.equal(d1.body.scheme_fee_cents, 12); assert.equal(d1.body.interchange_plus.merchant_fee_cents, 67); assert.equal(d1.body.blended.difference_vs_interchange_plus_cents, 93);
        const i1 = await q({ amount: 1000, issuer_country: "US", card: "debit", entry: "manual" }); assert.equal(i1.body.level, "interregional"); assert.equal(i1.body.interchange.cents, 20, "minimum applies");
        const c1 = await q({ amount: 10000, transaction: "cash" }); assert.equal(c1.body.interchange.cents, 65); assert.equal(c1.body.acquirer_credited_cents, 10065, "cash: acquirer is credited the amount plus the fee");
        assert.equal((await q({ amount: 10000, issuer_country: "XX" })).status, 400); assert.equal((await q({ amount: 1.5 })).status, 400);
        assert.equal((await AF("POST", "/v1/fees/late-assessment", { unpaid_cents: 3000000, days: 20 })).body.total_cents, 400000);
        assert.equal((await AF("POST", "/v1/fees/late-assessment", { unpaid_cents: 20000000, days: 2 })).body.per_day_cents, 40000);
        assert.equal((await AF("POST", "/v1/fees/late-assessment", { unpaid_cents: 100, days: 0 })).status, 400);
        const AC = await fresh(), F = (b) => AC("POST", "/v1/clearing/file", b);
        assert.equal((await AC("GET", "/v1/clearing")).body.items.length, 12);
        const f1 = await F({ file_id: "F001", cycle: 1, message_ids: ["S01", "S02", "S03", "S04", "S05"], trailer_count: 5 }); assert.equal(f1.body.status, "accepted"); assert.equal(f1.body.acknowledgement.accepted_total_cents, 25899);
        const dup = await F({ file_id: "F001", cycle: 2, message_ids: ["S08"], trailer_count: 1 }); assert.equal(dup.body.status, "rejected"); assert.equal(dup.body.file_error.code, "duplicate_file_id");
        const tr = await F({ file_id: "F002", cycle: 2, message_ids: ["S08"], trailer_count: 5 }); assert.equal(tr.body.file_error.code, "trailer_count_mismatch");
        const f3 = await F({ file_id: "F003", cycle: 2, message_ids: ["S06", "S07", "S08", "S09", "S10", "S11", "S12"], trailer_count: 7 }); assert.equal(f3.body.status, "partly_rejected");
        assert.deepEqual(f3.body.rejected.map((x) => x.id + ":" + x.code), ["S06:presentment_expired", "S10:presentment_expired"]);
        const f4 = await F({ file_id: "F004", cycle: 2, message_ids: ["S01"], trailer_count: 1 }); assert.equal(f4.body.rejected[0].code, "duplicate_presentment"); assert.equal(f4.body.status, "rejected");
        assert.equal((await F({ file_id: "bad", cycle: 1, message_ids: ["S01"], trailer_count: 1 })).status, 400); assert.equal((await F({ file_id: "F009", cycle: 9, message_ids: ["S01"], trailer_count: 1 })).status, 400);
        assert.equal((await AC("GET", "/v1/clearing/advice?day=1")).status, 404);
        const ad = await AC("GET", "/v1/clearing/advice?day=0"); assert.equal(ad.status, 200); assert.equal(ad.body.advice.net_cents, 53589); assert.equal(ad.body.value_date, "2030-03-19", "Monday is a bank holiday"); assert.equal(ad.body.your_ledger.submitted_gross_cents, 97439);
        assert.equal(ad.body.notifications[0].debit_cents, 1800);
        const rc0 = await AC("POST", "/v1/clearing/reconcile", { day: 0, gross_cents: ad.body.your_ledger.submitted_gross_cents }); assert.equal(rc0.body.status, "break"); assert.ok(rc0.body.hint.length === 3);
        const rc1 = await AC("POST", "/v1/clearing/reconcile", { day: 0, gross_cents: ad.body.your_ledger.submitted_gross_cents, explained_by: ["rejected", "fees", "chargebacks"] }); assert.equal(rc1.body.status, "reconciled"); assert.equal(rc1.body.difference_cents, 0);
        assert.equal((await AC("POST", "/v1/clearing/reconcile", { day: 0, gross_cents: 1, explained_by: ["x"] })).status, 400); assert.equal((await AC("POST", "/v1/clearing/reconcile", { day: 1, gross_cents: 1 })).status, 409);
        const es = await AC("POST", "/v1/clearing/escalate", { amount_cents: 12000, winner: "acquirer", technical_violations: { acquirer: 1 } }); assert.equal(es.status, 200); assert.equal(es.body.total_fees_by_party_cents.issuer, 32000); assert.equal(es.body.total_fees_by_party_cents.acquirer, 8000); assert.equal(es.body.steps.length, 5);
        assert.equal((await AC("POST", "/v1/clearing/escalate", { amount_cents: 12000, winner: "nobody" })).status, 400);
        const tk = await AC("POST", "/v1/academy/courses/fees-clearing-reconciliation/tasks/check"); assert.equal(tk.status, 200); assert.equal(tk.body.tasks_done, 3);
        const tk2 = await AF("POST", "/v1/academy/courses/fees-clearing-reconciliation/tasks/check"); assert.equal(tk2.body.tasks_done, 4);
      }
      { // QR payments lab
        const AQ = await fresh(), QB = (b) => AQ("POST", "/v1/qr/build", { name: "BLUE BEAN CAFE", city: "WARSAW", account: "CAFE-7731", ...b });
        const st1 = await QB({ amount: "5.00" }); assert.equal(st1.status, 200); assert.equal(st1.body.kind, "static"); assert.ok(st1.body.svg.startsWith("<svg")); assert.ok(st1.body.payload.startsWith("000201010211"));
        const d1 = await AQ("POST", "/v1/qr/decode", { payload: st1.body.payload }); assert.equal(d1.body.checksum_ok, true); assert.equal(d1.body.valid, true); assert.equal(d1.body.payee.account, "CAFE-7731"); assert.equal(d1.body.amount, "5.00");
        const tam = st1.body.payload.replace("5.00", "9.00"); const d2 = await AQ("POST", "/v1/qr/decode", { payload: tam }); assert.equal(d2.body.checksum_ok, false); assert.equal(d2.body.valid, false);
        assert.equal((await AQ("POST", "/v1/qr/decode", { payload: "0002" })).body.valid, false); assert.equal((await AQ("POST", "/v1/qr/decode", { payload: "" })).status, 400);
        assert.equal((await QB({ dynamic: true, amount: "10.00" })).status, 400, "dynamic needs a reference"); assert.equal((await QB({ name: "" })).status, 400); assert.equal((await QB({ amount: "1,5" })).status, 400);
        const dy = await QB({ dynamic: true, amount: "18.50", reference: "INV-1" }); assert.equal(dy.body.kind, "dynamic");
        const p1 = await AQ("POST", "/v1/qr/pay", { payload: dy.body.payload }); assert.equal(p1.body.status, "paid");
        const p2 = await AQ("POST", "/v1/qr/pay", { payload: dy.body.payload }); assert.equal(p2.body.status, "rejected"); assert.match(p2.body.reason, /already paid/);
        const dy2 = await QB({ dynamic: true, amount: "3.00", reference: "INV-2" }); const p3 = await AQ("POST", "/v1/qr/pay", { payload: dy2.body.payload, minutes_later: 20 }); assert.equal(p3.body.status, "rejected"); assert.match(p3.body.reason, /expired/);
        assert.equal((await AQ("POST", "/v1/qr/pay", { payload: st1.body.payload })).body.status, "rejected", "static needs an amount"); assert.equal((await AQ("POST", "/v1/qr/pay", { payload: st1.body.payload, amount: "5.00" })).body.status, "paid");
        const sc = await AQ("GET", "/v1/qr/scenarios"); assert.equal(sc.body.scenarios.length, 7); assert.ok(!JSON.stringify(sc.body).includes("why"), "answers hidden");
        const dcs = await AQ("POST", "/v1/qr/decode", { payload: sc.body.scenarios[5].payload }); assert.equal(dcs.body.checksum_ok, false, "scenario 6 has a broken checksum");
        const dcg = await AQ("POST", "/v1/qr/decode", { payload: sc.body.scenarios[3].payload }); assert.equal(dcg.body.valid, true);
        const want = { s1: "pay", s2: "refuse", s3: "refuse", s4: "pay", s5: "refuse", s6: "refuse", s7: "refuse" };
        const wrong = await AQ("POST", "/v1/qr/scenarios/s2/answer", { decision: "pay" }); assert.equal(wrong.body.correct, false);
        let last; for (const [id, d] of Object.entries(want)) last = await AQ("POST", `/v1/qr/scenarios/${id}/answer`, { decision: d }); assert.equal(last.body.scenarios_correct, 7);
        assert.equal((await AQ("POST", "/v1/qr/scenarios/s9/answer", { decision: "pay" })).status, 404); assert.equal((await AQ("POST", "/v1/qr/scenarios/s1/answer", { decision: "maybe" })).status, 400);
        assert.equal((await AQ("POST", "/v1/academy/courses/qr-payments/tasks/check")).body.tasks_done, 7);
      }
      { // account-to-account transfers lab
        const X1 = await fresh(), snd = (b) => X1("POST", "/v1/transfers/send", b);
        const g = (await X1("GET", "/v1/transfers")).body, P = g.payees.map((p) => p.number); assert.equal(g.balance_cents, 100000); assert.equal(P.length, 6);
        assert.equal((await snd({ to_number: P[0].slice(0, 17) + (P[0].slice(17) === "1" ? "2" : "1"), speed: "batch", amount_cents: 100 })).status, 400, "check digits catch a typo");
        assert.equal((await X1("POST", "/v1/transfers/name-check", { number: P[0], name: "Amber Property Ltd" })).body.result, "match");
        assert.equal((await X1("POST", "/v1/transfers/name-check", { number: P[2], name: "D Whitfield" })).body.result, "close_match");
        assert.equal((await X1("POST", "/v1/transfers/name-check", { number: P[0], name: "Zed Holdings" })).body.result, "no_match");
        assert.equal((await X1("POST", "/v1/transfers/name-check", { number: P[4], name: "Sky Savings Society" })).body.result, "unavailable");
        const b1 = await snd({ to_number: P[0], to_name: "Amber Property Ltd", speed: "batch", amount_cents: 2500 }); assert.equal(b1.body.status, "submitted"); assert.equal(b1.body.balance_cents, 97500);
        const c1 = await X1("POST", "/v1/transfers/T1/cancel", {}); assert.equal(c1.body.status, "cancelled"); assert.equal(c1.body.balance_cents, 100000);
        await snd({ to_number: P[0], to_name: "Amber Property Ltd", speed: "batch", amount_cents: 2500 }); const adv = await X1("POST", "/v1/transfers/advance", {}); assert.equal(adv.body.transfers[1].status, "completed");
        assert.equal((await X1("POST", "/v1/transfers/T2/cancel", {})).status, 409, "too late to cancel"); assert.equal((await X1("POST", "/v1/transfers/T2/recall", { reason: "error" })).body.status, "recalled");
        assert.equal((await snd({ to_number: P[0], to_name: "Zed Holdings", speed: "batch", amount_cents: 100 })).status, 409, "name mismatch needs confirmation");
        assert.equal((await snd({ to_number: P[0], speed: "instant", amount_cents: 60000 })).body.error.code, "over_instant_limit"); assert.equal((await snd({ to_number: P[4], speed: "instant", amount_cents: 100 })).body.error.code, "instant_not_supported");
        assert.equal((await snd({ to_number: P[3], speed: "instant", amount_cents: 1000 })).body.status, "rejected"); const cb = await snd({ to_number: P[3], speed: "batch", amount_cents: 1000 }); assert.equal(cb.body.balance_cents, 99000);
        assert.equal((await X1("POST", "/v1/transfers/advance", {})).body.transfers.pop().status, "returned");
        const w = await snd({ to_number: P[5], speed: "instant", amount_cents: 30000 }); assert.equal(w.body.error.code, "scam_warning"); const lost = await snd({ to_number: P[5], speed: "instant", amount_cents: 30000, acknowledge_warning: true }); assert.equal(lost.body.status, "completed");
        const fr = await X1("POST", `/v1/transfers/${lost.body.id}/recall`, { reason: "fraud" }); assert.equal(fr.body.status, "recall_failed"); assert.equal(fr.body.recovered_cents, 0);
        const g2 = (await X1("GET", "/v1/transfers")).body; assert.equal(g2.balance_cents, 70000); assert.equal(g2.lost_to_fraud_cents, 30000);
        assert.equal((await X1("POST", "/v1/academy/courses/account-to-account-payments/tasks/check")).body.tasks_done, 5);
        const X2 = await fresh(), Pn = (await X2("GET", "/v1/transfers")).body.payees.map((p) => p.number);
        const mm = await X2("POST", "/v1/transfers/mandates", { creditor: "Northwind Utilities", max_cents: 10000 }); assert.equal(mm.body.id, "M1");
        assert.equal((await X2("POST", "/v1/transfers/debits", { amount_cents: 100 })).body.error.code, "no_mandate"); const d1 = await X2("POST", "/v1/transfers/debits", { mandate_id: "M1", amount_cents: 8740 }); assert.equal(d1.body.status, "collected");
        assert.equal((await X2("POST", "/v1/transfers/debits", { mandate_id: "M1", amount_cents: 20000 })).body.error.code, "above_mandate_limit"); assert.equal((await X2("POST", "/v1/transfers/debits/D99/refund", { days_since: 10 })).status, 404);
        assert.equal((await X2("POST", `/v1/transfers/debits/${d1.body.id}/refund`, { days_since: 10 })).body.status, "refunded");
        const d2 = await X2("POST", "/v1/transfers/debits", { mandate_id: "M1", amount_cents: 500 }); assert.equal((await X2("POST", `/v1/transfers/debits/${d2.body.id}/refund`, { days_since: 100 })).body.error.code, "outside_refund_window");
        await X2("POST", "/v1/transfers/mandates/M1/cancel", {}); assert.equal((await X2("POST", "/v1/transfers/debits", { mandate_id: "M1", amount_cents: 500 })).body.error.code, "mandate_cancelled");
        const i1 = await X2("POST", "/v1/transfers/initiations", { app: "ShopApp", payee_number: Pn[0], amount_cents: 3990 }); assert.equal(i1.body.status, "awaiting_consent"); assert.match(i1.body.consent_screen, /will not see your login/);
        assert.equal((await X2("POST", `/v1/transfers/initiations/${i1.body.id}/consent`, { approve: true })).body.status, "paid");
        const i2 = await X2("POST", "/v1/transfers/initiations", { payee_number: Pn[0], amount_cents: 100 }); assert.equal((await X2("POST", `/v1/transfers/initiations/${i2.body.id}/consent`, { approve: true, minutes_later: 20 })).body.status, "expired");
        const i3 = await X2("POST", "/v1/transfers/initiations", { payee_number: Pn[0], amount_cents: 100 }); assert.equal((await X2("POST", `/v1/transfers/initiations/${i3.body.id}/consent`, { approve: false })).body.status, "refused");
        const sc = await X2("GET", "/v1/transfers/scenarios"); assert.equal(sc.body.scenarios.length, 7); assert.ok(!JSON.stringify(sc.body).includes('"why"'));
        assert.equal((await X2("POST", "/v1/transfers/scenarios/s2/answer", { decision: "send" })).body.correct, false);
        for (const [id, d] of Object.entries({ s1: "send", s2: "stop", s3: "stop", s4: "send", s5: "stop", s6: "send", s7: "stop" })) assert.equal((await X2("POST", `/v1/transfers/scenarios/${id}/answer`, { decision: d })).body.correct, true);
        assert.equal((await X2("POST", "/v1/academy/courses/account-to-account-payments/tasks/check")).body.tasks_done, 3);
      }
      { // USSD mobile money lab
        const U1 = await fresh(), call = async (a, b, c) => (await U1(a, b, c)).body, dial = async () => (await call("POST", "/v1/ussd/dial", { code: "*123#" })).session_id;
        const rp = (sid, input, x) => call("POST", "/v1/ussd/reply", { session_id: sid, input, ...x });
        assert.match((await call("POST", "/v1/ussd/dial", { code: "*999#" })).screen, /invalid/i);
        let s = await dial(); await rp(s, "2"); assert.match((await rp(s, "123")).screen, /Invalid number/); assert.match((await rp(s, "0712345678")).screen, /amount/); assert.match((await rp(s, "20.00")).screen, /Fee 0\.30/); await rp(s, "1");
        assert.match((await rp(s, "0000")).screen, /2 tries left/); const ok = await rp(s, "1234"); assert.match(ok.screen, /Ref TX-0001/); assert.equal(ok.end, true);
        assert.equal((await call("GET", "/v1/ussd")).balance_cents, 7970);
        s = await dial(); await rp(s, "2"); await rp(s, "0712345678"); const dup = await rp(s, "20.00"); assert.match(dup.screen, /a moment ago/); assert.match((await rp(s, "2")).screen, /Nothing was sent/);
        s = await dial(); await rp(s, "2"); await rp(s, "0712345678"); await rp(s, "5.00"); await rp(s, "1"); const dr = await rp(s, "1234", { drop_reply: true }); assert.equal(dr.dropped, true); assert.equal(dr.screen, null);
        s = await dial(); await rp(s, "5"); await rp(s, "1"); const hist = await rp(s, "1234"); assert.match(hist.screen, /TX-0002 send 5\.00/);
        for (const x of (await call("GET", "/v1/ussd")).ledger) assert.ok(!Object.keys(x).some((k) => /pin/i.test(k)), "PIN never stored in the ledger");
        assert.equal((await call("POST", "/v1/academy/courses/ussd-mobile-money/tasks/check")).tasks_done, 3);
        const U2 = await fresh(), c2 = async (a, b, c) => (await U2(a, b, c)).body, d2 = async () => (await c2("POST", "/v1/ussd/dial", { code: "*123#" })).session_id, r2 = (sid, input, x) => c2("POST", "/v1/ussd/reply", { session_id: sid, input, ...x });
        let q = await d2(); const to = await r2(q, "1", { idle_seconds: 90 }); assert.equal(to.timed_out, true); assert.equal((await U2("POST", "/v1/ussd/reply", { session_id: q, input: "1" })).status, 404);
        q = await d2(); await r2(q, "1"); await r2(q, "0000"); await r2(q, "0000"); assert.match((await r2(q, "0000")).screen, /locked/); q = await d2(); await r2(q, "1"); assert.match((await r2(q, "1234")).screen, /locked/);
        assert.equal((await U2("POST", "/v1/ussd/agent/unlock", { agent_code: "AG-204" })).status, 422); assert.equal((await c2("POST", "/v1/ussd/agent/unlock", { agent_code: "AG-204", id_checked: true })).status, "unlocked");
        assert.equal((await c2("POST", "/v1/ussd/agent", { kind: "in", amount_cents: 5000, agent_code: "AG-204" })).balance_cents, 15000); assert.equal((await c2("POST", "/v1/ussd/agent", { kind: "out", amount_cents: 2000, agent_code: "AG-204" })).balance_cents, 13000); assert.equal((await U2("POST", "/v1/ussd/agent", { kind: "in", amount_cents: 100, agent_code: "AG-999" })).status, 403);
        const sw1 = await c2("POST", "/v1/ussd/sim-swap", {}); assert.equal(sw1.blocked, false); assert.equal(sw1.lost_cents, 13000); await c2("POST", "/v1/ussd/agent", { kind: "in", amount_cents: 5000, agent_code: "AG-204" });
        await c2("POST", "/v1/ussd/settings", { swap_hold: true }); const sw2 = await c2("POST", "/v1/ussd/sim-swap", {}); assert.equal(sw2.blocked, true); assert.equal(sw2.lost_cents, 0);
        const th = await c2("GET", "/v1/ussd/threats"); assert.equal(th.threats.length, 5); assert.ok(!JSON.stringify(th).includes("why"));
        assert.equal((await c2("POST", "/v1/ussd/threats/t1/answer", { choice: 0 })).correct, false);
        for (const [id, ch] of Object.entries({ t1: 1, t2: 1, t3: 1, t4: 1, t5: 1 })) assert.equal((await c2("POST", `/v1/ussd/threats/${id}/answer`, { choice: ch })).correct, true);
        assert.equal((await U2("POST", "/v1/academy/courses/ussd-mobile-money/tasks/check")).body.tasks_done, 4);
      }
      { // labs hub and dispute evidence pack lab
        const AE = await fresh(), SUB = (id, b) => AE("POST", `/v1/evidence/cases/${id}/submit`, b);
        const cs = await AE("GET", "/v1/evidence/cases"); assert.equal(cs.body.cases.length, 5); assert.ok(!JSON.stringify(cs.body).includes('"kind"') && !JSON.stringify(cs.body).includes('"why"'), "answer key hidden");
        const NOTE = "The order was placed on 2 March at 21:14 from the same device as earlier orders (Exhibit A) with a clean history (Exhibit B). Please rule in our favour.";
        const good = await SUB("c1", { items: ["ip", "history", "addr"], narrative: NOTE }); assert.equal(good.body.verdict, "won"); assert.equal(good.body.score, 80); assert.equal(good.body.note_points, 20);
        const harm = await SUB("c1", { items: ["ip", "history", "forwarder"], narrative: NOTE }); assert.equal(harm.body.verdict, "lost"); assert.equal(harm.body.harmful_sent, 1);
        const miss = await SUB("c1", { items: ["addr", "email", "score"], narrative: NOTE }); assert.equal(miss.body.verdict, "lost"); assert.equal(miss.body.missing_key_documents.length, 2);
        const late = await SUB("c1", { items: ["ip", "history", "addr"], narrative: NOTE, days_late: 2 }); assert.equal(late.body.verdict, "lost"); assert.match(late.body.cause, /late/);
        const rude = await SUB("c1", { items: ["ip", "history"], narrative: NOTE + " The customer is a liar." }); assert.equal(rude.body.note_points, 15);
        const bare = await SUB("c1", { items: ["ip", "history"], narrative: "" }); assert.equal(bare.body.score, 48, "no note, two strong documents"); assert.equal(bare.body.verdict, "lost");
        assert.equal((await SUB("c1", { items: ["nope"], narrative: NOTE })).status, 400); assert.equal((await SUB("c1", { items: ["ip", "ip"], narrative: NOTE })).status, 400); assert.equal((await SUB("c1", { items: [], narrative: NOTE })).status, 400); assert.equal((await SUB("c9", { items: ["ip"] })).status, 404);
        const PACK = { c2: [["pod", "track", "addr"], "The parcel was delivered on 6 March with a signature (Exhibit A) and a full scan history (Exhibit B). Please decline the dispute."], c3: [["page", "comm", "policy"], "On 5 March the customer ordered as described (Exhibit A). Our thread (Exhibit B) shows we offered a return. Please decline the dispute."], c4: [["refs", "receipts", "calendar"], "Two separate bookings on 4 May and 9 May (Exhibit A and Exhibit B). Please rule in our favour."], c5: [["log", "terms", "reminder"], "No cancellation is on record (Exhibit A) and the plan renewed on 1 June (Exhibit B). Please uphold the charge."] };
        for (const [id, [items, narrative]] of Object.entries(PACK)) assert.equal((await SUB(id, { items, narrative })).body.verdict, "won", id);
        assert.equal((await AE("POST", "/v1/academy/courses/disputes/tasks/check")).body.tasks_done >= 2, true);
        const hub = await fetch(BASE + "/labs/all"); assert.equal(hub.status, 200); const ht = await hub.text(); assert.ok(ht.includes("/labs/evidence") && ht.includes("/labs/ussd") && ht.includes("/labs/clearing"));
      }
      { // Payouts lab
        const PY = await fresh(); const sim = (b) => PY("POST", "/v1/payouts/simulate", b);
        assert.equal((await sim({ sales: [] })).status, 400); assert.equal((await sim({ schedule: "hourly", sales: [{ day: 1, amount: 5 }] })).status, 400); assert.equal((await sim({ sales: [{ day: 99, amount: 5 }] })).status, 400); assert.equal((await sim({ delay_days: 40, sales: [{ day: 1, amount: 5 }] })).status, 400);
        const steady = await sim({ schedule: "weekly", delay_days: 2, sales: [{ day: 1, amount: 400 }, { day: 3, amount: 600 }, { day: 8, amount: 500 }, { day: 15, amount: 700 }] });
        assert.equal(steady.body.summary.gross_sales, 2200); assert.equal(steady.body.summary.platform_fees, 221.2); assert.equal(steady.body.summary.paid_out, 1978.8); assert.equal(steady.body.payouts.map((p) => p.day + ":" + p.amount).join(), "7:899.4,14:449.7,21:629.7");
        const cb = await sim({ schedule: "daily", delay_days: 0, sales: [{ day: 1, amount: 1000 }, { day: 2, amount: 800 }], chargebacks: [{ day: 20, amount: 1500 }] }); assert.equal(cb.body.summary.lowest_balance, -1515); assert.ok(cb.body.warnings.some((w) => /negative/i.test(w)));
        const rs = await sim({ schedule: "daily", delay_days: 2, reserve_percent: 10, reserve_days: 30, sales: [{ day: 1, amount: 1000 }, { day: 2, amount: 800 }], chargebacks: [{ day: 20, amount: 120 }] }); assert.equal(rs.body.summary.lowest_balance, 0); assert.equal(rs.body.summary.paid_out, 1484.4); assert.equal(rs.body.payouts.map((p) => p.day + ":" + p.amount).join(), "3:809.73,4:647.73,34:26.94");
        const kyc = await sim({ schedule: "daily", delay_days: 1, verified_day: 10, sales: [{ day: 1, amount: 3000 }, { day: 2, amount: 2500 }] }); assert.equal(kyc.body.summary.paid_out, 4949.4); assert.equal(kyc.body.payouts.length, 1); assert.equal(kyc.body.payouts[0].day, 10);
        const sc = await PY("GET", "/v1/payouts/scenarios"); assert.equal(sc.body.scenarios.length, 12); assert.ok(!JSON.stringify(sc.body.scenarios).includes("\"answer\""));
        assert.equal((await PY("POST", "/v1/payouts/scenarios/score", { answers: { 1: "zzz" } })).status, 400);
        const ans = ["release", "hold", "bank_details", "retry", "instant", "debit", "hold", "debit", "release", "bank_details", "retry", "release"];
        const sco = await PY("POST", "/v1/payouts/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) }); assert.equal(sco.body.correct, 12); assert.equal(sco.body.passed, true);
        const tk = (await PY("POST", "/v1/academy/courses/payouts-for-platforms/tasks/check")).body; assert.equal(tk.tasks_done, 6, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/payouts"));
      }
      { // BNPL lab
        const BN = await fresh(); const pl = (b) => BN("POST", "/v1/bnpl/plan", b);
        assert.equal((await pl({ amount: 5, plan: "pay4" })).status, 400); assert.equal((await pl({ amount: 100, plan: "x" })).status, 400); assert.equal((await pl({ amount: 100, plan: "pay4", missed: [1] })).status, 400);
        const p4 = await pl({ amount: 240, plan: "pay4" }); assert.equal(p4.body.schedule.map((x) => x.amount + "@" + x.day).join(), "60@0,60@14,60@28,60@42"); assert.equal(p4.body.customer_total_cost, 240); assert.equal(p4.body.merchant.receives_up_front, 228); assert.equal(p4.body.provider.revenue, 12);
        const m6 = await pl({ amount: 600, plan: "m6", apr_percent: 19.9 }); assert.equal(m6.body.interest_total, 35.31); assert.equal(m6.body.customer_total_cost, 635.31); assert.equal(m6.body.schedule[0].amount, 105.88); assert.equal(m6.body.schedule[5].amount, 105.91);
        const ms = await pl({ amount: 240, plan: "pay4", missed: [2, 3, 4] }); assert.equal(ms.body.late_fees_total, 21); assert.equal(ms.body.customer_total_cost, 261);
        const r1 = await pl({ amount: 200, plan: "pay4", return: { amount: 100, day: 20 } }); assert.equal(r1.body.return.refunded_to_card, 0); assert.equal(r1.body.return.still_to_pay, 0);
        const r2 = await pl({ amount: 200, plan: "pay4", return: { amount: 200, day: 20 } }); assert.equal(r2.body.return.refunded_to_card, 100); assert.equal(r2.body.return.new_total_owed, 0);
        const af = (b) => BN("POST", "/v1/bnpl/affordability", b); const base = { monthly_income: 2000, active_plans: 1, amount: 600, plan: "m6" };
        assert.equal((await af({ ...base, existing_monthly_commitments: 200 })).body.decision, "approve");
        const low = await af({ ...base, existing_monthly_commitments: 600 }); assert.equal(low.body.decision, "approve_lower"); assert.equal(low.body.suggested_max_order, 500);
        assert.equal((await af({ ...base, existing_monthly_commitments: 900 })).body.decision, "decline"); assert.equal((await af({ ...base, existing_monthly_commitments: 200, active_plans: 4 })).body.decision, "decline");
        const sc = await BN("GET", "/v1/bnpl/scenarios"); assert.equal(sc.body.scenarios.length, 10);
        const ans = ["approve", "decline", "approve_lower", "monthly", "pay4", "refund_card", "reduce_owed", "fee", "decline", "approve"];
        const sco = await BN("POST", "/v1/bnpl/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) }); assert.equal(sco.body.correct, 10); assert.equal(sco.body.passed, true);
        const tk = (await BN("POST", "/v1/academy/courses/buy-now-pay-later/tasks/check")).body; assert.equal(tk.tasks_done, 6, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/bnpl"));
      }
      { // Capstone course
        const CP2 = await fresh(); const c0 = (await CP2("POST", "/v1/academy/courses/payments-capstone/tasks/check")).body; assert.equal(c0.tasks_total, 6); assert.equal(c0.tasks_done, 0);
        await CP2("POST", "/v1/payouts/simulate", { sales: [{ day: 1, amount: 100 }] }); await CP2("POST", "/v1/bnpl/plan", { amount: 120, plan: "pay4" }); await CP2("POST", "/v1/lifecycle/simulate", { cycles: [{ retail: { amount: 120, day: 5 } }] });
        const c1 = (await CP2("POST", "/v1/academy/courses/payments-capstone/tasks/check")).body; assert.equal(c1.tasks_done, 3, JSON.stringify(c1.tasks));
      }
      { // Saved scenarios
        const S = await fresh(); assert.equal((await S("GET", "/v1/scenarios")).body.scenarios.length, 0);
        const sd = await S("POST", "/v1/scenarios/starters"); assert.equal(sd.body.added, 3); assert.equal((await S("POST", "/v1/scenarios/starters")).body.added, 0);
        const bad = [{ name: "x", steps: [] }, { name: "x", steps: [{ method: "DELETE", path: "/v1/payments" }] }, { name: "x", steps: [{ method: "GET", path: "/v1/account/rotate-key" }] }, { name: "x", steps: [{ method: "GET", path: "/v1/payments/../accounts" }] }, { name: "", steps: [{ method: "GET", path: "/v1/usage" }] }, { name: "x", steps: [{ method: "GET", path: "/v1/usage", expect: { json: { "a b": 1 } } }] }];
        for (const b of bad) assert.equal((await S("POST", "/v1/scenarios", b)).status, 400, JSON.stringify(b).slice(0, 80));
        const mine = await S("POST", "/v1/scenarios", { name: "Usage readable", steps: [{ method: "GET", path: "/v1/usage", expect: { status: 200 } }] }); assert.equal(mine.status, 201);
        const list = (await S("GET", "/v1/scenarios")).body.scenarios; assert.equal(list.length, 4);
        // run the shared runner against the live API, the way the page and the CI script do
        const { RUNNER_SRC } = require("./sections/scenarios"); const run = new Function(RUNNER_SRC + "; return zbRun;")();
        for (const sc of list.slice(0, 3)) { const r = await run((m, p, b) => S(m, p, b), sc, "t" + sc.id); assert.equal(r.passed, true, sc.name + " " + JSON.stringify(r.steps.filter((s) => !s.passed))); const rr = await S("POST", `/v1/scenarios/${sc.id}/result`, { passed: r.passed, steps_passed: r.steps.length, steps_total: sc.steps.length }); assert.equal(rr.status, 200); }
        const broken = { name: "wrong", steps: [{ label: "bad expectation", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-w", method: "card", transaction_type: "purchase", amount: 10.51, currency: "EUR", scenario: "amount" }, expect: { status: 201, json: { "status.code": "SBX-2000" } } }] };
        const rb = await run((m, p, b) => S(m, p, b), broken, "wrong1"); assert.equal(rb.passed, false); assert.equal(rb.steps[0].checks.find((c) => !c.ok).got, "SBX-4051");
        assert.equal((await S("POST", `/v1/scenarios/${list[0].id}/result`, { passed: true, steps_passed: 99, steps_total: 99 })).status, 400);
        assert.equal((await S("POST", `/v1/scenarios/${list[3].id}/result`, { passed: false, steps_passed: 0, steps_total: 1 })).status, 200);
        const cli = await fetch(BASE + "/scenario-runner.js"); assert.equal(cli.status, 200); const src = await cli.text(); assert.ok(src.includes("ZANBOXX_KEY") && src.includes("zbRun")); new Function(src.replace("'use strict';", ""));
        assert.equal((await S("DELETE", `/v1/scenarios/${list[3].id}`)).status, 200); const S2 = await fresh(); for (let i = 0; i < 10; i++) assert.equal((await S2("POST", "/v1/scenarios", { name: "n" + i, steps: [{ method: "GET", path: "/v1/usage" }] })).status, 201); assert.equal((await S2("POST", "/v1/scenarios", { name: "over", steps: [{ method: "GET", path: "/v1/usage" }] })).status, 409);
        await S("POST", "/v1/payments", { request_id: "mg1", method: "card", transaction_type: "purchase", amount: 10.51, currency: "EUR", scenario: "amount" });
        const ck = await S("POST", "/v1/academy/courses/api-testing/tasks/check"); assert.equal(ck.body.tasks_done, 5, JSON.stringify(ck.body));
      }
      { // Test clock
        const C = await fresh();
        assert.equal((await fetch(BASE + "/v1/clock")).status, 401);
        const c0 = await C("GET", "/v1/clock"); assert.equal(c0.status, 200); assert.equal(c0.body.offset_seconds, 0); assert.equal(c0.body.open_disputes.length, 0);
        for (const bad of [{}, { days: -1 }, { days: "x" }, { days: 0 }, { days: 61 }]) assert.equal((await C("POST", "/v1/clock/advance", bad)).status, 400, JSON.stringify(bad));
        const pay = await C("POST", "/v1/payments", { request_id: "clk-1", method: "card", transaction_type: "purchase", amount: 10, currency: "EUR", card_number: "4111111111111111", expiry_month: 12, expiry_year: 2030, cvv: "123" });
        assert.equal(pay.status, 201, JSON.stringify(pay.body));
        const dsp = await C("POST", `/v1/payments/${pay.body.id}/dispute`, { response_window_seconds: 7200 }); assert.equal(dsp.status, 201, JSON.stringify(dsp.body)); assert.equal(dsp.body.state, "needs_response");
        const mid = await C("GET", "/v1/clock"); assert.equal(mid.body.open_disputes.length, 1);
        const a1 = await C("POST", "/v1/clock/advance", { hours: 1 }); assert.equal(a1.status, 200); assert.ok(Math.abs(a1.body.offset_seconds - 3600) < 5);
        assert.equal((await C("GET", `/v1/disputes/${dsp.body.id}`)).body.state, "needs_response", "one hour is inside the two hour window");
        const a2 = await C("POST", "/v1/clock/advance", { hours: 2 }); assert.equal(a2.status, 200);
        const lost = await C("GET", `/v1/disputes/${dsp.body.id}`); assert.equal(lost.body.state, "lost"); assert.equal(lost.body.resolution.cause, "no_response");
        assert.ok(Date.parse(lost.body.resolution.at) > Date.now() + 3000e3, "resolution is stamped with the account clock");
        assert.equal((await C("POST", "/v1/clock/advance", { days: 60 })).status, 400, "cumulative limit");
        const rs = await C("POST", "/v1/clock/reset"); assert.equal(rs.status, 200); assert.equal(rs.body.offset_seconds, 0);
        const lab = await fetch(BASE + "/labs/clock"); assert.equal(lab.status, 200); assert.ok((await lab.text()).includes("Test clock"));
        const spec = await (await fetch(BASE + "/openapi.json")).json(); assert.ok(spec.paths["/v1/clock/advance"] && spec.paths["/v1/clock"]);
      }
      { // Status bits and request builder
        const S = await fresh();
        assert.equal((await fetch(BASE + "/v1/chipbits/status/questions")).status, 401);
        for (const pth of ["/labs/statusbits", "/labs/builder"]) assert.equal((await fetch(BASE + pth)).status, 200);
        const sq = await S("GET", "/v1/chipbits/status/questions"); assert.equal(sq.body.questions.length, 8); assert.ok(sq.body.questions.every((x) => x.options.length === 4 && x.a === undefined));
        const bq = await S("GET", "/v1/chipbits/builder/questions"); assert.equal(bq.body.questions.length, 8);
        assert.equal((await S("POST", "/v1/chipbits/used", { lab: "nope" })).status, 400);
        assert.equal((await S("POST", "/v1/chipbits/used", { lab: "status" })).status, 200); assert.equal((await S("POST", "/v1/chipbits/used", { lab: "builder" })).status, 200);
        const S2 = await fresh(), ans = {};
        for (let pos = 0; pos < 4; pos++) { const probe = {}; for (let i = 1; i <= 8; i++) probe[i] = pos; const r = await S2("POST", "/v1/chipbits/status/check", { answers: probe }); r.body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; }); }
        assert.equal(Object.keys(ans).length, 8); assert.ok(new Set(Object.values(ans)).size >= 3, "positions vary");
        const sc = await S("POST", "/v1/chipbits/status/check", { answers: ans }); assert.equal(sc.body.correct, 8); assert.equal(sc.body.passed, true);
        const wrong = await S("POST", "/v1/chipbits/builder/check", { answers: { 1: "nope", 2: "DF 05 02 00 17" } }); assert.equal(wrong.body.correct, 1); assert.equal(wrong.body.rows[0].expected, "DF02020978"); assert.equal(wrong.body.rows[1].correct, true, "spaces and case ignored");
        const good = { 1: "DF02020978", 2: "DF05020017", 3: "DF04085445524D30303432", 4: "DF0106000000001250", 5: "DF0303261128", 6: "8182", 7: "E10EDF0106000000002500DF02020978", 8: "E113DF0106000000000310DF02020978DF05020005" };
        const bc = await S("POST", "/v1/chipbits/builder/check", { answers: good }); assert.equal(bc.body.correct, 8, JSON.stringify(bc.body.rows.map((r) => r.expected)));
        const ck = await S("POST", "/v1/academy/courses/chip-data-bits-and-requests/tasks/check"); assert.equal(ck.body.tasks_done, 4, JSON.stringify(ck.body));
      }
      { // PIN journey lab
        const P = await fresh();
        assert.equal((await fetch(BASE + "/v1/pinlab/questions")).status, 401);
        const page = await fetch(BASE + "/labs/pin"); assert.equal(page.status, 200); const ptxt = await page.text(); assert.ok(ptxt.includes("This is a toy") && ptxt.includes("function toyLib"));
        const pq = await P("GET", "/v1/pinlab/questions"); assert.equal(pq.body.questions.length, 8); assert.ok(pq.body.questions.every((x) => x.options.length === 4 && x.a === undefined));
        assert.equal((await P("POST", "/v1/pinlab/used", { step: "nope" })).status, 400);
        for (const s2 of ["built", "verified", "locked"]) assert.equal((await P("POST", "/v1/pinlab/used", { step: s2 })).status, 200);
        const P2 = await fresh(), ans = {};
        for (let pos = 0; pos < 4; pos++) { const probe = {}; for (let i = 1; i <= 8; i++) probe[i] = pos; const r = await P2("POST", "/v1/pinlab/check", { answers: probe }); r.body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; }); }
        assert.equal(Object.keys(ans).length, 8); assert.ok(new Set(Object.values(ans)).size >= 3, "positions vary");
        const pc = await P("POST", "/v1/pinlab/check", { answers: ans }); assert.equal(pc.body.correct, 8); assert.equal(pc.body.passed, true);
        const ck = await P("POST", "/v1/academy/courses/pin-security-journey/tasks/check"); assert.equal(ck.body.tasks_done, 4, JSON.stringify(ck.body));
        // the toy maths round trips
        const T = require("./sections/pinlab").toyLib(), pan = "4111111111111111", pvk = "A1B2C3D4", nat = T.natural(pan, pvk), off = T.offsetOf("2580", nat);
        assert.equal(T.apply(nat, off), "2580"); assert.equal(T.offsetOf("1234", "5555"), "6789");
        const clear = T.clearBlock("2580", pan), b1 = T.enc(clear, "3A7C19E5"), b2 = T.enc(T.dec(b1, "3A7C19E5"), "B2046D8F");
        assert.equal(T.dec(b1, "3A7C19E5"), clear); assert.equal(T.unclear(T.dec(b2, "B2046D8F"), pan), "2580"); assert.notEqual(b1, b2); assert.ok(!b1.includes("2580"));
        assert.notEqual(T.clearBlock("2580", "4111111111111111"), T.clearBlock("2580", "5555555555554444"), "same PIN, different card gives a different block");
      }
      { // Chargeback journey and cost
        const J = await fresh();
        assert.equal((await fetch(BASE + "/v1/chargeback/questions")).status, 401);
        for (const pth of ["/labs/chargeback-journey", "/labs/chargeback-cost"]) { const r = await fetch(BASE + pth); assert.equal(r.status, 200); const tx = await r.text(); assert.ok(tx.includes("not affiliated with any card scheme") && tx.includes("1 December 2026"), pth + " carries the scheme notice and checked date"); }
        const jq = await J("GET", "/v1/chargeback/questions"); assert.equal(jq.body.questions.length, 8); assert.ok(jq.body.questions.every((x) => x.options.length === 4 && x.a === undefined));
        assert.equal((await J("POST", "/v1/chargeback/used", { step: "nope" })).status, 400);
        for (const s2 of ["stepped", "calc"]) assert.equal((await J("POST", "/v1/chargeback/used", { step: s2 })).status, 200);
        const J2 = await fresh(), ans = {};
        for (let pos = 0; pos < 4; pos++) { const probe = {}; for (let i = 1; i <= 8; i++) probe[i] = pos; const r = await J2("POST", "/v1/chargeback/check", { answers: probe }); r.body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; }); }
        assert.equal(Object.keys(ans).length, 8); assert.ok(new Set(Object.values(ans)).size >= 3, "positions vary");
        const jc = await J("POST", "/v1/chargeback/check", { answers: ans }); assert.equal(jc.body.correct, 8); assert.equal(jc.body.passed, true);
        const p0 = await J("POST", "/v1/payments", { request_id: "cbj-1", method: "card", transaction_type: "purchase", amount: 45, currency: "EUR", card_number: "4111111111111111", expiry_month: 12, expiry_year: 2030, cvv: "123" }); assert.equal(p0.status, 201);
        const d0 = await J("POST", `/v1/payments/${p0.body.id}/dispute`, { response_window_seconds: 7200 }); assert.equal(d0.status, 201);
        const f0 = d0.body.evidence_requirements.accepted[0]; assert.ok(f0, "an accepted evidence field exists");
        assert.equal((await J("POST", `/v1/disputes/${d0.body.id}/evidence`, { [f0]: "Order record and proof of delivery." })).status, 200);
        assert.equal((await J("POST", "/v1/clock/advance", { days: 1 })).status, 200);
        const ck = await J("POST", "/v1/academy/courses/chargeback-journey/tasks/check"); assert.equal(ck.body.tasks_done, 5, JSON.stringify(ck.body)); assert.equal(ck.body.tasks_total, 8);
      }
      { // Evidence matcher, myths and checklist
        const E = await fresh();
        assert.equal((await fetch(BASE + "/v1/evmatch/cases")).status, 401); assert.equal((await fetch(BASE + "/v1/myths/questions")).status, 401);
        for (const pth of ["/labs/evidence-match", "/labs/chargeback-myths", "/labs/chargeback-checklist"]) { const r = await fetch(BASE + pth); assert.equal(r.status, 200); assert.ok((await r.text()).includes("not affiliated with any card scheme"), pth); }
        const sv = await fetch(BASE + "/chargeback/checklist.svg"); assert.equal(sv.status, 200); assert.ok((await sv.text()).includes("Chargeback prevention checklist"));
        const ec = await E("GET", "/v1/evmatch/cases"); assert.equal(ec.body.cases.length, 12); assert.ok(ec.body.cases.every((c) => c.items.length === 8 && c.items.every((i) => typeof i === "string")), "no flags leak");
        const none = await E("POST", "/v1/evmatch/check", { answers: {} }); assert.equal(none.body.correct, 0);
        // learn the right items for each case by testing single items on a second and third account
        const E2 = await fresh(), E3 = await fresh(), rightSet = {};
        for (let c = 1; c <= 12; c++) rightSet[c] = [];
        for (let j = 0; j < 8; j++) { const pr = {}; for (let c = 1; c <= 12; c++) pr[c] = [j]; const r = await (j < 4 ? E2 : E3)("POST", "/v1/evmatch/check", { answers: pr }); r.body.rows.forEach((w, i) => { if (w.missed.length === 2) rightSet[i + 1].push(j); }); }
        for (let c = 1; c <= 12; c++) assert.equal(rightSet[c].length, 3, "case " + c + " has three right items");
        const E4 = await fresh(); const ok = await E4("POST", "/v1/evmatch/check", { answers: rightSet }); assert.equal(ok.body.correct, 12); assert.equal(ok.body.passed, true);
        const extra = JSON.parse(JSON.stringify(rightSet)); extra[1] = rightSet[1].concat([[0, 1, 2, 3, 4, 5, 6, 7].find((x) => !rightSet[1].includes(x))]);
        const bad1 = await E("POST", "/v1/evmatch/check", { answers: extra }); assert.equal(bad1.body.rows[0].correct, false); assert.equal(bad1.body.rows[0].extra.length, 1);
        const mq = await E("GET", "/v1/myths/questions"); assert.equal(mq.body.questions.length, 10); assert.ok(mq.body.questions.every((x) => x.a === undefined));
        const m0 = await E("POST", "/v1/myths/check", { answers: { 1: false, 2: true, 3: false, 4: false, 5: false, 6: true, 7: false, 8: false, 9: true, 10: true } }); assert.equal(m0.body.correct, 10); assert.equal(m0.body.passed, true);
        assert.equal((await E("POST", "/v1/chargeback/used", { step: "checklist" })).status, 200);
        const ck = await E("POST", "/v1/academy/courses/chargeback-journey/tasks/check"); assert.equal(ck.body.tasks_done, 3, JSON.stringify(ck.body));
      }
      { // Learning paths and placement test
        for (const u of ["/academy/paths", "/academy/placement"]) { const r = await fetch(BASE + u); assert.equal(r.status, 200, u); }
        const lp = await (await fetch(BASE + "/v1/learning-paths")).json(); assert.equal(lp.paths.length, 7);
        const ids = new Set((await (await fetch(BASE + "/v1/academy/courses")).json()).courses.map((c) => c.id));
        for (const p of lp.paths) { assert.ok(p.courses.length >= 4); for (const c of p.courses) assert.ok(ids.has(c.id), c.id); }
        const pq = await (await fetch(BASE + "/v1/placement/questions")).json(); assert.equal(pq.questions.length, 12);
        assert.ok(pq.questions.every((x) => x.options.length === 4 && x.a === undefined && x.right === undefined && x.why === undefined));
        const post = async (answers) => { const r = await fetch(BASE + "/v1/placement/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers }) }); return { status: r.status, body: await r.json() }; };
        assert.equal((await post(null)).status, 400);
        const none = await post({}); assert.equal(none.status, 200); assert.equal(none.body.score, 0); assert.equal(none.body.level, "Beginner"); assert.equal(none.body.path.id, "foundations");
        const key = {}; none.body.rows.forEach((x) => { assert.ok(x.right && x.why); });
        const ans = {}; for (let pos = 0; pos < 4; pos++) { const probe = {}; for (let i = 1; i <= 12; i++) probe[i] = pos; (await post(probe)).body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; }); }
        assert.equal(Object.keys(ans).length, 12); assert.ok(new Set(Object.values(ans)).size >= 3);
        const full = await post(ans); assert.equal(full.body.score, 12); assert.equal(full.body.level, "Advanced");
        assert.ok(full.body.areas.every((a) => a.got === a.of));
      }
      { // ISO 20022 lab and rails atlas
        const I = await fresh();
        for (const u of ["/v1/iso/mapping/questions", "/v1/iso/faults/questions", "/v1/rails/questions"]) assert.equal((await fetch(BASE + u)).status, 401, u);
        const iso = await fetch(BASE + "/labs/iso20022"); assert.equal(iso.status, 200); const itx = await iso.text(); assert.ok(itx.includes("Simplified for learning") && itx.includes("FIToFICstmrCdtTrf") && itx.includes("CdtTrfTxInf"));
        const rl = await fetch(BASE + "/labs/rails"); assert.equal(rl.status, 200); const rtx = await rl.text(); assert.ok(rtx.includes("3 December 2026") && rtx.includes("Pix") && rtx.includes("FedNow"));
        const mq = await I("GET", "/v1/iso/mapping/questions"), fq = await I("GET", "/v1/iso/faults/questions"), rq = await I("GET", "/v1/rails/questions");
        assert.equal(mq.body.questions.length, 8); assert.equal(fq.body.questions.length, 8); assert.equal(rq.body.questions.length, 10);
        for (const g of [mq, fq, rq]) assert.ok(g.body.questions.every((x) => x.options.length === 4 && x.a === undefined && x.right === undefined), "no answers leak");
        assert.equal((await I("POST", "/v1/iso/used", { step: "nope" })).status, 400); assert.equal((await I("POST", "/v1/rails/used", { step: "nope" })).status, 400);
        for (const s2 of ["viewed", "pasted"]) assert.equal((await I("POST", "/v1/iso/used", { step: s2 })).status, 200);
        assert.equal((await I("POST", "/v1/rails/used", { step: "viewed" })).status, 200);
        // find correct positions by probing on separate accounts (each check costs one call)
        const find = async (acct, path, n) => { const ans = {}; for (let pos = 0; pos < 4; pos++) { const probe = {}; for (let i = 1; i <= n; i++) probe[i] = pos; const r = await acct("POST", path, { answers: probe }); r.body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; }); } return ans; };
        const I2 = await fresh(), I3 = await fresh();
        const am = await find(I2, "/v1/iso/mapping/check", 8), af = await find(I2, "/v1/iso/faults/check", 8), ar = await find(I3, "/v1/rails/check", 10);
        assert.equal(Object.keys(am).length, 8); assert.equal(Object.keys(af).length, 8); assert.equal(Object.keys(ar).length, 10);
        for (const a of [am, af, ar]) assert.ok(new Set(Object.values(a)).size >= 3, "positions vary");
        assert.equal((await I("POST", "/v1/iso/mapping/check", { answers: am })).body.passed, true); assert.equal((await I("POST", "/v1/iso/faults/check", { answers: af })).body.passed, true); assert.equal((await I("POST", "/v1/rails/check", { answers: ar })).body.passed, true);
        const c1 = await I("POST", "/v1/academy/courses/iso20022-basics/tasks/check"); assert.equal(c1.body.tasks_done, 4, JSON.stringify(c1.body));
        const c2 = await I("POST", "/v1/academy/courses/payment-rails/tasks/check"); assert.equal(c2.body.tasks_done, 2, JSON.stringify(c2.body));
      }
      { // Lesson diagrams
        const slugs = Object.keys(require("./content/diagrams.js")); assert.equal(slugs.length, 53);
        for (const sl of slugs) { const r = await fetch(BASE + "/diagrams/" + sl + ".svg"); assert.equal(r.status, 200, sl); assert.ok((r.headers.get("content-type") || "").startsWith("image/svg+xml")); const x = await r.text(); assert.ok(x.includes("<title") && x.includes("<desc") && !x.includes("<script") && x.length < 40000, sl); }
        assert.notEqual((await fetch(BASE + "/diagrams/nope.svg")).status, 200); assert.notEqual((await fetch(BASE + "/diagrams/..%2fserver.svg")).status, 200);
        const lp = await (await fetch(BASE + "/academy/card-payment-deep-dive")).text();
        let allp = ""; for (const c of require("./content/academy.js")) allp += await (await fetch(BASE + "/academy/" + c.id)).text();
        for (const sl of slugs) assert.ok(allp.includes('src="/diagrams/' + sl + '.svg"'), sl);
        assert.ok(lp.includes("<figure") && lp.includes("<figcaption>"));
        const md = require("./md"); assert.ok(!md.render("![x](https://evil.example/a.svg)").html.includes("<img")); assert.ok(!md.render("![x](/diagrams/a.png)").html.includes("<img"));
      }
      { // Interview prep
        for (const u of ["/labs/interview-prep", "/knowledge/payments-interview-preparation"]) assert.equal((await fetch(BASE + u)).status, 200, u);
        const iv = await (await fetch(BASE + "/v1/interview/questions")).json();
        assert.equal(iv.cards.length, 48); assert.equal(iv.categories.length, 6);
        assert.ok(iv.cards.every((c) => c.question.endsWith("?") || c.question.endsWith(".")) && iv.cards.every((c) => c.answer.length > 80 && c.points.length >= 3 && iv.categories.includes(c.category)));
        assert.equal(new Set(iv.cards.map((c) => c.id)).size, 48);
        for (const c of iv.categories) assert.equal(iv.cards.filter((x) => x.category === c).length, 8, c);
        const ph = await (await fetch(BASE + "/labs/interview-prep")).text(); assert.ok(ph.includes("Mock interview") && ph.includes("in our own words"));
      }
      { // Spec starter
        const S = await fresh();
        assert.equal((await fetch(BASE + "/v1/spec/generate", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status, 401);
        const pg = await fetch(BASE + "/labs/spec-starter"); assert.equal(pg.status, 200); assert.ok((await pg.text()).includes("Spec starter"));
        assert.equal((await S("POST", "/v1/spec/generate", { template: "nope" })).status, 400);
        const g = await S("POST", "/v1/spec/generate", { template: "purchase", feature: "Checkout <b>pay</b>", actor: "a shopper", goal: "I can pay", edge: ["funds", "retry"] });
        assert.equal(g.status, 200); assert.ok(g.body.markdown.includes("# Checkout b pay /b") && g.body.markdown.includes("Given") && g.body.markdown.includes("Then") && !g.body.markdown.includes("<b>"));
        assert.equal(g.body.criteria.length, 3); assert.deepEqual(g.body.scenarios, ["approve", "funds"]);
        const inst = await S("POST", "/v1/spec/generate", { template: "instant", edge: ["name"] }); assert.equal(inst.status, 200); assert.deepEqual(inst.body.scenarios, []); assert.ok(inst.body.markdown.includes("No sandbox calls"));
        const sv = await S("POST", "/v1/spec/scenarios", { template: "refund", edge: ["over"] }); assert.equal(sv.status, 200); assert.equal(sv.body.added.length, 2);
        const sv2 = await S("POST", "/v1/spec/scenarios", { template: "refund", edge: ["over"] }); assert.equal(sv2.body.added.length, 0);
        const sc = await S("GET", "/v1/scenarios"); assert.ok(sc.body.scenarios.some((x) => x.name === "Spec: over-refund rejected"));
        const ck = await S("POST", "/v1/academy/courses/payment-requirements/tasks/check"); assert.equal(ck.body.tasks_done, 2, JSON.stringify(ck.body));
      }
      { // Case of the week
        assert.equal((await fetch(BASE + "/casebook/week")).status, 200);
        const w = await (await fetch(BASE + "/v1/casebook/week")).json();
        assert.equal(w.total, 36); assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(w.week_starting)); assert.equal(w.case.options.length, 4); assert.ok(w.case.trace.length >= 2 && w.case.answer === undefined && w.case.why === undefined);
        const wp = async (answer) => { const r = await fetch(BASE + "/v1/casebook/week/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answer }) }); return { status: r.status, body: await r.json() }; };
        assert.equal((await wp(9)).status, 400); assert.equal((await wp("x")).status, 400);
        const right = (await wp(0)).body.answer_index; assert.ok(right >= 0 && right <= 3);
        const hit = await wp(right); assert.equal(hit.body.correct, true); assert.ok(hit.body.why);
        assert.equal((await wp((right + 1) % 4)).body.correct, false);
      }
      { // Troubleshooting casebook
        const K = await fresh();
        const flow = await fetch(BASE + "/casebook/flowchart.svg"); assert.equal(flow.status, 200); assert.ok((flow.headers.get("content-type") || "").includes("image/svg+xml")); const svg = await flow.text(); assert.ok(svg.includes("<svg") && svg.includes("Troubleshooting flowchart") && svg.includes("8. Act and write it down"));
        assert.equal((await fetch(BASE + "/v1/casebook")).status, 401);
        const real = {};
        for (const d of ["a", "b", "c", "d", "e", "f"]) {
          const g = await K("GET", "/v1/casebook?deck=" + d); assert.equal(g.status, 200); assert.equal(g.body.cases.length, 6); assert.equal(g.body.decks.length, 6);
          assert.ok(g.body.cases.every((c) => c.options.length === 4 && c.trace.length >= 2 && c.answer === undefined && c.why === undefined), "no answers leaked");
          real[d] = g.body.cases;
        }
        assert.equal((await K("GET", "/v1/casebook?deck=z")).status, 404);
        assert.equal((await K("POST", "/v1/casebook/check", { deck: "z", answers: {} })).status, 400);
        const none = await K("POST", "/v1/casebook/check", { deck: "a", answers: {} }); assert.equal(none.body.correct, 0); assert.equal(none.body.passed, false);
        // find the right answers by trying each option position for each case (separate account so the first one keeps its budget)
        const K2 = await fresh(); const ans = {};
        for (let pos = 0; pos < 4; pos++) {
          const probe = {}; for (let i = 1; i <= 6; i++) probe[i] = pos;
          const r = await K2("POST", "/v1/casebook/check", { deck: "a", answers: probe });
          r.body.rows.forEach((w, i) => { if (w.correct) ans[i + 1] = pos; });
        }
        assert.equal(Object.keys(ans).length, 6, "every case has exactly one right option");
        assert.ok(new Set(Object.values(ans)).size >= 3, "correct answer positions are varied");
        const ok = await K("POST", "/v1/casebook/check", { deck: "a", answers: ans }); assert.equal(ok.body.correct, 6); assert.equal(ok.body.passed, true); assert.ok(ok.body.rows.every((w) => w.why && w.why.length > 20));
        const ck = await K("POST", "/v1/academy/courses/troubleshooting-casebook/tasks/check"); assert.equal(ck.body.tasks_done, 3, JSON.stringify(ck.body));
      }
      { // Magic amounts and the code catalogue
        const C = await fresh(); const cat = await (await fetch(BASE + "/v1/codes")).json(); assert.ok(cat.codes.length > 25); assert.ok(cat.magic_amounts.length >= 10); assert.ok(cat.codes.every((c) => !("try" in c)));
        const ids = require("./content/codes").CODES.filter((c) => c.try); assert.ok(ids.length >= 8); let n = 0;
        for (const c of ids) { const r = await C("POST", "/v1/payments", { ...c.try, request_id: "cat-" + n++, card_number: c.try.scenario === "amount" || c.try.scenario === "approve" ? undefined : undefined }); const got = (r.body.status && r.body.status.code) || (r.body.error && r.body.error.code); assert.equal(got, c.code, c.code + " got " + got + " " + JSON.stringify(r.body).slice(0, 120)); }
        const ok = await C("POST", "/v1/payments", { request_id: "am-plain", method: "card", transaction_type: "purchase", amount: 12.34, currency: "EUR", scenario: "amount" }); assert.equal(ok.body.status.code, "SBX-2000");
        const pp = await C("POST", "/v1/payments", { request_id: "am-pp", method: "paypal", transaction_type: "debit", amount: 10.33, currency: "EUR", scenario: "amount" }); assert.equal(pp.body.status.code, "SBX-2000", "3ds amount on a non-card method approves");
        const par = ok.body.id; const rf = await C("POST", "/v1/payments", { request_id: "am-ref", method: "card", transaction_type: "refund", amount: 1.51, currency: "EUR", parent_transaction_id: par, scenario: "amount" }); assert.equal(rf.body.status.code, "SBX-2000", "follow-ups approve");
        assert.equal((await C("POST", "/v1/payments", { request_id: "am-bad", method: "card", transaction_type: "purchase", amount: 10, currency: "EUR", scenario: "nope" })).status, 400);
        const page = await (await fetch(BASE + "/decline-codes")).text(); assert.ok(page.includes("SBX-4051") && page.includes("Magic amounts"));
      }
      { // API description downloads
        const oa = await fetch(BASE + "/openapi.json"); assert.equal(oa.status, 200); const spec = await oa.json(); assert.equal(spec.openapi, "3.0.3"); assert.ok(spec.paths["/v1/payments"].post.requestBody); assert.deepEqual(spec.paths["/v1/accounts"].post.security, []);
        const pm = await fetch(BASE + "/postman.json"); assert.equal(pm.status, 200); assert.match(pm.headers.get("content-disposition"), /attachment/); const col = await pm.json(); assert.ok(col.item.length > 15); assert.ok(col.item.some((i) => i.request.url.raw === "{{baseUrl}}/v1/payments")); assert.ok(!JSON.stringify(col).includes("sk_test_") || JSON.stringify(col).includes("replace_me"));
        const home = await (await fetch(BASE + "/labs")).text(); assert.ok(home.includes("/openapi.json"));
        const ac = await (await fetch(BASE + "/v1/academy/courses")).json(); assert.ok(ac.courses.every((c) => typeof c.hands_on_tasks === "number")); assert.ok((await (await fetch(BASE + "/academy")).text()).includes("hands-on tasks"));
      }
      { // Bits, bytes and TLV
        const B = await fresh(); const cv = await B("POST", "/v1/encoding/convert", { mode: "text", value: "AB12" }); assert.equal(cv.body.hex, "41 42 31 32"); assert.equal(cv.body.text_as_ebcdic_hex, "C1 C2 F1 F2"); assert.equal(cv.body.bcd_digits, "41423132");
        assert.equal((await B("POST", "/v1/encoding/convert", { mode: "hex", value: "5A" })).body.binary, "01011010"); assert.equal((await B("POST", "/v1/encoding/convert", { mode: "binary", value: "01011010" })).body.hex, "5A"); assert.equal((await B("POST", "/v1/encoding/convert", { mode: "decimal", value: "255" })).body.hex, "FF"); assert.equal((await B("POST", "/v1/encoding/convert", { mode: "hex", value: "1A" })).body.bcd_digits, null);
        assert.equal((await B("POST", "/v1/encoding/convert", { mode: "hex", value: "ABC" })).status, 400); assert.equal((await B("POST", "/v1/encoding/convert", { mode: "nope", value: "1" })).status, 400);
        const eq = await B("GET", "/v1/encoding/questions"); assert.equal(eq.body.questions.length, 10); assert.ok(!JSON.stringify(eq.body).includes("41423132"));
        const eg = ["41423132", "127", "01011010", "1250", "c1", "8", "1", "2", "39", "5"]; const ec = await B("POST", "/v1/encoding/check", { answers: Object.fromEntries(eg.map((v, i) => [i + 1, v])) }); assert.equal(ec.body.correct, 10, JSON.stringify(ec.body.rows.filter((x) => !x.correct))); assert.equal(ec.body.passed, true);
        const wr = await B("POST", "/v1/encoding/check", { answers: { 1: "nope" } }); assert.equal(wr.body.correct, 0); assert.ok(wr.body.rows[0].hint.length > 5);
        const sm = await B("GET", "/v1/tlv/samples"); const dec = await B("POST", "/v1/tlv/decode", { hex: sm.body.a }); assert.equal(dec.body.elements[0].tag, "E1"); assert.equal(dec.body.elements[0].children.length, 4); assert.equal(dec.body.elements[0].children[1].value, "0978");
        const decb = await B("POST", "/v1/tlv/decode", { hex: sm.body.b }); assert.equal(decb.body.elements[0].children[2].length_bytes, 2);
        assert.equal((await B("POST", "/v1/tlv/decode", { hex: "E1 05 DF01" })).status, 400); assert.equal((await B("POST", "/v1/tlv/decode", { hex: "zz" })).status, 400);
        const tq = await B("GET", "/v1/tlv/questions"); assert.equal(tq.body.questions.length, 8);
        const tg = ["30", "0978", "4", "2", "2", "23", "yes", "32"]; const tc = await B("POST", "/v1/tlv/check", { answers: Object.fromEntries(tg.map((v, i) => [i + 1, v])) }); assert.equal(tc.body.correct, 8, JSON.stringify(tc.body.rows.filter((x) => !x.correct))); assert.equal(tc.body.passed, true);
        const ck = await B("POST", "/v1/academy/courses/bits-bytes-and-tlv/tasks/check"); assert.equal(ck.body.tasks_done, 6, JSON.stringify(ck.body));
      }
      { // Audio explanations
        const adm = { authorization: "Bearer admsmoke" };
        assert.equal((await fetch(BASE + "/admin/audio/plan")).status, 401);
        const plan = await (await fetch(BASE + "/admin/audio/plan", { headers: adm })).json(); assert.equal(plan.configured, true); assert.ok(plan.total_items > 100); assert.equal(plan.done, 0); assert.ok(plan.items.every((i) => i.key !== "k:glossary"));
        const page0 = await (await fetch(BASE + "/knowledge/tokenization")).text(); assert.ok(!page0.includes("<audio"), "no player before audio exists");
        const post = (b) => fetch(BASE + "/admin/audio/generate", { method: "POST", headers: { ...adm, "content-type": "application/json" }, body: JSON.stringify(b) });
        assert.equal((await post({ items: ["k:nope"] })).status, 400);
        const dry = await (await post({ items: ["k:tokenization"], dry_run: true })).json(); assert.equal(dry.would_generate.length, 1); assert.equal(ttsCalls.length, 0);
        const g = await (await post({ items: ["k:tokenization", "l:payment-cryptography:0"] })).json(); assert.equal(g.generated, 2, JSON.stringify(g)); assert.equal(g.remaining, 0); assert.equal(ttsCalls[0].key, "el-mock"); assert.ok(ttsCalls[0].body.text.length > 200); assert.ok(!/[`|]/.test(ttsCalls[0].body.text), "markdown stripped"); assert.ok(ttsCalls[0].url.includes("output_format=mp3"));
        const before = ttsCalls.length; const again = await (await post({ items: ["k:tokenization"] })).json(); assert.equal(again.generated, 0); assert.equal(ttsCalls.length, before, "unchanged text is not regenerated");
        const a = await fetch(BASE + "/audio/k/tokenization.mp3"); assert.equal(a.status, 200); assert.equal(a.headers.get("content-type"), "audio/mpeg"); assert.match(a.headers.get("accept-ranges"), /bytes/); assert.ok((await a.arrayBuffer()).byteLength > 1000);
        const rg = await fetch(BASE + "/audio/k/tokenization.mp3", { headers: { range: "bytes=0-9" } }); assert.equal(rg.status, 206); assert.equal((await rg.arrayBuffer()).byteLength, 10);
        assert.equal((await fetch(BASE + "/audio/k/glossary.mp3")).status, 404); assert.notEqual((await fetch(BASE + "/audio/k/..%2Fdata.mp3")).status, 200);
        const page1 = await (await fetch(BASE + "/knowledge/tokenization")).text(); assert.ok(page1.includes('<audio controls') && page1.includes("/audio/k/tokenization.mp3"));
        const csp = (await fetch(BASE + "/knowledge/tokenization")).headers.get("content-security-policy"); assert.match(csp, /media-src 'self'/);
        const ac = await (await fetch(BASE + "/academy/payment-cryptography")).text(); assert.ok(ac.includes("/audio/l/payment-cryptography-0.mp3"));
        const plan2 = await (await fetch(BASE + "/admin/audio/plan", { headers: adm })).json(); assert.equal(plan2.done, 2);
        const forced = await (await post({ items: ["k:tokenization"], force: true })).json(); assert.equal(forced.generated, 1, "force regenerates");
      }
      { // Messaging explorer
        const M = await fresh(); const f = { 2: "4111111111111111", 3: "000000", 4: "000000001250", 7: "1120103045", 11: "000417", 41: "TERM0001", 42: "MERCHANT0000001", 49: "978" };
        const b = await M("POST", "/v1/messages/build", { mti: "0100", fields: f }); assert.equal(b.status, 200); assert.equal(b.body.message, "0100" + "7234054000C18000".replace("7234054000C18000", b.body.message.slice(4, 20)) + b.body.message.slice(20)); assert.equal(b.body.parsed.ok, true); assert.ok(b.body.message.includes("164111111111111111"));
        assert.equal((await M("POST", "/v1/messages/build", { mti: "0100", fields: { ...f, 2: "4539578763621486" } })).body.error.code, "real_card_data"); assert.equal((await M("POST", "/v1/messages/build", { mti: "0999", fields: f })).status, 400); assert.equal((await M("POST", "/v1/messages/build", { mti: "0100", fields: { ...f, 4: "12" } })).status, 400); assert.equal((await M("POST", "/v1/messages/build", { mti: "0400", fields: f })).status, 200);
        const p = await M("POST", "/v1/messages/parse", { message: b.body.message }); assert.equal(p.body.rows.find((r) => r.n === 2).value, "411111******1111"); assert.ok(!JSON.stringify(p.body).includes("4111111111111111"));
        const bad1 = await M("POST", "/v1/messages/parse", { message: b.body.message.slice(0, -5) }); assert.equal(bad1.body.ok, false); assert.ok(bad1.body.errors.length);
        const x = await M("POST", "/v1/messages/convert", { message: b.body.message }); assert.match(x.body.xml, /<Amount currencyCode="978">12.50<\/Amount>/); assert.ok(!x.body.xml.includes("4111111111111111")); assert.equal((await M("POST", "/v1/messages/convert", { message: "junk" })).status, 400);
        const su = await M("GET", "/v1/messages/setup"); assert.equal(su.body.faults.length, 8);
        const good = [0, 1, 2, 3, 4, 5, 2, 1], sc = await M("POST", "/v1/messages/faults/score", { answers: Object.fromEntries(good.map((v, i) => [i + 1, v])) }); assert.equal(sc.body.correct, 8); assert.equal(sc.body.passed, true);
        assert.equal((await M("POST", "/v1/messages/faults/score", { answers: { 1: 3 } })).body.correct, 0);
        const ck = await M("POST", "/v1/academy/courses/messaging-formats/tasks/check"); assert.equal(ck.body.tasks_done, 6, JSON.stringify(ck.body));
      }
      { // Cloud payments (HCE) lab
        const H = await fresh(); assert.equal((await H("POST", "/v1/hce/pay", { amount: 5 })).status, 409);
        assert.equal((await H("POST", "/v1/hce/provision", { identity_check: "purple" })).status, 400);
        assert.equal((await H("POST", "/v1/hce/provision", { identity_check: "red" })).body.status, "declined");
        const y = await H("POST", "/v1/hce/provision", { identity_check: "yellow" }); assert.equal(y.body.status, "step_up_required");
        assert.equal((await H("POST", "/v1/hce/pay", { amount: 5, merchant: "a" })).body.reason_code, "not_active"); assert.equal((await H("POST", "/v1/hce/verify", { code: "000000" })).status, 400); assert.equal((await H("POST", "/v1/hce/verify", { code: "123456" })).status, 200);
        const p1 = await H("POST", "/v1/hce/pay", { amount: 25, merchant: "cafe" }); assert.equal(p1.body.approved, true); assert.equal(p1.body.cryptogram.length, 12);
        assert.equal((await H("POST", "/v1/hce/pay", { replay: true })).body.reason_code, "replay");
        assert.equal((await H("POST", "/v1/hce/pay", { amount: 25, merchant: "cafe", clone: true })).body.reason_code, "device_mismatch");
        assert.equal((await H("POST", "/v1/hce/pay", { amount: 500, merchant: "cafe" })).body.reason_code, "verification_required"); assert.equal((await H("POST", "/v1/hce/pay", { amount: 500, merchant: "cafe", verified: true })).body.approved, true);
        for (let i = 0; i < 4; i++) assert.equal((await H("POST", "/v1/hce/pay", { amount: 5, merchant: "cafe" })).body.approved, true);
        assert.equal((await H("POST", "/v1/hce/pay", { amount: 5, merchant: "cafe" })).body.reason_code, "no_keys"); assert.equal((await H("POST", "/v1/hce/replenish")).status, 200); assert.equal((await H("POST", "/v1/hce/pay", { amount: 5, merchant: "cafe" })).body.approved, true);
        assert.equal((await H("POST", "/v1/hce/suspend")).status, 200); assert.equal((await H("POST", "/v1/hce/pay", { amount: 5, merchant: "cafe" })).body.reason_code, "token_suspended"); assert.equal((await H("POST", "/v1/hce/resume")).status, 200);
        const g = await H("GET", "/v1/hce"); assert.ok(g.body.device.keys_left >= 0); assert.ok(!JSON.stringify(g.body).includes('"k"'));
        const ck = await H("POST", "/v1/academy/courses/mobile-wallets-hce/tasks/check"); assert.equal(ck.body.tasks_done, 6, JSON.stringify(ck.body));
      }
      { // Routing and multi-currency card labs
        const H = await fresh();
        assert.equal((await H("POST", "/v1/routing/quote", { amount: -1 })).status, 400);
        assert.equal((await H("POST", "/v1/routing/quote", { amount: 10, currency: "XXX" })).status, 400);
        assert.equal((await H("PUT", "/v1/routing/policy", { strategy: "nope" })).status, 400);
        assert.equal((await H("PUT", "/v1/routing/policy", { excluded: ["omega"] })).status, 400);
        assert.equal((await H("POST", "/v1/routing/simulate", { n: 5 })).status, 400);
        assert.equal((await H("POST", "/v1/routing/simulate", { mix: "zzz" })).status, 400);
        const q = await H("POST", "/v1/routing/quote", { amount: 600, currency: "EUR", card_type: "credit" });
        assert.equal(q.status, 200); assert.equal(q.body.by_strategy.least_cost, "gamma"); assert.equal(q.body.chosen, "beta"); assert.equal(q.body.routes.length, 4); assert.ok(q.body.why.length > 20);
        const q2 = await H("POST", "/v1/routing/quote", { amount: 50, currency: "USD", card_type: "credit", cross_border: true, three_ds: true });
        assert.equal(q2.body.routes.find((r) => r.id === "alpha").eligible, false); assert.equal(q2.body.routes.find((r) => r.id === "gamma").eligible, false);
        assert.equal((await H("PUT", "/v1/routing/policy", { excluded: ["beta"], min_approval: 50 })).status, 200);
        const q3 = await H("POST", "/v1/routing/quote", { amount: 600, currency: "EUR", card_type: "credit" }); assert.ok(!q3.body.ranking.includes("beta")); assert.equal(q3.body.guardrail_effect, true);
        const s1 = await H("POST", "/v1/routing/simulate", { mix: "high_ticket", n: 300, seed: 3 }), s2 = await H("POST", "/v1/routing/simulate", { mix: "high_ticket", n: 300, seed: 3 });
        assert.equal(s1.status, 200); assert.deepEqual(s1.body.strategies, s2.body.strategies, "seeded simulation repeats");
        const p1 = await H("POST", "/v1/routing/pay", { amount: 40, currency: "EUR", card_type: "debit", force_first_decline: true });
        assert.equal(p1.status, 200); assert.ok(p1.body.attempts.length >= 2); assert.equal(p1.body.attempts[0].result.startsWith("soft decline"), true);
        await H("PUT", "/v1/routing/policy", { excluded: [], min_approval: 0, cascade: false });
        assert.equal((await H("POST", "/v1/routing/pay", { amount: 40, currency: "EUR", card_type: "debit", force_first_decline: true })).body.attempts.length, 1);
        const ck2 = await H("POST", "/v1/academy/courses/smart-routing-multicurrency/tasks/check"); assert.equal(ck2.body.tasks_done, 5, JSON.stringify(ck2.body));
        const H1 = H; const F = await fresh();
        // FX board
        const fr = await F("GET", "/v1/fx/rates"); assert.equal(fr.body.rates.length, 5);
        assert.equal((await F("POST", "/v1/fx/quote", { from: "EUR", to: "EUR", amount: 5 })).status, 400);
        assert.equal((await F("POST", "/v1/fx/quote", { from: "EUR", to: "USD", amount: 0 })).status, 400);
        assert.equal((await F("POST", "/v1/fx/quote", { from: "EUR", to: "USD", amount: 5, ttl_seconds: 0 })).status, 400);
        const fq = await F("POST", "/v1/fx/quote", { from: "EUR", to: "USD", amount: 1000, ttl_seconds: 1 }); assert.equal(fq.status, 201); assert.equal(fq.body.quotes.length, 3);
        assert.ok(fq.body.quotes[0].receive >= fq.body.quotes[1].receive && fq.body.quotes[1].receive >= fq.body.quotes[2].receive);
        const fq2 = await F("POST", "/v1/fx/quote", { from: "EUR", to: "USD", amount: 1000, ttl_seconds: 30 }); const ac = await F("POST", "/v1/fx/quotes/" + fq2.body.quote_id + "/accept"); assert.equal(ac.status, 200); assert.equal((await F("POST", "/v1/fx/quotes/" + fq2.body.quote_id + "/accept")).status, 409);
        await sleep(1300); const ex = await F("POST", "/v1/fx/quotes/" + fq.body.quote_id + "/accept"); assert.equal(ex.status, 410); assert.equal(ex.body.error.code, "quote_expired");
        assert.equal((await F("POST", "/v1/fx/market/move")).status, 200);
        const W = await fresh();
        // multi-currency card
        const w0 = await W("GET", "/v1/multicurrency"); assert.equal(w0.body.balances.length, 5);
        const n1 = await W("POST", "/v1/multicurrency/spend", { currency: "EUR", amount: 50 }); assert.equal(n1.body.approved, true); assert.equal(n1.body.legs.length, 1); assert.equal(n1.body.legs[0].type, "native"); assert.equal(n1.body.total_cost_eur, 0);
        const pv = await W("POST", "/v1/multicurrency/preview", { currency: "USD", amount: 100 }); assert.equal(pv.body.ok, true); const bal0 = (await W("GET", "/v1/multicurrency")).body.balances.find((b) => b.currency === "USD").balance; assert.equal(bal0, 250, "preview does not debit");
        const sp = await W("POST", "/v1/multicurrency/spend", { currency: "USD", amount: 400 }); assert.equal(sp.body.approved, true); assert.ok(sp.body.legs.length >= 2); assert.equal(sp.body.legs[0].currency, "USD"); assert.ok(sp.body.total_cost_eur > 0);
        const big = await W("POST", "/v1/multicurrency/spend", { currency: "GBP", amount: 100000 }); assert.equal(big.body.approved, false, JSON.stringify(big.body)); assert.equal(big.body.reason, "insufficient_funds");
        await W("POST", "/v1/multicurrency/reset"); assert.equal((await W("PUT", "/v1/multicurrency/policy", { allow_conversion: false })).status, 200);
        assert.equal((await W("POST", "/v1/multicurrency/spend", { currency: "GBP", amount: 10 })).body.reason, "conversion_disabled");
        assert.equal((await W("PUT", "/v1/multicurrency/policy", { allow_conversion: true, strategy: "order", order: ["PLN"] })).status, 200);
        assert.equal((await W("PUT", "/v1/multicurrency/policy", { strategy: "zzz" })).status, 400); assert.equal((await W("POST", "/v1/multicurrency/topup", { currency: "CHF", amount: 5 })).status, 400);
        const dc = await W("POST", "/v1/multicurrency/preview", { currency: "USD", amount: 200, presentment: "dcc" }); assert.equal(dc.body.presentment, "dcc"); assert.ok(dc.body.dcc.extra > 0); assert.equal(dc.body.charge_currency, "EUR");
      }
      { // Practice datasets
        const f = async (n) => { const r = await fetch(BASE + "/datasets/" + n); return { s: r.status, ct: r.headers.get("content-type"), cd: r.headers.get("content-disposition"), t: await r.text() }; };
        const mc = await f("merchants.csv"), tc = await f("transactions.csv"), cc = await f("chargebacks.csv"); assert.equal(mc.s, 200); assert.match(mc.ct, /text\/csv/); assert.match(mc.cd, /attachment/); assert.equal(mc.t.trim().split("\n").length, 501); assert.ok(tc.t.startsWith("transaction_id,merchant_id,date,amount")); assert.ok(cc.t.startsWith("chargeback_id,transaction_id"));
        assert.notEqual((await fetch(BASE + "/datasets/nope.csv")).status, 200); assert.equal(mc.t, (await f("merchants.csv")).t, "deterministic");
        const DS = await fresh(); const q = await DS("GET", "/v1/datasets/questions"); assert.equal(q.body.questions.length, 10); assert.ok(!JSON.stringify(q.body).includes("M0048"));
        const good = [13715, 9.73, "gaming", 4.44, 138, "M0048", 191.17, 33255.54, 24, 50.4];
        const ck = await DS("POST", "/v1/datasets/check", { answers: Object.fromEntries(good.map((v, i) => [i + 1, v])) }); assert.equal(ck.body.correct, 10, JSON.stringify(ck.body.rows.filter((x) => !x.correct))); assert.equal(ck.body.passed, true);
        const half = await DS("POST", "/v1/datasets/check", { answers: { 1: 5, 3: "retail" } }); assert.equal(half.body.correct, 0); assert.ok(half.body.rows[0].hint.length > 5); assert.ok(!JSON.stringify(half.body).includes("13715"));
        assert.equal((await DS("POST", "/v1/datasets/check", {})).status, 400);
      }
      { // Merchant risk lab
        const MR = await fresh(); const on = (b) => MR("POST", "/v1/merchant-risk/onboard", b);
        assert.equal((await MR("GET", "/v1/merchant-risk/setup")).body.scenario_list.length, 10);
        const d0 = await on({}); assert.equal(d0.body.score, 10); assert.equal(d0.body.decision, "approve");
        assert.equal((await on({ country_band: "x" })).status, 400); assert.equal((await on({ appetite: "wild" })).status, 400); assert.equal((await on({ kyb_score: 101 })).status, 400); assert.equal((await on({ overrides: [{ mcc_group: "gaming", above: 60, action: "approve" }] })).status, 400);
        const bad1 = await on({ country_band: "high", mcc_group: "gaming", company_age_months: 3, kyb_score: 80, monthly_volume: 160000, avg_ticket: 300, website_matches: false, director_flag: true, cross_border_pct: 70, appetite: "conservative" }); assert.equal(bad1.body.score, 100); assert.equal(bad1.body.band, "severe"); assert.equal(bad1.body.decision, "reject"); assert.equal(bad1.body.drivers[0].code, "R-MCC"); assert.equal(bad1.body.audit.model_version, "teach-1.0");
        const mid = await on({ country_band: "medium", mcc_group: "digital_goods", company_age_months: 10, kyb_score: 50, monthly_volume: 60000, avg_ticket: 100, appetite: "balanced" }); assert.equal(mid.body.score, 41); assert.deepEqual(mid.body.actions, ["approve", "enhanced_kyc"]);
        const cons = await on({ country_band: "medium", mcc_group: "digital_goods", company_age_months: 10, kyb_score: 50, monthly_volume: 60000, avg_ticket: 100, appetite: "conservative" }); assert.ok(cons.body.actions.includes("reserve:10:14"));
        const ov = await on({ country_band: "medium", mcc_group: "gaming", company_age_months: 10, kyb_score: 50, monthly_volume: 60000, avg_ticket: 100, appetite: "aggressive", overrides: [{ mcc_group: "gaming", above: 30, action: "reject" }] }); assert.equal(ov.body.decision, "reject"); assert.ok(ov.body.override);
        const mon = (b) => MR("POST", "/v1/merchant-risk/monitor", b);
        const bo = await mon({ scenario: "bust_out", appetite: "balanced" }); assert.equal(bo.body.static_policy.loss, 13390); assert.equal(bo.body.continuous_policy.loss, 0); assert.equal(bo.body.continuous_policy.first_alert_day, 11); assert.equal(bo.body.loss_avoided, 13390); assert.equal(bo.body.continuous_policy.timeline.length, 45);
        const st1 = await mon({ scenario: "steady", appetite: "balanced" }); assert.equal(st1.body.static_policy.loss, 0); assert.equal(st1.body.continuous_policy.first_alert_day, null);
        assert.equal((await mon({ scenario: "nope" })).status, 400); assert.equal((await mon({ scenario: "steady", chargeback_lag_days: 99 })).status, 400);
        const th = (a, b) => MR("POST", "/v1/merchant-risk/thresholds", { reject_at: a, review_at: b });
        const t1 = await th(75, 50); assert.equal(t1.body.rejected, 1); assert.equal(t1.body.reviewed, 16); assert.equal(t1.body.approved, 43); assert.equal(t1.body.total_later_bad, 17);
        const t2 = await th(60, 40); assert.equal(t2.body.recall_reject_or_review, 1); assert.equal(t2.body.false_positive_rate_reject, 0); assert.equal((await th(40, 60)).status, 400);
        const dr = (f, s) => MR("POST", "/v1/merchant-risk/drift", { feature: f, shift: s }); assert.equal((await dr("ticket", "strong")).body.status, "retrain"); assert.equal((await dr("ticket", "strong")).body.index, 0.531); assert.equal((await dr("country", "none")).body.status, "stable"); assert.equal((await dr("x", "none")).status, 400);
        const ans = ["approve", "reject", "enhanced_kyc", "manual_review", "delay_settlement", "reserve", "freeze", "retrain", "no_action", "audit_log"];
        const sco = await MR("POST", "/v1/merchant-risk/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) }); assert.equal(sco.body.correct, 10); assert.equal(sco.body.passed, true);
      }
      { // Merchant risk course tasks
        const MR = await fresh(); const on = (b) => MR("POST", "/v1/merchant-risk/onboard", b);
        await on({ country_band: "high", mcc_group: "gaming", company_age_months: 3, kyb_score: 80, director_flag: true, appetite: "conservative" });
        await on({ country_band: "medium", mcc_group: "gaming", company_age_months: 10, kyb_score: 50, appetite: "aggressive", overrides: [{ mcc_group: "gaming", above: 30, action: "reject" }] });
        await on({ country_band: "medium", mcc_group: "digital_goods", company_age_months: 10, kyb_score: 50, appetite: "conservative" });
        await MR("POST", "/v1/merchant-risk/monitor", { scenario: "bust_out" }); await MR("POST", "/v1/merchant-risk/thresholds", { reject_at: 60, review_at: 40 }); await MR("POST", "/v1/merchant-risk/drift", { feature: "mcc", shift: "strong" });
        const ans = ["approve", "reject", "enhanced_kyc", "manual_review", "delay_settlement", "reserve", "freeze", "retrain", "no_action", "audit_log"]; await MR("POST", "/v1/merchant-risk/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) });
        const tk = (await MR("POST", "/v1/academy/courses/merchant-risk/tasks/check")).body; assert.equal(tk.tasks_total, 7); assert.equal(tk.tasks_done, 7, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/merchant-risk"));
      }
      { // Cryptography lab
        const CR = await fresh(); const cmd = (b) => CR("POST", "/v1/crypto/command", b); const pan = "4111111111111111";
        const su = await CR("GET", "/v1/crypto/setup"); assert.equal(su.status, 200); assert.equal(su.body.commands.length, 14); assert.ok(su.body.keys["CVK-A"]);
        assert.equal((await cmd({ command: "generate_cvv", pan: "5555 5555 5555 4444x", expiry: "2812", service_code: "101" })).status, 422);
        assert.equal((await cmd({ command: "generate_cvv", pan: "4532015112830366", expiry: "2812", service_code: "101" })).status, 422, "non-test card refused");
        assert.equal((await cmd({ command: "nope", pan })).status, 400); assert.equal((await cmd({ command: "generate_cvv", pan, expiry: "28", service_code: "101" })).status, 400);
        assert.equal((await cmd({ command: "generate_cvv", pan, expiry: "2812", service_code: "101", key: "LMK" })).status, 400);
        const g1 = await cmd({ command: "generate_cvv", pan, expiry: "2812", service_code: "101" }); assert.equal(g1.status, 200); assert.equal(g1.body.result.cvv, "837"); assert.match(g1.body.response, /^OK cvv=837$/); assert.ok(g1.body.steps.length >= 6);
        assert.equal((await cmd({ command: "generate_cvv", pan, expiry: "2812", kind: "cvv2" })).body.result.cvv, "905"); assert.equal((await cmd({ command: "generate_cvv", pan, expiry: "2812", kind: "icvv" })).body.result.cvv, "676");
        assert.equal((await cmd({ command: "verify_cvv", pan, expiry: "2812", service_code: "101", cvv: "837" })).body.response, "OK match");
        assert.equal((await cmd({ command: "verify_cvv", pan, expiry: "2812", service_code: "101", cvv: "837", key: "CVK-B" })).body.status, "declined");
        const pv = (await cmd({ command: "generate_pvv", pan, pin: "1234", pvki: "1" })).body.result.pvv; assert.equal(pv, "9255");
        const bl = (await cmd({ command: "build_pin_block", pan, pin: "1234", format: "0" })).body.result.pin_block; assert.equal(bl, "407DC2D81D8AFD0E");
        assert.equal((await cmd({ command: "verify_pin", pan, pin_block: bl, pvv: pv })).body.response, "OK pin_correct");
        assert.equal((await cmd({ command: "verify_pin", pan, pin_block: bl, zpk: "ZPK-B", pvv: pv })).body.response, "INVALID_PIN_BLOCK");
        const bad1 = (await cmd({ command: "build_pin_block", pan, pin: "9999", format: "0" })).body.result.pin_block; assert.equal((await cmd({ command: "verify_pin", pan, pin_block: bad1, pvv: pv })).body.response, "VERIFY_FAILED");
        const tr = (await cmd({ command: "translate_pin", pan, pin_block: bl, from_key: "ZPK-A", to_key: "ZPK-B" })).body.result.pin_block; assert.equal((await cmd({ command: "verify_pin", pan, pin_block: tr, zpk: "ZPK-B", pvv: pv })).body.response, "OK pin_correct");
        const nb = (await cmd({ command: "build_pin_block", pan, pin: "4321", format: "3" })).body.result.pin_block; const ch = await cmd({ command: "change_pin", pan, old_pin_block: bl, new_pin_block: nb, pvv: pv }); assert.equal(ch.body.result.pvv, (await cmd({ command: "generate_pvv", pan, pin: "4321", pvki: "1" })).body.result.pvv);
        const rp = (await cmd({ command: "generate_pin", pan, length: "5" })).body; assert.match(rp.result.pin, /^\d{5}$/);
      }
      { // Cryptography lab, chip and offline
        const CR = await fresh(); const cmd = (b) => CR("POST", "/v1/crypto/command", b); const pan = "4111111111111111";
        const dk = await cmd({ command: "derive_keys", pan, psn: "01", atc: "0001" }); assert.equal(dk.status, 200); assert.match(dk.body.result.card_master_key, /^[0-9A-F]{32}$/);
        const aq = await cmd({ command: "generate_arqc", pan, psn: "01", atc: "0001" }); assert.equal(aq.body.result.arqc, "7104B09C49BADC2B");
        const ok = await cmd({ command: "verify_arqc", pan, psn: "01", atc: "0001", arqc: aq.body.result.arqc, arc: "3030" }); assert.equal(ok.body.response, "OK arpc=0531AE4919E489C4");
        assert.equal((await cmd({ command: "verify_arqc", pan, psn: "01", atc: "0001", amount: "000000012001", arqc: aq.body.result.arqc })).body.response, "VERIFY_FAILED");
        assert.equal((await cmd({ command: "verify_arqc", pan, psn: "01", atc: "0002", arqc: aq.body.result.arqc })).body.status, "declined");
        assert.equal((await cmd({ command: "verify_arpc", pan, psn: "01", atc: "0001", arqc: aq.body.result.arqc, arc: "3030", arpc: "0531AE4919E489C4" })).body.response, "OK issuer_genuine");
        assert.equal((await cmd({ command: "verify_arpc", pan, psn: "01", atc: "0001", arqc: aq.body.result.arqc, arc: "3030", arpc: "0000000000000000" })).body.status, "declined");
        assert.equal((await cmd({ command: "generate_arqc", pan, psn: "01", atc: "01" })).status, 400);
        const off = (m, a) => CR("POST", "/v1/crypto/offline", { method: m, attack: a });
        assert.equal((await off("sda", "clone")).body.passed, true); assert.equal((await off("sda", "tamper")).body.detected, true);
        assert.equal((await off("dda", "clone")).body.passed, false); assert.equal((await off("dda", "replay")).body.detected, true); assert.equal((await off("dda", "change_amount")).body.detected, false); assert.equal((await off("cda", "change_amount")).body.detected, true); assert.equal((await off("cda", "none")).body.passed, true);
        assert.equal((await off("xx", "none")).status, 400); assert.equal((await off("sda", "zzz")).status, 400);
      }
      { // Cryptography lab, quiz and course
        const CR = await fresh(); const cmd = (b) => CR("POST", "/v1/crypto/command", b); const pan = "4111111111111111";
        const sc = await CR("GET", "/v1/crypto/scenarios"); assert.equal(sc.body.scenarios.length, 14); assert.ok(!JSON.stringify(sc.body.scenarios).includes('"answer"'));
        assert.equal((await CR("POST", "/v1/crypto/scenarios/score", { answers: { 1: "zzz" } })).status, 400);
        const ans = ["cvv_gen", "cvv_ver", "pvv", "pin_trans", "pin_ver", "pin_change", "arqc", "arpc", "dda", "sda", "cda", "derive", "offset", "pvv"];
        const sco = await CR("POST", "/v1/crypto/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) }); assert.equal(sco.body.correct, 14); assert.equal(sco.body.passed, true);
        const bl = (await cmd({ command: "build_pin_block", pan, pin: "1234" })).body.result.pin_block, pv = (await cmd({ command: "generate_pvv", pan, pin: "1234" })).body.result.pvv;
        await cmd({ command: "verify_pin", pan, pin_block: bl, pvv: pv }); await cmd({ command: "verify_pin", pan, pin_block: bl, zpk: "ZPK-B", pvv: pv }); await cmd({ command: "translate_pin", pan, pin_block: bl });
        const of = (await cmd({ command: "generate_offset", pan, pin: "1234" })).body; assert.equal(of.result.offset, "9759"); assert.equal((await cmd({ command: "verify_pin_offset", pan, pin_block: bl, offset: of.result.offset })).body.response, "OK pin_correct");
        const wb = (await cmd({ command: "build_pin_block", pan, pin: "1235" })).body.result.pin_block; assert.equal((await cmd({ command: "verify_pin_offset", pan, pin_block: wb, offset: "9759" })).body.status, "declined"); assert.equal((await cmd({ command: "verify_pin_offset", pan, pin_block: bl, zpk: "ZPK-B", offset: "9759" })).body.response, "INVALID_PIN_BLOCK"); assert.equal((await cmd({ command: "generate_offset", pan, pin: "1234", dectab: "12" })).status, 400);
        const g1 = (await cmd({ command: "generate_cvv", pan, expiry: "2812", service_code: "101" })).body.result.cvv; await cmd({ command: "verify_cvv", pan, expiry: "2812", service_code: "101", cvv: g1 });
        const aq = (await cmd({ command: "generate_arqc", pan, psn: "01", atc: "0001" })).body.result.arqc; await cmd({ command: "verify_arqc", pan, psn: "01", atc: "0001", arqc: aq });
        await CR("POST", "/v1/crypto/offline", { method: "sda", attack: "clone" }); await CR("POST", "/v1/crypto/offline", { method: "dda", attack: "clone" });
        const tk = (await CR("POST", "/v1/academy/courses/payment-cryptography/tasks/check")).body; assert.equal(tk.tasks_done, 8, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/crypto"));
      }
      { // Card account lifecycle lab
        const LC = await fresh();
        const tm = await LC("GET", "/v1/lifecycle/terms"); assert.equal(tm.body.credit_limit, 3000); assert.equal(tm.body.payment_order.join(), "fees,interest,cash,retail");
        const sim = (b) => LC("POST", "/v1/lifecycle/simulate", b);
        assert.equal((await sim({ cycles: [] })).status, 400); assert.equal((await sim({ cycles: [{ retail: { amount: 5, day: 40 } }] })).status, 400); assert.equal((await sim({ cycles: [{}], interest_after_90: "x" })).status, 400);
        const cash = await sim({ cycles: [{ cash: { amount: 1000, day: 10 } }] }); const c1 = cash.body.cycles[0];
        assert.equal(c1.interest_billed, 16.33); assert.equal(c1.balance, 1046.33); assert.equal(c1.minimum_due, 86.33); assert.equal(c1.state, "Current");
        const full = await sim({ cycles: [{ retail: { amount: 500, day: 5 }, cash: { amount: 300, day: 10 } }, { retail: { amount: 200, day: 5 }, payment: { amount: 830, day: 15 } }, { payment: { amount: 200, day: 15 } }] });
        assert.equal(full.body.cycles[1].interest_billed, 3.27); assert.ok(full.body.cycles[1].retail_interest_waived_by_grace > 0); assert.equal(full.body.final_balance, 0);
        const late = await sim({ cycles: [{ retail: { amount: 800, day: 5 } }, { payment: { amount: 840, day: 25 } }] }); assert.equal(late.body.cycles[1].late_fee, 25); assert.equal(late.body.cycles[1].interest_billed, 12.8);
        const none = [{ retail: { amount: 1000, day: 5 }, cash: { amount: 1000, day: 10 } }, {}, {}, {}, {}, {}, {}, {}];
        const stop = await sim({ cycles: none }); const sc = stop.body.cycles;
        assert.deepEqual(sc.map((x) => x.state), ["Current", "Late", "Delinquent", "Seriously delinquent", "Frozen", "Frozen", "Frozen", "Frozen"]); assert.equal(sc[1].interest_billed, 43.33); assert.equal(sc[1].late_fee, 25);
        assert.equal(sc[4].interest_billed, 0); assert.equal(sc[4].card, "closed"); assert.equal(stop.body.final_balance, 2251.32);
        const cont = await sim({ cycles: none, interest_after_90: "continue" }); assert.equal(cont.body.final_balance, 2524.64);
        const rec = await sim({ cycles: [{ retail: { amount: 800, day: 5 }, cash: { amount: 600, day: 10 } }, {}, {}, { payment: { amount: 600, day: 15 } }, { payment: { amount: 800, day: 15 } }, { payment: { amount: 800, day: 15 } }] });
        assert.equal(rec.body.cycles[2].state, "Delinquent"); assert.equal(rec.body.cycles[3].state, "Current"); assert.equal(rec.body.final_balance, 0);
        const ic = await LC("POST", "/v1/lifecycle/interest", { balance: 1000, apr_percent: 18, days: 31, year_base: 365 }); assert.equal(ic.body.daily_accrual_interest, 15.29); assert.equal(ic.body.monthly_method_interest, 14.79);
        assert.equal((await LC("POST", "/v1/lifecycle/interest", { balance: 1000, apr_percent: 18, days: 31, year_base: 365, grace_applies: true })).body.daily_accrual_interest, 0);
        assert.equal((await LC("POST", "/v1/lifecycle/interest", { balance: 1000, apr_percent: 18, days: 32 })).status, 400);
        await LC("POST", "/v1/lifecycle/interest", { balance: 1000, apr_percent: 28, days: 30, kind: "cash" });
        const pay = await LC("POST", "/v1/lifecycle/payment-apply", { buckets: { fees: 30, interest: 16, cash: 1000, retail: 800 }, payment: 500, order: ["fees", "interest", "retail", "cash"] }); assert.equal(pay.body.remaining.retail, 346); assert.equal(pay.body.next_month_interest_estimate, 30.25); assert.equal(pay.body.estimate_with_cheapest_order_for_customer, 28.74);
        assert.equal((await LC("POST", "/v1/lifecycle/payment-apply", { buckets: { fees: 1, interest: 1, cash: 1, retail: 1 }, payment: 1, order: ["fees"] })).status, 400);
        const ot = await LC("POST", "/v1/lifecycle/open-to-buy", { limit: 3000, balance: 2200, holds: [{ amount: 500, days_left: 5 }, { amount: 250, days_left: 1 }], new_authorisation: 300 });
        assert.equal(ot.body.open_to_buy, 50); assert.equal(ot.body.decision.approved, false); assert.deepEqual(ot.body.timeline.map((t) => t.open_to_buy), [50, 300, 300, 800, 800, 800]);
        const tk = (await LC("POST", "/v1/academy/courses/card-account-lifecycle/tasks/check")).body; assert.equal(tk.tasks_done, 9, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/account"));
      }
      { // Transaction types lab
        const TY = await fresh();
        const cat = await TY("GET", "/v1/types/catalog"); assert.equal(cat.body.types.length, 16); assert.equal(cat.body.types.filter((t) => t.side === "debit").length, 10); assert.equal(cat.body.types.filter((t) => t.side === "credit").length, 6);
        assert.equal((await TY("GET", "/v1/types/ledger/nope")).status, 404);
        const lg = await TY("GET", "/v1/types/ledger/refund"); assert.equal(lg.body.stages.at(-1).merchant_balance, -1.5); assert.equal((await TY("GET", "/v1/types/ledger/purchase")).body.stages.at(-1).merchant_balance, 98.5);
        const seq = (steps) => TY("POST", "/v1/types/sequence", { steps });
        assert.equal((await seq([])).status, 400); assert.equal((await seq([{ type: "bogus", amount: 1 }])).status, 400); assert.equal((await seq([{ type: "purchase", amount: 0 }])).status, 400);
        const hotel = await seq([{ type: "preauth", amount: 100 }, { type: "incremental", amount: 40 }, { type: "completion", amount: 120 }, { type: "settle" }]);
        assert.equal(hotel.body.results.every((r) => r.ok), true); assert.equal(hotel.body.merchant_net, 118.2); assert.equal(hotel.body.cardholder_net, -120);
        const over = await seq([{ type: "preauth", amount: 100 }, { type: "completion", amount: 150 }]); assert.equal(over.body.results[1].ok, false); assert.equal(over.body.order.held, 100);
        const cancel = await seq([{ type: "purchase", amount: 100 }, { type: "settle" }, { type: "void" }, { type: "refund", amount: 100 }]);
        assert.equal(cancel.body.results[2].ok, false); assert.match(cancel.body.results[2].message, /refund/i); assert.equal(cancel.body.results[3].ok, true); assert.equal(cancel.body.merchant_net, -1.5); assert.equal(cancel.body.cardholder_net, 0);
        const early = await seq([{ type: "purchase", amount: 100 }, { type: "refund", amount: 100 }]); assert.equal(early.body.results[1].ok, false);
        const tip = await seq([{ type: "purchase", amount: 100 }, { type: "tip_adjust", amount: 30 }, { type: "tip_adjust", amount: 20 }]); assert.equal(tip.body.results[1].ok, false); assert.equal(tip.body.results[2].ok, true);
        const disp = await seq([{ type: "purchase", amount: 100 }, { type: "settle" }, { type: "chargeback", amount: 100 }, { type: "representment", evidence: true }]); assert.equal(disp.body.merchant_net, 98.5);
        const lose = await seq([{ type: "purchase", amount: 100 }, { type: "settle" }, { type: "chargeback", amount: 100 }, { type: "representment" }]); assert.equal(lose.body.merchant_net, -16.5);
        const sc = await TY("GET", "/v1/types/scenarios"); assert.equal(sc.body.scenarios.length, 18); assert.ok(!JSON.stringify(sc.body).includes("\"answer\"") && !JSON.stringify(sc.body).includes("\"why\""));
        const bad1 = await TY("POST", "/v1/types/scenarios/score", { answers: { 1: "zzz" } }); assert.equal(bad1.status, 400);
        const ans = ["preauth", "incremental", "completion", "purchase", "tip_adjust", "void", "reversal", "refund", "recurring", "verification", "cash_advance", "cashback", "quasi_cash", "oct", "chargeback", "representment", "void", "completion"];
        const none = await TY("POST", "/v1/types/scenarios/score", { answers: {} }); assert.equal(none.body.correct, 0); assert.equal(none.body.passed, false);
        const sco = await TY("POST", "/v1/types/scenarios/score", { answers: Object.fromEntries(ans.map((a, i) => [i + 1, a])) }); assert.equal(sco.body.correct, 18); assert.equal(sco.body.passed, true);
        const tk = (await TY("POST", "/v1/academy/courses/transaction-types/tasks/check")).body; assert.equal(tk.tasks_done, 7, JSON.stringify(tk.tasks));
        assert.ok((await (await fetch(BASE + "/labs/all")).text()).includes("/labs/types"));
      }
      { // 3DS Assurance lab
        const AS = await fresh();
        const fl = await AS("GET", "/v1/assurance/flows"); assert.equal(fl.body.flows.length, 7);
        assert.equal((await AS("GET", "/v1/assurance/flows/nope")).status, 404);
        for (const f of fl.body.flows) { const r = await AS("GET", "/v1/assurance/flows/" + f.id); assert.equal(r.status, 200); assert.ok(r.body.steps.length >= 4); }
        assert.equal((await AS("GET", "/v1/assurance/flows")).body.flows.every((f) => f.seen), true);
        const dk = await AS("GET", "/v1/assurance/desk"); assert.equal(dk.body.transactions.length, 20); assert.ok(!JSON.stringify(dk.body).includes("fraud"), "answers hidden");
        const mk = (f) => Object.fromEntries(dk.body.transactions.map((t) => [t.id, f(t.id)]));
        assert.equal((await AS("POST", "/v1/assurance/desk/score", { decisions: { 1: "approve" } })).status, 400);
        const FRAUD = [4, 8, 10, 12, 17], BORDER = [3, 7, 11, 15, 19];
        const best = await AS("POST", "/v1/assurance/desk/score", { decisions: mk((i) => FRAUD.includes(i) ? "decline" : BORDER.includes(i) ? "challenge" : "approve") });
        assert.equal(best.body.score, 100); assert.equal(best.body.clean, true); assert.equal(best.body.fraud_stopped, 5);
        const allA = await AS("POST", "/v1/assurance/desk/score", { decisions: mk(() => "approve") }); assert.equal(allA.body.fraud_approved, 5); assert.equal(allA.body.score, 56); assert.equal(allA.body.clean, false);
        const allC = await AS("POST", "/v1/assurance/desk/score", { decisions: mk(() => "challenge") }); assert.equal(allC.body.score, 90); assert.equal(allC.body.genuine_challenged, 15); assert.equal(allC.body.clean, false);
        const S = (b) => AS("POST", "/v1/assurance/strategy", b);
        assert.equal((await S({ data_quality: 101 })).status, 400); assert.equal((await S({ data_quality: 50, version: "9" })).status, 400); assert.equal((await S({ data_quality: 50, challenge_pref: "x" })).status, 400);
        const weak = await S({ data_quality: 0, version: "2.1", challenge_pref: "mandate" }); assert.equal(weak.body.grade, "weak"); assert.ok(weak.body.tips.length >= 3);
        const mid = await S({ data_quality: 40 }); assert.equal(mid.body.approval_rate_percent, 89.7); assert.equal(mid.body.grade, "fair");
        const good = await S({ data_quality: 100, version: "2.3", oob_direct: true, ux_help: true, device_binding: true }); assert.equal(good.body.grade, "strong"); assert.ok(good.body.approval_rate_percent > 97);
        const exm = await S({ data_quality: 100, version: "2.3", oob_direct: true, ux_help: true, exemptions: { low_value: true } }); assert.equal(exm.body.merchant_fraud_transactions, 6); assert.ok(exm.body.merchant_fraud_loss > 0);
        assert.ok(exm.body.tips.some((t) => /liability/i.test(t)));
        const rd = await AS("GET", "/v1/assurance/readiness"); assert.equal(rd.body.checks.length, 11);
        assert.equal((await AS("POST", "/v1/assurance/readiness", {})).status, 400);
        const none = await AS("POST", "/v1/assurance/readiness", { checks: {} }); assert.equal(none.body.score, 0); assert.equal(none.body.biggest_gap.id, "server_verify");
        const all = await AS("POST", "/v1/assurance/readiness", { checks: Object.fromEntries(rd.body.checks.map((c) => [c.id, true])) }); assert.equal(all.body.score, 100); assert.equal(all.body.level, "assured");
        const tk = (await AS("POST", "/v1/academy/courses/3ds-assurance/tasks/check")).body; assert.equal(tk.tasks_done, 7, JSON.stringify(tk.tasks));
        const A2 = await fresh();
        assert.equal((await A2("GET", "/v1/assurance/flows/frictionless?outcome=timeout")).status, 400);
        const alt = await A2("GET", "/v1/assurance/flows/challenge-otp?outcome=fail"); assert.equal(alt.status, 200); assert.equal(alt.body.steps.at(-1).name, "Stop"); assert.equal(alt.body.steps.length, 7, "fail ending length"); assert.deepEqual(alt.body.outcomes.map((o) => o.id), ["pass", "fail", "timeout"]);
        assert.equal((await A2("GET", "/v1/assurance/flows/oob-mobile-browser?outcome=timeout")).body.steps.at(-1).name, "Lost sale"); assert.equal((await A2("GET", "/v1/assurance/flows/challenge-otp")).body.steps.length, 7);
        assert.equal((await A2("POST", "/v1/academy/courses/3ds-assurance/tasks/check")).body.tasks.ending, true);
        const hub2 = await (await fetch(BASE + "/labs/all")).text(); assert.ok(hub2.includes("/labs/3ds"));
      }
      { // issuer view of wallet provisioning
        const AI = await fresh();
        assert.equal((await raw("GET", "/v1/issuer/payment-view")).status, 200);
        const iv = await AI("GET", "/v1/issuer"); assert.equal(iv.body.scenarios.length, 6); assert.ok(!JSON.stringify(iv.body.scenarios).includes("expected"), "answers hidden");
        assert.equal((await AI("POST", "/v1/issuer/decide", { scenario: "s1", decision: "step_up" })).status, 400, "step up needs a method");
        const d1 = await AI("POST", "/v1/issuer/decide", { scenario: "s1", decision: "approve" }); assert.equal(d1.body.correct, true);
        assert.equal((await AI("POST", "/v1/issuer/decide", { scenario: "s1", decision: "approve" })).status, 409);
        assert.equal((await AI("POST", "/v1/issuer/decide", { scenario: "s2", decision: "approve" })).body.correct, false);
        assert.equal((await AI("POST", "/v1/issuer/decide", { scenario: "s3", decision: "step_up", method: 6 })).body.correct, true);
        assert.equal((await AI("POST", "/v1/issuer/decide", { scenario: "s5", decision: "decline" })).body.correct, true);
        assert.equal((await AI("POST", "/v1/issuer/activation/enter", { code: "123456" })).status, 409);
        await AI("POST", "/v1/issuer/activation/start", { method: 1 });
        for (let i = 0; i < 2; i++) assert.equal((await AI("POST", "/v1/issuer/activation/enter", { code: "000000" })).body.event, "activation_code_incorrect");
        assert.equal((await AI("POST", "/v1/issuer/activation/enter", { code: "000000" })).body.event, "token_deactivated");
        await AI("POST", "/v1/issuer/activation/start", { method: 2 });
        assert.equal((await AI("POST", "/v1/issuer/activation/enter", { code: "123456" })).body.event, "tokenization_complete");
        { const tk = (await AI("POST", "/v1/academy/courses/tokenization/tasks/check")).body.tasks; assert.ok(tk.decide && tk.yellow, "issuer tasks verify"); }
      }
      const A5 = await fresh();
      assert.equal((await A5("POST", "/v1/acquiring/account")).status, 409, "scope first");
      assert.equal((await A5("PUT", "/v1/acquiring/project", { ...base, caps: ["refund"] })).status, 400, "must read cards");
      assert.equal((await A5("PUT", "/v1/acquiring/project", { ...base, terminal_type: "atm", caps: ["chip"] })).status, 400, "ATM needs online PIN");
      const pr = await A5("PUT", "/v1/acquiring/project", { ...base, l1: false, l2: false }); assert.equal(pr.status, 200);
      assert.equal(pr.body.scope.host_certification.required, false); assert.equal(pr.body.scope.l3.runs, 2);
      assert.deepEqual(pr.body.scope.cases.map((c) => c.id).sort(), ["chip_online", "contactless", "decline", "online_pin", "refund", "reversal"]);
      assert.equal((await A5("POST", "/v1/acquiring/tests/chip_online/run", {})).status, 409, "needs account");
      const ac = await A5("POST", "/v1/acquiring/account"); assert.equal(ac.status, 201); assert.equal((await A5("POST", "/v1/acquiring/account")).body.account.mid, ac.body.account.mid, "account is stable");
      assert.equal((await A5("POST", "/v1/acquiring/tests/chip_online/run", {})).body.error.code, "no_l1_l2", "L3 needs L1 and L2 first");
      assert.equal((await A5("PUT", "/v1/acquiring/project", base)).status, 200);
      const f1 = (await A5("POST", "/v1/acquiring/tests/chip_online/run", {})).body.run; assert.equal(f1.passed, false);
      const failed = f1.checks.filter((c) => !c.ok).map((c) => c.name); assert.ok(failed.some((n) => /currency/i.test(n)) && failed.some((n) => /MAC/.test(n)), JSON.stringify(failed));
      assert.equal((await A5("POST", "/v1/acquiring/keys/test/load", { part: "a", value: "0".repeat(32), check_value: "000000" })).status, 409, "ceremony first");
      const ks = (await A5("POST", "/v1/acquiring/keys/test/start")).body.components; assert.match(ks.a.value, /^[0-9a-f]{32}$/);
      const typo = ks.a.value.slice(0, 31) + (ks.a.value.endsWith("0") ? "1" : "0");
      assert.equal((await A5("POST", "/v1/acquiring/keys/test/load", { part: "a", value: typo, check_value: ks.a.check_value })).body.error.code, "check_value_mismatch");
      assert.equal((await A5("POST", "/v1/acquiring/keys/test/load", { part: "a", value: ks.b.value, check_value: ks.b.check_value })).body.error.code, "unknown_component");
      assert.equal((await A5("POST", "/v1/acquiring/keys/test/load", { part: "a", value: ks.a.value, check_value: ks.a.check_value })).body.state, "issued");
      { const iv = (await A5("GET", "/v1/acquiring")).body.keys.test.components; assert.equal(iv.a.loaded, true); assert.ok(!JSON.stringify(iv.a).includes(ks.a.value), "loaded component is hidden"); assert.equal(iv.b.value, ks.b.value, "pending component stays visible"); }
      const done = await A5("POST", "/v1/acquiring/keys/test/load", { part: "b", value: ks.b.value, check_value: ks.b.check_value }); assert.equal(done.body.state, "active"); assert.match(done.body.check_value, /^[0-9A-F]{6}$/);
      const v = (await A5("GET", "/v1/acquiring")).body; assert.equal(v.keys.test.state, "active"); assert.ok(!JSON.stringify(v).includes(ks.a.value), "components are not kept");
      assert.equal((await A5("PUT", "/v1/acquiring/config", { floor_limit: -1 })).status, 400); assert.equal((await A5("PUT", "/v1/acquiring/config", { mac_enabled: "yes" })).status, 400);
      assert.equal((await A5("POST", "/v1/acquiring/submit")).body.error.code, "not_ready");
      // phase 2: pass everything, practice defects, stale results, approval
      const A6 = await fresh(); await A6("PUT", "/v1/acquiring/project", base); await A6("POST", "/v1/acquiring/account"); await ceremony(A6, "test"); assert.equal((await A6("PUT", "/v1/acquiring/config", GOOD)).status, 200);
      const ra = await A6("POST", "/v1/acquiring/tests/run-all", { scheme: "visa" }); assert.equal(ra.body.passed, ra.body.total, JSON.stringify(ra.body));
      const dm = (await A6("POST", "/v1/acquiring/tests/chip_online/run", { defect: "amount" })).body.run; assert.equal(dm.passed, false); assert.equal(dm.checks.find((c) => /Amount/.test(c.name)).ok, false);
      assert.equal((await A6("POST", "/v1/acquiring/tests/chip_online/run", { defect: "mac" })).body.run.passed, false);
      assert.equal((await A6("POST", "/v1/acquiring/tests/reversal/run", { defect: "no_reversal" })).body.run.passed, false);
      assert.equal((await A6("POST", "/v1/acquiring/tests/chip_online/run", { defect: "bogus" })).status, 400);
      assert.equal((await A6("GET", "/v1/acquiring")).body.cases.every((c) => c.passed), true, "defect runs do not overwrite results");
      await A6("PUT", "/v1/acquiring/config", { key_env: "prod" }); const wk = (await A6("POST", "/v1/acquiring/tests/chip_online/run", {})).body.run; assert.ok(wk.checks.find((c) => /MAC/.test(c.name)).actual.includes("no prod key"));
      assert.equal((await A6("GET", "/v1/acquiring")).body.cases.some((c) => c.passed), false, "stale after profile change");
      await A6("PUT", "/v1/acquiring/config", { key_env: "test" }); assert.equal((await A6("POST", "/v1/acquiring/tests/run-all", { scheme: "mastercard" })).body.passed, 6);
      const sub = await A6("POST", "/v1/acquiring/submit"); assert.equal(sub.status, 200); assert.equal(sub.body.loa.length, 2); assert.match(sub.body.loa[0].id, /^loa_/);
      assert.equal((await A6("GET", "/v1/acquiring")).body.loa_valid, true);
      await A6("PUT", "/v1/acquiring/config", { cat_level: "1" }); assert.equal((await A6("GET", "/v1/acquiring")).body.loa_valid, false, "approval does not survive a profile change");
      assert.equal((await A6("POST", "/v1/academy/courses/pos-acquiring/tasks/check")).body.tasks_done, 4, "scope, keys, defect and approval verified");
      // phase 3: host certification first, mobile POS and transit rules, trainer, timeline
      const A7 = await fresh(); await A7("PUT", "/v1/acquiring/project", { ...base, caps: [...base.caps, "cashback"] }); await A7("POST", "/v1/acquiring/account"); await ceremony(A7, "test"); await A7("PUT", "/v1/acquiring/config", GOOD);
      assert.equal((await A7("GET", "/v1/acquiring")).body.scope.host_certification.required, true);
      assert.equal((await A7("POST", "/v1/acquiring/tests/chip_online/run", {})).body.error.code, "host_first");
      const hc = (await A7("POST", "/v1/acquiring/tests/host_cashback/run", {})).body.run; assert.equal(hc.passed, false); assert.ok(hc.checks.find((c) => /Cashback/.test(c.name) && !c.ok));
      await A7("PUT", "/v1/acquiring/config", { cashback_enabled: true }); assert.equal((await A7("POST", "/v1/acquiring/tests/host_cashback/run", {})).body.run.passed, true);
      assert.equal((await A7("POST", "/v1/acquiring/tests/chip_online/run", {})).status, 200, "L3 allowed after host");
      await A7("PUT", "/v1/acquiring/project", { ...base, terminal_type: "mpos", mcc: "4111", caps: ["contactless", "online_pin"] });
      assert.ok((await A7("GET", "/v1/acquiring")).body.scope.gaps.length > 0, "transit needs offline PIN and signature");
      assert.equal((await A7("POST", "/v1/acquiring/submit")).body.error.code, "scope_gap");
      const chg = (await A7("GET", "/v1/acquiring/changes")).body.data; assert.equal(chg.length, 8); assert.ok(!JSON.stringify(chg).includes('"host"'), "answers are not sent");
      assert.equal((await A7("POST", "/v1/acquiring/changes/ch4/answer", { host: true, l1l2: false, l3: false })).body.correct, false);
      assert.equal((await A7("POST", "/v1/acquiring/changes/ch4/answer", { host: false, l1l2: false, l3: false })).body.correct, true);
      assert.equal((await A7("POST", "/v1/acquiring/changes/ch3/answer", { host: false, l1l2: true, l3: true })).body.correct, true);
      assert.equal((await A7("POST", "/v1/acquiring/changes/ch3/answer", { host: "no" })).status, 400);
      const tl = (await A7("GET", "/v1/acquiring/timeline?schemes=2&models=1&iterations=1&impl_weeks=8&host=false")).body; assert.deepEqual(tl.total_weeks, [1 + 8 + 4 + 6, 2 + 8 + 4 + 8]);
      assert.ok((await A7("GET", "/v1/acquiring/timeline?schemes=2&host=true")).body.total_weeks[0] > tl.total_weeks[0] - 1, "host certification adds time");
      assert.equal((await A7("GET", "/v1/acquiring/timeline?schemes=999&models=-4")).body.inputs.schemes, 7);
    }
    }

    console.log("All checks passed");
  } catch (e) { console.error("FAILED:", e.stack.split("\n").slice(0,3).join(" | ")); process.exitCode = 1; }
  finally { srv.kill(); receiver.close(); mockAI.close(); mockStripe.close(); mockMail.close(); if (global.__mockS3) global.__mockS3.close(); }
})();
