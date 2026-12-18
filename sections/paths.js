"use strict";
// Learning paths (role-based course sequences, a course map) and a 12-question placement test. Paths only reference existing course
// ids. The placement test is public and stateless: answers are graded on the server and nothing is stored.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody } = ctx;
  const COURSES = require("../content/academy");
  const byId = {}; COURSES.forEach((c) => { byId[c.id] = c; });

  const PATHS = [
    { id: "foundations", title: "Payments foundations", who: "Everyone starting out", blurb: "How a card payment works from tap to settlement, the main transaction types, 3-D Secure and the routes money takes between banks.", courses: ["card-payment-deep-dive", "bank-payments-deep-dive", "instant-payments-open-banking", "transaction-types", "three-d-secure", "settlement", "payments-capstone"] },
    { id: "developer", title: "Developer and integrator", who: "People who build against payment APIs", blurb: "Safe API calls, retries, tokens, testing, reading messages and bytes, and tracing what went wrong.", courses: ["card-payments", "api-security", "api-testing", "tokenization", "bits-bytes-and-tlv", "messaging-formats", "iso20022-basics", "troubleshooting-casebook"] },
    { id: "analyst", title: "Business analyst and product owner", who: "People who write requirements and run payment products", blurb: "The vocabulary and flows you need for good requirements: transaction types, rails, account-to-account payments, fees, settlement and message standards.", courses: ["card-payments", "transaction-types", "payment-rails", "account-to-account-payments", "iso20022-basics", "payment-requirements", "fees-clearing-reconciliation", "settlement-reconciliation-finance", "payments-capstone"] },
    { id: "risk", title: "Risk, fraud and disputes", who: "Risk analysts, fraud teams, dispute handlers", blurb: "Scoring and signals, strong authentication, the chargeback journey, e-commerce and merchant risk.", courses: ["fraud-and-risk", "disputes-fraud-risk", "three-d-secure", "disputes", "chargeback-journey", "acquiring-operations", "ecommerce-risk-ops", "merchant-risk", "3ds-assurance"] },
    { id: "acquiring", title: "Acquiring, terminals and chip", who: "POS, terminal and certification teams", blurb: "Chip and contactless, terminal messages and batches, certification, chip data, PIN handling and the cryptography underneath.", courses: ["acquiring-operations", "card-present", "pos-acquiring", "terminal-messaging", "bits-bytes-and-tlv", "chip-data-bits-and-requests", "pin-security-journey", "payment-cryptography"] },
    { id: "finance", title: "Finance and operations", who: "Finance, reconciliation and settlement teams", blurb: "Ledgers, the settlement calendar, three-way reconciliation, fees and invoices, customer money, accruals and the monthly close.", courses: ["card-payment-deep-dive", "settlement-reconciliation-finance", "fees-clearing-reconciliation", "payouts-for-platforms", "acquiring-operations"] },
    { id: "newmethods", title: "New ways to pay", who: "People exploring wallets, QR, instalments and agents", blurb: "QR and mobile money, account-to-account payments, wallets, buy now pay later, platform payouts and AI agents that pay.", courses: ["qr-payments", "ussd-mobile-money", "instant-payments-open-banking", "smart-routing-multicurrency", "account-to-account-payments", "mobile-wallets-hce", "buy-now-pay-later", "payouts-for-platforms", "ai-in-payments"] },
  ];
  // A superseded course is replaced by its flagship inside every path, without duplicates.
  for (const p of PATHS) { const out = []; for (const id of p.courses) { const to = byId[id] && byId[id].replacedBy ? byId[id].replacedBy : id; if (!out.includes(to)) out.push(to); } p.courses = out; }
  for (const p of PATHS) for (const id of p.courses) if (!byId[id]) throw new Error("paths: unknown course " + id);
  const pathView = (p) => ({ id: p.id, title: p.title, who: p.who, blurb: p.blurb, minutes: p.courses.reduce((n, id) => n + byId[id].minutes, 0), courses: p.courses.map((id) => ({ id, title: byId[id].title, level: byId[id].level, minutes: byId[id].minutes })) });

  // area, question, right answer, three wrong answers, why
  const QS = [
    ["cards", "Who is the acquirer in a card payment?", "The merchant's bank or processor, which receives the payment", ["The cardholder's bank", "The card network's logo", "The shopper's phone"], "The acquirer works for the merchant. The issuer works for the cardholder."],
    ["risk", "What is a chargeback?", "A cardholder dispute that can take the money back from the merchant", ["A fee for refunding a shopper", "A type of 3-D Secure check", "A bank holiday"], "A cardholder asks their bank to reverse a payment and the amount can be taken back."],
    ["technical", "What does an idempotency key prevent?", "Charging twice when a request is retried", ["Declined payments", "Currency mistakes", "Slow pages"], "Sending the same key again returns the first result instead of a second charge."],
    ["money", "In a push payment, who sends the money?", "The payer", ["The payee", "The card network", "The regulator"], "In a push payment the payer starts it. In a pull payment the payee asks for it."],
    ["cards", "What does authorisation do?", "Checks the issuer will approve and holds the amount", ["Moves the money into the merchant's account", "Prints the receipt", "Ends a dispute"], "Money moves later, at settlement."],
    ["risk", "What does 3-D Secure add?", "A check that the buyer really is the cardholder, which can shift fraud liability", ["Faster settlement", "A longer card number", "A replacement for the expiry date"], "The issuer authenticates the buyer, and liability for some fraud can move to the issuer."],
    ["technical", "In tag-length-value data, what does the L stand for?", "Length", ["Level", "Limit", "Label"], "Each item is a tag, then its length, then its value."],
    ["money", "What does gross settlement mean?", "Each payment settles on its own", ["Balances settle together", "Only cards settle", "Settlement happens only at weekends"], "Net settlement is the one that settles the balance of many payments together."],
    ["cards", "What is settlement?", "Money actually moving between banks, after authorisation", ["Checking the card number", "Typing a PIN", "Giving a refund"], "Authorisation is the promise. Settlement is the movement of money."],
    ["risk", "Which pattern looks most like card testing by a fraudster?", "Many small orders in a minute from one device with different cards", ["One order of the usual size", "A returning customer buying again", "A shopper who adds a tip"], "Testing many stolen numbers quickly with tiny amounts is a classic pattern."],
    ["technical", "What is 1F in hexadecimal written in bits?", "00011111", ["00110001", "11110000", "00010001"], "Hex 1 is 0001 and hex F is 1111, so together 0001 1111."],
    ["money", "In an ISO 20022 credit transfer, what is the debtor?", "The party that pays", ["The party that is paid", "The receiving bank", "The currency"], "The debtor pays and the creditor is paid."],
  ].map((q, i) => { const pos = (i * 3 + 1 + Math.floor(i / 4)) % 4, o = q[3].slice(); o.splice(pos, 0, q[2]); return { area: q[0], q: q[1], o, a: pos, right: q[2], why: q[4] }; });
  const AREA = { cards: "Card payment basics", risk: "Risk and disputes", technical: "Technical reading", money: "Money movement" };
  const AREA_PATH = { cards: "foundations", risk: "risk", technical: "developer", money: "analyst" };
  const hits = new Map();

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:14px;margin:12px 0}.pgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}@media(max-width:760px){.pgrid{grid-template-columns:1fr}}.pl{margin:8px 0 0;padding-left:0;list-style:none}.pl li{display:flex;gap:8px;align-items:baseline;padding:4px 0;border-top:1px solid var(--line,#e3e7ef);font-size:14px}.pl .n{width:22px;flex:none;color:#6b5fd6;font-weight:700}.pl .st{margin-left:auto;font-size:12px;color:#1b7a3d;white-space:nowrap}.wrap{overflow-x:auto}.mt td,.mt th{padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);font-size:13px;text-align:center;white-space:nowrap}.mt th:first-child,.mt td:first-child{text-align:left}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.good{color:#1b7a3d}.bad{color:#b3261e}.bar{height:8px;background:#e8eaf3;border-radius:4px;overflow:hidden;margin:4px 0}.bar i{display:block;height:100%;background:#6b5fd6}</style>`;

  function pathsPage() {
    const P = PATHS.map(pathView);
    const cards = P.map((p) => `<div class="card2" id="${esc(p.id)}" data-path="${esc(p.id)}"><span class="tag">${p.courses.length} courses</span> <span class="tag">about ${Math.round(p.minutes / 5) * 5} min</span><h3 style="margin:6px 0 2px">${esc(p.title)}</h3><p class="hint" style="margin:0 0 6px">${esc(p.who)}</p><p>${esc(p.blurb)}</p><p class="hint" data-sum="${esc(p.id)}"></p><ol class="pl">${p.courses.map((c, i) => `<li><span class="n">${i + 1}</span><a href="/academy/${esc(c.id)}">${esc(c.title)}</a><span class="hint">${esc(c.level)}</span><span class="st" data-c="${esc(c.id)}"></span></li>`).join("")}</ol></div>`).join("");
    const cols = P.map((p) => p.id);
    const rows = COURSES.filter((c) => c.status !== "superseded").map((c) => `<tr><td><a href="/academy/${esc(c.id)}">${esc(c.title)}</a></td><td>${esc(c.level)}</td>${PATHS.map((p) => `<td>${p.courses.includes(c.id) ? "&#9679;" : ""}</td>`).join("")}</tr>`).join("");
    const body = `${css}<div class="crumbs"><a href="/academy">Fintech Academy</a> / Learning paths</div><h1>Learning paths</h1>
<p class="lede">There are a lot of courses to choose from. Pick the path that matches your job, take the courses in order, and your progress shows against each one. Not sure where to start? <a href="/academy/placement">Take the 12-question placement test</a>.</p>
<div class="pgrid">${cards}</div>
<h2>Course map</h2><p class="hint">Every course and the paths it belongs to. A dot means the course is part of that path.</p>
<div class="wrap"><table class="mt"><thead><tr><th>Course</th><th>Level</th>${P.map((p) => `<th title="${esc(p.title)}">${esc(p.title.split(" ")[0])}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
<p class="hint">Columns, left to right: ${P.map((p) => esc(p.title)).join(", ")}. Preparing for interviews? Try the <a href="/labs/interview-prep">interview prep lab</a>. Paths are suggestions, not requirements, and certificates are proof of completion rather than accredited qualifications.</p>`;
    const script = `var PATHS=${JSON.stringify(PATHS.map((p) => ({ id: p.id, courses: p.courses })))};
if(Z.hasKey())Z.api('GET','/v1/academy/progress').then(function(r){if(r.status!==200)return;var by={};(r.body.courses||[]).forEach(function(s){by[s.course_id]=s;});
PATHS.forEach(function(p){var done=0,next=null;p.courses.forEach(function(id){var s=by[id],e=document.querySelector('[data-path="'+p.id+'"] [data-c="'+id+'"]');if(!s||!e)return;if(s.complete){done++;e.textContent='Completed';}else{var n=s.lessons_done.length+s.tasks_done;if(n>0)e.textContent='In progress';if(!next)next=id;}});
var sm=document.querySelector('[data-sum="'+p.id+'"]');if(sm)sm.textContent=done+' of '+p.courses.length+' completed'+(done<p.courses.length&&next?'. Next up: '+next.replace(/-/g,' ')+'.':'.');});});`;
    return UI.shell({ title: "Learning paths – Zanboxx Academy", description: "Six role-based sequences through the Zanboxx courses, with a course map and progress shown against each course.", active: "academy", body, script });
  }

  function placementPage() {
    const body = `${css}<div class="crumbs"><a href="/academy">Fintech Academy</a> / Placement test</div><h1>Placement test</h1>
<p class="lede">Twelve short questions across four areas. At the end you get a level and a suggested learning path. Nothing is stored and no account is needed. It is a guide, not an exam.</p>
<div class="card2"><div id="qs"></div><p><button class="primary" type="button" id="go">See my result</button> <span id="cm" class="hint"></span></p></div>
<div class="card2" id="res" hidden></div>
<p class="hint">See all <a href="/academy/paths">learning paths</a> or the full <a href="/academy">course list</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var Q=[];
fetch('/v1/placement/questions').then(function(r){return r.json();}).then(function(b){Q=b.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div style="margin:12px 0"><div><span class="tag">'+Z.esc(q.area)+'</span> '+(i+1)+'. '+Z.esc(q.q)+'</div>'+q.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'</div>';}).join('');}).catch(function(){$('cm').textContent='Could not load the questions.';});
$('go').onclick=function(){var a={},n=0;for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e){a[i]=Number(e.value);n++;}}
if(n<Q.length){$('cm').textContent='Answer all '+Q.length+' questions first ('+n+' answered).';return;}
fetch('/v1/placement/check',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({answers:a})}).then(function(r){return r.json().then(function(b){return {s:r.status,b:b};});}).then(function(x){if(x.s!==200){$('cm').textContent=(x.b.error&&x.b.error.message)||'Something went wrong.';return;}var b=x.b;$('cm').textContent='';
var h='<h2 style="margin-top:0">'+Z.esc(b.level)+' level: '+b.score+' of '+b.total+'</h2><p>'+Z.esc(b.message)+'</p>';
h+=b.areas.map(function(r){return '<div>'+Z.esc(r.name)+': '+r.got+' of '+r.of+'<div class="bar"><i style="width:'+Math.round(100*r.got/r.of)+'%"></i></div></div>';}).join('');
h+='<p><strong>Suggested path:</strong> <a href="/academy/paths#'+Z.esc(b.path.id)+'">'+Z.esc(b.path.title)+'</a>. Start with <a href="/academy/'+Z.esc(b.first_course.id)+'">'+Z.esc(b.first_course.title)+'</a>.</p>';
h+='<details><summary>Answers and reasons</summary>'+b.rows.map(function(r,i){return '<p class="'+(r.correct?'good':'bad')+'">'+(i+1)+'. '+(r.correct?'Correct':'Not quite')+'. '+Z.esc(r.right)+'. '+Z.esc(r.why)+'</p>';}).join('')+'</details>';
$('res').innerHTML=h;$('res').hidden=false;$('res').scrollIntoView();});};`;
    return UI.shell({ title: "Placement test – Zanboxx Academy", description: "Twelve questions to find your level and the learning path that fits you. No account needed.", active: "academy", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/academy/paths") { html(res, 200, pathsPage()); return true; }
      if (m === "GET" && path === "/academy/placement") { html(res, 200, placementPage()); return true; }
      if (m === "GET" && path === "/v1/learning-paths") { send(res, 200, { paths: PATHS.map(pathView) }); return true; }
      if (m === "GET" && path === "/v1/placement/questions") { send(res, 200, { questions: QS.map((x) => ({ area: AREA[x.area], q: x.q, options: x.o })) }); return true; }
      if (m === "POST" && path === "/v1/placement/check") {
        if (ctx.limited(hits, ctx.clientIp(req), 60, 3600e3)) throw bad(429, "rate_limited", "Too many attempts. Try again later.");
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        const per = { cards: [0, 0], risk: [0, 0], technical: [0, 0], money: [0, 0] }; let score = 0;
        const rows = QS.map((x, i) => { const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < 4, ok = answered && v === x.a; per[x.area][1]++; if (ok) { score++; per[x.area][0]++; } return { answered, correct: ok, right: x.right, why: x.why }; });
        const level = score >= 10 ? "Advanced" : score >= 6 ? "Intermediate" : "Beginner";
        let weakest = "cards", low = 2; for (const k of Object.keys(per)) { const r = per[k][0] / per[k][1]; if (r < low) { low = r; weakest = k; } }
        const pid = level === "Beginner" ? "foundations" : AREA_PATH[weakest], p = PATHS.find((x) => x.id === pid);
        const first = byId[level === "Advanced" ? p.courses[Math.min(2, p.courses.length - 1)] : p.courses[0]];
        const message = level === "Beginner" ? "Start from the basics. The foundations path builds the picture step by step." : level === "Intermediate" ? "You know the basics. The path below covers your weakest area first." : "You have a strong base. The path below starts a little further in, at your weakest area.";
        send(res, 200, { score, total: QS.length, level, message, areas: Object.keys(per).map((k) => ({ name: AREA[k], got: per[k][0], of: per[k][1] })), path: { id: p.id, title: p.title }, first_course: { id: first.id, title: first.title }, rows }); return true;
      }
      return false;
    },
  };
};
