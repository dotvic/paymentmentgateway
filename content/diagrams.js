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

module.exports = D;
