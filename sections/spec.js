"use strict";
// Spec starter: turns a few choices into a requirements skeleton (user story, Given/When/Then criteria, exceptions, non-functional
// checklist, open questions). Where a criterion can be checked against the sandbox, matching test scenarios can be saved into
// the account's Saved scenarios list. Generation happens on the server so the academy tasks can verify it.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save, rnd } = ctx;
  const st = (acc) => (acc.spec = acc.spec || { did: {} });
  const MAX_SCN = 10;
  const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>`]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

  const purchaseStep = (label, extra, expect, sv) => Object.assign({ label, method: "POST", path: "/v1/payments", body: Object.assign({ request_id: "{{uniq}}-p", method: "card", transaction_type: "purchase", amount: 25, currency: "EUR" }, extra), expect }, sv ? { save: sv } : {});
  const SC = {
    approve: { name: "Spec: approved purchase", steps: [purchaseStep("Purchase 25", { card_number: "4111111111111111" }, { status: 201, json: { "status.code": "SBX-2000", transaction_state: "success" } })] },
    funds: { name: "Spec: insufficient funds", steps: [purchaseStep("Amount ending .51", { amount: 10.51, scenario: "amount" }, { status: 201, json: { "status.code": "SBX-4051", transaction_state: "failed" } })] },
    partial: { name: "Spec: partial refund", steps: [
      purchaseStep("Purchase", { card_number: "4111111111111111" }, { status: 201, json: { "status.code": "SBX-2000" } }, { tx: "id" }),
      { label: "Refund 5", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-r", method: "card", transaction_type: "refund", amount: 5, currency: "EUR", parent_transaction_id: "{{tx}}" }, expect: { status: 201, json: { "status.code": "SBX-2000" } } },
      { label: "Read the purchase back", method: "GET", path: "/v1/payments/{{tx}}", expect: { status: 200, json: { refunded_amount: 5 } } },
    ] },
    over: { name: "Spec: over-refund rejected", steps: [
      purchaseStep("Purchase 10", { amount: 10, scenario: "approve" }, { status: 201 }, { tx: "id" }),
      { label: "Refund 20", method: "POST", path: "/v1/payments", body: { request_id: "{{uniq}}-r", method: "card", transaction_type: "refund", amount: 20, currency: "EUR", parent_transaction_id: "{{tx}}" }, expect: { status: 422, json: { "error.code": "SBX-4225" } } },
    ] },
  };

  // Each template: a story shape, criteria [key, always?, title, given, when, then, scenarioKey], exceptions and open questions.
  const TEMPLATES = {
    purchase: { label: "Take a card payment", story: (a, g) => `As ${a}, I want to take a card payment so that ${g}.`,
      criteria: [
        ["approve", true, "Approved payment", "a valid test card and an amount within the limit", "the payment is submitted", "the payment is approved, a transaction id is returned and the state is success", "approve"],
        ["funds", false, "Insufficient funds", "a card that cannot cover the amount", "the payment is submitted", "the payment is declined with the insufficient-funds code and the customer is told to use another card", "funds"],
        ["retry", false, "Safe retry", "a payment request that timed out", "the same request is sent again with the same request id", "no second charge is created and the first result is returned", null],
        ["reuse", false, "Request id reused for a different amount", "a request id already used for another payment", "a different amount is sent with that id", "the request is rejected as a duplicate, never processed as a new payment", null],
        ["auth", false, "Strong customer authentication", "a card that needs an extra check", "the payment is submitted", "the customer is sent to authenticate and the payment continues only after success", null],
      ],
      exceptions: ["Timeout after the request was sent: treat the outcome as unknown and look it up before retrying.", "Decline after authentication: show a clear message and offer another way to pay.", "Webhook arrives before the API response: handle it without creating a duplicate."],
      open: ["Which currencies and maximum amount apply?", "Who is told when a payment is declined, and how?", "How long do we keep payment records?"],
      links: ["/labs", "/knowledge/idempotency-and-retries", "/academy/card-payments"] },
    refund: { label: "Refund a purchase", story: (a, g) => `As ${a}, I want to refund a purchase so that ${g}.`,
      criteria: [
        ["partial", true, "Partial refund", "an approved purchase of 25 EUR", "5 EUR is refunded", "the refund is approved and the purchase shows 5 EUR refunded", "partial"],
        ["over", false, "Refund larger than the purchase", "an approved purchase of 10 EUR", "20 EUR is refunded", "the refund is rejected with an error and no money moves", "over"],
        ["unknown", false, "Unknown payment", "a payment id that does not exist", "a refund is requested", "the request is rejected with a not-found error", null],
        ["window", false, "Refund window", "a purchase older than the refund window", "a refund is requested", "the request is rejected or routed for manual review", null],
      ],
      exceptions: ["Card closed since purchase: refund to the original card may fail, agree a fallback.", "Two refunds at once: the total must never exceed the purchase.", "Refund after a dispute opened: avoid paying twice."],
      open: ["Is a refund always to the original card?", "Who may approve refunds above a limit?", "How are partial refunds shown to the customer?"],
      links: ["/labs/scenarios", "/intelligence/refund-or-void-explained-cancelling-a-toy-order", "/academy/transaction-types"] },
    instant: { label: "Send an instant bank transfer (no sandbox calls)", story: (a, g) => `As ${a}, I want to send an instant bank transfer so that ${g}.`,
      criteria: [
        ["ok", true, "Transfer completes", "enough balance and a valid account number", "the payer confirms the transfer", "the money arrives within seconds and both parties see the confirmation", null],
        ["name", false, "Name check", "an account number whose holder name differs from the name typed", "the payer is about to confirm", "the payer is warned of the mismatch before sending", null],
        ["limit", false, "Limit exceeded", "an amount above the payer's limit", "the payer confirms", "the transfer is refused and the limit is explained", null],
        ["final", false, "No automatic reversal", "a completed transfer sent in error", "the payer asks for it back", "the app explains that a recall request is needed and the receiver must agree", null],
      ],
      exceptions: ["Receiving bank offline: define the timeout and the status shown.", "Reference text too long for the receiving system: truncate or reject, never silently cut.", "Payment screened and held: tell the payer it is pending, not failed."],
      open: ["Which rail and which limits apply?", "Which message elements carry the reference and the end-to-end id?", "Who handles recalls and how long do they take?"],
      links: ["/labs/rails", "/labs/iso20022", "/knowledge/payment-rails-compared"] },
  };
  const NFR = ["Every call is idempotent or safe to repeat.", "Logs never contain card numbers, PINs or secrets.", "Test data only: use test cards and test accounts.", "Timeouts and retry limits are written down.", "Each state change leaves an audit record.", "Rate limits and error messages are defined for the caller."];

  function build(b) {
    const t = TEMPLATES[b.template]; if (!t) throw bad(400, "invalid_request", "template must be purchase, refund or instant");
    const feature = clean(b.feature, 80) || t.label, actor = clean(b.actor, 80) || "a customer", goal = clean(b.goal, 160) || "I can complete the task without help";
    const want = Array.isArray(b.edge) ? b.edge.filter((x) => typeof x === "string") : [];
    const crit = t.criteria.filter((c) => c[1] || want.includes(c[0]));
    const lines = [`# ${feature}`, "", "## User story", t.story(actor, goal), "", "## Acceptance criteria"];
    crit.forEach((c, i) => { lines.push(`${i + 1}. **${c[2]}**`, `   - Given ${c[3]}`, `   - When ${c[4]}`, `   - Then ${c[5]}`); });
    lines.push("", "## Exceptions and edge cases"); t.exceptions.forEach((x) => lines.push("- " + x));
    lines.push("", "## Non-functional checklist"); NFR.forEach((x) => lines.push("- [ ] " + x));
    lines.push("", "## Open questions"); t.open.forEach((x) => lines.push("- " + x));
    const scen = crit.filter((c) => c[6]).map((c) => c[6]);
    lines.push("", "## Test notes", scen.length ? `Sandbox scenarios can check criteria ${crit.map((c, i) => (c[6] ? i + 1 : null)).filter(Boolean).join(", ")}. The rest need a different kind of test.` : "No sandbox calls match this template. Test it with your own system or a prototype.");
    return { markdown: lines.join("\n"), criteria: crit.map((c) => ({ key: c[0], title: c[2], scenario: c[6] ? SC[c[6]].name : null })), scenarios: scen, links: t.links };
  }

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:14px;margin:12px 0}.row{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.row label{display:flex;flex-direction:column;font-size:13px;gap:2px;flex:1 1 220px}.chk label{display:block;margin:4px 0;cursor:pointer}.chk input{width:auto;margin-right:6px}#out{width:100%;min-height:340px;font-family:ui-monospace,Menlo,monospace;font-size:13px}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Spec starter</div><h1>Spec starter</h1>
<p class="lede">Business analysts and product owners: pick what you are specifying, add a few details, and get a requirements skeleton with a user story, Given/When/Then criteria, exceptions, a non-functional checklist and open questions. Where the sandbox can check a criterion, save it as a test scenario in one click.</p>
<div class="card2"><div class="row"><label>What are you specifying?<select class="f" id="tp">${Object.keys(TEMPLATES).map((k) => `<option value="${k}">${esc(TEMPLATES[k].label)}</option>`).join("")}</select></label><label>Feature name<input class="f" id="ft" maxlength="80" placeholder="Checkout card payment"></label></div>
<div class="row"><label>Who is the user?<input class="f" id="ac" maxlength="80" placeholder="a shopper"></label><label>What do they want to achieve?<input class="f" id="gl" maxlength="160" placeholder="I can pay quickly and safely"></label></div>
<div class="chk"><strong>Extra cases to include</strong><div id="ed"></div></div>
<p><button class="primary" type="button" id="gen">Generate spec</button> <button type="button" id="sv">Save matching test scenarios</button> <button type="button" id="cp">Copy</button> <span id="mg" class="hint"></span></p></div>
<div class="card2"><textarea id="out" readonly placeholder="Your requirements skeleton appears here."></textarea><p class="hint" id="ln"></p></div>
<p class="hint">The skeleton is a starting point, not a finished specification. Replace the invented details with your own rules, and check them with your team. Saved scenarios appear in <a href="/labs/scenarios">Saved scenarios</a>. Related: <a href="/knowledge/writing-payment-requirements">guide</a>, <a href="/academy/payment-requirements">course</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var T=${JSON.stringify(Object.fromEntries(Object.keys(TEMPLATES).map((k) => [k, TEMPLATES[k].criteria.filter((c) => !c[1]).map((c) => [c[0], c[2], !!c[6]])])))};
function edges(){var k=$('tp').value;$('ed').innerHTML=T[k].map(function(c){return '<label><input type="checkbox" value="'+c[0]+'" checked> '+Z.esc(c[1])+(c[2]?' <span class="hint">(can be tested here)</span>':'')+'</label>';}).join('');}
$('tp').onchange=edges;edges();
function vals(){var e=[].slice.call($('ed').querySelectorAll('input:checked')).map(function(x){return x.value;});return {template:$('tp').value,feature:$('ft').value,actor:$('ac').value,goal:$('gl').value,edge:e};}
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
$('gen').onclick=async function(){var r=await call('POST','/v1/spec/generate',vals());if(r.status!==200){$('mg').textContent=Z.msg(r)||'Create a test key to start.';return;}$('out').value=r.body.markdown;$('mg').textContent='Generated '+r.body.criteria.length+' criteria.';$('ln').innerHTML='Useful: '+r.body.links.map(function(l){return '<a href="'+Z.esc(l)+'">'+Z.esc(l)+'</a>';}).join(', ');};
$('sv').onclick=async function(){var r=await call('POST','/v1/spec/scenarios',vals());if(r.status!==200){$('mg').textContent=Z.msg(r)||'Create a test key to start.';return;}$('mg').innerHTML=r.body.added.length?'Saved '+r.body.added.length+' scenario(s): '+r.body.added.map(Z.esc).join(', ')+'. <a href="/labs/scenarios">Open Saved scenarios</a>.':'Nothing new to save: those scenarios exist already, or this template has none.';};
$('cp').onclick=function(){var o=$('out');o.select();try{navigator.clipboard.writeText(o.value);$('mg').textContent='Copied.';}catch(e){document.execCommand('copy');$('mg').textContent='Copied.';}};`;
    return UI.shell({ title: "Spec starter – Zanboxx", description: "Turn a few choices into a requirements skeleton with Given/When/Then criteria, and save matching test scenarios.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/spec-starter") { html(res, 200, page()); return true; }
      if (!path.startsWith("/v1/spec/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "POST" && path === "/v1/spec/generate") { const o = build(await readBody(req)); t.did.generated = true; save(acc); send(res, 200, o); return true; }
      if (m === "POST" && path === "/v1/spec/scenarios") {
        const o = build(await readBody(req)), at = acc.apitest = acc.apitest || { did: {}, scenarios: [] }, added = [];
        for (const k of o.scenarios) { const s = SC[k]; if (at.scenarios.length >= MAX_SCN) break; if (!at.scenarios.some((x) => x.name === s.name)) { at.scenarios.push({ id: "scn_" + rnd(6), name: s.name, steps: JSON.parse(JSON.stringify(s.steps)) }); added.push(s.name); } }
        if (o.scenarios.length) { t.did.saved = true; at.did.saved = true; }
        save(acc); send(res, 200, { added, matched: o.scenarios.length, total: at.scenarios.length }); return true;
      }
      return false;
    },
  };
};
