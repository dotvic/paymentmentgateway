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

D["recurring-chain"] = wrap(720, 350, "A first payment starts a chain of later payments", "A first payment, started by the customer, stores the card with consent. The scheme returns a network transaction ID, which the merchant stores with the agreement. Each later charge is started by the merchant, with the customer not present, and quotes that ID so the issuer knows it belongs to an agreement the customer approved.",
  text(20, 34, "Day 0: the customer starts it (CIT)", { size: 19, bold: true, anchor: "start" }) +
  box(20, 50, 190, 92, "k", ["First payment", "customer present,", "consents to store card"], { size: 16, lh: 23 }) + box(265, 50, 190, 92, "s", ["Scheme returns", "the network", "transaction ID"], { size: 16, lh: 23 }) + box(510, 50, 190, 92, "g", ["Merchant stores", "the ID with the", "agreement"], { size: 16, lh: 23 }) +
  line("M210,96 L265,96") + line("M455,96 L510,96") +
  text(20, 186, "Later: the merchant starts it (MIT), customer not present", { size: 19, bold: true, anchor: "start" }) +
  ["Month 1", "Month 2", "Month 3"].map((m, i) => box(20 + i * 245, 202, 190, 84, "p", [m, "charge quotes the ID"], { size: 17, lh: 24 })).join("") +
  line("M210,244 L265,244") + line("M455,244 L510,244") +
  text(360, 326, "Without the ID, issuers decline more and customers dispute more.", { size: 17, m: true }));

D["chip-cryptogram"] = (() => {
  const chips = [["Amount"], ["Currency"], ["Date"], ["Terminal", "random number"], ["Card's own", "counter"]];
  return wrap(720, 420, "How the chip's cryptogram works", "Five inputs, the amount, currency, date, a random number from the terminal and the card's own transaction counter, are combined by the chip using a key unique to the card to compute a cryptogram called the ARQC. The issuer recomputes it. If it matches, the transaction can continue. If anything differs, it is declined. A copied card number is no use without the chip.",
    chips.map((c, i) => `<rect x="${20 + i * 140}" y="24" width="130" height="58" rx="12" class="k"/>` + lines(20 + i * 140 + 65, c.length === 1 ? 59 : 48, c, { size: 16, lh: 21 }) + `<path d="M${85 + i * 140},82 L${85 + i * 140},118 L360,118" class="ln" fill="none"/>`).join("") +
    line("M360,118 L360,140") +
    box(110, 140, 500, 82, "p", ["The chip computes the cryptogram (ARQC)", "with a key unique to this card"], { size: 19, lh: 26 }) +
    line("M360,222 L360,254") + box(210, 254, 300, 52, "s", ["The issuer recomputes it"], { size: 19 }) +
    line("M290,306 L190,334") + line("M430,306 L530,334") +
    box(40, 334, 300, 52, "g", ["Match: transaction continues"], { size: 18, boldFirst: false }) + box(380, 334, 300, 52, "p", ["Any difference: declined"], { size: 18, boldFirst: false }));
})();

D["idempotency-retry"] = (() => {
  const L = 120, R = 600, msg = (y, dir, label, o = {}) => (dir === "r" ? line(`M${L + 10},${y} L${R - 10},${y}`, { dash: o.dash }) : line(`M${R - 10},${y} L${L + 10},${y}`, { dash: o.dash })) + text(360, y - 10, label, { size: 17, bold: !!o.bold });
  return wrap(720, 420, "Why idempotency keys make retries safe", "A timeline between your server and the payment API. Your server sends a charge of 50.00 with key K1. The API acts but the answer is lost, so a timeout means unknown. Your server retries with the same request and key K1, and the API returns the first result without doing anything twice. A request with key K1 but a different amount is refused.",
    box(30, 14, 180, 42, "p", ["Your server"], { size: 18 }) + box(510, 14, 180, 42, "g", ["Payment API"], { size: 18 }) +
    `<path d="M${L},56 L${L},400" class="ln dash"/><path d="M${R},56 L${R},400" class="ln dash"/>` +
    msg(100, "r", "Charge 50.00, key K1") + msg(150, "l", "Answer lost: a timeout means unknown", { dash: true }) +
    msg(214, "r", "Retry: same request, same key K1") + msg(264, "l", "Returns the first result. Nothing done twice.", { bold: true }) +
    msg(328, "r", "Same key K1, different amount 70.00") + msg(378, "l", "Refused: the key belongs to another request"));
})();

D["token-types"] = (() => {
  const col = (x, cls, head, rows) => `<rect x="${x}" y="24" width="320" height="330" rx="16" class="${cls}"/>` + text(x + 160, 62, head, { size: 22, bold: true }) +
    rows.map((r, i) => text(x + 160, 106 + i * 84, r[0], { size: 15, m: true }) + lines(x + 160, 130 + i * 84, r[1], { size: 18, lh: 22 })).join("");
  return wrap(720, 400, "Gateway tokens and network tokens", "Two columns. A gateway token is issued by your payment provider for a card it vaults, and is only useful with that provider. A network token is issued through the card network and the issuer, is tied to a requestor such as a wallet or merchant, and works across the network within its domain. Wallets use network tokens so the real card number never reaches the merchant.",
    col(30, "k", "Gateway token", [["Issued by", ["Your payment provider"]], ["Works", ["Only with that provider"]], ["The real card number", ["Held in the provider's vault"]]]) +
    col(370, "g", "Network token", [["Issued by", ["The card network", "and the issuer"]], ["Works", ["Across the network,", "within its domain"]], ["Tied to", ["A requestor, such as", "a wallet or merchant"]]]) +
    text(360, 382, "Wallets use network tokens, so the real card number never reaches the merchant.", { size: 16, m: true }));
})();

D["qr-presented"] = wrap(720, 410, "Who shows the code", "Two flows. Merchant presented: the merchant shows a code and the customer's app scans it. Consumer presented: the customer's app shows a code holding a short-lived token, never a card number, and the terminal scans it. Behind the code the money may move as a card payment with dispute rights, an instant bank transfer that is usually final, or a wallet balance. The rights depend on which one is behind the code.",
  text(187, 36, "Merchant-presented", { size: 21, bold: true }) + text(543, 36, "Consumer-presented", { size: 21, bold: true }) +
  box(20, 56, 150, 84, "k", ["Merchant", "shows the code"], { size: 17, lh: 24 }) + box(210, 56, 150, 84, "p", ["Customer's app", "scans it"], { size: 17, lh: 24 }) + line("M170,98 L210,98") +
  box(386, 56, 150, 84, "p", ["Customer's app", "shows a code"], { size: 17, lh: 24 }) + box(566, 56, 134, 84, "k", ["Terminal", "scans it"], { size: 17, lh: 24 }) + line("M536,98 L566,98") +
  text(187, 170, "The code identifies the merchant", { size: 16, m: true }) + text(543, 170, "It holds a short-lived token,", { size: 16, m: true }) + text(543, 192, "never a card number", { size: 16, m: true }) +
  text(360, 238, "Behind the code, the money may move as:", { size: 19, bold: true }) +
  box(20, 254, 210, 70, "g", ["Card payment", "dispute rights"], { size: 17, lh: 24 }) + box(255, 254, 210, 70, "s", ["Instant bank transfer", "usually final"], { size: 17, lh: 24 }) + box(490, 254, 210, 70, "k", ["Wallet balance", "the wallet's rules"], { size: 17, lh: 24 }) +
  text(360, 372, "Your rights depend on which one is behind the code.", { size: 18, m: true }));

D["ussd-send-flow"] = wrap(720, 345, "Sending money by USSD", "Five steps: enter the number, enter the amount, confirm on a screen that shows the fee, enter the PIN, and the money moves. Nothing moves until the PIN is accepted. After three wrong PINs the wallet locks, and an agent who checks your ID unlocks it.",
  [["Enter the", "number"], ["Enter the", "amount"], ["Confirm:", "screen shows", "the fee"], ["Enter", "your PIN"], ["Money", "moves"]].map((s, i) => box(20 + i * 139, 30, 118, 92, i === 4 ? "g" : "k", s, { size: 16, lh: 23, boldFirst: false }) + badge(26 + i * 139, 30, i + 1)).join("") +
  [0, 1, 2, 3].map((i) => line(`M${138 + i * 139},76 L${159 + i * 139},76`)).join("") +
  line("M506,122 L506,190", { dash: true }) + text(520, 162, "3 wrong tries", { size: 15, m: true, anchor: "start" }) +
  box(396, 190, 220, 64, "s", ["Wallet locks"], { size: 19 }) + box(110, 190, 240, 64, "g", ["An agent checks your ID", "and unlocks it"], { size: 17, lh: 24, boldFirst: false }) + line("M396,222 L350,222") +
  text(360, 292, "Nothing moves until the PIN is accepted.", { size: 19, bold: true }) + text(360, 320, "The confirmation screen shows the fee before you commit.", { size: 17, m: true }));

D["void-or-refund"] = wrap(720, 380, "Void or refund: the settlement line", "A timeline with a settlement line in the middle. Before settlement the payment is only a hold or an open sale: a void costs nothing, the buyer sees the hold drop, and a tip can still be added. After settlement money has moved: the only way back is a refund, which costs effort and often the original fee, and chargebacks only exist at this stage.",
  `<rect x="20" y="52" width="330" height="240" rx="16" class="g"/><rect x="370" y="52" width="330" height="240" rx="16" class="s"/>` +
  text(185, 90, "Before settlement", { size: 22, bold: true }) + lines(185, 130, ["Only a hold or an open sale", "", "Void it: costs nothing", "The buyer sees the hold drop", "A tip can still be added"], { size: 18, lh: 28 }) +
  text(535, 90, "After settlement", { size: 22, bold: true }) + lines(535, 130, ["Money has moved", "", "Only route back: a refund", "Costs effort, often the fee", "Chargebacks exist only here"], { size: 18, lh: 28 }) +
  `<path d="M360,42 L360,306" class="ln" stroke-width="4"/>` + text(360, 34, "Settlement", { size: 17, bold: true }) +
  line("M30,326 L690,326") + text(360, 360, "Time", { size: 17, m: true }));

D["payout-balance"] = wrap(720, 370, "Where a seller's money waits", "A marketplace takes the buyer's money, which shows as pending for the seller. After a settlement delay of a few days it becomes available, and a payout moves available money to the seller's bank account on a schedule. Some funds are reserved, held back as protection. A shorter delay is better for the seller, a longer one safer for the platform.",
  box(30, 30, 140, 84, "k", ["Buyer pays", "the platform"], { size: 17, lh: 24 }) + box(200, 30, 140, 84, "s", ["Pending", "not yet cleared"], { size: 17, lh: 24 }) + box(370, 30, 140, 84, "g", ["Available", "can be paid out"], { size: 17, lh: 24 }) + box(540, 30, 140, 84, "p", ["Seller's bank", "receives payout"], { size: 17, lh: 24 }) +
  [0, 1, 2].map((i) => line(`M${170 + i * 170},72 L${200 + i * 170},72`)).join("") +
  text(355, 138, "after a settlement delay", { size: 15, m: true }) + text(548, 138, "paid out on a schedule", { size: 15, m: true }) +
  line("M440,150 L440,206", { dash: true }) + text(452, 182, "some funds held back", { size: 15, m: true, anchor: "start" }) + box(350, 206, 180, 64, "p", ["Reserved", "held back as protection"], { size: 16, lh: 22 }) +
  text(360, 326, "Short delay: better for the seller. Long delay: safer for the platform.", { size: 18, m: true }));

D["bnpl-flow"] = wrap(720, 400, "Who pays whom in pay in four", "A shopper buys from a merchant. The provider pays the merchant the order value less a fee immediately, and the shopper pays the provider in four instalments with no interest. With invented numbers, on a 100.00 order with a 5.00 fee the merchant receives 95.00 at once, and the shopper pays 25.00 four times. The fee is the provider's income.",
  box(250, 24, 220, 76, "s", ["BNPL provider", "earns the fee"], { size: 19, lh: 26 }) + box(20, 260, 200, 76, "k", ["Shopper", "wants it now"], { size: 19, lh: 26 }) + box(500, 260, 200, 76, "g", ["Merchant", "sells the goods"], { size: 19, lh: 26 }) +
  line("M150,260 L280,100") + line("M440,100 L570,260") + line("M220,298 L500,298", { dash: true }) +
  lines(190, 168, ["pays 25.00 four times,", "no interest"], { size: 16, lh: 22, anchor: "end" }).replace(/text-anchor="middle"/g, 'text-anchor="end"') +
  lines(530, 168, ["pays 95.00 at once:", "order less a 5.00 fee"], { size: 16, lh: 22 }).replace(/text-anchor="middle"/g, 'text-anchor="start"') +
  text(360, 288, "order and goods", { size: 16, m: true }) +
  text(360, 376, "Invented numbers: a 100.00 order and a 5.00 fee. Monthly plans add interest.", { size: 17, m: true }));

D["3ds-roles"] = (() => {
  const lane = [90, 265, 440, 615], hd = [["3DS Requestor", "site or app"], ["3DS Server", "talks the protocol"], ["Directory Server", "finds the bank"], ["ACS", "the issuer decides"]];
  const m = (y, a, b, label, o = {}) => line(`M${lane[a] + (a < b ? 8 : -8)},${y} L${lane[b] + (a < b ? -8 : 8)},${y}`, { dash: o.dash }) + text((lane[a] + lane[b]) / 2, y - 9, label, { size: 16, bold: !!o.bold });
  return wrap(720, 400, "The cast and the messages in 3-D Secure", "Four roles from left to right: the 3DS Requestor, which is the merchant's site or app, the 3DS Server, the Directory Server and the ACS, which is the issuer's decision maker. AReq asks whether the payment can go ahead and ARes answers. If a challenge is needed, CReq and CRes carry it between the buyer's screen and the ACS. RReq and RRes deliver the final result from the ACS to the merchant side.",
    hd.map((h, i) => box(lane[i] - 75, 12, 150, 58, i === 3 ? "p" : i === 0 ? "k" : "s", h, { size: 15, lh: 21 }) + `<path d="M${lane[i]},70 L${lane[i]},384" class="ln dash" stroke-width="1.2" opacity=".4"/>`).join("") +
    m(112, 1, 3, "AReq: can this go ahead?") + m(152, 3, 1, "ARes: yes, or a challenge is needed", { dash: true }) +
    m(214, 0, 3, "CReq: the challenge, via the buyer's screen") + m(254, 3, 0, "CRes: the buyer's answer", { dash: true }) +
    m(316, 3, 1, "RReq: the final result") + m(356, 1, 3, "RRes: received", { dash: true }));
})();

D["open-to-buy"] = (() => {
  const W = 660, X0 = 30, s = (v) => W * v / 1000;
  return wrap(720, 360, "Open-to-buy", "A credit limit of 1,000.00 split into three parts: a posted balance of 600.00, authorisation holds of 250.00 and open-to-buy of 150.00. Open-to-buy is the limit minus the posted balance minus the holds. A purchase of 200.00 is declined even though the posted balance alone would leave 400.00, because holds have used part of the limit. The numbers are invented.",
    text(360, 36, "Credit limit 1,000.00 (invented numbers)", { size: 20, bold: true }) +
    `<rect x="${X0}" y="60" width="${s(600)}" height="64" class="p"/><rect x="${X0 + s(600)}" y="60" width="${s(250)}" height="64" class="s"/><rect x="${X0 + s(850)}" y="60" width="${s(150)}" height="64" class="g"/>` +
    text(X0 + s(300), 100, "Posted balance 600.00", { size: 19 }) + text(X0 + s(725), 100, "Holds 250.00", { size: 19 }) + text(X0 + s(925), 100, "150.00", { size: 18, bold: true }) + text(690, 146, "open-to-buy", { size: 15, m: true, anchor: "end" }) +
    text(360, 170, "Open-to-buy = limit - posted balance - holds", { size: 21, bold: true }) +
    text(360, 200, "1,000.00 - 600.00 - 250.00 = 150.00", { size: 19 }) +
    box(130, 232, 460, 66, "s", ["A 200.00 purchase is declined", "Holds, not purchases, used up the limit"], { size: 18, lh: 25 }) +
    text(360, 336, "A hold stays until the sale posts or it expires.", { size: 17, m: true }));
})();

D["capstone-purchase"] = (() => {
  const xs = [20, 160, 300, 440, 580], w = 118, st = [["Checkout", "120.00"], ["3-D Secure", "who pays?"], ["Issuer", "card account"], ["Acquirer", "pays merchant"], ["Platform", "pays out later"]];
  return wrap(720, 380, "One purchase, end to end", "A buyer spends 120.00 online. Within minutes five systems act: the merchant's checkout, the 3-D Secure step that proves who is paying, the issuer that holds the card account, the acquirer that serves the merchant, and the platform that pays the merchant out later. Weeks later the same purchase may appear on a statement with interest, be refunded, or be disputed.",
    text(20, 30, "Within minutes", { size: 19, bold: true, anchor: "start" }) +
    st.map((s, i) => box(xs[i], 60, w, 84, ["k", "p", "p", "g", "g"][i], s, { size: 15, lh: 22 }) + badge(xs[i] + 6, 60, i + 1)).join("") +
    [0, 1, 2, 3].map((i) => line(`M${xs[i] + w},102 L${xs[i + 1]},102`)).join("") +
    text(20, 190, "Weeks later, the same 120.00 may become", { size: 19, bold: true, anchor: "start" }) +
    box(20, 206, 200, 76, "k", ["A statement line", "with interest"], { size: 17, lh: 24 }) + box(260, 206, 200, 76, "s", ["A refund", "money goes back"], { size: 17, lh: 24 }) + box(500, 206, 200, 76, "p", ["A dispute", "the bank asks"], { size: 17, lh: 24 }) +
    text(360, 330, "Each step has its own lab in the capstone.", { size: 18, m: true }));
})();

D["key-hierarchy"] = wrap(720, 420, "From master key to cryptogram", "On the left, the issuer's master key is combined with the card number and card sequence number to give a unique card key. The card key and the transaction counter give a session key for one transaction. The chip uses the session key to compute the ARQC over the transaction data. On the right, the issuer rebuilds the same key, recomputes the code and compares it. If it approves, it returns an ARPC made from the ARQC and a response code, so the card can check the answer. Together this is online mutual authentication.",
  box(30, 20, 310, 64, "s", ["Issuer master key"], { size: 19 }) + box(30, 112, 310, 64, "p", ["Card key", "from master key and card data"], { size: 16, lh: 22 }) + box(30, 204, 310, 64, "p", ["Session key", "from card key and transaction counter"], { size: 16, lh: 22 }) + box(30, 296, 310, 64, "k", ["ARQC", "code over the transaction data"], { size: 16, lh: 22 }) +
  line("M185,84 L185,112") + line("M185,176 L185,204") + line("M185,268 L185,296") +
  text(185, 392, "On the chip", { size: 17, m: true }) +
  box(380, 296, 310, 64, "g", ["Issuer rebuilds the same key,", "recomputes and compares"], { size: 17, lh: 24, boldFirst: false }) + line("M340,328 L380,328") +
  box(380, 204, 310, 64, "g", ["Approved: ARPC returned", "made from the ARQC and the response"], { size: 16, lh: 22 }) + line("M535,296 L535,268") +
  box(380, 112, 310, 64, "k", ["The card checks the ARPC", "online mutual authentication"], { size: 16, lh: 22 }) + line("M535,204 L535,176") +
  text(535, 392, "At the issuer", { size: 17, m: true }));

D["risk-thresholds"] = wrap(720, 400, "Every threshold trades two errors", "A score bar split into three zones: approve, analyst review and reject. If you reject too little, bad merchants slip through. The analyst review band in the middle spends analyst time instead of losing customers. If you reject too much, good merchants are turned away. Moving the reject line trades recall against false positives.",
  text(360, 32, "Merchant risk score: low to high", { size: 19, bold: true }) +
  `<rect x="30" y="52" width="230" height="56" class="g"/><rect x="260" y="52" width="200" height="56" class="s"/><rect x="460" y="52" width="230" height="56" class="p"/>` +
  text(145, 88, "Approve", { size: 21, bold: true }) + text(360, 88, "Analyst review", { size: 21, bold: true }) + text(575, 88, "Reject", { size: 21, bold: true }) +
  `<path d="M260,40 L260,120 M460,40 L460,120" class="ln" stroke-width="3"/>` +
  lines(145, 160, ["Too lenient:", "bad merchants", "slip through"], { size: 17, lh: 24 }) + lines(360, 160, ["Costs analyst time,", "not customers"], { size: 17, lh: 24 }) + lines(575, 160, ["Too strict: good", "merchants are", "turned away"], { size: 17, lh: 24 }) +
  box(30, 258, 660, 96, "k", ["Move the reject line left: recall rises (more bad merchants caught)", "and false positives rise (more good ones refused)", "Move it right and the reverse happens"], { size: 17, lh: 28 }) +
  text(360, 382, "Test both errors on a sample before changing a line.", { size: 17, m: true }));

D["wallet-digitisation"] = wrap(720, 360, "Digitisation: a card becomes a token on a phone", "The issuer keeps the real card number, the funding account number. Digitisation gives the phone a token, a stand-in number that works only for that device and for wallet payments, together with the keys it needs to make payment codes. Two different things are called tokens: a payment token replaces the card number inside a payment, and an authentication token is a short-lived value that proves a session or a device to a server. A wallet uses both.",
  box(30, 30, 240, 92, "p", ["Issuer", "keeps the real card number", "(funding account number)"], { size: 16, lh: 23 }) + box(450, 30, 240, 92, "g", ["The phone gets", "a token and keys", "for payment codes"], { size: 16, lh: 23 }) +
  line("M270,76 L450,76") + text(360, 64, "digitisation", { size: 17, bold: true }) +
  text(360, 168, "Two different things are called tokens", { size: 19, bold: true }) +
  box(30, 188, 320, 90, "k", ["Payment token", "replaces the card number", "inside a payment"], { size: 17, lh: 24 }) + box(370, 188, 320, 90, "s", ["Authentication token", "short-lived, proves a session", "or a device to a server"], { size: 17, lh: 24 }) +
  text(360, 322, "A wallet uses both. Do not mix them up.", { size: 18, m: true }));

D["bitmap-reading"] = (() => {
  const bits = [1, 1, 0, 0, 0, 0, 0, 0];
  return wrap(720, 400, "Reading a message: type, bitmap, fields", "A message has a four digit type, a bitmap of 64 bits written as 16 hexadecimal characters, then the fields. In the example type 0100 asks an issuer for approval. The bitmap C000000000000000 begins with hex C, which is binary 1100, then 0, which is 0000. Bit 1 is the leftmost. Bits 1 and 2 are set, so two fields follow, in bit order.",
    box(20, 24, 120, 76, "k", ["0100", "type"], { size: 19, lh: 26 }) + box(160, 24, 330, 76, "s", ["C000000000000000", "bitmap: 16 hex = 64 bits"], { size: 19, lh: 26 }) + box(510, 24, 190, 76, "g", ["Fields", "in bit order"], { size: 19, lh: 26 }) +
    text(360, 142, "Open the first two hex characters: C0", { size: 19, bold: true }) +
    bits.map((b, i) => `<rect x="${95 + i * 66}" y="170" width="58" height="58" rx="10" class="${b ? "g" : "k"}"/>` + text(95 + i * 66 + 29, 208, String(b), { size: 24, bold: !!b }) + text(95 + i * 66 + 29, 250, "bit " + (i + 1), { size: 15, m: true })).join("") +
    text(215, 280, "C = 1100", { size: 18, bold: true }) + text(500, 280, "0 = 0000", { size: 18, bold: true }) +
    box(130, 302, 460, 56, "g", ["Two set bits (1 and 2), so two fields follow"], { size: 19, boldFirst: false }) +
    text(360, 386, "A set bit means the matching field follows. Bit 1 is the leftmost.", { size: 17, m: true }));
})();

D["tlv-tree"] = (() => {
  const bytes = [["70", "t"], ["0B", "l"], ["9F", "t"], ["02", "t"], ["03", "l"], ["00", "v"], ["01", "v"], ["20", "v"], ["5F", "t"], ["2A", "t"], ["02", "l"], ["09", "v"], ["78", "v"]];
  const cls = { t: "p", l: "s", v: "g" }, x0 = 31, cw = 48, gap = 4;
  return wrap(720, 400, "Tag, length, value as a tree", "An invented example of 13 bytes in hexadecimal: 70 0B 9F 02 03 00 01 20 5F 2A 02 09 78. Tag 70 is a template and its length 0B means 11 bytes follow, which contain two more elements. Tag 9F02 has length 03 and value 000120. Tag 5F2A has length 02 and value 0978. Tags are purple, lengths yellow and values green. A decoder works through the bytes as a tree.",
    text(360, 34, "Invented example, 13 bytes in hex", { size: 19, bold: true }) +
    bytes.map((b, i) => `<rect x="${x0 + i * (cw + gap)}" y="60" width="${cw}" height="56" rx="8" class="${cls[b[1]]}"/>` + text(x0 + i * (cw + gap) + cw / 2, 96, b[0], { size: 21, bold: true })).join("") +
    `<path d="M${x0 + 2 * (cw + gap)},132 L${x0 + 2 * (cw + gap)},144 L${x0 + 12 * (cw + gap) + cw},144 L${x0 + 12 * (cw + gap) + cw},132" class="ln" fill="none"/>` +
    text(360, 170, "70 is a template: length 0B means the next 11 bytes belong inside it", { size: 17 }) +
    box(30, 196, 310, 78, "k", ["9F 02 | 03 | 00 01 20", "tag 9F02, 3 bytes, value 000120"], { size: 16, lh: 24, boldFirst: true }) + box(380, 196, 310, 78, "k", ["5F 2A | 02 | 09 78", "tag 5F2A, 2 bytes, value 0978"], { size: 16, lh: 24, boldFirst: true }) +
    `<rect x="190" y="304" width="22" height="22" rx="5" class="p"/>` + text(222, 321, "tag", { size: 16, anchor: "start" }) + `<rect x="300" y="304" width="22" height="22" rx="5" class="s"/>` + text(332, 321, "length", { size: 16, anchor: "start" }) + `<rect x="430" y="304" width="22" height="22" rx="5" class="g"/>` + text(462, 321, "value", { size: 16, anchor: "start" }) +
    text(360, 372, "Lengths over 127 use extra bytes: 81, then the length.", { size: 17, m: true }));
})();

D["test-scenario"] = wrap(720, 380, "A small test scenario", "A scenario is a short list of calls, each with what you expect. Step 1 creates a purchase of 50.00 and expects it approved, and keeps the transaction id. Step 2 makes a partial refund of 20.00 using that id and expects success. Step 3 tries to refund 40.00, more than the 30.00 left, and expects it to be rejected. Each scenario should test one behaviour.",
  [["1 Purchase", "Call: buy for 50.00", "Expect: approved", "Keep: the transaction id", "k"], ["2 Partial refund", "Call: refund 20.00", "using the kept id", "Expect: success, 30.00 left", "g"], ["3 Over-refund", "Call: refund 40.00", "Expect: rejected,", "only 30.00 is left", "s"]].map((st, i) => `<rect x="${20 + i * 230}" y="40" width="210" height="170" rx="16" class="${st[4]}"/>` + text(125 + i * 230, 76, st[0], { size: 20, bold: true }) + lines(125 + i * 230, 114, st.slice(1, 4), { size: 16, lh: 28 })).join("") +
  line("M230,125 L250,125") + line("M460,125 L480,125") +
  `<path d="M125,210 L125,244 L355,244 L355,210" class="ln dash" fill="none"/>` + text(240, 270, "the kept id flows to the next step", { size: 16, m: true }) +
  text(360, 330, "One behaviour per scenario: a failure is then easy to read.", { size: 18, m: true }));

D["agent-mandate"] = wrap(720, 400, "Letting an AI agent pay safely", "The customer gives a mandate that records which agent may act, what it may buy, how much, for how long and that a person agreed. The agent gets its own key. The payment system enforces the mandate on every request and every decision goes to an audit log.",
  box(20, 40, 170, 100, "k", ["Customer", "agrees to limits"], { size: 18, lh: 25 }) + box(235, 30, 250, 120, "s", ["Mandate", "which agent, what it may buy,", "how much, for how long,", "and that a person agreed"], { size: 16, lh: 24 }) + box(530, 40, 170, 100, "p", ["Agent", "has its own key"], { size: 18, lh: 25 }) +
  line("M190,90 L235,90") + line("M485,90 L530,90") +
  line("M615,140 L615,220") + text(627, 186, "request", { size: 16, m: true, anchor: "start" }) +
  box(500, 220, 200, 84, "g", ["Payment system", "checks every request", "against the mandate"], { size: 16, lh: 23 }) +
  line("M500,262 L440,262") + box(240, 220, 200, 84, "k", ["Audit log", "records every", "decision"], { size: 16, lh: 23 }) +
  text(360, 350, "A request outside the limits is refused, whatever the agent says.", { size: 18, m: true }));

D["pos-certification"] = wrap(720, 380, "Who certifies what in POS acquiring", "Three approvals. Level 1 and 2 approve the terminal's hardware and payment kernel, once, by an accredited lab. Level 3 checks one deployment: this terminal, configured this way, with this acquirer, for each scheme, and can only be requested once Level 1 and 2 are in place. Acquirer host certification checks the interface between the acquirer and a card scheme.",
  box(20, 30, 200, 190, "p", ["Level 1 and 2", "The terminal's hardware", "and payment kernel", "Once, by an", "accredited lab"], { size: 16, lh: 26 }) +
  box(260, 30, 200, 190, "k", ["Level 3", "One deployment:", "this terminal, this", "configuration, this", "acquirer, each scheme"], { size: 16, lh: 26 }) +
  box(500, 30, 200, 190, "g", ["Host certification", "The interface between", "the acquirer and", "a card scheme", "(a separate track)"], { size: 16, lh: 26 }) +
  line("M220,125 L260,125") + text(240, 112, "first", { size: 15, m: true }) +
  text(360, 268, "Level 3 can only be requested once Level 1 and 2 are in place.", { size: 18, bold: true }) +
  text(360, 304, "Level 3 is checked for each scheme the terminal will accept.", { size: 17, m: true }) +
  text(360, 350, "Ask the acquirer which approvals your case needs.", { size: 17, m: true }));

D["close-the-day"] = wrap(720, 430, "Closing the day on a terminal", "The day's sales and refunds are totalled. At close the terminal sends totals, the count and amount of sales and refunds, to the host. If they agree the batch closes and the money can settle. If the host disagrees it answers with a mismatch, the terminal uploads its transactions and closes again with a later-attempt code. Leaving a batch open for days leaves money unsettled.",
  box(20, 36, 190, 80, "k", ["The day's sales", "and refunds"], { size: 18, lh: 25 }) + box(265, 36, 190, 80, "p", ["Terminal sends", "totals at close"], { size: 18, lh: 25 }) + box(510, 36, 190, 80, "s", ["Host compares", "with its own"], { size: 18, lh: 25 }) +
  line("M210,76 L265,76") + line("M455,76 L510,76") +
  line("M560,116 L400,196") + text(470, 150, "agree", { size: 16, m: true, anchor: "end" }) + box(265, 196, 190, 84, "g", ["Batch closes,", "money can settle"], { size: 17, lh: 24 }) +
  line("M640,116 L640,196") + text(652, 160, "disagree", { size: 16, m: true, anchor: "start" }) + box(510, 196, 190, 84, "s", ["Mismatch", "answer from host"], { size: 17, lh: 24 }) +
  line("M605,280 L605,320") + box(510, 320, 190, 70, "p", ["Terminal uploads", "its transactions"], { size: 17, lh: 24 }) +
  line("M510,355 L455,355") + box(265, 320, 190, 70, "k", ["Closes again with", "a later-attempt code"], { size: 16, lh: 23 }) +
  text(130, 340, "A batch left open for days", { size: 16, m: true }) + text(130, 362, "leaves money unsettled.", { size: 16, m: true }));

D["fee-direction"] = wrap(720, 380, "Which way a fee runs", "Two columns with invented numbers. On a purchase of 100.00 with 0.30 interchange, the acquirer is credited the amount minus interchange, 99.70. On a cash withdrawal of 100.00 with a 1.50 fee, the acquirer is credited the amount plus the fee, 101.50.",
  `<rect x="30" y="24" width="320" height="290" rx="16" class="k"/><rect x="370" y="24" width="320" height="290" rx="16" class="s"/>` +
  text(190, 62, "A purchase", { size: 22, bold: true }) + text(530, 62, "A cash withdrawal", { size: 22, bold: true }) +
  lines(190, 112, ["Cardholder buys for 100.00", "Interchange is 0.30"], { size: 18, lh: 28 }) + lines(530, 112, ["Cardholder takes out 100.00", "The fee is 1.50"], { size: 18, lh: 28 }) +
  `<path d="M60,170 L320,170 M400,170 L660,170" class="ln"/>` +
  text(190, 208, "The acquirer is credited", { size: 16, m: true }) + text(530, 208, "The acquirer is credited", { size: 16, m: true }) +
  text(190, 250, "amount minus interchange", { size: 18 }) + text(190, 288, "99.70", { size: 28, bold: true }) +
  text(530, 250, "amount plus the fee", { size: 18 }) + text(530, 288, "101.50", { size: 28, bold: true }) +
  text(360, 350, "Invented numbers. Real rates depend on region, card and how it was used.", { size: 17, m: true }));

D["triage-order"] = (() => {
  const st = [["Symptom", "What exactly happened?"], ["Outcome and timing", "Result, and when?"], ["Ids and order", "Do ids and counters match?"], ["Data shape", "Is the data the right shape?"], ["Keys and state", "Are keys, proof and state valid?"], ["Act", "Smallest safe action, then write it down"]];
  return wrap(720, 370, "A repeatable order for troubleshooting", "Six steps in two rows: the symptom in one line, outcome and timing, ids counters and ordering, data shape, keys proof and state, and finally the smallest safe action followed by a written record. Start with the symptom, not a theory.",
    st.map((s, i) => { const r = Math.floor(i / 3), c = i % 3, x = 20 + c * 230, y = 30 + r * 140; return box(x, y, 210, 100, i === 5 ? "g" : "k", [s[0], ...(s[1].length > 28 ? [s[1].slice(0, s[1].lastIndexOf(" ", 26)), s[1].slice(s[1].lastIndexOf(" ", 26) + 1)] : [s[1]])], { size: 16, lh: 24 }) + badge(x + 8, y + 8, i + 1); }).join("") +
    line("M230,80 L250,80") + line("M460,80 L480,80") + line("M230,220 L250,220") + line("M460,220 L480,220") + line("M585,130 L585,150 L125,150 L125,170") +
    text(360, 340, "Start with the symptom, not a theory.", { size: 19, bold: true }));
})();

D["flag-decision"] = wrap(720, 400, "From flags to a decision", "A rule reads status flags in a fixed order. First, is any decline flag set? If so, decline. Otherwise, is any flag set that requires an online check? If so, go online. Otherwise approve. Flags that are notes only change nothing. A word with both an online flag and a decline flag must decline.",
  box(30, 30, 300, 74, "p", ["1  Any decline flag set?"], { size: 19 }) + line("M330,67 L420,67") + text(375, 56, "yes", { size: 16, m: true }) + box(420, 30, 270, 74, "s", ["Decline"], { size: 21 }) +
  line("M180,104 L180,150") + text(194, 134, "no", { size: 16, m: true, anchor: "start" }) +
  box(30, 150, 300, 74, "p", ["2  Any online-check flag set?"], { size: 19 }) + line("M330,187 L420,187") + text(375, 176, "yes", { size: 16, m: true }) + box(420, 150, 270, 74, "k", ["Go online to the issuer"], { size: 19 }) +
  line("M180,224 L180,270") + text(194, 254, "no", { size: 16, m: true, anchor: "start" }) +
  box(30, 270, 300, 74, "g", ["3  Otherwise"], { size: 19 }) + line("M330,307 L420,307") + box(420, 270, 270, 74, "g", ["Approve"], { size: 21 }) +
  text(360, 380, "Decline flags win. Notes-only flags change nothing, but explain what happened.", { size: 17, m: true }));

D["pin-offset"] = wrap(720, 400, "How a PIN is checked with an offset", "When the PIN is chosen, the bank's module works out a natural PIN from the card number and a secret key, the customer picks their own PIN, and the bank stores only the offset, the difference between the two. When a PIN is checked, the module extracts the PIN from the block, works out the natural PIN again, applies the offset and compares. Everything happens inside secure hardware and nothing readable leaves.",
  text(20, 30, "When the PIN is chosen", { size: 19, bold: true, anchor: "start" }) +
  box(20, 44, 210, 90, "p", ["Natural PIN", "from card number and", "a secret key"], { size: 16, lh: 23 }) + box(255, 44, 210, 90, "k", ["Customer chooses", "their own PIN"], { size: 16, lh: 23 }) + box(490, 44, 210, 90, "g", ["Bank stores only", "the offset: the", "difference"], { size: 16, lh: 23 }) +
  line("M230,89 L255,89") + line("M465,89 L490,89") +
  text(20, 184, "When a PIN is checked", { size: 19, bold: true, anchor: "start" }) +
  box(20, 198, 210, 90, "k", ["Extract the PIN", "from the block"], { size: 16, lh: 23 }) + box(255, 198, 210, 90, "p", ["Work out the", "natural PIN again"], { size: 16, lh: 23 }) + box(490, 198, 210, 90, "g", ["Apply the offset", "and compare"], { size: 16, lh: 23 }) +
  line("M230,243 L255,243") + line("M465,243 L490,243") +
  text(360, 332, "All of this happens inside secure hardware.", { size: 19, bold: true }) + text(360, 362, "Nothing readable leaves the module.", { size: 17, m: true }));

D["chargeback-parties"] = (() => {
  const xs = [20, 160, 300, 440, 580], names = [["Cardholder"], ["Issuer"], ["Card scheme"], ["Acquirer"], ["Merchant"]];
  return wrap(720, 400, "Five parties and three stages of a chargeback", "Five parties from left to right: cardholder, issuer, card scheme, acquirer and merchant. Stage one, the chargeback, moves money back from the merchant's side first. Stage two, representment, carries the merchant's evidence the other way, and money returns only if the merchant wins. Stage three, escalation, is reached by few cases.",
    names.map((n, i) => box(xs[i], 30, 118, 84, i === 0 || i === 1 ? "p" : i === 2 ? "s" : "g", n, { size: 15, lh: 22 })).join("") +
    line("M640,150 L80,150", { dash: true }) + text(360, 140, "1 Chargeback: the money moves back first", { size: 17, bold: true }) +
    line("M80,196 L640,196") + text(360, 186, "2 Representment: the merchant's evidence, if it responds", { size: 17, bold: true }) +
    box(170, 240, 380, 64, "s", ["3 Escalation", "few cases reach this stage"], { size: 18, lh: 25 }) +
    text(360, 352, "The money returns to the merchant only if it wins.", { size: 18, m: true }));
})();

D["given-when-then"] = wrap(720, 400, "Acceptance criteria you can test", "A criterion has three parts. Given a card that cannot cover the amount, when the payment is submitted, then it is declined with the right code and the customer is offered another way to pay. Write the happy path first, then the declines, the retries and the duplicates.",
  [["Given", "a card that cannot", "cover the amount", "k"], ["When", "the payment is", "submitted", "p"], ["Then", "it is declined with the", "right code and the customer", "is offered another way to pay", "g"]].map((c, i) => { const x = 20 + i * 230; return `<rect x="${x}" y="30" width="210" height="150" rx="16" class="${c[c.length - 1]}"/>` + text(x + 105, 66, c[0], { size: 22, bold: true }) + lines(x + 105, 104, c.slice(1, -1), { size: 15, lh: 24 }); }).join("") +
  line("M230,105 L250,105") + line("M460,105 L480,105") +
  text(360, 226, "Write them in this order", { size: 19, bold: true }) +
  ["Happy path", "Declines", "Retries", "Duplicates"].map((t, i) => box(20 + i * 175, 246, 155, 56, "s", [t], { size: 18 }) + badge(26 + i * 175, 246, i + 1)).join("") +
  text(360, 350, "A criterion that cannot be tested is a wish, not a requirement.", { size: 18, m: true }));

D["money-trail"] = wrap(720, 340, "The money trail of one sale", "A waterfall. The customer pays 100.00. The processing fee of 1.60, which is 1.5 percent plus 0.10, is taken. The merchant receives 98.40 at the bank. In the books, revenue is 100.00, the fee is an expense of 1.60 and the bank receives 98.40.",
  text(20, 76, "Customer pays", { size: 17, bold: true, anchor: "start" }) + `<rect x="150" y="48" width="540" height="40" rx="8" class="p"/>` + text(420, 75, "100.00", { size: 20, bold: true }) +
  text(20, 146, "Processing fee", { size: 17, bold: true, anchor: "start" }) + `<rect x="${150 + 540 * 0.984}" y="118" width="${540 * 0.016}" height="40" rx="3" class="s"/>` + text(150 + 540 * 0.984 - 10, 145, "1.60 (1.5% + 0.10)", { size: 17, anchor: "end" }) +
  text(20, 216, "Merchant gets", { size: 17, bold: true, anchor: "start" }) + `<rect x="150" y="188" width="${540 * 0.984}" height="40" rx="8" class="g"/>` + text(150 + 270 * 0.984, 215, "98.40 at the bank", { size: 20, bold: true }) +
  `<path d="M150,100 L150,240 M690,100 L690,130" class="ln dash" opacity=".4"/>` +
  box(30, 262, 660, 54, "k", ["In the books: revenue 100.00, fee expense 1.60, bank 98.40"], { size: 17, boldFirst: false }));

D["settlement-calendar"] = (() => {
  const cx = (i) => 84 + i * 92, days = ["Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu"];
  const dot = (i, y) => `<circle cx="${cx(i)}" cy="${y}" r="9" class="p"/>`;
  const pill = (i, y, t, cls) => `<rect x="${cx(i) - 40}" y="${y - 15}" width="80" height="30" rx="10" class="${cls}"/>` + text(cx(i), y + 6, t, { size: 15, bold: true });
  const row = (y, title, sales, bi, fi) => text(26, y - 26, title, { size: 16, m: true, anchor: "start" }) + `<path d="M${cx(Math.min(...sales))},${y} L${cx(fi) - 40},${y}" class="ln"/>` + sales.map((i) => dot(i, y)).join("") + pill(bi, y, "batch", "s") + pill(fi, y, "funded", "g");
  return wrap(720, 400, "A settlement calendar with a weekend", "Cut-off 17:00 and funding two business days after the batch day. A Friday sale before the cut-off is in the Friday batch and funded on Tuesday. A Friday sale after the cut-off, or a Saturday or Sunday sale, joins the Monday batch and is funded on Wednesday. If Monday is a public holiday the batch moves to Tuesday and funding to Thursday.",
    `<rect x="${cx(1) - 46}" y="54" width="184" height="270" rx="10" class="s" opacity=".35"/>` +
    days.map((d, i) => text(cx(i), 44, d, { size: 19, bold: true })).join("") +
    row(120, "Friday sale before 17:00", [0], 0, 4) + row(212, "Friday after 17:00, Saturday or Sunday", [0, 1, 2], 3, 5) + row(304, "Same sales, but Monday is a public holiday", [0, 1, 2], 4, 6) +
    text(360, 360, "T+2 counts business days only: Monday to Friday, minus holidays.", { size: 17, m: true }) + text(360, 384, "Shaded: the weekend.", { size: 15, m: true }));
})();

D["three-way-recon"] = wrap(720, 380, "Three-way reconciliation", "Three sources: your records, the processor report and the bank statement. Level one matches each transaction between your records and the processor report by ID, amount and status. Level two matches the net settlement total from the processor report to one deposit on the bank statement. Whatever is left over is a break or a timing item.",
  box(20, 30, 200, 100, "k", ["Your records", "orders, refunds,", "the ledger"], { size: 17, lh: 24 }) + box(260, 30, 200, 100, "p", ["Processor report", "transactions, fees,", "settlement totals"], { size: 17, lh: 24 }) + box(500, 30, 200, 100, "g", ["Bank statement", "the deposits that", "really arrived"], { size: 17, lh: 24 }) +
  `<path d="M120,130 L120,170 L330,170 L330,130" class="ln" fill="none"/><path d="M390,130 L390,170 L600,170 L600,130" class="ln" fill="none"/>` +
  lines(225, 204, ["1  Match each transaction", "by ID, amount and status"], { size: 17, lh: 24 }) + lines(495, 204, ["2  Match the net settlement", "to one bank deposit"], { size: 17, lh: 24 }) +
  box(110, 270, 500, 66, "s", ["What is left over is an open item", "timing with a date, or a break with an owner"], { size: 17, lh: 25 }));

D["break-triage"] = (() => {
  const q = [["Does it appear on another day?", "Timing: note the expected date", "g"], ["Does the difference equal a fee?", "Fee: book it correctly", "g"], ["Is it in a foreign currency?", "Check the rate and rounding", "g"], ["Is a reference duplicated?", "Duplicate: reverse one", "g"], ["Otherwise", "Missing or bad data: ask provider", "s"]];
  return wrap(720, 450, "Triage for a break", "Ask five questions in order and stop at the first yes. Does the item appear in another day's report? Then it is timing. Is the difference equal to a fee? Then it is a fee difference. Is the item in a foreign currency? Then check the rate and rounding. Is a reference duplicated? Then reverse one. Otherwise it is missing or a data error and goes to the provider.",
    q.map((r, i) => { const y = 20 + i * 82; return box(20, y, 330, 56, i === 4 ? "k" : "p", [(i + 1) + "  " + r[0]], { size: 18, boldFirst: false }) + line(`M350,${y + 28} L400,${y + 28}`) + (i < 4 ? text(374, y + 18, "yes", { size: 15, m: true }) : "") + box(400, y, 300, 56, r[2], [r[1]], { size: 16, boldFirst: false }) + (i < 4 ? line(`M185,${y + 56} L185,${y + 82}`) + text(199, y + 74, "no", { size: 15, m: true, anchor: "start" }) : ""); }).join("") +
    text(360, 436, "Write the cause, the owner and a date on every break.", { size: 17, m: true }));
})();

D["fx-rounding"] = wrap(720, 400, "Where you round changes the answer", "Three sales of 33.33 USD at a rate of 0.9200. Rounding each sale gives 30.66 EUR three times, which is 91.98 EUR. Converting the total of 99.99 USD gives 91.9908, which rounds to 91.99 EUR. The two differ by 0.01 EUR, which is a rounding break. Agree one method and a tolerance.",
  text(187, 36, "Round each sale", { size: 21, bold: true }) + text(533, 36, "Convert the total", { size: 21, bold: true }) +
  [0, 1, 2].map((i) => box(20, 54 + i * 50, 335, 42, "k", ["33.33 x 0.9200 = 30.6636, so 30.66"], { size: 16, boldFirst: false })).join("") +
  box(365, 54, 335, 142, "k", ["Add the sales first", "3 x 33.33 = 99.99 USD", "99.99 x 0.9200 = 91.9908", "rounds to 91.99"], { size: 16, lh: 30 }) +
  box(20, 218, 335, 54, "g", ["3 x 30.66 = 91.98 EUR"], { size: 20 }) + box(365, 218, 335, 54, "g", ["91.99 EUR"], { size: 20 }) +
  box(130, 298, 460, 52, "s", ["Difference 0.01 EUR: a rounding break"], { size: 19 }) +
  text(360, 380, "Copy the processor's method and write down a tolerance.", { size: 17, m: true }));

D["month-close"] = (() => {
  const st = [["Cut off", "events belong to the", "month they happened"], ["Reconcile", "every bank and", "processor account"], ["Clear breaks", "each has a cause,", "an owner and a date"], ["Post accruals", "refunds, chargebacks", "and fees to come"], ["Review", "against last month,", "by a second person"], ["Lock the period", "later changes go", "into the next period"]];
  return wrap(720, 360, "The monthly close", "Six steps in order: cut off the period, reconcile every bank and processor account, clear or explain breaks, post accruals for refunds, chargebacks and fees to come, review and approve with a second person, and lock the period.",
    st.map((s, i) => { const r = Math.floor(i / 3), c = i % 3, x = 20 + c * 230, y = 30 + r * 140; return box(x, y, 210, 100, i === 5 ? "g" : "k", s, { size: 16, lh: 24 }) + badge(x + 8, y + 8, i + 1); }).join("") +
    line("M230,80 L250,80") + line("M460,80 L480,80") + line("M230,220 L250,220") + line("M460,220 L480,220") + line("M585,130 L585,150 L125,150 L125,170") +
    text(360, 332, "Estimates are written down, and checked next month.", { size: 18, m: true }));
})();

module.exports = D;
