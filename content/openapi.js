"use strict";
// A hand-written description of the core Zanboxx test API, served as OpenAPI and as a Postman collection.
// Keep it in step with the routes in server.js. Money is fictional and only test cards work.

const E = (m, p, summary, extra) => Object.assign({ method: m, path: p, summary }, extra || {});
const PAYMENT_BODY = { request_id: "order-1001", method: "card", transaction_type: "purchase", amount: 49.9, currency: "EUR", card_number: "4111111111111111" };
const ENDPOINTS = [
  E("POST", "/v1/accounts", "Create a test account and API key", { auth: false, body: {} }),
  E("GET", "/v1/config", "Public settings (billing and email switches)", { auth: false }),
  E("GET", "/v1/schemes", "Test card profiles and dispute categories", { auth: false }),
  E("POST", "/v1/payments", "Create a payment, authorisation, capture, refund or void", { body: PAYMENT_BODY, doc: "request_id is required and may be used once. method is card, paypal, ideal or sepa. For refund, void and capture-authorization give parent_transaction_id. For non-card methods use scenario (auto, approve, decline, timeout, 3ds) instead of card_number." }),
  E("GET", "/v1/payments", "List recent payments"),
  E("GET", "/v1/payments/{id}", "Fetch one payment", { params: { id: "tx_0123456789abcdef" } }),
  E("POST", "/v1/payments/{id}/3ds", "Complete a 3-D Secure challenge", { params: { id: "tx_0123456789abcdef" }, body: { result: "approve" } }),
  E("GET", "/v1/payments/{id}/3ds-log", "Read the 3-D Secure message log", { params: { id: "tx_0123456789abcdef" } }),
  E("POST", "/v1/payments/{id}/dispute", "Open a test dispute on a payment", { params: { id: "tx_0123456789abcdef" }, body: {} }),
  E("GET", "/v1/clock", "Read the test clock"),
  E("POST", "/v1/clock/advance", "Move the test clock forward", { body: { days: 1 } }),
  E("POST", "/v1/clock/reset", "Reset the test clock", { body: {} }),
  E("GET", "/v1/disputes", "List disputes"),
  E("GET", "/v1/disputes/{id}", "Fetch one dispute", { params: { id: "dp_0123456789abcdef" } }),
  E("POST", "/v1/disputes/{id}/evidence", "Submit evidence for a dispute", { params: { id: "dp_0123456789abcdef" }, body: {} }),
  E("POST", "/v1/disputes/{id}/accept", "Accept a dispute", { params: { id: "dp_0123456789abcdef" }, body: {} }),
  E("GET", "/v1/settlements", "List settlement batches"),
  E("GET", "/v1/settlements/fees", "Fee table used by settlements"),
  E("GET", "/v1/agreements", "List stored-credential agreements"),
  E("POST", "/v1/agreements/{id}/cancel", "Cancel an agreement", { params: { id: "agr_0123456789abcdef" }, body: {} }),
  E("POST", "/v1/webhook/test", "Send a test webhook to your endpoint", { body: {} }),
  E("GET", "/v1/webhook/deliveries", "List recent webhook deliveries"),
  E("GET", "/v1/reports/transactions", "Transaction report"),
  E("GET", "/v1/usage", "Monthly usage and plan limits"),
  E("POST", "/v1/account/rotate-key", "Issue a new API key and retire the old one", { body: {} }),
];

function openapi(baseUrl) {
  const paths = {};
  for (const e of ENDPOINTS) {
    const op = { summary: e.summary, description: e.doc, security: e.auth === false ? [] : [{ bearer: [] }], responses: { 200: { description: "Success" }, 4: { $ref: "#/components/responses/Error" } } };
    delete op.responses[4]; op.responses.default = { $ref: "#/components/responses/Error" };
    if (!op.description) delete op.description;
    const ps = [...e.path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: "path", required: true, schema: { type: "string" } }));
    if (ps.length) op.parameters = ps;
    if (e.body !== undefined) op.requestBody = { required: e.method === "POST" && e.path === "/v1/payments", content: { "application/json": { schema: e.path === "/v1/payments" ? { $ref: "#/components/schemas/PaymentRequest" } : { type: "object" }, example: e.body } } };
    (paths[e.path] = paths[e.path] || {})[e.method.toLowerCase()] = op;
  }
  return {
    openapi: "3.0.3",
    info: { title: "Zanboxx test API", version: "1.0.0", description: "A sandbox payment gateway for learning. Money is fictional and only test cards work. Send Authorization: Bearer <test key>. Errors look like {\"error\":{\"code\":\"...\",\"message\":\"...\"}}." },
    servers: [{ url: baseUrl }],
    paths,
    components: {
      securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
      responses: { Error: { description: "Error", content: { "application/json": { schema: { type: "object", properties: { error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } } } } } } } } },
      schemas: { PaymentRequest: { type: "object", required: ["request_id", "method", "transaction_type"], properties: { request_id: { type: "string", maxLength: 64 }, method: { type: "string", enum: ["card", "paypal", "ideal", "sepa"] }, transaction_type: { type: "string", enum: ["purchase", "debit", "authorization", "capture-authorization", "refund", "void"] }, amount: { type: "number" }, currency: { type: "string", example: "EUR" }, card_number: { type: "string", description: "A Zanboxx test card number" }, card_cvv: { type: "string" }, scenario: { type: "string", enum: ["auto", "approve", "decline", "timeout", "3ds"] }, parent_transaction_id: { type: "string" }, initiator: { type: "string", enum: ["customer", "merchant"] }, store_credential: { type: "object" }, agreement_id: { type: "string" }, mit_type: { type: "string" } } } },
    },
  };
}

function postman(baseUrl) {
  return {
    info: { name: "Zanboxx test API", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json", description: "Set the baseUrl and apiKey collection variables, then run the requests. Money is fictional; only test cards work." },
    auth: { type: "bearer", bearer: [{ key: "token", value: "{{apiKey}}", type: "string" }] },
    variable: [{ key: "baseUrl", value: baseUrl }, { key: "apiKey", value: "sk_test_replace_me" }],
    item: ENDPOINTS.map((e) => {
      const path = e.path.replace(/\{(\w+)\}/g, (_, n) => (e.params && e.params[n]) || n);
      const it = { name: e.summary, request: { method: e.method, header: [{ key: "Content-Type", value: "application/json" }], url: { raw: "{{baseUrl}}" + path, host: ["{{baseUrl}}"], path: path.split("/").filter(Boolean) }, description: e.doc || "" } };
      if (e.auth === false) it.request.auth = { type: "noauth" };
      if (e.body !== undefined) it.request.body = { mode: "raw", raw: JSON.stringify(e.body, null, 2), options: { raw: { language: "json" } } };
      return it;
    }),
  };
}
module.exports = { ENDPOINTS, openapi, postman };
