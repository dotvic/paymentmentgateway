"use strict";
// Illustrative diagrams for lessons, drawn in code as small self-contained SVG files. Original artwork in the site palette, no logos or
// brand marks, and an opaque panel so they read in light and dark mode. Served at /diagrams/<slug>.svg and embedded in lessons with
// the image syntax ![caption](/diagrams/slug.svg "long description").
const FONT = 'ui-rounded, "Avenir Next", "Trebuchet MS", system-ui, -apple-system, "Segoe UI", sans-serif';
const X = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const STYLE = `<style>.bg{fill:#fff;stroke:#eadfcb;stroke-width:2}.t{font-family:${FONT};fill:#241a3d}.m{fill:#5f5578}.k{fill:#fff7ec;stroke:#6a3df0;stroke-width:2.5}.p{fill:#efe9ff;stroke:#6a3df0;stroke-width:2.5}.s{fill:#ffe9ae;stroke:#c98f00;stroke-width:2.5}.g{fill:#cff5e9;stroke:#1b9e7a;stroke-width:2.5}.ln{stroke:#241a3d;stroke-width:2.5;fill:none}.dash{stroke-dasharray:8 7}.ah{fill:#241a3d}.badge{fill:#6a3df0}.bt{fill:#fff}@media (prefers-color-scheme:dark){.bg{fill:#1d1440;stroke:#3a2d66}.t{fill:#f3ecff}.m{fill:#c9bee6}.k{fill:#2a1f55;stroke:#a58bff}.p{fill:#33266b;stroke:#a58bff}.s{fill:#4a3a10;stroke:#ffc23d}.g{fill:#0f3f33;stroke:#2fd1a4}.ln{stroke:#f3ecff}.ah{fill:#f3ecff}.badge{fill:#a58bff}.bt{fill:#1d1440}}</style>`;
const DEFS = '<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="ah"/></marker></defs>';
const text = (x, y, s, o = {}) => `<text x="${x}" y="${y}" class="t${o.m ? " m" : ""}" font-size="${o.size || 22}" font-weight="${o.bold ? 700 : 400}" text-anchor="${o.anchor || "middle"}">${X(s)}</text>`;
const lines = (x, y, arr, o = {}) => arr.map((s, i) => text(x, y + i * (o.lh || 26), s, i === 0 && o.boldFirst ? Object.assign({}, o, { bold: true }) : Object.assign({}, o, { bold: false }))).join("");
const box = (x, y, w, h, cls, arr, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" class="${cls}"/>` + lines(x + w / 2, y + (h - (arr.length - 1) * (o.lh || 26)) / 2 + 7, arr, Object.assign({ boldFirst: true }, o));
const line = (d, o = {}) => `<path d="${d}" class="ln${o.dash ? " dash" : ""}"${o.end === false ? "" : ' marker-end="url(#a)"'}${o.start ? ' marker-start="url(#a)"' : ""}/>`;
const badge = (x, y, n) => `<circle cx="${x}" cy="${y}" r="16" class="badge"/><text x="${x}" y="${y + 6}" class="t bt" font-size="18" font-weight="700" text-anchor="middle">${n}</text>`;
const wrap = (w, h, title, desc, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="ti de"><title id="ti">${X(title)}</title><desc id="de">${X(desc)}</desc>${STYLE}${DEFS}<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="20" class="bg"/>${body}</svg>`;

const D = {};

D["four-party-model"] = wrap(720, 470, "The four-party model", "A card network sits at the top. Below it, the acquirer (the merchant's bank) is on the left and the issuer (the cardholder's bank) on the right. At the bottom the merchant is on the left and the cardholder on the right. The cardholder pays the merchant with a card, the merchant sends the request to the acquirer, the acquirer sends it through the network to the issuer, and the issuer links back to the cardholder's account. Interchange flows from the acquirer to the issuer.",
  box(210, 24, 300, 74, "s", ["Card network", "rules and message routing"], { size: 22 }) +
  box(30, 170, 220, 84, "g", ["Acquirer", "merchant's bank"]) + box(470, 170, 220, 84, "p", ["Issuer", "cardholder's bank"]) +
  box(30, 350, 220, 84, "g", ["Merchant", "sells goods"]) + box(470, 350, 220, 84, "p", ["Cardholder", "owns the card"]) +
  line("M140,170 L140,70 L210,61", {}) + line("M580,170 L580,70 L510,61", { end: false }) +
  line("M140,350 L140,256") + line("M580,256 L580,350") +
  line("M250,392 L470,392", { start: true }) +
  line("M250,212 L470,212", { dash: true }) +
  text(360, 196, "interchange fee", { size: 18, m: true }) + text(360, 236, "acquirer pays issuer", { size: 18, m: true }) +
  text(360, 376, "pays with card", { size: 18, m: true }) + text(360, 416, "goods and services", { size: 18, m: true }) +
  text(80, 300, "request", { size: 18, m: true, anchor: "start" }) + text(600, 300, "account", { size: 18, m: true, anchor: "start" }) +
  badge(120, 118, 2) + badge(600, 118, 3) + badge(340, 392 - 44, 1));

D["authorisation-route"] = wrap(720, 440, "The authorisation route", "Six steps. The shopper enters card details, the merchant site builds the request, the payment gateway formats and sends it, the acquirer's processor receives it, the card network routes it, and the issuer decides. The answer returns along the same route, usually in one to three seconds.",
  box(20, 36, 190, 86, "k", ["Shopper", "enters card details"], { size: 20 }) + box(265, 36, 190, 86, "k", ["Merchant site", "builds the request"], { size: 20 }) + box(510, 36, 190, 86, "k", ["Gateway", "formats and sends"], { size: 20 }) +
  box(510, 206, 190, 86, "g", ["Acquirer", "processor receives"], { size: 20 }) + box(265, 206, 190, 86, "s", ["Card network", "routes by BIN"], { size: 20 }) + box(20, 206, 190, 86, "p", ["Issuer", "decides yes or no"], { size: 20 }) +
  line("M210,79 L265,79") + line("M455,79 L510,79") + line("M605,122 L605,206") + line("M510,249 L455,249") + line("M265,249 L210,249") +
  badge(36, 36, 1) + badge(281, 36, 2) + badge(526, 36, 3) + badge(526, 206, 4) + badge(281, 206, 5) + badge(36, 206, 6) +
  line("M115,292 L115,340 L605,340 L605,300", { dash: true, end: false }) + `<path d="M605,300 L605,330" class="ln dash" fill="none"/>` +
  text(360, 332, "the answer returns the same way", { size: 20, m: true }) +
  text(360, 392, "usually 1 to 3 seconds. If the answer is lost, the result is unknown.", { size: 19, m: true }));

D["payment-timeline"] = wrap(720, 420, "Authorise, capture, clear, settle", "Four stages on a timeline. Authorise on day 0: the issuer approves and holds the amount. Capture on day 0 or later: the merchant collects what was held. Clear on day 0 to 1: the banks record who owes whom. Settle on day 1 to 3: money moves and the merchant is paid. Money has moved only at the last stage.",
  `<path d="M60,100 L660,100" class="ln"/>` + [100, 270, 440, 610].map((x, i) => badge(x, 100, i + 1)).join("") +
  [["Authorise", "Day 0"], ["Capture", "Day 0 or later"], ["Clear", "Day 0 to 1"], ["Settle", "Day 1 to 3"]].map((a, i) => text([100, 270, 440, 610][i], 50, a[0], { size: 25, bold: true }) + text([100, 270, 440, 610][i], 78, a[1], { size: 17, m: true })).join("") +
  [["Issuer says", "yes and holds", "the amount"], ["Merchant", "collects what", "was held"], ["Banks record", "who owes", "whom"], ["Money moves,", "merchant is", "paid"]].map((a, i) => `<rect x="${[25, 195, 365, 535][i]}" y="140" width="150" height="112" rx="16" class="${i === 3 ? "g" : "k"}"/>` + lines([100, 270, 440, 610][i], 180, a, { size: 19, lh: 28 })).join("") +
  text(360, 296, "Has money moved yet?", { size: 20, m: true }) +
  [["No: a hold", "k"], ["No", "k"], ["No: a record", "k"], ["Yes", "g"]].map((a, i) => `<rect x="${[25, 195, 365, 535][i]}" y="316" width="150" height="54" rx="27" class="${a[1]}"/>` + text([100, 270, 440, 610][i], 350, a[0], { size: 20, bold: i === 3 })).join("") +
  text(360, 402, "Typical days. Real timing depends on cut-offs, weekends and the acquirer.", { size: 17, m: true }));

D["fee-split"] = (() => {
  const W = 660, X0 = 30, fees = 0.88, parts = [["Interchange", 0.30, "p"], ["Scheme fee", 0.08, "s"], ["Acquirer margin", 0.50, "g"]];
  let x = X0, zoom = "";
  const sliverX = X0 + W * (1 - fees / 100);
  const labels = [];
  parts.forEach((p, i) => { const w = W * p[1] / fees; zoom += `<rect x="${x}" y="236" width="${w}" height="64" class="${p[2]}" stroke-width="2.5"/>`; if (i !== 1) zoom += text(x + w / 2, 276, p[0] + " " + p[1].toFixed(2), { size: i === 0 ? 19 : 21 }); else labels.push(text(x + w / 2, 336, "Scheme fee 0.08", { size: 19 }) + `<path d="M${x + w / 2},302 L${x + w / 2},318" class="ln" fill="none"/>`); x += w; });
  return wrap(720, 400, "Where 100.00 goes", "A horizontal bar shows a 100.00 sale. The merchant receives 99.12, almost all of it. The remaining 0.88 is fees, shown enlarged below: interchange 0.30 paid to the issuer, a scheme fee of 0.08 paid to the network, and the acquirer's margin of 0.50. The rates are invented for teaching.",
    text(30, 44, "A 100.00 sale", { size: 24, bold: true, anchor: "start" }) +
    `<rect x="${X0}" y="64" width="${sliverX - X0}" height="56" class="g" stroke-width="2.5"/><rect x="${sliverX}" y="64" width="${X0 + W - sliverX}" height="56" class="s" stroke-width="2"/>` +
    text((X0 + sliverX) / 2, 100, "Merchant receives 99.12", { size: 23, bold: true }) +
    `<path d="M${sliverX},120 L${X0},232 M${X0 + W},120 L${X0 + W},232" class="ln dash" fill="none" stroke-width="1.8"/>` +
    text(520, 196, "zoom in on the 0.88 of fees", { size: 19, m: true }) + zoom + labels.join("") +
    text(360, 382, "Rates are invented for teaching. Real fees depend on card, country and contract.", { size: 17, m: true }));
})();

D["three-ds-flows"] = (() => {
  const xs = [26, 202, 378, 554], w = 138;
  const row = (y, title, steps, last) => text(26, y - 14, title, { size: 21, bold: true, anchor: "start" }) +
    steps.map((s, i) => box(xs[i], y, w, 104, i === 2 ? last : i === 3 ? "p" : "k", s, { size: 16, lh: 23, boldFirst: false })).join("") +
    [0, 1, 2].map((i) => line(`M${xs[i] + w},${y + 52} L${xs[i + 1]},${y + 52}`)).join("");
  return wrap(720, 400, "3-D Secure: frictionless and challenge flows", "Two rows of four steps. Frictionless flow: the merchant sends payment and device data, the issuer judges the risk as low, approves with no extra step, and the result goes into the authorisation request with an ECI value. Challenge flow: the merchant sends the same data, the issuer judges the risk as higher, the shopper proves who they are, for example in a banking app, and the result goes into the authorisation request with an ECI value.",
    row(52, "Frictionless: the issuer is happy", [["Merchant sends", "payment and", "device data"], ["Issuer judges", "the risk:", "low"], ["Approved with", "no extra step", "for the shopper"], ["Result goes", "into the request", "with the ECI"]], "g") +
    row(214, "Challenge: the issuer asks the shopper", [["Merchant sends", "payment and", "device data"], ["Issuer judges", "the risk:", "higher"], ["Shopper proves", "who they are,", "in a bank app"], ["Result goes", "into the request", "with the ECI"]], "s") +
    text(360, 372, "Either way the result travels as authentication data.", { size: 17, m: true }));
})();

D["anna-pays-ben"] = wrap(720, 470, "Anna pays Ben 100", "Anna at Bank 1 pays Ben at Bank 2. Bank 1 reduces Anna's balance from 500 to 400 and sends a message through a clearing system. Bank 2 increases Ben's balance from 200 to 300. Bank 1 now owes Bank 2 100. At settlement, 100 moves from Bank 1's central bank account, 10,000 to 9,900, to Bank 2's, 8,000 to 8,100.",
  box(30, 30, 200, 80, "p", ["Bank 1", "Anna's bank"]) + box(265, 30, 190, 80, "s", ["Clearing", "system"]) + box(490, 30, 200, 80, "p", ["Bank 2", "Ben's bank"]) +
  line("M230,70 L265,70") + line("M455,70 L490,70") +
  line("M130,110 L130,150") + line("M590,150 L590,110") +
  box(30, 150, 200, 64, "k", ["Anna 500 to 400"], { boldFirst: false }) + box(490, 150, 200, 64, "k", ["Ben 200 to 300"], { boldFirst: false }) +
  text(360, 258, "Bank 1 now owes Bank 2 100", { size: 20, bold: true }) +
  `<rect x="30" y="284" width="660" height="132" rx="18" class="bg" stroke-dasharray="8 7"/>` + text(360, 310, "Accounts at the central bank", { size: 18, m: true }) +
  box(60, 332, 250, 66, "p", ["Bank 1 reserve", "10,000 to 9,900"], { lh: 24 }) + box(410, 332, 250, 66, "p", ["Bank 2 reserve", "8,000 to 8,100"], { lh: 24 }) +
  line("M310,365 L410,365") + text(360, 354, "100", { size: 20, bold: true }) +
  badge(34, 34, 1) + badge(34, 154, 2) + badge(269, 34, 3) + badge(494, 154, 4) + badge(190, 258, 5) + badge(64, 336, 6) +
  text(360, 448, "1 instruct   2 debit Anna   3 message   4 credit Ben   5 mutual debt   6 settle", { size: 17, m: true }));

D["gross-vs-net"] = (() => {
  const node = (cx, cy, n) => `<rect x="${cx - 35}" y="${cy - 25}" width="70" height="50" rx="12" class="p"/>` + text(cx, cy + 8, n, { size: 24, bold: true });
  const panel = (ox, title, arrows, labels, foot1, foot2) =>
    text(ox + 165, 44, title, { size: 22, bold: true }) + node(ox + 165, 110, "A") + node(ox + 65, 260, "B") + node(ox + 265, 260, "C") + arrows + labels +
    text(ox + 165, 340, foot1, { size: 20, bold: true }) + text(ox + 165, 368, foot2, { size: 18, m: true });
  return wrap(720, 440, "Gross and net settlement", "Three banks owe each other: A owes B 100, B owes C 80, C owes A 50. Gross settlement makes three separate payments that move 230 in total. Net settlement works out positions: A must pay 50, B is owed 20, C is owed 30. One payment run moves 50 in total, with A paying 20 to B and 30 to C.",
    panel(20, "Gross: one by one", line("M160,135 L95,235") + line("M120,260 L248,260") + line("M270,235 L205,135"),
      text(108, 188, "100", { size: 19, anchor: "end" }) + text(165, 250, "80", { size: 19 }) + text(250, 188, "50", { size: 19, anchor: "start" }), "3 settlements", "230 moves in total") +
    panel(370, "Net: positions first", line("M510,135 L445,235") + line("M560,135 L625,235"),
      text(458, 188, "20", { size: 19, anchor: "end" }) + text(612, 188, "30", { size: 19, anchor: "start" }), "1 payment run", "50 moves in total") +
    text(360, 412, "Same debts. Net positions: A -50, B +20, C +30, which add up to zero.", { size: 18, m: true }));
})();

D["push-vs-pull"] = (() => {
  const xs = [40, 210, 380, 550], w = 130, names = ["Payer", "Payer's bank", "Payee's bank", "Payee"];
  const boxes = (y) => names.map((n, i) => box(xs[i], y, w, 60, i === 0 || i === 3 ? "k" : "p", [n], { size: 18, boldFirst: true })).join("");
  const push = [0, 1, 2].map((i) => line(`M${xs[i] + w},90 L${xs[i + 1]},90`)).join("");
  const pull = [0, 1, 2].map((i) => line(`M${xs[i + 1]},256 L${xs[i] + w},256`) + line(`M${xs[i] + w},276 L${xs[i + 1]},276`, { dash: true })).join("");
  return wrap(720, 420, "Pushing and pulling money", "Two rows. In a credit transfer the payer starts the payment: the instruction and the money travel from the payer through the payer's bank and the payee's bank to the payee. In a direct debit the payee starts it under a mandate the payer signed: the collection request travels from the payee back to the payer's bank, and the money follows in the other direction.",
    text(40, 36, "Credit transfer: the payer pushes", { size: 21, bold: true, anchor: "start" }) + boxes(60) + push +
    text(360, 150, "The payer starts it, so the payer's bank checks funds and sends.", { size: 17, m: true }) +
    text(40, 206, "Direct debit: the payee pulls", { size: 21, bold: true, anchor: "start" }) + boxes(230) + pull +
    text(360, 320, "The payee asks for the money, under a mandate the payer signed.", { size: 17, m: true }) +
    text(360, 342, "Solid arrows: the request. Dashed arrows: the money that follows.", { size: 17, m: true }) +
    text(360, 392, "Same ledger entries at the end. What differs is who gives the instruction.", { size: 18, m: true }));
})();

D["instant-timeline"] = (() => {
  const n = 6, bw = 104, gap = 8, x0 = 28, ev = [["Payer's bank", "checks funds", "and screens"], ["Sent to the", "instant", "system"], ["Funds held,", "sent to the", "payee's bank"], ["Payee's bank", "checks and", "credits payee"], ["Confirmation", "travels back", "to the payer"], ["Both sides", "see the", "final status"]];
  const cx = (i) => x0 + i * (bw + gap) + bw / 2;
  return wrap(720, 420, "An instant payment in five seconds", "Six steps at seconds 0 to 5 after the payer taps confirm: the payer's bank checks funds, sends the instruction to the instant system, the system reserves funds and forwards it, the payee's bank credits the payee, confirmation returns, and both sides see the final status. For comparison, a batch credit transfer can take until the end of the next business day.",
    text(360, 36, "Seconds after the payer taps confirm", { size: 21, bold: true }) + `<path d="M${cx(0)},84 L${cx(5)},84" class="ln"/>` +
    ev.map((e, i) => badge(cx(i), 84, i) + `<rect x="${x0 + i * (bw + gap)}" y="124" width="${bw}" height="96" rx="14" class="${i === 5 ? "g" : "k"}"/>` + lines(cx(i), 156, e, { size: 14, lh: 22 })).join("") +
    text(360, 266, "For comparison (not to scale)", { size: 18, m: true }) +
    `<rect x="28" y="282" width="664" height="34" rx="17" class="k"/>` + text(360, 305, "Batch credit transfer: by the end of the next business day", { size: 17 }) +
    `<rect x="28" y="332" width="12" height="34" rx="6" class="g"/>` + text(54, 355, "Instant: seconds", { size: 17, anchor: "start" }) +
    text(360, 396, "Instant payments are final quickly, so the checks happen before the money moves.", { size: 17, m: true }));
})();

D["correspondent-chain"] = (() => {
  const xs = [40, 210, 380, 550], w = 130;
  const top = [["Sender", "company"], ["Sender's", "bank"], ["Intermediary", "bank"], ["Beneficiary's", "bank"]];
  const val = [["1,000.00 USD", "instructed"], ["Rate 0.9200", "920.00 EUR"], ["Fee -15.00", "905.00 EUR"], ["Fee -5.00", "900.00 EUR"]];
  return wrap(720, 430, "Why the receiver is short", "A company sends 1,000.00 USD to a euro account using shared charges. The sender's bank converts it at 0.9200 to 920.00 EUR. The intermediary bank takes a fee of 15.00, leaving 905.00 EUR. The beneficiary's bank takes 5.00, so the beneficiary receives 900.00 EUR. With OUR charges the sender would pay the 20.00 of fees and the beneficiary would receive 920.00 EUR.",
    top.map((t, i) => box(xs[i], 40, w, 72, i === 2 ? "s" : i === 0 ? "k" : "p", t, { size: 18, lh: 24 })).join("") +
    [0, 1, 2].map((i) => line(`M${xs[i] + w},76 L${xs[i + 1]},76`)).join("") +
    val.map((v, i) => `<path d="M${xs[i] + w / 2},112 L${xs[i] + w / 2},150" class="ln dash"/>` + box(xs[i], 150, w, 72, i === 3 ? "g" : "k", v, { size: 17, lh: 24, boldFirst: i === 3 })).join("") +
    text(360, 262, "Each hop is a ledger move at an account the banks hold with each other.", { size: 17, m: true }) +
    box(60, 290, 600, 96, "k", ["Shared charges (SHA): the beneficiary receives 900.00 EUR", "With OUR, the sender pays the 20.00 of fees: 920.00 EUR arrives", "The exchange rate also carries a margin the bank earns"], { size: 17, lh: 28, boldFirst: true }));
})();

D["merchant-lifecycle"] = (() => {
  const xs = [20, 200, 380, 560], w = 140, st = [["Apply", "Sales"], ["Onboard", "Compliance"], ["Underwrite", "Risk"], ["Go live", "Operations"], ["Monitor", "Risk watch"], ["Disputes", "Dispute team"], ["Review", "Account team"], ["Offboard", "Ops and risk"]];
  const b = (i) => { const r = i < 4 ? 0 : 1, c = i % 4, y = r ? 200 : 40; return box(xs[c], y, w, 96, r ? "g" : "k", st[i], { size: 19, lh: 26 }) + badge(xs[c] + 6, y + 6, i + 1); };
  return wrap(720, 400, "The merchant lifecycle", "Eight stages in two rows. Top row: apply with sales, onboard with compliance, underwrite with risk, go live with operations. Bottom row: monitor with risk monitoring, handle disputes with dispute operations, review with the account team, and offboard with operations and risk. Each stage hands information to the next.",
    st.map((s, i) => b(i)).join("") +
    [0, 1, 2].map((i) => line(`M${xs[i] + w},88 L${xs[i + 1]},88`)).join("") + [0, 1, 2].map((i) => line(`M${xs[i] + w},248 L${xs[i + 1]},248`)).join("") +
    line("M630,136 L630,168 L90,168 L90,200") +
    text(360, 350, "Each stage hands information to the next.", { size: 19 }) + text(360, 378, "Gaps at the handovers are where problems hide.", { size: 18, m: true }));
})();

D["who-is-who"] = (() => {
  const cards = [
    [20, "g", "Acquirer", [["Network contract", ["Direct member"]], ["Checks the merchant", ["The acquirer"]], ["Bears the loss", ["The acquirer"]]]],
    [255, "s", "Facilitator", [["Network contract", ["Through an acquirer"]], ["Checks the merchant", ["The facilitator,", "under acquirer rules"]], ["Bears the loss", ["Facilitator first,", "acquirer behind it"]]]],
    [490, "k", "Reseller or ISO", [["Network contract", ["None: sells services", "for an acquirer"]], ["Checks the merchant", ["The acquirer; reseller", "collects documents"]], ["Bears the loss", ["The acquirer"]]]],
  ];
  return wrap(720, 450, "Who is who between merchant and network", "Three columns. An acquirer is a direct member of the card networks, checks the merchant itself and bears the loss. A payment facilitator works through an acquirer, checks its sub-merchants under the acquirer's rules, and bears the loss first with the acquirer behind it. A reseller or independent sales organisation sells services for an acquirer, with the acquirer checking the merchant and bearing the loss.",
    cards.map((c) => `<rect x="${c[0]}" y="24" width="210" height="318" rx="16" class="${c[1]}"/>` + text(c[0] + 105, 62, c[2], { size: 22, bold: true }) +
      c[3].map((s, i) => text(c[0] + 105, 100 + i * 78, s[0], { size: 15, m: true }) + lines(c[0] + 105, 124 + i * 78, s[1], { size: 18, lh: 22 })).join("")).join("") +
    text(360, 376, "Names are used loosely. Always ask three things:", { size: 18, m: true }) +
    text(360, 402, "who holds the network contract, who checks the merchant,", { size: 18, m: true }) + text(360, 428, "and who pays if it goes wrong?", { size: 18, m: true }));
})();

D["exposure-by-delivery"] = (() => {
  const rows = [["Bookshop", "ships in 3 days", 30000, "g"], ["Furniture maker", "6 weeks lead time", 420000, "s"], ["Travel agency", "trips 60 days ahead", 600000, "p"]];
  const fmt = (n) => n.toLocaleString("en-US");
  return wrap(720, 400, "Exposure grows with the delivery gap", "Three merchants each take 300,000 a month in card payments. The bookshop ships in 3 days and has an exposure of 30,000. The furniture maker has a 6 week lead time and an exposure of 420,000. The travel agency sells trips 60 days ahead and has an exposure of 600,000, twenty times the bookshop. Exposure equals monthly volume times days between payment and delivery, divided by 30.",
    text(360, 36, "Exposure = monthly volume x days from payment to delivery / 30", { size: 19, bold: true }) +
    text(360, 62, "All three take 300,000 a month. The amounts are invented for teaching.", { size: 17, m: true }) +
    rows.map((r, i) => { const y = 96 + i * 82, bw = Math.max(18, 450 * r[2] / 600000), inside = r[2] > 100000;
      return text(30, y + 22, r[0], { size: 18, bold: true, anchor: "start" }) + text(30, y + 44, r[1], { size: 15, m: true, anchor: "start" }) +
        `<rect x="200" y="${y}" width="${bw}" height="52" rx="10" class="${r[3]}"/>` +
        (inside ? text(200 + bw - 14, y + 33, fmt(r[2]), { size: 22, bold: true, anchor: "end" }) : text(200 + bw + 12, y + 33, fmt(r[2]), { size: 22, bold: true, anchor: "start" })); }).join("") +
    text(360, 372, "Same volume, twenty times the exposure. Business model matters more than size.", { size: 18, m: true }));
})();

D["chargeback-workflow"] = (() => {
  const xs = [20, 260, 500], w = 200, one = [["Receive and match", "from the network"], ["Debit and notify", "merchant is told"], ["Collect evidence", "the merchant's job"]], two = [["Review", "operations checks it"], ["Respond", "acquirer submits"], ["Outcome", "issuer decides"]];
  const sx = (d) => 40 + 640 * d / 30;
  return wrap(720, 450, "The chargeback workflow and layered deadlines", "Six steps in two rows: receive and match, debit and notify, collect evidence, then review, respond and outcome. Below, a timeline of invented days shows two layered deadlines: the merchant must reply by day 20, and the acquirer must respond to the network by day 30. Missing either loses the case by default.",
    one.map((s, i) => box(xs[i], 28, w, 80, "k", s, { size: 18, lh: 26 }) + badge(xs[i] + 8, 28, i + 1)).join("") +
    two.map((s, i) => box(xs[i], 148, w, 80, i === 2 ? "g" : "p", s, { size: 18, lh: 26 }) + badge(xs[i] + 8, 148, i + 4)).join("") +
    [0, 1].map((i) => line(`M${xs[i] + w},68 L${xs[i + 1]},68`)).join("") + [0, 1].map((i) => line(`M${xs[i] + w},188 L${xs[i + 1]},188`)).join("") +
    line("M600,108 L600,128 L120,128 L120,148") +
    text(360, 276, "Deadlines are layered (invented days)", { size: 19, bold: true }) +
    `<rect x="${sx(0)}" y="296" width="${sx(20) - sx(0)}" height="34" class="g"/><rect x="${sx(20)}" y="296" width="${sx(30) - sx(20)}" height="34" class="s"/>` +
    text((sx(0) + sx(20)) / 2, 319, "merchant gathers evidence", { size: 16 }) + text((sx(20) + sx(30)) / 2, 319, "review, submit", { size: 16 }) +
    [0, 20, 30].map((d) => `<path d="M${sx(d)},330 L${sx(d)},342" class="ln"/>`).join("") +
    text(sx(0), 362, "Day 0", { size: 17, bold: true, anchor: "start" }) + text(sx(0), 382, "case arrives", { size: 15, m: true, anchor: "start" }) +
    text(sx(20), 362, "Day 20", { size: 17, bold: true }) + text(sx(20), 382, "merchant deadline", { size: 15, m: true }) +
    text(sx(30) + 4, 362, "Day 30", { size: 17, bold: true, anchor: "end" }) + text(sx(30) + 4, 382, "network deadline", { size: 15, m: true, anchor: "end" }) +
    text(360, 428, "Miss either deadline and the case is lost by default.", { size: 18, m: true }));
})();

D["loss-map"] = (() => {
  const cols = [[20, "k", "Fraud", ["Someone else uses", "the card or account"], "Who usually pays", ["Issuer if authenticated,", "merchant if not"]], [255, "p", "Disputes", ["The cardholder", "challenges a payment"], "Who usually pays", ["The merchant, unless", "the evidence wins"]], [490, "s", "Merchant failure", ["The merchant cannot", "make good"], "Who usually pays", ["The acquirer"]]];
  return wrap(720, 400, "Three kinds of loss and who pays", "Three columns. Fraud is when someone else uses the card or account, and the issuer usually pays if the shopper was authenticated, the merchant if not. Disputes are when the cardholder challenges a payment, and the merchant usually pays unless its evidence wins. Merchant failure is when the merchant cannot make good, and the acquirer usually pays. The rules that apply change the answer.",
    cols.map((c) => `<rect x="${c[0]}" y="24" width="210" height="270" rx="16" class="${c[1]}"/>` + text(c[0] + 105, 64, c[2], { size: 22, bold: true }) + lines(c[0] + 105, 104, c[3], { size: 17, lh: 24 }) +
      `<path d="M${c[0] + 25},150 L${c[0] + 185},150" class="ln"/>` + text(c[0] + 105, 184, c[4], { size: 15, m: true }) + lines(c[0] + 105, 214, c[5], { size: 18, lh: 26 })).join("") +
    text(360, 334, "These are tendencies. Network rules, local law and the contract decide.", { size: 18, m: true }) +
    text(360, 366, "The cost is more than the amount: add goods, fees and staff time.", { size: 18, m: true }));
})();

D["friendly-vs-true-fraud"] = (() => {
  const col = (x, cls, head, rows) => `<rect x="${x}" y="24" width="320" height="320" rx="16" class="${cls}"/>` + text(x + 160, 62, head, { size: 22, bold: true }) +
    rows.map((r, i) => text(x + 160, 108 + i * 78, r[0], { size: 15, m: true }) + lines(x + 160, 132 + i * 78, r[1], { size: 18, lh: 22 })).join("");
  return wrap(720, 400, "True fraud and friendly fraud", "Two columns. In true fraud a criminal uses stolen data, the cardholder honestly did not make the payment, the evidence is a new device, a mismatched address or unusual behaviour, and the defence is authentication and signals. In friendly fraud the cardholder made or received the purchase but disputes it, the evidence is delivery proof and earlier genuine purchases, and the defence is a clear descriptor, receipts, delivery proof and easy refunds.",
    col(30, "p", "True fraud", [["Who made the payment", ["A criminal, with", "stolen data"]], ["Typical evidence", ["New device, odd address,", "unusual behaviour"]], ["What helps", ["Authentication and", "fraud signals"]]]) +
    col(370, "g", "Friendly fraud", [["Who made the payment", ["The cardholder or", "someone they know"]], ["Typical evidence", ["Delivery proof and", "earlier genuine orders"]], ["What helps", ["Clear descriptor, receipts,", "easy refunds"]]]) +
    text(360, 376, "Different problem, different defence.", { size: 18, m: true }));
})();

D["score-to-decision"] = (() => {
  const sx = (v) => 60 + (v + 20) * 600 / 120;
  const mark = (v, n, up) => `<path d="M${sx(v)},${up ? 118 : 172} L${sx(v)},${up ? 134 : 156}" class="ln"/><circle cx="${sx(v)}" cy="${up ? 104 : 186}" r="15" class="badge"/>` + text(sx(v), (up ? 110 : 192), n, { size: 15, bold: true }).replace('class="t m"', 'class="t bt"').replace('class="t"', 'class="t bt"');
  return wrap(720, 330, "From score to decision", "A score line from minus 20 to 100. Scores below 30 are approved, 30 to 59 go to manual review, and 60 and above are declined. Three example orders: A scores minus 5 and is approved, C scores 35 and goes to review, B scores 75 and is declined.",
    `<rect x="${sx(-20)}" y="134" width="${sx(30) - sx(-20)}" height="22" class="g"/><rect x="${sx(30)}" y="134" width="${sx(60) - sx(30)}" height="22" class="s"/><rect x="${sx(60)}" y="134" width="${sx(100) - sx(60)}" height="22" class="p"/>` +
    text((sx(-20) + sx(30)) / 2, 220, "Approve", { size: 21, bold: true }) + text((sx(30) + sx(60)) / 2, 220, "Review", { size: 21, bold: true }) + text((sx(60) + sx(100)) / 2, 220, "Decline", { size: 21, bold: true }) +
    text((sx(-20) + sx(30)) / 2, 246, "below 30", { size: 17, m: true }) + text((sx(30) + sx(60)) / 2, 246, "30 to 59", { size: 17, m: true }) + text((sx(60) + sx(100)) / 2, 246, "60 and above", { size: 17, m: true }) +
    `<path d="M${sx(-5)},134 L${sx(-5)},118" class="ln"/><circle cx="${sx(-5)}" cy="102" r="17" class="badge"/><text x="${sx(-5)}" y="108" class="t bt" font-size="17" font-weight="700" text-anchor="middle">A</text>` +
    `<path d="M${sx(35)},134 L${sx(35)},118" class="ln"/><circle cx="${sx(35)}" cy="102" r="17" class="badge"/><text x="${sx(35)}" y="108" class="t bt" font-size="17" font-weight="700" text-anchor="middle">C</text>` +
    `<path d="M${sx(75)},134 L${sx(75)},118" class="ln"/><circle cx="${sx(75)}" cy="102" r="17" class="badge"/><text x="${sx(75)}" y="108" class="t bt" font-size="17" font-weight="700" text-anchor="middle">B</text>` +
    text(sx(-5), 76, "-5", { size: 17, bold: true }) + text(sx(35), 76, "35", { size: 17, bold: true }) + text(sx(75), 76, "75", { size: 17, bold: true }) +
    text(360, 36, "Score (higher means riskier). Example orders A, C and B.", { size: 19, bold: true }) +
    text(360, 296, "Moving a line trades fraud caught against genuine customers refused.", { size: 18, m: true }));
})();

D["fraud-funnel"] = (() => {
  const rows = [["Attempts", 1000, "k", null], ["After rules", 970, "k", "30 blocked by rules"], ["After manual review", 960, "k", "10 rejected in review"], ["After authentication", 930, "k", "30 abandon at step-up"], ["Approved", 870, "g", "60 declined by issuers"]];
  return wrap(720, 420, "The checkout funnel", "A funnel of 1,000 payment attempts. 30 are blocked by rules leaving 970. 10 are rejected after manual review leaving 960. 30 abandon at authentication leaving 930. 60 are declined by issuers, leaving 870 approved. The counts are invented.",
    text(360, 34, "1,000 attempts, invented counts", { size: 19, bold: true }) +
    rows.map((r, i) => { const w = 440 * r[1] / 1000, y = 56 + i * 64; return `<rect x="${30 + (440 - w) / 2}" y="${y}" width="${w}" height="46" rx="10" class="${r[2]}"/>` + text(30 + 220, y + 30, r[0] + ": " + r[1].toLocaleString("en-US"), { size: 18, bold: i === 4 }) + (r[3] ? `<path d="M${30 + 220 + w / 2 + 6},${y - 18} L${492},${y - 18}" class="ln dash"/>` + text(500, y - 12, r[3], { size: 16, anchor: "start" }) : ""); }).join("") +
    text(360, 400, "Approval is 87%. Each exit has a different owner and a different fix.", { size: 18, m: true }));
})();

D["dispute-ladder"] = (() => {
  const st = [["Enquiry", "Issuer asks for", "information"], ["Chargeback", "Issuer takes the", "money back"], ["Representment", "Merchant answers", "with evidence"], ["Pre-arbitration", "Issuer asks again", "with detail"], ["Arbitration", "Network decides,", "loser pays"]];
  return wrap(720, 430, "The dispute ladder", "Five steps from enquiry to arbitration. Enquiry: the issuer asks for information. Chargeback: the issuer takes the money back. Representment: the merchant and acquirer answer with evidence. Pre-arbitration: the issuer asks again with more detail. Arbitration: the network decides and the loser pays. Cost and risk grow at each step, and most cases end at the first two.",
    st.map((s, i) => { const x = 30 + i * 90, y = 296 - i * 62; return `<rect x="${x}" y="${y}" width="${i === 4 ? 270 : 250}" height="58" rx="12" class="${i === 4 ? "s" : i < 2 ? "g" : "k"}"/>` + badge(x + 6, y + 6, i + 1).replace('r="16"', 'r="15"') + text(x + 24, y + 26, s[0], { size: 18, bold: true, anchor: "start" }) + text(x + 24, y + 47, s[1] + " " + s[2], { size: 13, m: true, anchor: "start" }); }).join("") +
    `<path d="M30,380 L690,380" class="ln"/>` + text(30, 404, "Few cases", { size: 16, m: true, anchor: "start" }).replace("Few cases", "Most cases end here") + text(690, 404, "Rare and costly", { size: 16, m: true, anchor: "end" }) +
    text(360, 420, "", { size: 1 }));
})();

D["risk-dashboard"] = (() => {
  const row = (y, name, val, pct, limitPct, cls, note) => text(30, y + 20, name, { size: 18, bold: true, anchor: "start" }) + text(30, y + 42, note, { size: 14, m: true, anchor: "start" }) +
    `<rect x="250" y="${y}" width="430" height="34" rx="8" class="bg" stroke-dasharray="4 4"/><rect x="250" y="${y}" width="${Math.max(6, 430 * pct)}" height="34" rx="8" class="${cls}"/>` + text(250 + 430 * pct + 10 > 600 ? 250 + 430 * pct - 12 : 250 + 430 * pct + 10, y + 24, val, { size: 19, bold: true, anchor: 250 + 430 * pct + 10 > 600 ? "end" : "start" }) +
    (limitPct ? `<path d="M${250 + 430 * limitPct},${y - 6} L${250 + 430 * limitPct},${y + 40}" class="ln" stroke-width="3"/>` : "");
  return wrap(720, 400, "A monthly risk dashboard", "Four invented measures for one month. The combined fraud and dispute ratio is 1.00 percent against an example limit of 1.50 percent, which is two thirds of the way to the line. Fraud by value is 0.12 percent of sales. The approval rate is 87 percent. The win rate on contested disputes is 50 percent.",
    text(360, 34, "One month, invented numbers", { size: 19, bold: true }) +
    row(64, "Fraud and dispute ratio", "1.00%", 1.0 / 2.0, 0.75, "g", "scale 0 to 2%") +
    row(142, "Fraud by value", "0.12%", 0.12 / 0.5, 0, "g", "scale 0 to 0.5% of sales") +
    row(220, "Approval rate", "87%", 0.87, 0, "k", "scale 0 to 100%") +
    row(298, "Win rate, contested", "50%", 0.5, 0, "s", "scale 0 to 100%") +
    text(360, 376, "The vertical line is an example limit of 1.50%. Set your own, well below.", { size: 17, m: true }));
})();

module.exports = D;
