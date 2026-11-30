"use strict";
// Troubleshooting casebook: 24 invented traces in four decks, each with a "what went wrong?" question, plus a downloadable
// troubleshooting flowchart (SVG). All identifiers, numbers and log lines are made up for the lab. No card data is involved.

module.exports = function ({ html, ctx, UI, esc }) {
  const { send, bad, readBody, save } = ctx;
  const st = (acc) => (acc.casebook = acc.casebook || { did: {} });

  // [title, trace lines, question, correct option, three wrong options, explanation]
  const DECKS = [
    { id: "a", title: "Responses and retries", blurb: "Timeouts, repeats, reversals and webhooks.", cases: [
      ["Charged twice after a timeout", ["10:02:11.040 POST /v1/payments request_id=ord-8841-a amount=4200", "10:02:16.041 client: no response after 5000 ms, giving up", "10:02:16.300 POST /v1/payments request_id=ord-8841-b amount=4200", "10:02:16.910 201 approved SBX-2000 id=pay_71", "10:02:17.200 gateway: ord-8841-a was approved as pay_70 at 10:02:12.100"], "Why does the customer have two charges?", "The retry used a new request id, so it was treated as a second payment instead of a repeat of the first", ["The gateway ignores request ids on amounts this small", "The first request never reached the gateway", "The five second timeout is too long for the gateway"], "A request id is how you say 'this is the same attempt'. After a timeout, retry with the SAME id so the gateway can return the original result instead of creating a second payment."],
      ["The endless retry", ["09:15:00 pay_a41 declined SBX-4051 (not enough funds)", "09:15:01 retry 1 declined SBX-4051", "09:15:03 retry 2 declined SBX-4051", "09:15:07 retry 3 declined SBX-4051", "09:15:15 retry 4 declined SBX-4051"], "What is wrong with this retry policy?", "It retries a decline that will not change; it should stop and ask the customer for another way to pay", ["The waits between retries should be shorter", "Each retry should use a different currency", "It should keep retrying for at least an hour"], "Some declines are final for now. Repeating them adds load, can look like card testing, and annoys the cardholder. Retry only failures that may clear, such as a timeout."],
      ["The reversal nobody matched", ["14:20:01 auth request trace=000412 amount=1900", "14:20:31 no response, terminal sends reversal", "14:20:31 reversal original_trace=000411", "14:20:32 host: reversal rejected, no matching original", "14:20:40 late auth response approved trace=000412"], "Why was the reversal rejected?", "It quoted original trace 000411, but the original request used 000412", ["Reversals are not allowed within 60 seconds of a sale", "The host had already settled the sale", "The amount field was missing"], "A reversal must point at the original request exactly. Store the trace number you sent, not a guess, so you can undo the right message."],
      ["The late approval", ["16:05:00.0 terminal sends sale 2500", "16:05:30.0 terminal timer expires, prints DECLINED", "16:05:34.2 host response arrives: approved", "16:05:34.3 terminal: response for a closed transaction, ignored"], "What is the right next step?", "Treat the late approval as unknown and send a reversal so the customer is not charged for a sale the terminal declined", ["Ignore it, because the terminal already printed a result", "Send the same sale again to confirm", "Wait for the settlement to fix it"], "A response after your timeout still means money may have moved. Never just drop it: reverse it, then reconcile."],
      ["Same id, different amount", ["11:00:00 POST /v1/payments request_id=cart-77 amount=1000 -> 201 pay_5", "11:03:12 POST /v1/payments request_id=cart-77 amount=1500 -> 409 duplicate_request", "11:03:12 message: request_id already used with a different body"], "What happened?", "A request id was reused for a different payment; ids are for one attempt only", ["The gateway is overloaded and rejects every second call", "The customer's card changed between calls", "409 means the first payment was declined"], "Reuse an id only for an exact retry. A changed cart needs a new id, otherwise the gateway cannot tell a mistake from a repeat."],
      ["Webhooks in the wrong order", ["12:00:03 received payment.refunded (event created 12:00:02)", "12:00:05 received payment.succeeded (event created 11:59:40)", "12:00:05 order status set to: succeeded", "12:30:00 support: refunded order shows as paid"], "Why does the order show as paid?", "Webhooks can arrive out of order and the handler trusted arrival order instead of the event time or state progression", ["The refund webhook was sent twice", "The succeeded event should have been ignored always", "Webhooks are always delivered in order, so the gateway is at fault"], "Order the events by their own timestamp or by state, and never move an order backwards from refunded to paid."],
    ] },
    { id: "b", title: "Chip and PIN style traces", blurb: "Counters, keys, PIN tries and fallbacks (simplified, invented data).", cases: [
      ["The counter that repeated", ["host: card seq=0012 cryptogram check OK", "host: card seq=0012 cryptogram check OK (second time)", "host: decline - counter not above last seen (0012)"], "What is the most likely cause?", "The same transaction data was replayed; a real card's counter always goes up", ["The card ran out of balance", "The host clock is slow", "Cryptograms are only valid for an hour"], "A counter that does not move forward is a replay signal. Hosts remember the highest value seen and reject repeats."],
      ["Everything fails after the key roll", ["09:00 host: key version 02 activated", "09:07 batch 7 cards: cryptogram check failed (key v01 on card)", "09:08 batch 8 cards: cryptogram check OK (key v02 on card)"], "What explains the failures?", "The host now checks with key version 02 while batch 7 cards still hold version 01", ["Batch 7 cards were cloned", "The terminals sent amounts in the wrong format", "The network dropped half of the messages"], "Key changes need an overlap: keep the old version available until every card using it has expired or been replaced."],
      ["Declined with no network", ["terminal: link down, offline allowed", "card: offline approvals in a row = 5, limit = 5", "card: asks to go online", "terminal: cannot go online, result: declined"], "Why was the sale declined?", "The card reached its consecutive offline limit and insisted on an online check the terminal could not make", ["Offline sales are never allowed", "The terminal ran out of paper", "The PIN was entered wrongly"], "Cards cap how many offline approvals can follow each other. Once the limit is reached an online check is required."],
      ["PIN blocked", ["card: PIN tries left = 3", "entry 1 wrong -> tries left 2", "entry 2 wrong -> tries left 1", "entry 3 wrong -> tries left 0, PIN blocked", "entry 4: rejected by card, nothing sent to host"], "Where did the decision to stop come from?", "From the card's own try counter; the host never saw the fourth attempt", ["From the host, which saw four wrong PINs", "From the terminal's screen timeout", "From the acquirer's daily limit"], "The card counts PIN tries itself. A blocked PIN needs the issuer's help, not another attempt at the terminal."],
      ["Fallback to the stripe", ["chip read failed 3 times (contacts dirty)", "terminal falls back to stripe read", "entry mode=fallback, chip-capable flag=yes", "host: declined, chip card read by stripe"], "Why might the host decline?", "A fallback read gives weaker evidence than a chip read, so many issuers decline it", ["Stripes cannot carry a card number", "The host dislikes the terminal's brand", "The amount was above the stripe limit"], "Fix the reader or card rather than encouraging fallback. It is the easiest path for fraud, so issuers treat it with suspicion."],
      ["The terminal that overruled the card", ["card: first decision = decline offline", "terminal: risk check passed, asks card to approve", "card: decision cannot be changed upward", "result: declined"], "What rule was hit?", "A terminal may keep or tighten the card's answer, but cannot turn a decline into an approval", ["The card was expired", "The terminal skipped the PIN step", "The host forbids risk checks"], "The card's decision can only move toward decline (approve, then go online, then decline), never the other way."],
    ] },
    { id: "c", title: "Messages and data", blurb: "Lengths, bitmaps, characters, amounts and dates.", cases: [
      ["Everything after the header is wrong", ["prefix: 0072 (declared length 72)", "bytes after prefix: 76 (type 4 + bitmap 16 + data 56)", "parser: field 2 length 53 -> invalid", "sender note: length counts only bitmap and data"], "What is the mistake?", "The length left out the 4 byte message type, so every later read is off by 4", ["The bitmap is too long", "The sender used the wrong currency", "The prefix should always be zero"], "Agree what the length counts. If it differs between sender and receiver, everything shifts and the first error appears far from the cause."],
      ["The missing field 39", ["bitmap announces fields: 2 3 4 11 39", "data present for fields: 2 3 4 11", "parser: ran out of data reading field 39"], "What went wrong?", "The bitmap says field 39 is present but the sender did not include it", ["Field 11 is too long", "The message type is unknown", "The host is slow"], "Bitmap and data must match one to one. Compare the announced fields with the fields you can actually find."],
      ["The 125.00 that should be 12,500", ["amount field: 000000012500", "currency: 392 (no minor units)", "display: 125.00", "customer paid: 12,500 units"], "Why is the display wrong?", "The currency has no decimals, but the display assumed two", ["The amount is too long to display", "The currency code is invalid", "The amount was multiplied by 100 by the host"], "Look up the currency's exponent before formatting. Never hard code two decimals."],
      ["Digits turn into symbols", ["terminal sends text 31 32 33 34 (digits in ASCII)", "host log shows 4 unprintable characters", "host expects: EBCDIC (digits F0 to F9)"], "What is the cause?", "A character set mismatch: ASCII bytes read as EBCDIC", ["The digits were encrypted twice", "The host dropped the high bits", "The terminal sent letters instead of digits"], "Same bytes, different meaning. Check the agreed character set and convert at the boundary."],
      ["The short terminal id", ["field 41 (fixed length 8) value: SHOP07 (6 characters)", "parser: field 41 consumed 2 bytes of field 42", "field 42 now reads: 1234 (expected 001234)"], "What is the fix?", "Pad the fixed length field to its full length (usually with spaces) so later fields line up", ["Remove field 42", "Send the id in lower case", "Add a decimal point"], "Fixed length means exactly that many bytes. A short value silently steals bytes from the next field."],
      ["The day that moved", ["terminal local time: 28 Nov 00:20 (UTC+1)", "host stamp: 27 Nov 23:20 (UTC)", "merchant report: sale expected on the 28th", "host batch: sale listed on the 27th"], "Why do the dates disagree?", "The host stamps in UTC while the merchant reads local time, so the sale falls on different days", ["The sale was made twice", "The batch is broken", "The terminal clock is wrong by one day"], "Always say which time zone a timestamp uses. Near midnight, a one hour difference moves a sale to another day."],
    ] },
    { id: "d", title: "Authentication, settlement and disputes", blurb: "Proof of authentication, money movement and deadlines.", cases: [
      ["Approved, then lost the dispute", ["3DS result: U (authentication unavailable)", "payment: approved SBX-2000", "30 days later: dispute reason fraud", "outcome: lost, no liability shift"], "Why did the merchant lose?", "Authentication was unavailable, so there was no proof of it and the approval did not shift liability", ["Approved payments cannot be disputed", "The dispute was filed on a weekend", "The merchant refunded too early"], "An approval and an authentication are different things. Only a completed authentication moves liability."],
      ["Stuck in pending", ["10:00:00 challenge shown to customer", "10:02:40 no completion event", "10:05:00 status: abandoned", "order status: pending, customer says nothing happened"], "What is the state of the payment?", "The customer left the challenge, so the payment was never authenticated and nothing was charged", ["The payment is approved but not shown yet", "The bank is holding the funds", "The card was blocked"], "Treat an abandoned challenge as an incomplete checkout. Offer to try again rather than waiting."],
      ["Payout shorter than expected", ["expected payout: 1000.00", "sales: +1000.00", "held for open dispute dsp_31: -120.00", "payout: 880.00"], "Why is the payout lower?", "The disputed amount is held until the dispute is decided", ["A fee was charged twice", "The payout was cut by a daily limit", "Refunds are always taken first"], "Open disputes tie up money. Read the payout line by line, not just the total."],
      ["Void after settlement", ["day 1: sale pay_88 approved", "day 2: batch closed, pay_88 included", "day 3: POST void pay_88 -> 422 already settled"], "What should be done instead?", "Refund it, because a settled payment can no longer be voided", ["Wait a day and void again", "Close the batch again", "Delete the payment from the report"], "A void cancels before money moves. After settlement you need a refund, which is a new movement of money."],
      ["Evidence one day late", ["dispute dsp_12 due_by: 5 Dec 23:59", "6 Dec 08:10: evidence submitted", "result: lost, reason no_response"], "Why was the dispute lost?", "The response deadline had passed, and deadlines are strict", ["The evidence was too long", "Evidence can only be sent by post", "The cardholder withdrew the claim"], "Put the due date in your calendar the day the dispute arrives. Late evidence is usually not read."],
      ["The payment counted twice", ["batch bch_1: pay_91 5000, pay_92 1200", "batch bch_2: pay_91 5000, pay_93 800", "funding total: 12000 (expected 7000)"], "What explains the extra 5000?", "pay_91 appears in two batch files and is counted twice", ["pay_92 was refunded", "The batch cutoff is in the wrong zone", "Fees are added after funding"], "Reconcile by payment id. A duplicate line should be removed before money moves, not discovered afterwards."],
    ] },
    { id: "e", title: "PINs and keys", blurb: "Offsets, key versions, translations and try counters (toy model, invented data).", cases: [
      ["Every PIN fails after the key change", ["08:00 issuer: verification key version 2 activated", "08:03 card batch 41 (issued under version 1): PIN check failed, 220 of 220", "08:04 card batch 52 (issued under version 2): PIN check OK", "audit: batch 41 offsets were created from natural PINs under version 1"], "Why do batch 41 PINs fail?", "The natural PIN is now derived with a different key version than the one the offsets were created under", ["Batch 41 customers all typed their PINs wrongly", "Offsets expire after 30 days", "The terminals sent the card number in the wrong field"], "An offset only makes sense together with the key that produced the natural PIN. Change the key version and every old offset points at the wrong value, so keep the old version until those cards are reissued."],
      ["The block translated twice", ["switch: block under TK arrives, translate TK to SK: OK", "switch retry after timeout: translate TK to SK again on the already translated block", "module: PIN length nibble 11, invalid", "result: PIN block error"], "What went wrong?", "The retry used the terminal key on a block that was already under the switch key", ["The PIN had too many digits", "The switch key had expired", "The terminal sent two blocks"], "Track which key a block is under. A retry must start from the original block or skip the translation, never apply the same source key twice."],
      ["Same PIN, same block", ["card A (pan ...1111) PIN 2580: block 5B1F0D...", "card B (pan ...2222) PIN 2580: block 5B1F0D...", "analyst: identical blocks for identical PINs"], "What weakness does this show?", "The block was not mixed with the card number, so equal PINs give equal blocks and patterns can be spotted", ["The PIN is too short", "Both cards share a key version", "The terminal clock is wrong"], "Mixing the card number into the block means the same PIN looks different on every card. Without it, an attacker can group customers by PIN."],
      ["Three tries on every channel", ["ATM counter for card: 0 of 3 used", "attacker: 3 wrong PINs at the ATM, card blocked at ATM", "POS counter for same card: 0 of 3 used", "attacker: 3 more wrong PINs at a shop terminal"], "What is the design fault?", "Try counters are kept separately per channel instead of once at the issuer", ["The limit of 3 is too high", "The shop terminal should have a PIN pad", "The ATM should accept only chip cards"], "A card has one PIN, so it needs one counter held where the PIN is checked. Separate counters multiply the number of guesses."],
      ["The PIN in the log", ["DEBUG 14:02:11 verify request pan=...1111 pin=2580", "DEBUG 14:02:11 module response: match", "note: debug level was left on after a test"], "What is the problem?", "A clear PIN was written to a log, which must never happen, even in tests", ["The PIN matched, so nothing is wrong", "The log level is too low", "The card number should be shown in full"], "Clear PINs may exist only inside secure hardware. Anything that can appear in a log, a trace or a screenshot must not contain one."],
      ["The customer changed their PIN", ["10 Nov: customer sets new PIN at the bank app", "11 Nov: new PIN typed at ATM: decline, PIN mismatch, tries 1 of 3", "11 Nov: old PIN typed at ATM: approved", "issuer note: offset record dated 2 Mar"], "Why does the old PIN still work?", "The stored offset was not updated when the customer changed their PIN", ["The ATM keeps a copy of the old PIN", "The new PIN was too short", "The block was cached"], "Changing a PIN means working out and storing a new offset. If the old one stays, the old PIN is what the module checks."],
    ] },
  ];

  // Correct answers are stored first; build the shown order deterministically so the right answer is not always in one spot.
  function built(deckIdx) {
    return DECKS[deckIdx].cases.map((c, i) => {
      const pos = (deckIdx * 2 + i * 3 + 1) % 4, opts = c[4].slice();
      opts.splice(pos, 0, c[3]);
      return { title: c[0], trace: c[1], q: c[2], options: opts, answer: pos, why: c[5] };
    });
  }
  const BUILT = DECKS.map((d, i) => built(i));
  const deckIndex = (id) => DECKS.findIndex((d) => d.id === id);

  const STEPS = [
    ["1. Name the message", "Which message failed, and in which direction? Request, response, reversal, notification."],
    ["2. Read the outcome", "Look up the result code. Is it final, retryable, or unknown?"],
    ["3. Check the timing", "Did anything time out? A late answer means the result is unknown."],
    ["4. Match ids and counters", "Request id, trace number, counters. Do the two sides quote the same ones?"],
    ["5. Check data shape", "Lengths, fixed fields, bitmap, characters, currency exponent, time zone."],
    ["6. Check keys and proof", "Key version, cryptogram, authentication result, replay signs."],
    ["7. Check the state", "Authorised, settled, voided, disputed? Which actions are still allowed?"],
    ["8. Act and write it down", "Retry the same id, reverse, refund, or stop. Record cause and fix."],
  ];
  function flowSvg() {
    const W = 560, bh = 70, gap = 26, top = 70, H = top + STEPS.length * (bh + gap) + 30;
    const wrap = (t) => { const w = t.split(" "), out = []; let l = ""; for (const x of w) { if ((l + " " + x).trim().length > 58) { out.push(l); l = x; } else l = (l + " " + x).trim(); } if (l) out.push(l); return out; };
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Arial, Helvetica, sans-serif"><title>Payment troubleshooting flowchart</title><rect width="${W}" height="${H}" fill="#ffffff"/><text x="${W / 2}" y="34" text-anchor="middle" font-size="20" font-weight="bold" fill="#241f4a">Troubleshooting flowchart</text><text x="${W / 2}" y="54" text-anchor="middle" font-size="12" fill="#555">Work top to bottom. Stop as soon as one step explains the symptom.</text>`;
    s += `<defs><marker id="ar" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto"><path d="M0,0 L10,4 L0,8 z" fill="#6b5fd6"/></marker></defs>`;
    STEPS.forEach((st2, i) => {
      const y = top + i * (bh + gap);
      s += `<rect x="30" y="${y}" width="${W - 60}" height="${bh}" rx="10" fill="#f1effc" stroke="#6b5fd6" stroke-width="1.5"/><text x="46" y="${y + 24}" font-size="15" font-weight="bold" fill="#241f4a">${esc(st2[0])}</text>`;
      wrap(st2[1]).forEach((ln, j) => { s += `<text x="46" y="${y + 44 + j * 15}" font-size="12.5" fill="#333">${esc(ln)}</text>`; });
      if (i < STEPS.length - 1) s += `<line x1="${W / 2}" y1="${y + bh}" x2="${W / 2}" y2="${y + bh + gap - 2}" stroke="#6b5fd6" stroke-width="2" marker-end="url(#ar)"/>`;
    });
    return s + `<text x="${W / 2}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#777">Zanboxx casebook - test environment, fictional examples</text></svg>`;
  }

  const css = `<style>.deck{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.deck button.on{background:#6b5fd6;color:#fff}.case{border:1px solid var(--line,#e3e7ef);border-radius:10px;padding:12px;margin:12px 0}.trace{background:#14122b;color:#e9e6ff;padding:10px;border-radius:8px;font-family:ui-monospace,Menlo,monospace;font-size:13px;overflow-wrap:anywhere;white-space:pre-wrap;margin:8px 0}.opt{display:block;margin:6px 0;cursor:pointer}.opt input{width:auto;margin-right:6px}.good{color:#1b7a3d}.bad{color:#b3261e}.why{margin-top:6px}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Troubleshooting casebook</div><h1>Troubleshooting casebook</h1>
<p class="lede">Real problems rarely announce themselves. Each case shows a short trace from an invented system and asks what went wrong. Five decks of six cases; five right in a deck passes it. All data is made up.</p>
<div class="panel"><strong>Take the flowchart with you</strong><p class="hint">A one page checklist of the order to look at things in. <a href="/casebook/flowchart.svg" download="zanboxx-troubleshooting-flowchart.svg">Download the flowchart (SVG)</a> or <a href="/casebook/flowchart.svg" target="_blank" rel="noopener">view it</a>.</p></div>
<div class="deck" id="dk"></div><div id="cs"></div><p><button class="primary" type="button" id="go">Check answers</button> <span id="cm" class="hint"></span></p>
<p class="hint">Related: <a href="/academy/troubleshooting-casebook">Troubleshooting course</a>, <a href="/labs/messages">Messaging explorer</a>, <a href="/decline-codes">Decline codes</a>.</p>`;
    const script = `function $(i){return document.getElementById(i);}var DECKS=[],CUR='a',CASES=[];
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
function tabs(){$('dk').innerHTML=DECKS.map(function(d){return '<button type="button" data-d="'+d.id+'" class="'+(d.id===CUR?'on':'')+'">'+Z.esc(d.title)+(d.passed?' (passed)':'')+'</button>';}).join('');[].slice.call($('dk').querySelectorAll('button')).forEach(function(b){b.onclick=function(){CUR=b.getAttribute('data-d');load();};});}
async function load(){var r=await call('GET','/v1/casebook?deck='+CUR);if(r.status!==200){$('cm').textContent=Z.msg(r)||'Create a test key to start.';return;}DECKS=r.body.decks;CASES=r.body.cases;tabs();$('cm').textContent='';
$('cs').innerHTML=CASES.map(function(c,i){return '<div class="case" id="c'+(i+1)+'"><strong>Case '+(i+1)+': '+Z.esc(c.title)+'</strong><div class="trace">'+Z.esc(c.trace.join(String.fromCharCode(10)))+'</div><div>'+Z.esc(c.q)+'</div>'+c.options.map(function(o,j){return '<label class="opt"><input type="radio" name="q'+(i+1)+'" value="'+j+'"> '+Z.esc(o)+'</label>';}).join('')+'<div class="why" id="w'+(i+1)+'"></div></div>';}).join('');}
$('go').onclick=async function(){var a={};for(var i=1;i<=CASES.length;i++){var e=document.querySelector('input[name=q'+i+']:checked');if(e)a[i]=Number(e.value);}var r=await call('POST','/v1/casebook/check',{deck:CUR,answers:a});if(r.status!==200){$('cm').textContent=Z.msg(r);return;}$('cm').textContent=r.body.correct+' of '+r.body.total+(r.body.passed?': deck passed':': keep going (5 needed)');r.body.rows.forEach(function(w,i){var el=$('w'+(i+1));if(!w.answered){el.innerHTML='';return;}el.innerHTML='<span class="'+(w.correct?'good':'bad')+'">'+(w.correct?'Right. ':'Not quite. ')+'</span>'+Z.esc(w.why);});load2();};
async function load2(){var r=await call('GET','/v1/casebook?deck='+CUR);if(r.status===200){DECKS=r.body.decks;tabs();}}
if(Z.hasKey())load();else $('cm').textContent='Create a test key to start.';`;
    return UI.shell({ title: "Troubleshooting casebook – Zanboxx", description: "Read short traces from invented systems and work out what went wrong. Five decks of six cases, plus a troubleshooting flowchart.", active: "labs", body, script });
  }

  return {
    async handle(req, res, path, m) {
      if (m === "GET" && path === "/labs/casebook") { html(res, 200, page()); return true; }
      if (m === "GET" && path === "/casebook/flowchart.svg") { res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=3600" }); res.end(flowSvg()); return true; }
      if (!path.startsWith("/v1/casebook")) return false;
      const acc = ctx.authed(req), t = st(acc);
      if (m === "GET" && path === "/v1/casebook") {
        const u = new URL(req.url, "http://x"), id = u.searchParams.get("deck") || "a", di = deckIndex(id);
        if (di < 0) throw bad(404, "not_found", "Unknown deck");
        send(res, 200, { decks: DECKS.map((d) => ({ id: d.id, title: d.title, blurb: d.blurb, cases: d.cases.length, passed: !!t.did["deck_" + d.id] })), cases: BUILT[di].map((c) => ({ title: c.title, trace: c.trace, q: c.q, options: c.options })) });
        return true;
      }
      if (m === "POST" && path === "/v1/casebook/check") {
        const b = await readBody(req), di = deckIndex(String(b.deck || ""));
        if (di < 0) throw bad(400, "invalid_request", "deck must be a, b, c, d or e");
        if (!b.answers || typeof b.answers !== "object") throw bad(400, "invalid_request", "answers must be an object");
        let correct = 0;
        const rows = BUILT[di].map((c, i) => {
          const v = b.answers[String(i + 1)], answered = Number.isInteger(v) && v >= 0 && v < 4, ok = answered && v === c.answer;
          if (ok) correct++;
          return { answered, correct: ok, why: answered ? c.why : undefined, answer_index: answered ? c.answer : undefined };
        });
        const passed = correct >= 5;
        t.did.checked = true; if (passed) t.did["deck_" + DECKS[di].id] = true; if (correct === rows.length) t.did.perfect = true;
        save(acc);
        send(res, 200, { deck: DECKS[di].id, correct, total: rows.length, passed, rows });
        return true;
      }
      return false;
    },
  };
};
