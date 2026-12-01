"use strict";
// Evidence matcher, chargeback myths deck and prevention checklist. All cases, items and amounts are invented. Scheme facts carry
// a last-checked date and a non-affiliation notice. Answers are graded on the server; checklist ticks are kept in the browser only.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.cbj = acc.cbj || { did: {} });
  const NOTICE = "Independent explainer, not affiliated with any card scheme. Scheme rules change and acquirers often set stricter limits, so check your acquirer's current rules. Last checked: 1 December 2026.";

  // Each case: claim, title, story, right items [text, why], wrong items [text], note explaining why the wrong ones do not answer the claim.
  const CASES = [
    { claim: "Fraud", title: "A game credit nobody remembers buying", story: "A customer says they never made a 60 euro purchase of in-app credits.", right: [["Record that the customer completed the 3-D Secure check on this payment", "A completed authentication is the strongest answer to a fraud claim and can move liability to the issuer."], ["Two earlier, undisputed payments with the same card, made months before, with the same device and network details", "Earlier undisputed use with matching details shows the same person has been buying here."], ["Login history showing the same device signed in before and after the purchase", "It ties the payment to the account holder's own device."]], wrong: ["A screenshot of your returns policy", "The courier's tracking number", "A copy of the product page", "A friendly apology email from support", "Your company registration certificate"], note: "A returns policy, a product page or a parcel do not show who made the purchase, which is what the claim is about." },
    { claim: "Fraud", title: "The child and the tablet", story: "A parent says a purchase of video credits was not authorised. The account is a family account.", right: [["Device identifier linked to the account for eight months, including this purchase", "A long-standing device link supports that the purchase came from the usual device."], ["Support chat where the account holder asked about the credits afterwards", "Contact about the credits suggests the holder knew of the purchase."], ["Billing name and email that match the card holder", "Matching details support that the account belongs to the card holder."]], wrong: ["Your refund policy", "Server uptime report for that day", "An advertising campaign report", "The product description", "A shipping label"], note: "Policies, reports and descriptions say nothing about who used the account." },
    { claim: "Fraud", title: "A gift sent to someone else", story: "A customer says a gift order shipped to another city was not placed by them.", right: [["Earlier undisputed orders by the same customer sent to the same address", "A history of orders to that address makes a stranger's fraud less likely."], ["Network address of the order matching earlier undisputed orders", "Matching network data links the order to the customer's usual place."], ["Address and security code check results that matched", "Matching checks show the person had the card details they should have."]], wrong: ["The courier company's brochure", "Your privacy policy", "A photograph of the warehouse", "Your terms of delivery", "A list of your opening hours"], note: "Business documents do not link this order to this customer." },
    { claim: "Goods not received", title: "The parcel that never came", story: "A customer says a 120 euro order was never delivered.", right: [["Carrier tracking showing the parcel as delivered", "Tracking gives the dates and the delivery event."], ["Signed or photographed proof of delivery at the order address", "Proof at the right address is the direct answer to non-delivery."], ["Record that the delivery address matches the order address", "It rules out delivery to a wrong place."]], wrong: ["The customer's device details", "A completed authentication record", "Your refund policy", "A product photo", "Your return address"], note: "Who bought it is not in doubt here. The question is whether the parcel arrived." },
    { claim: "Goods not received", title: "The download that never opened", story: "A customer says the digital course they paid for was never available.", right: [["Download or access logs with dates and network address", "Logs show the customer really accessed the product."], ["Delivery log of the email that carried the access link", "It shows the link was sent to the customer."], ["Account activity after the purchase, such as lessons completed", "Use of the product is strong proof it was received."]], wrong: ["A courier tracking number", "A warehouse picking list", "Photos of the packaging", "A signed delivery receipt", "Your shipping rates page"], note: "There was no parcel, so shipping evidence does not apply." },
    { claim: "Goods not received", title: "The booking that did not happen", story: "A customer says the service they booked was never provided.", right: [["Check-in or attendance record showing the visit", "A record made at the time shows the service took place."], ["Messages in which the customer confirmed the date", "They show the booking was agreed and the date was known."], ["Signed booking confirmation", "It proves what was agreed."]], wrong: ["A parcel tracking number", "Your device fingerprint report", "Your cancellation policy", "Your price list", "A photo of the building"], note: "A cancellation policy matters only if the customer cancelled. Here the claim is that the service never took place." },
    { claim: "Goods or services problem", title: "The scratched table", story: "A customer says the table they received was not as shown and has a scratch.", right: [["Product page and photos as they appeared at the time of sale", "They show what you offered."], ["Messages in which you offered a return or replacement", "They show you tried to resolve it."], ["Return and refund policy the customer accepted at checkout", "It shows the terms they agreed to."]], wrong: ["The customer's device identifier", "The authentication record", "Courier tracking that shows delivery", "Network address of the order", "A shipping label"], note: "Delivery and identity are not in dispute. The claim is about quality, so only what you advertised and how you handled the complaint counts." },
    { claim: "Goods or services problem", title: "I cancelled my subscription", story: "A customer says they cancelled but were billed again this month.", right: [["Terms accepted at sign-up, including how to cancel", "They show the agreed way to cancel."], ["Usage logs showing the service was used after the date they say they cancelled", "Use after the date weakens the claim."], ["Renewal reminder emails sent before the charge", "They show the customer was warned."]], wrong: ["A parcel tracking number", "The customer's network address at sign-up", "A photo of your office", "A completed authentication record", "Your company history page"], note: "The claim is about cancellation, so only the terms, the use and the reminders answer it." },
    { claim: "Goods or services problem", title: "The wrong colour", story: "A customer says the jacket arrived in the wrong colour.", right: [["The order record showing the colour that was ordered", "It shows what was bought."], ["Packing record or photo showing which item was shipped", "It shows what was sent."], ["Messages with the customer about the colour", "They show how the complaint was handled."]], wrong: ["Proof the customer's card was authenticated", "The courier's brochure", "Your privacy policy", "A statement of your opening hours", "A device identifier"], note: "Only records of what was ordered, shipped and discussed answer a claim about the item." },
    { claim: "Charged twice", title: "Two charges, one coffee machine", story: "A customer says the same 89 euro order was charged twice.", right: [["Two separate order records with different order numbers", "They show two real purchases."], ["Separate receipts for each payment", "Receipts show what each payment covered."], ["Payment references for each charge", "References let the issuer match each payment."]], wrong: ["The device fingerprint", "Your refund policy", "A photo of the product", "The courier's tracking number for one order", "Your terms of use"], note: "The claim is that it is the same purchase. Only records that show two separate purchases answer it." },
    { claim: "Charged twice", title: "The retry after a timeout", story: "A customer says they were charged twice, but your system retried after a timeout.", right: [["Payment reference showing the second attempt was voided", "It shows only one charge stood."], ["Ledger or settlement line showing a single settled payment", "It shows the money moved once."], ["A short explanation that a temporary hold was released", "It explains the second line on the statement."]], wrong: ["A signed delivery receipt", "The authentication record", "A screenshot of your homepage", "Your cancellation policy", "The customer's email address"], note: "The claim is about how many charges there are. Show what really happened to each attempt." },
    { claim: "Charged twice", title: "I wanted two", story: "A customer says they were charged twice, but they ordered two identical items a week apart.", right: [["Two delivery proofs to the same address on different dates", "They show two shipments."], ["Two distinct orders with different dates", "They show two purchases."], ["Customer message thanking you for the second delivery", "It shows the customer received and accepted both."]], wrong: ["Your return policy", "The device details", "A product photo", "Your company logo", "A list of delivery zones"], note: "Show two purchases and two deliveries, not policies." },
  ];
  const ITEMS_PER = 8;
  const BUILT = CASES.map((c, ci) => {
    const all = [...c.right.map((r) => ({ t: r[0], ok: true, why: r[1] })), ...c.wrong.map((t) => ({ t, ok: false }))];
    const rot = (ci * 3 + 1) % ITEMS_PER, items = all.map((_, j) => all[(j + ITEMS_PER - rot) % ITEMS_PER]);
    return { claim: c.claim, title: c.title, story: c.story, items, note: c.note };
  });

  const MYTHS = [
    ["The issuer has the final say in a dispute.", false, "The issuer decides the first round. The merchant can go on to pre-arbitration and then to the card scheme, which gives a binding ruling. The loser pays a fee."],
    ["The money is taken from the merchant before any evidence is read.", true, "The debit usually happens first. The merchant has to win the case to get the money back."],
    ["A merchant who wins a dispute pays nothing.", false, "A dispute fee is often charged even when the merchant wins, and the merchant spends time on the case."],
    ["Proof of delivery answers any dispute.", false, "Evidence has to fit the claim. Delivery proof does not answer a claim that the customer never made the purchase."],
    ["A refund the merchant gives counts toward the chargeback ratio.", false, "Only chargebacks count. A refund usually avoids the dispute fee and the ratio effect."],
    ["A completed 3-D Secure check can move fraud liability to the issuer.", true, "That is the liability shift. It is why authentication is a strong answer to a fraud claim."],
    ["The merchant gets as long to respond as the scheme gives the acquirer.", false, "The acquirer keeps part of that time for its own work, so the merchant often has one to three weeks."],
    ["A cardholder usually has only a few weeks to dispute a payment.", false, "The normal window is about 120 days, longer for some goods or services still to be delivered."],
    ["Earlier undisputed payments with matching device or network details can help against some fraud claims.", true, "One of the large schemes has a rule for this. It needs at least two earlier undisputed payments with the same card, made months before, with matching details."],
    ["A clear name on the statement can prevent many disputes.", true, "Many disputes begin because the customer does not recognise the charge."],
  ];

  const STAGES = [
    ["Before payment", ["Strong authentication on risky payments", "Address and security code checks", "Rules that slow down unusual bursts", "A statement name customers recognise", "Clear terms shown at checkout"]],
    ["After payment", ["Delivery tracking with proof of delivery", "Clear refund and cancellation terms accepted at checkout", "Keep emails and chat", "Keep login and usage logs for digital goods", "Send a receipt with the order reference"]],
    ["Before the dispute", ["Make refunds quick and easy", "Answer complaints within a day", "Use alert and early-resolution services your acquirer offers", "Show order details to the bank where possible", "Watch your ratio each week"]],
    ["During the dispute", ["Put the due date in a calendar", "Match evidence to the claim", "Reply well before the deadline", "Track wins and losses by reason", "Spot and block repeat abusers"]],
  ];
  function checklistSvg() {
    const W = 760, colW = 170, top = 80, rowH = 56, H = top + 5 * rowH + 50;
    const wrap = (t, n) => { const w = t.split(" "), out = []; let l = ""; for (const x of w) { if ((l + " " + x).trim().length > n) { out.push(l); l = x; } else l = (l + " " + x).trim(); } if (l) out.push(l); return out; };
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif"><title>Chargeback prevention checklist</title><rect width="${W}" height="${H}" fill="#ffffff"/><text x="${W / 2}" y="32" text-anchor="middle" font-size="20" font-weight="bold" fill="#241f4a">Chargeback prevention checklist</text><text x="${W / 2}" y="54" text-anchor="middle" font-size="12" fill="#555">Four stages, one page. Tick the boxes you can say yes to.</text>`;
    STAGES.forEach((stg, i) => {
      const x = 20 + i * (colW + 14);
      s += `<rect x="${x}" y="${top - 14}" width="${colW}" height="${5 * rowH + 20}" rx="10" fill="#f1effc" stroke="#6b5fd6" stroke-width="1.2"/><text x="${x + 10}" y="${top + 6}" font-size="14" font-weight="bold" fill="#241f4a">${esc(stg[0])}</text>`;
      stg[1].forEach((it, j) => {
        const y = top + 22 + j * (rowH - 6);
        s += `<rect x="${x + 10}" y="${y}" width="12" height="12" fill="#fff" stroke="#6b5fd6"/>`;
        wrap(it, 22).slice(0, 3).forEach((ln, k) => { s += `<text x="${x + 30}" y="${y + 10 + k * 13}" font-size="11.5" fill="#333">${esc(ln)}</text>`; });
      });
    });
    return s + `<text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-size="10" fill="#777">Zanboxx - independent explainer, not affiliated with any card scheme</text></svg>`;
  }

  const css = `<style>.card2{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:12px;margin:12px 0}.note{border-left:4px solid #6b5fd6;padding:6px 10px;margin:10px 0}.item{display:block;margin:6px 0;cursor:pointer}.item input{width:auto;margin-right:6px}.good{color:#1b7a3d}.bad{color:#b3261e}.stg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.stg label{display:block;margin:6px 0;font-size:14px}.stg input{width:auto;margin-right:6px}@media(max-width:800px){.stg{grid-template-columns:1fr 1fr}}@media(max-width:520px){.stg{grid-template-columns:1fr}}</style>`;
  const common = (title, desc, body, script) => UI.shell({ title, description: desc, active: "labs", body, script });
  const pre = `function $(i){return document.getElementById(i);}async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}`;

  function matchPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Evidence matcher</div><h1>Evidence matcher</h1>
<p class="lede">Evidence only helps when it answers the claim. For each case, tick the items that would help and leave out the rest. A case counts when you pick every right item and none of the wrong ones. 9 of 12 passes.</p>
<div class="note hint">${esc(NOTICE)}</div><div id="cs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p>
<p class="hint">Related: <a href="/labs/evidence">Evidence pack lab</a>, <a href="/labs/chargeback-journey">Chargeback journey</a>, <a href="/labs/chargeback-myths">Myths deck</a>.</p>`;
    const script = `${pre}var Q=[];
async function load(){var r=await call('GET','/v1/evmatch/cases');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.cases;$('cs').innerHTML=Q.map(function(c,i){return '<div class="card2"><div class="hint">Claim: '+Z.esc(c.claim)+'</div><strong>'+(i+1)+'. '+Z.esc(c.title)+'</strong><p>'+Z.esc(c.story)+'</p>'+c.items.map(function(t,j){return '<label class="item"><input type="checkbox" name="c'+i+'" value="'+j+'"> '+Z.esc(t)+'</label>';}).join('')+'<div id="w'+i+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=0;i<Q.length;i++){a[i+1]=[].slice.call(document.querySelectorAll('input[name=c'+i+']:checked')).map(function(e){return Number(e.value);});}var r=await call('POST','/v1/evmatch/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (9 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+i);if(!w.answered){el.textContent='';return;}el.innerHTML='<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.note)+(w.missed.length?'<br>Missed: '+w.missed.map(function(x){return Z.esc(x);}).join('; '):'')+(w.extra.length?'<br>Would not help: '+w.extra.map(function(x){return Z.esc(x);}).join('; '):'');});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start.';`;
    return common("Evidence matcher – Zanboxx", "Pick the evidence that answers each chargeback claim and leave out what does not.", body, script);
  }
  function mythsPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Chargeback myths</div><h1>Chargeback myths</h1>
<p class="lede">Ten beliefs about chargebacks, some true and some not. Say whether each is true or false. 8 of 10 passes.</p>
<div class="note hint">${esc(NOTICE)}</div><div id="qs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p>
<p class="hint">Related: <a href="/labs/chargeback-journey">Chargeback journey</a>, <a href="/labs/chargeback-checklist">Prevention checklist</a>, <a href="/intelligence/chargeback-myths-busted-explained-simply">Explained simply</a>.</p>`;
    const script = `${pre}var Q=[];
async function load(){var r=await call('GET','/v1/myths/questions');if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}Q=r.body.questions;$('qs').innerHTML=Q.map(function(q,i){return '<div class="card2"><div>'+(i+1)+'. '+Z.esc(q.q)+'</div><label class="item"><input type="radio" name="q'+(i+1)+'" value="1"> True</label><label class="item"><input type="radio" name="q'+(i+1)+'" value="0"> False</label><div id="w'+(i+1)+'" class="hint"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=Q.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=e.value==='1';}var r=await call('POST','/v1/myths/check',{answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': passed':': keep going (8 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));el.innerHTML=w.answered?'<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why):'';});};
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start.';`;
    return common("Chargeback myths – Zanboxx", "Ten true-or-false beliefs about chargebacks, with the real answers.", body, script);
  }
  function checklistPage() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Prevention checklist</div><h1>Chargeback prevention checklist</h1>
<p class="lede">Prevention works at four stages, not one. Tick what you already do. Your ticks stay in this browser only.</p>
<div class="note hint">${esc(NOTICE)} Alert and early-resolution services are offered by some acquirers; ask yours what it supports.</div>
<div class="stg">${STAGES.map((s, i) => `<div class="card2"><strong>${esc(s[0])}</strong>${s[1].map((it, j) => `<label><input type="checkbox" data-k="s${i}_${j}"> ${esc(it)}</label>`).join("")}</div>`).join("")}</div>
<p id="sc" class="hint"></p><p><a href="/chargeback/checklist.svg" download="zanboxx-chargeback-checklist.svg">Download the checklist (SVG)</a> or <a href="/chargeback/checklist.svg" target="_blank" rel="noopener">view it</a>.</p>
<p class="hint">Related: <a href="/labs/chargeback-journey">Chargeback journey</a>, <a href="/labs/chargeback-cost">Cost calculator</a>.</p>`;
    const script = `${pre}var boxes=[].slice.call(document.querySelectorAll('input[data-k]'));var sent=false;
function store(){try{var o={};boxes.forEach(function(b){o[b.getAttribute('data-k')]=b.checked;});localStorage.setItem('zbx_cb_checklist',JSON.stringify(o));}catch(e){}}
try{var s=JSON.parse(localStorage.getItem('zbx_cb_checklist')||'{}');boxes.forEach(function(b){b.checked=!!s[b.getAttribute('data-k')];});}catch(e){}
function score(){var n=boxes.filter(function(b){return b.checked;}).length;$('sc').textContent=n+' of '+boxes.length+' ticked.';if(!sent&&Z.hasKey()){sent=true;Z.api('POST','/v1/chargeback/used',{step:'checklist'});}}
boxes.forEach(function(b){b.onchange=function(){store();score();};});score();`;
    return common("Chargeback prevention checklist – Zanboxx", "A one-page checklist of what prevents chargebacks at four stages, with a downloadable version.", body, script);
  }

  const mythRows = MYTHS.map((x) => ({ q: x[0], a: x[1], why: x[2] }));
  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/evidence-match") { html(res, 200, matchPage()); return true; }
      if (m === "GET" && path === "/labs/chargeback-myths") { html(res, 200, mythsPage()); return true; }
      if (m === "GET" && path === "/labs/chargeback-checklist") { html(res, 200, checklistPage()); return true; }
      if (m === "GET" && path === "/chargeback/checklist.svg") { res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=3600" }); res.end(checklistSvg()); return true; }
      if (!path.startsWith("/v1/evmatch/") && !path.startsWith("/v1/myths/")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/evmatch/cases") { send(res, 200, { cases: BUILT.map((c) => ({ claim: c.claim, title: c.title, story: c.story, items: c.items.map((i) => i.t) })) }); return true; }
      if (m === "POST" && path === "/v1/evmatch/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = BUILT.map((c, i) => {
          const v = b.answers[String(i + 1)], answered = Array.isArray(v) && v.length > 0 && v.every((x) => Number.isInteger(x) && x >= 0 && x < ITEMS_PER);
          const pick = new Set(answered ? v : []), missed = c.items.filter((it, j) => it.ok && !pick.has(j)), extra = c.items.filter((it, j) => !it.ok && pick.has(j));
          const ok = answered && !missed.length && !extra.length; if (ok) correct++;
          return { answered, correct: ok, note: answered ? c.note + (missed.length ? " " + missed.map((x) => x.why).join(" ") : "") : undefined, missed: answered ? missed.map((x) => x.t) : [], extra: answered ? extra.map((x) => x.t) : [] };
        });
        const passed = correct >= 9; t.did.match_checked = true; if (passed) t.did.match_pass = true; save(acc);
        send(res, 200, { correct, total: BUILT.length, passed, rows }); return true;
      }
      if (m === "GET" && path === "/v1/myths/questions") { send(res, 200, { questions: mythRows.map((x) => ({ q: x.q })) }); return true; }
      if (m === "POST" && path === "/v1/myths/check") {
        const b = await readBody(req); if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = mythRows.map((x, i) => { const v = b.answers[String(i + 1)], answered = typeof v === "boolean", ok = answered && v === x.a; if (ok) correct++; return { answered, correct: ok, why: answered ? x.why : undefined }; });
        const passed = correct >= 8; t.did.myths_checked = true; if (passed) t.did.myths_pass = true; save(acc);
        send(res, 200, { correct, total: mythRows.length, passed, rows }); return true;
      }
      return false;
    },
  };
};
