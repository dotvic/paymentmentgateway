"use strict";
// Hire an SME: a moderated directory where subject-matter experts list themselves and fintech companies find them.
// Zanboxx only introduces the parties. No contracts, no payments, no escrow. Profiles are self-declared and reviewed before they appear.
module.exports = function ({ html, notFound, ctx, UI, MD, esc }) {
  const ACAD = require("../content/academy");
  const crypto = require("crypto");
  const { send, bad, readBody, rnd, DB, save, saveMaps, limited, clientIp } = ctx;
  const profiles = () => (DB.records.expert = DB.records.expert || {});
  const enquiries = () => (DB.records.enquiry = DB.records.enquiry || {});

  const TOPICS = { "card-payments": "Card payments", acquiring: "Acquiring and merchants", issuing: "Issuing and card programmes", "authentication-3ds": "3-D Secure and authentication", "fraud-risk": "Fraud and risk", "disputes-chargebacks": "Disputes and chargebacks", "settlement-reconciliation": "Settlement and reconciliation", "instant-payments": "Instant payments", "open-banking": "Open banking", "iso20022-messaging": "ISO 20022 and messaging", "terminals-emv": "Terminals and EMV", "pin-cryptography": "PIN and cryptography", "tokenization-wallets": "Tokenization and wallets", "bnpl-lending": "Buy now pay later and credit", "platform-payouts": "Platform payouts", "compliance-licensing": "Compliance and licensing", "api-integration": "API integration", "testing-certification": "Testing and certification", "ai-payments": "AI in payments" };
  const PROJECT_TYPES = { review: "Review or audit", design: "Design or architecture", integration: "Integration help", certification: "Certification support", training: "Training or workshop", interim: "Interim role", research: "Research or writing" };
  const RATE_BANDS = { "on-request": "On request", "under-100": "Under 100 per hour", "100-200": "100 to 200 per hour", "over-200": "Over 200 per hour" };
  const AVAIL = { available: "Available", limited: "Limited availability", unavailable: "Not available" };
  const WORK = { remote: "Remote", onsite: "On site", both: "Remote or on site" };
  const HIDE_AT = 3, RENEW_DAYS = 180, DAY = 864e5, MAX_PROFILES = 3000, MAX_INBOX = 100;
  const writeHits = new Map(), reportHits = new Map(), enqHits = new Map(), enqPair = new Map();

  const oneLine = (v, max, name, min = 2) => { const s = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim(); if (s.length < min || s.length > max) throw bad(400, "invalid_request", `${name} must be ${min} to ${max} characters`); return s; };
  const text = (v, min, max, name) => { const s = String(v == null ? "" : v).replace(/\r/g, "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, " ").trim(); if (s.length < min || s.length > max) throw bad(400, "invalid_request", `${name} must be ${min} to ${max} characters`); return s; };
  const pickMany = (v, table, name, min, max) => { if (!Array.isArray(v)) throw bad(400, "invalid_request", `${name} must be a list`); const out = [...new Set(v.map(String))]; if (out.length < min || out.length > max || out.some((x) => !(x in table))) throw bad(400, "invalid_request", `${name}: choose ${min} to ${max} from ${Object.keys(table).join(", ")}`); return out; };
  const pickOne = (v, table, name) => { if (!(String(v) in table)) throw bad(400, "invalid_request", `${name} must be one of ${Object.keys(table).join(", ")}`); return String(v); };
  function validate(b) {
    if (!b || typeof b !== "object") throw bad(400, "invalid_request", "Send a JSON body");
    const years = Number(b.years); if (!Number.isInteger(years) || years < 0 || years > 60) throw bad(400, "invalid_request", "years must be a whole number from 0 to 60");
    const langs = (Array.isArray(b.languages) ? b.languages : String(b.languages || "").split(",")).map((x) => String(x).trim()).filter(Boolean);
    if (langs.length < 1 || langs.length > 5 || langs.some((l) => !/^[A-Za-z][A-Za-z -]{1,19}$/.test(l))) throw bad(400, "invalid_request", "languages: give 1 to 5 language names");
    const rawLinks = (Array.isArray(b.links) ? b.links : []).map((x) => String(x).trim()).filter(Boolean);
    if (rawLinks.length > 2) throw bad(400, "invalid_request", "At most 2 links");
    const links = rawLinks.map((l) => { let u; try { u = new URL(l); } catch { throw bad(400, "invalid_request", "Each link must be a valid https address"); } if (u.protocol !== "https:" || u.username || u.password || l.length > 200) throw bad(400, "invalid_request", "Links must be https addresses without credentials"); return u.href; });
    return {
      display_name: oneLine(b.display_name, 60, "display_name"), headline: oneLine(b.headline, 120, "headline", 10), bio: text(b.bio, 80, 2000, "bio"),
      topics: pickMany(b.topics, TOPICS, "topics", 1, 6), project_types: pickMany(b.project_types, PROJECT_TYPES, "project_types", 1, 4),
      years, rate_band: pickOne(b.rate_band, RATE_BANDS, "rate_band"), availability: pickOne(b.availability, AVAIL, "availability"), work: pickOne(b.work, WORK, "work"),
      region: oneLine(b.region, 60, "region"), languages: langs, links, accepts_enquiries: b.accepts_enquiries !== false, show_badges: b.show_badges === true,
    };
  }
  // Fields that change what a reviewer approved. Availability, rate band and the two switches can change without a new review.
  const REVIEWED = ["display_name", "headline", "bio", "topics", "project_types", "years", "work", "region", "languages", "links", "show_badges"];
  const sameReviewed = (a, b) => REVIEWED.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));

  const live = (e) => e.status === "approved" && Date.parse(e.expires_at) > Date.now() && e.reports.length < HIDE_AT;
  const doneCourses = (acc) => {
    const done = new Set(ACAD.filter((c) => { const p = acc && acc.academy && acc.academy.courses[c.id]; return p && p.lessons.length === c.lessons.length && p.quiz.passed && c.tasks.every((t) => p.tasks[t.id]); }).map((c) => c.id));
    for (const c of ACAD) if (done.has(c.id)) for (const old of c.supersedes || []) done.add(old);
    return done;
  };
  const badges = (e) => { if (!e.show_badges) return []; const d = doneCourses(DB.accounts[e.account]); return ACAD.filter((c) => d.has(c.id) && c.status !== "superseded").map((c) => ({ id: c.id, title: c.title })); };
  const pub = (e, full) => ({ id: e.id, display_name: e.display_name, headline: e.headline, topics: e.topics, years: e.years, project_types: e.project_types, rate_band: e.rate_band, availability: e.availability, work: e.work, region: e.region, languages: e.languages, accepts_enquiries: e.accepts_enquiries && e.availability !== "unavailable", badges: badges(e), updated_at: e.updated_at, ...(full ? { bio: e.bio, links: e.links } : {}) });
  const own = (e) => ({ ...pub(e, true), accepts_enquiries_setting: e.accepts_enquiries, show_badges: e.show_badges, status: e.status, reports: e.reports.length, reject_reason: e.reject_reason || null, expires_at: e.expires_at });
  const mine = (acc) => Object.values(profiles()).find((e) => e.account === acc.id);
  const verified = (acc, what) => { if (!acc.email_verified) throw bad(403, "email_not_verified", `Verify your email in the Payment Labs before ${what}`); };
  const rank = { available: 0, limited: 1, unavailable: 2 };

  const NOTICE = `Profiles are written by the experts themselves and reviewed only for basic rules. Zanboxx does not verify skills, employ, recommend or vouch for anyone, and is not a party to any engagement. Completed Zanboxx courses show that someone finished the course, not an accredited qualification. Agree scope, price and contract directly. Do not share real customer or card data in enquiries.`;
  const gate = `<div id="gate" class="panel" style="display:none"><strong>The directory is for signed-in accounts.</strong> It protects the experts from scraping. Creating a free sandbox account takes one click. <button class="primary" type="button" id="mk">Create a free account</button> <span id="gm" class="hint"></span></div>`;
  const gateScript = `async function need(go){if(Z.hasKey()){go();return;}var g=document.getElementById("gate");g.style.display="";document.getElementById("mk").onclick=async function(){if(await Z.ensureKey()){g.style.display="none";go();}else document.getElementById("gm").textContent="Could not create an account.";};}`;
  const opts = (t, all) => (all ? `<option value="">${all}</option>` : "") + Object.entries(t).map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("");
  const flagships = () => ACAD.filter((c) => c.status === "flagship");

  function indexPage() {
    const body = `<div class="crumbs">Hire an SME</div><h1>Hire an SME</h1><p class="lede">Find a payments or fintech subject-matter expert for a specific project: a review, a design, a certification, a workshop. Experts list themselves. You contact them directly.</p>
<p><a href="/experts/join">List yourself as an expert</a> · <a href="/experts/inbox">My enquiries</a></p>${gate}
<div class="panel"><div class="grid" style="gap:10px">
<input class="f" id="q" type="search" placeholder="Search name, headline, region" aria-label="Search experts" autocomplete="off">
<select id="topic" aria-label="Topic">${opts(TOPICS, "Any topic")}</select><select id="ptype" aria-label="Project type">${opts(PROJECT_TYPES, "Any project type")}</select>
<select id="avail" aria-label="Availability">${opts(AVAIL, "Any availability")}</select><select id="rate" aria-label="Rate">${opts(RATE_BANDS, "Any rate")}</select>
<select id="work" aria-label="Remote or on site">${opts(WORK, "Remote or on site")}</select>
<select id="course" aria-label="Completed course"><option value="">Any completed course</option>${flagships().map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("")}</select></div></div>
<p class="hint" id="n"></p><div id="list"></div><p class="hint">${esc(NOTICE)} Rates are indicative, in your own currency, and set by each expert.</p>`;
    const script = `${gateScript}
var T=${JSON.stringify(TOPICS)},A=${JSON.stringify(AVAIL)},R=${JSON.stringify(RATE_BANDS)},W=${JSON.stringify(WORK)},timer;
function card(e){var tags=e.topics.map(function(t){return '<span class="tag">'+Z.esc(T[t]||t)+'</span>';}).join(" ");var b=e.badges.length?'<br><span class="hint">Completed on Zanboxx: '+e.badges.map(function(x){return Z.esc(x.title);}).join(", ")+'</span>':"";
return '<article class="panel"><h3 style="margin:0"><a href="/experts/'+Z.esc(e.id)+'">'+Z.esc(e.display_name)+'</a></h3><p style="margin:2px 0">'+Z.esc(e.headline)+'</p><p style="margin:4px 0">'+Z.esc(e.region)+' · '+Z.esc(W[e.work])+' · '+e.years+' years · <span class="tag">'+Z.esc(A[e.availability])+'</span> <span class="tag">'+Z.esc(R[e.rate_band])+'</span></p><p style="margin:4px 0">'+tags+'</p>'+b+'</article>';}
async function load(){var p=[["q","q"],["topic","topic"],["ptype","project_type"],["avail","availability"],["rate","rate"],["work","work"],["course","course"]].map(function(x){var v=document.getElementById(x[0]).value.trim();return v?x[1]+"="+encodeURIComponent(v):"";}).filter(Boolean).join("&");
var r=await Z.api("GET","/v1/experts"+(p?"?"+p:""));if(r.status!==200){document.getElementById("n").textContent=Z.msg(r);return;}var d=r.body.data;document.getElementById("n").textContent=d.length+" expert"+(d.length===1?"":"s");
document.getElementById("list").innerHTML=d.length?d.map(card).join(""):'<p class="panel">No experts match yet. <a href="/experts/join">List yourself</a> or loosen the filters.</p>';}
["q","topic","ptype","avail","rate","work","course"].forEach(function(i){document.getElementById(i).addEventListener(i==="q"?"input":"change",function(){clearTimeout(timer);timer=setTimeout(load,250);});});
need(load);`;
    return UI.shell({ title: "Hire an SME – Zanboxx", description: "A directory of payments and fintech subject-matter experts for specific projects.", active: "experts", body, script, noindex: true });
  }
  function expertPage(id) {
    const body = `<div class="crumbs"><a href="/experts">Hire an SME</a> / Expert</div>${gate}<div id="out" class="hint">Loading…</div>`;
    const script = `${gateScript}
var T=${JSON.stringify(TOPICS)},P=${JSON.stringify(PROJECT_TYPES)},A=${JSON.stringify(AVAIL)},R=${JSON.stringify(RATE_BANDS)},W=${JSON.stringify(WORK)},ID=${JSON.stringify(id)},O=document.getElementById("out");
async function show(){var r=await Z.api("GET","/v1/experts/"+ID);if(r.status!==200){O.textContent=Z.msg(r);return;}var e=r.body;
var links=e.links.length?'<p>'+e.links.map(function(l){return '<a href="'+Z.esc(l)+'" target="_blank" rel="noopener noreferrer nofollow ugc">'+Z.esc(l.replace(/^https:\\/\\//,""))+'</a>';}).join(" · ")+'</p>':"";
var badges=e.badges.length?'<h2>Completed on Zanboxx</h2><p>'+e.badges.map(function(x){return '<a href="/academy/'+Z.esc(x.id)+'">'+Z.esc(x.title)+'</a>';}).join(", ")+'</p><p class="hint">Completion of a course, not an accredited qualification.</p>':"";
var form=e.accepts_enquiries?'<h2>Send an enquiry</h2><form class="panel" id="f" autocomplete="off"><label class="l" for="co">Your company</label><input class="f" id="co" maxlength="80" required><label class="l" for="pt">Project type</label><select id="pt">'+e.project_types.map(function(p){return '<option value="'+Z.esc(p)+'">'+Z.esc(P[p])+'</option>';}).join("")+'</select><label class="l" for="bu">Budget or timeframe (optional)</label><input class="f" id="bu" maxlength="60"><label class="l" for="re">Reply email (only this expert sees it)</label><input class="f" id="re" type="email" maxlength="120" required><label class="l" for="ms">What do you need? (40 to 2000 characters)</label><textarea class="f" id="ms" rows="6" maxlength="2000" required></textarea><p class="hint">You need a verified email on your account. Do not include real customer or card data. Limits: 5 enquiries a day, one per expert a week.</p><button class="primary" type="submit">Send enquiry</button> <span id="m" class="hint"></span></form>':'<p class="panel">This expert is not taking enquiries right now.</p>';
O.className="";O.innerHTML='<h1>'+Z.esc(e.display_name)+'</h1><p class="lede">'+Z.esc(e.headline)+'</p><p>'+Z.esc(e.region)+' · '+Z.esc(W[e.work])+' · '+e.years+' years · '+e.languages.map(Z.esc).join(", ")+' · <span class="tag">'+Z.esc(A[e.availability])+'</span> <span class="tag">'+Z.esc(R[e.rate_band])+'</span></p><p>'+e.topics.map(function(t){return '<span class="tag">'+Z.esc(T[t]||t)+'</span>';}).join(" ")+'</p><h2>About</h2><p style="white-space:pre-wrap">'+Z.esc(e.bio)+'</p><h2>Projects</h2><p>'+e.project_types.map(function(p){return Z.esc(P[p]);}).join(", ")+'</p>'+links+badges+form+'<p class="hint">${esc(NOTICE)} <button type="button" id="rep" class="small">Report this profile</button> <span id="rm"></span></p>';
document.getElementById("rep").onclick=async function(){var x=await Z.api("POST","/v1/experts/"+ID+"/report");document.getElementById("rm").textContent=x.status===200?"Thanks, we will look at it.":Z.msg(x);};
var f=document.getElementById("f");if(f)f.onsubmit=async function(ev){ev.preventDefault();var v=function(i){return document.getElementById(i).value;};var x=await Z.api("POST","/v1/experts/"+ID+"/enquiries",{company:v("co"),project_type:v("pt"),budget:v("bu"),reply_email:v("re"),message:v("ms")});document.getElementById("m").textContent=x.status===201?"Sent. The expert will reply by email if interested.":Z.msg(x);if(x.status===201)f.reset();};}
need(show);`;
    return UI.shell({ title: "Expert – Zanboxx", description: "A fintech subject-matter expert.", active: "experts", body, script, noindex: true });
  }
  function joinPage() {
    const box = (name, t) => Object.entries(t).map(([k, v]) => `<label style="display:inline-flex;gap:6px;margin:2px 14px 2px 0;align-items:center"><input type="checkbox" name="${name}" value="${esc(k)}" style="width:auto;margin:0"> ${esc(v)}</label>`).join("");
    const body = `<div class="crumbs"><a href="/experts">Hire an SME</a> / List yourself</div><h1>List yourself as an expert</h1><p class="lede">Free during the pilot. You need a sandbox account with a verified email (verify it in the <a href="/labs">Payment Labs</a>). New and changed profiles are reviewed before they appear, and stay listed for ${RENEW_DAYS} days until you renew.</p>${gate}
<div id="st" class="panel" style="display:none"></div>
<form class="panel" id="f" autocomplete="off">
<label class="l" for="dn">Name or alias shown</label><input class="f" id="dn" maxlength="60" required>
<label class="l" for="hl">Headline (10 to 120 characters)</label><input class="f" id="hl" maxlength="120" required placeholder="Acquiring and certification specialist, 12 years">
<label class="l" for="bio">About you and the work you do (80 to 2000 characters, plain text)</label><textarea class="f" id="bio" rows="8" maxlength="2000" required></textarea>
<label class="l">Topics (1 to 6)</label><div>${box("topics", TOPICS)}</div>
<label class="l">Project types (1 to 4)</label><div>${box("ptypes", PROJECT_TYPES)}</div>
<label class="l" for="yr">Years of experience</label><input class="f" id="yr" type="number" min="0" max="60" required>
<label class="l" for="rt">Rate band (indicative, your currency)</label><select id="rt">${opts(RATE_BANDS)}</select>
<label class="l" for="av">Availability</label><select id="av">${opts(AVAIL)}</select>
<label class="l" for="wk">Remote or on site</label><select id="wk">${opts(WORK)}</select>
<label class="l" for="rg">Region</label><input class="f" id="rg" maxlength="60" required placeholder="Warsaw, Poland">
<label class="l" for="lg">Languages (comma separated, up to 5)</label><input class="f" id="lg" maxlength="100" required placeholder="English, Polish">
<label class="l" for="l1">Links (optional, https)</label><input class="f" id="l1" type="url" maxlength="200" placeholder="https://www.linkedin.com/in/..."><input class="f" id="l2" type="url" maxlength="200" style="margin-top:6px">
<p><label><input type="checkbox" id="ae" checked style="width:auto"> Accept enquiries through Zanboxx</label><br><label><input type="checkbox" id="sb" style="width:auto"> Show the Zanboxx courses I have completed</label></p>
<p class="hint">Rules: be honest about your experience, no fees to be listed or contacted, no personal data of others, no real card data. We may reject or remove any profile. Only your name or alias, headline, bio, region, languages and links are public to signed-in users. Your email is never shown.</p>
<button class="primary" type="submit">Submit for review</button> <button type="button" id="rn" style="display:none">Renew</button> <button type="button" id="del" style="display:none">Delete my profile</button> <span id="m" class="hint"></span></form>`;
    const script = `${gateScript}
var $=function(i){return document.getElementById(i);},checked=function(n){return [].slice.call(document.querySelectorAll('input[name="'+n+'"]:checked')).map(function(x){return x.value;});};
async function load(){var r=await Z.api("GET","/v1/experts/me");if(r.status!==200||!r.body||!r.body.id)return;var e=r.body;
$("dn").value=e.display_name;$("hl").value=e.headline;$("bio").value=e.bio;$("yr").value=e.years;$("rt").value=e.rate_band;$("av").value=e.availability;$("wk").value=e.work;$("rg").value=e.region;$("lg").value=e.languages.join(", ");$("l1").value=e.links[0]||"";$("l2").value=e.links[1]||"";$("ae").checked=e.accepts_enquiries_setting;$("sb").checked=e.show_badges;
[].slice.call(document.querySelectorAll('input[name="topics"]')).forEach(function(c){c.checked=e.topics.indexOf(c.value)>=0;});[].slice.call(document.querySelectorAll('input[name="ptypes"]')).forEach(function(c){c.checked=e.project_types.indexOf(c.value)>=0;});
var s=$("st");s.style.display="";s.innerHTML='<strong>Status: '+Z.esc(e.status)+'</strong>'+(e.reject_reason?' — '+Z.esc(e.reject_reason):'')+' <span class="hint">Listed until '+Z.esc(String(e.expires_at).slice(0,10))+'. Reports: '+e.reports+'.</span>'+(e.status==="approved"?' <a href="/experts/'+Z.esc(e.id)+'">View</a>':'');$("rn").style.display=e.status==="approved"?"":"none";$("del").style.display="";}
$("f").onsubmit=async function(ev){ev.preventDefault();var m=$("m");if(!(await Z.ensureKey())){m.textContent="Could not create your account.";return;}
var r=await Z.api("PUT","/v1/experts/me",{display_name:$("dn").value,headline:$("hl").value,bio:$("bio").value,topics:checked("topics"),project_types:checked("ptypes"),years:Number($("yr").value),rate_band:$("rt").value,availability:$("av").value,work:$("wk").value,region:$("rg").value,languages:$("lg").value,links:[$("l1").value,$("l2").value],accepts_enquiries:$("ae").checked,show_badges:$("sb").checked});
m.textContent=r.status===200||r.status===201?"Saved. Status: "+r.body.status+".":Z.msg(r);if(r.status<300)load();};
$("rn").onclick=async function(){var r=await Z.api("POST","/v1/experts/me/renew");$("m").textContent=r.status===200?"Renewed.":Z.msg(r);load();};
$("del").onclick=async function(){if(!confirm("Delete your profile and its enquiries?"))return;var r=await Z.api("DELETE","/v1/experts/me");$("m").textContent=r.status===200?"Deleted.":Z.msg(r);if(r.status===200)setTimeout(function(){location.href="/experts";},800);};
need(load);`;
    return UI.shell({ title: "List yourself – Hire an SME", description: "List yourself as a fintech subject-matter expert.", active: "experts", body, script, noindex: true });
  }
  function inboxPage() {
    const body = `<div class="crumbs"><a href="/experts">Hire an SME</a> / My enquiries</div><h1>My enquiries</h1><p class="lede">Enquiries sent to your expert profile. Zanboxx does not send email notifications, so check back here. Reply by email from your own account. Never send confidential material to someone you have not vetted.</p>${gate}<div id="out" class="hint">Loading…</div>`;
    const script = `${gateScript}
var P=${JSON.stringify(PROJECT_TYPES)};
async function load(){var r=await Z.api("GET","/v1/experts/inbox");var o=document.getElementById("out");if(r.status!==200){o.textContent=Z.msg(r);return;}var d=r.body.data;o.className="";
o.innerHTML=d.length?d.map(function(q){return '<article class="panel"><strong>'+Z.esc(q.company)+'</strong> '+(q.read?'':'<span class="tag">new</span> ')+'<span class="tag">'+Z.esc(P[q.project_type]||q.project_type)+'</span>'+(q.budget?' <span class="tag">'+Z.esc(q.budget)+'</span>':'')+'<p style="white-space:pre-wrap;margin:6px 0">'+Z.esc(q.message)+'</p><p class="hint">Reply to <a href="mailto:'+Z.esc(q.reply_email)+'">'+Z.esc(q.reply_email)+'</a> · '+Z.esc(q.created_at.slice(0,10))+' <button type="button" class="small" data-r="'+Z.esc(q.id)+'">Mark read</button> <button type="button" class="small" data-d="'+Z.esc(q.id)+'">Delete</button></p></article>';}).join(""):'<p class="panel">No enquiries yet.</p>';}
document.addEventListener("click",async function(e){var a=e.target.dataset||{};if(a.r){await Z.api("POST","/v1/experts/inbox/"+a.r+"/read");load();}if(a.d){await Z.api("DELETE","/v1/experts/inbox/"+a.d);load();}});
need(load);`;
    return UI.shell({ title: "My enquiries – Hire an SME", description: "Enquiries sent to your expert profile.", active: "experts", body, script, noindex: true });
  }

  const find = (id) => profiles()[id];
  const removeEnquiries = (eid) => { for (const [k, q] of Object.entries(enquiries())) if (q.expert === eid) delete enquiries()[k]; };
  const hashOf = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);
  return {
    async handle(req, res, path, m) {
      let mt;
      if (m === "GET" && (path === "/experts" || path === "/experts/")) { html(res, 200, indexPage(), true); return true; }
      if (m === "GET" && path === "/experts/join") { html(res, 200, joinPage()); return true; }
      if (m === "GET" && path === "/experts/inbox") { html(res, 200, inboxPage()); return true; }
      if (m === "GET" && (mt = path.match(/^\/experts\/(exp_[a-f0-9]+)$/))) { html(res, 200, expertPage(mt[1])); return true; }
      if (path.startsWith("/experts/")) { notFound(res, "experts", "page"); return true; }
      if (!path.startsWith("/v1/experts")) return false;

      const acc = ctx.authed(req);
      if (m === "GET" && path === "/v1/experts") {
        const sp = new URL(req.url, "http://x").searchParams, q = (sp.get("q") || "").toLowerCase().slice(0, 60);
        const f = { topic: sp.get("topic"), project_type: sp.get("project_type"), availability: sp.get("availability"), rate: sp.get("rate"), work: sp.get("work"), course: sp.get("course") };
        const out = Object.values(profiles()).filter(live)
          .filter((e) => !q || (e.display_name + " " + e.headline + " " + e.region).toLowerCase().includes(q))
          .filter((e) => !f.topic || e.topics.includes(f.topic)).filter((e) => !f.project_type || e.project_types.includes(f.project_type))
          .filter((e) => !f.availability || e.availability === f.availability).filter((e) => !f.rate || e.rate_band === f.rate).filter((e) => !f.work || e.work === f.work || e.work === "both")
          .filter((e) => !f.course || badges(e).some((b) => b.id === f.course))
          .sort((a, b) => rank[a.availability] - rank[b.availability] || String(b.updated_at).localeCompare(String(a.updated_at))).slice(0, 100).map((e) => pub(e));
        send(res, 200, { data: out }); return true;
      }
      if (m === "GET" && path === "/v1/experts/me") { const e = mine(acc); send(res, 200, e ? own(e) : null); return true; }
      if (m === "PUT" && path === "/v1/experts/me") {
        verified(acc, "listing yourself");
        if (limited(writeHits, acc.id, 20, 3600e3)) throw bad(429, "rate_limited", "Slow down");
        const v = validate(await readBody(req)), now = new Date().toISOString(); let e = mine(acc);
        if (!e) {
          if (Object.keys(profiles()).length >= MAX_PROFILES) throw bad(409, "limit", "The directory is full; try again later");
          const id = "exp_" + rnd(8); e = profiles()[id] = { id, account: acc.id, ...v, status: "pending", created_at: now, updated_at: now, approved_at: null, expires_at: new Date(Date.now() + RENEW_DAYS * DAY).toISOString(), reports: [] };
          saveMaps(); send(res, 201, own(e)); return true;
        }
        const changed = !sameReviewed(e, v); Object.assign(e, v); e.updated_at = now;
        if (changed) { e.status = "pending"; e.reject_reason = null; e.approved_at = null; }
        saveMaps(); send(res, 200, own(e)); return true;
      }
      if (m === "POST" && path === "/v1/experts/me/renew") {
        const e = mine(acc); if (!e || e.status !== "approved") throw bad(409, "not_listed", "Only an approved profile can be renewed");
        e.expires_at = new Date(Date.now() + RENEW_DAYS * DAY).toISOString(); e.updated_at = new Date().toISOString(); saveMaps(); send(res, 200, own(e)); return true;
      }
      if (m === "DELETE" && path === "/v1/experts/me") { const e = mine(acc); if (!e) throw bad(404, "not_found", "You have no profile"); removeEnquiries(e.id); delete profiles()[e.id]; saveMaps(); send(res, 200, { deleted: true }); return true; }
      if (m === "GET" && path === "/v1/experts/inbox") {
        const e = mine(acc); const data = e ? Object.values(enquiries()).filter((q) => q.expert === e.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map((q) => ({ id: q.id, company: q.company, project_type: q.project_type, budget: q.budget || null, message: q.message, reply_email: q.reply_email, created_at: q.created_at, read: q.read })) : [];
        send(res, 200, { data }); return true;
      }
      if ((mt = path.match(/^\/v1\/experts\/inbox\/(enq_[a-f0-9]+)(\/read)?$/))) {
        const e = mine(acc), q = enquiries()[mt[1]]; if (!e || !q || q.expert !== e.id) throw bad(404, "not_found", "No such enquiry");
        if (m === "POST" && mt[2]) { q.read = true; saveMaps(); send(res, 200, { read: true }); return true; }
        if (m === "DELETE" && !mt[2]) { delete enquiries()[q.id]; saveMaps(); send(res, 200, { deleted: true }); return true; }
        return false;
      }
      if (m === "GET" && (mt = path.match(/^\/v1\/experts\/(exp_[a-f0-9]+)$/))) { const e = find(mt[1]); if (!e || !(live(e) || e.account === acc.id)) throw bad(404, "not_found", "No such expert"); send(res, 200, pub(e, true)); return true; }
      if (m === "POST" && (mt = path.match(/^\/v1\/experts\/(exp_[a-f0-9]+)\/report$/))) {
        const e = find(mt[1]); if (!e || !live(e)) throw bad(404, "not_found", "No such expert");
        if (limited(reportHits, clientIp(req), 10, 3600e3)) throw bad(429, "rate_limited", "Too many reports");
        const who = hashOf("rep:" + acc.id); if (!e.reports.includes(who)) { e.reports.push(who); saveMaps(); }
        send(res, 200, { reported: true }); return true;
      }
      if (m === "POST" && (mt = path.match(/^\/v1\/experts\/(exp_[a-f0-9]+)\/enquiries$/))) {
        verified(acc, "sending an enquiry");
        const e = find(mt[1]); if (!e || !live(e) || !e.accepts_enquiries || e.availability === "unavailable") throw bad(404, "not_found", "This expert is not taking enquiries");
        if (e.account === acc.id) throw bad(409, "own_profile", "You cannot send an enquiry to yourself");
        const b = await readBody(req); if (!b || typeof b !== "object") throw bad(400, "invalid_request", "Send a JSON body");
        const reply = oneLine(b.reply_email, 120, "reply_email", 5); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(reply)) throw bad(400, "invalid_request", "reply_email must be a valid email address");
        const rec = { id: "enq_" + rnd(8), expert: e.id, from: acc.id, company: oneLine(b.company, 80, "company"), project_type: pickOne(b.project_type, PROJECT_TYPES, "project_type"), budget: b.budget ? oneLine(b.budget, 60, "budget", 1) : "", message: text(b.message, 40, 2000, "message"), reply_email: reply, created_at: new Date().toISOString(), read: false };
        if (limited(enqHits, acc.id, 5, DAY)) throw bad(429, "rate_limited", "At most 5 enquiries a day");
        if (limited(enqPair, acc.id + ":" + e.id, 1, 7 * DAY)) throw bad(429, "rate_limited", "You already sent this expert an enquiry this week");
        const mineQ = Object.values(enquiries()).filter((q) => q.expert === e.id).sort((a, b2) => a.created_at.localeCompare(b2.created_at));
        while (mineQ.length >= MAX_INBOX) delete enquiries()[mineQ.shift().id];
        enquiries()[rec.id] = rec; saveMaps(); send(res, 201, { id: rec.id, sent: true }); return true;
      }
      return false;
    },
    async admin(req, res, path, m) {
      let mt;
      if (m === "GET" && path === "/admin/experts") {
        const st = new URL(req.url, "http://x").searchParams.get("status");
        send(res, 200, { data: Object.values(profiles()).filter((e) => !st || e.status === st).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200).map((e) => ({ ...own(e), account: e.account })) }); return true;
      }
      if (m === "POST" && (mt = path.match(/^\/admin\/experts\/(exp_[a-f0-9]+)\/(approve|reject)$/))) {
        const e = find(mt[1]); if (!e) throw bad(404, "not_found", "No such expert");
        if (mt[2] === "approve") { e.status = "approved"; e.approved_at = new Date().toISOString(); e.expires_at = new Date(Date.now() + RENEW_DAYS * DAY).toISOString(); e.reports = []; e.reject_reason = null; }
        else { const b = await readBody(req); e.status = "rejected"; e.reject_reason = String((b && b.reason) || "Does not meet the listing rules").slice(0, 200); }
        saveMaps(); send(res, 200, own(e)); return true;
      }
      if (m === "DELETE" && (mt = path.match(/^\/admin\/experts\/(exp_[a-f0-9]+)$/))) { if (!find(mt[1])) throw bad(404, "not_found", "No such expert"); removeEnquiries(mt[1]); delete profiles()[mt[1]]; saveMaps(); send(res, 200, { deleted: true }); return true; }
      return false;
    },
  };
};
