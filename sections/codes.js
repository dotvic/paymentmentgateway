"use strict";
// Public page and JSON for the decline and status code catalogue.
module.exports = function ({ html, ctx, UI, esc }) {
  const { send } = ctx, { CODES, AMOUNT_TABLE } = require("../content/codes");
  const page = () => {
    const rows = CODES.map((c) => `<tr><td class="mono"><strong>${esc(c.code)}</strong></td><td>${esc(c.kind)}</td><td>${esc(c.http)}</td><td>${esc(c.meaning)}</td><td>${esc(c.how)}</td></tr>`).join("");
    const amt = AMOUNT_TABLE.map((a) => `<tr><td class="mono">x${esc(a[0])}</td><td>${esc(a[1])}</td><td class="mono">${esc(a[2])}</td></tr>`).join("");
    const body = `<style>.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:6px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left;vertical-align:top}.mono{font-family:ui-monospace,Menlo,monospace}.wrap{overflow-x:auto}</style>
<div class="crumbs"><a href="/labs">Payment Labs</a> / Decline and status codes</div><h1>Decline and status codes</h1>
<p class="lede">Every code the test API can return, with a way to trigger it. Send <code class="mono">"scenario": "amount"</code> and the <strong>cents</strong> of the amount choose the outcome, so 10.51 is insufficient funds and 99.02 is a decline. Any other cents approve. The same table as JSON is at <a href="/v1/codes">/v1/codes</a>.</p>
<div class="panel"><strong>Magic amounts</strong><div class="wrap"><table class="t"><tr><th>Cents</th><th>Outcome</th><th>Code</th></tr>${amt}</table></div><p class="hint">Challenge, frictionless and other 3-D Secure results only apply to card purchases and authorisations. For other payments the amount scenario approves.</p></div>
<div class="panel"><strong>All codes</strong><div class="wrap"><table class="t"><tr><th>Code</th><th>Kind</th><th>HTTP</th><th>Meaning</th><th>How to trigger</th></tr>${rows}</table></div></div>
<p class="hint">Related: <a href="/labs">Payment Labs</a>, <a href="/openapi.json">OpenAPI file</a>, <a href="/academy/card-payments">Card payments course</a>.</p>`;
    return UI.shell({ title: "Decline and status codes – Zanboxx", description: "Every status and error code the Zanboxx test API returns, with magic amounts and ways to trigger each one.", active: "labs", body });
  };
  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/decline-codes") { html(res, 200, page()); return true; }
      if (m === "GET" && path === "/v1/codes") { send(res, 200, { magic_amounts: AMOUNT_TABLE.map((a) => ({ cents: a[0], outcome: a[1], code: a[2] })), codes: CODES.map(({ try: _t, ...c }) => c) }); return true; }
      return false;
    },
  };
};
