"use strict";
// Test clock page. The API (GET /v1/clock, POST /v1/clock/advance, POST /v1/clock/reset) lives in server.js because it
// sweeps disputes; this module only serves the page.

module.exports = function ({ html, ctx, UI }) {
  const css = `<style>.t td,.t th{white-space:normal;overflow-wrap:anywhere;padding:5px 8px;border-bottom:1px solid var(--line,#e3e7ef);text-align:left}.mono{font-family:ui-monospace,Menlo,monospace}.row button{margin:3px 4px 3px 0}</style>`;
  function page() {
    const body = `${css}<div class="crumbs"><a href="/labs">Payment Labs</a> / Test clock</div><h1>Test clock</h1>
<p class="lede">Real deadlines take days. The test clock moves your account forward in time so you can see what happens when a dispute response window closes, a bank review finishes, or a settlement day arrives. It only affects your own test account. Payment timestamps stay real.</p>
<div class="panel"><strong>Account time</strong><div id="st" class="hint">Create a test key to start.</div><p class="row"><button type="button" data-h="1">+1 hour</button><button type="button" data-d="1">+1 day</button><button type="button" data-d="3">+3 days</button><button type="button" data-d="7">+7 days</button><button type="button" id="rs">Reset</button> <span id="cm" class="hint"></span></p></div>
<div class="panel"><strong>Open disputes</strong><div id="ds" class="hint">None.</div><p class="hint">Create a dispute (POST /v1/disputes, or the <a href="/labs/evidence">evidence pack lab</a>) with a short response window, advance the clock past it and watch it be lost. Also affects settlement dates: a batch closed after advancing uses the clock's date.</p></div>`;
    const script = `function $(i){return document.getElementById(i);}
async function call(a,b,c){if(!(await Z.ensureKey()))return {status:0,body:{}};return Z.api(a,b,c);}
function draw(b){$('st').innerHTML='<table class="t"><tr><th>Real time</th><td class="mono">'+Z.esc(b.real_now)+'</td></tr><tr><th>Account time</th><td class="mono">'+Z.esc(b.now)+'</td></tr><tr><th>Ahead by</th><td>'+Math.round(b.offset_seconds/360)/10+' hours (limit '+b.max_offset_days+' days)</td></tr></table>';$('ds').innerHTML=b.open_disputes.length?'<table class="t"><tr><th>Dispute</th><th>State</th><th>Due by</th><th>Review ends</th></tr>'+b.open_disputes.map(function(d){return '<tr><td class="mono">'+Z.esc(d.id)+'</td><td>'+Z.esc(d.state)+'</td><td class="mono">'+Z.esc(d.due_by)+'</td><td class="mono">'+Z.esc(d.review_at||'')+'</td></tr>';}).join('')+'</table>':'None open.';}
async function load(){var r=await call('GET','/v1/clock');if(r.status!==200){$('cm').textContent=Z.msg(r)||'';return;}draw(r.body);}
async function adv(body){var r=await call('POST','/v1/clock/advance',body);$('cm').textContent=r.status===200?'Moved.':Z.msg(r);if(r.status===200)draw(r.body);}
[].slice.call(document.querySelectorAll('button[data-h],button[data-d]')).forEach(function(b){b.onclick=function(){adv(b.getAttribute('data-h')?{hours:1}:{days:Number(b.getAttribute('data-d'))});};});
$('rs').onclick=async function(){var r=await call('POST','/v1/clock/reset');$('cm').textContent=r.status===200?'Reset.':Z.msg(r);if(r.status===200)draw(r.body);};
if(Z.hasKey())load();`;
    return UI.shell({ title: "Test clock – Zanboxx", description: "Move your test account forward in time to see dispute deadlines, reviews and settlement days arrive.", active: "labs", body, script });
  }
  return { async handle(req, res, path, m) { if (m === "GET" && path === "/labs/clock") { html(res, 200, page()); return true; } return false; } };
};
