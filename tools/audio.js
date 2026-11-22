#!/usr/bin/env node
"use strict";
// Generate narrated audio for Zanboxx guides and lessons through the admin API.
//   PowerShell:  $env:ADMIN_TOKEN = "<your admin token>"; node tools/audio.js https://zanboxx.com plan
//                node tools/audio.js https://zanboxx.com generate k:tokenization l:merchant-risk:0
//                node tools/audio.js https://zanboxx.com generate all --yes
// "plan" shows how many characters would be sent to ElevenLabs. "generate" asks nothing for named items, but "all" needs --yes.
const [base, cmd, ...rest] = process.argv.slice(2);
const token = process.env.ADMIN_TOKEN;
if (!base || !cmd || !token) { console.error("Usage: set ADMIN_TOKEN, then: node tools/audio.js <site-url> plan | generate <keys...|all> [--yes] [--force]"); process.exit(1); }
const api = async (method, path, body) => {
  const r = await fetch(base.replace(/\/$/, "") + path, { method, headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j)); return j;
};
(async () => {
  if (cmd === "plan") {
    const p = await api("GET", "/admin/audio/plan");
    console.log(`Configured: ${p.configured}  voice: ${p.voice}  model: ${p.model}\nItems: ${p.total_items}, done: ${p.done}, to generate: ${p.to_generate}, characters to send: ${p.chars_to_generate}`);
    for (const i of p.items.filter((x) => x.status !== "ok")) console.log(`  ${i.status.padEnd(7)} ${String(i.chars).padStart(6)}  ${i.key}  ${i.label}`);
    return;
  }
  if (cmd === "generate") {
    const keys = rest.filter((a) => !a.startsWith("--")), yes = rest.includes("--yes"), force = rest.includes("--force");
    if (!keys.length) throw new Error("Name the items to generate, or use: all --yes");
    const items = keys.includes("all") ? "all" : keys;
    const dry = await api("POST", "/admin/audio/generate", { items, dry_run: true, force });
    console.log(`Would generate ${dry.would_generate.length} items, ${dry.chars} characters.`);
    if (!dry.would_generate.length) return;
    if (items === "all" && !yes) throw new Error("That is the whole site. Re-run with --yes to confirm.");
    for (;;) {
      const r = await api("POST", "/admin/audio/generate", { items, limit: 3, force: false });
      for (const x of r.results) console.log(x.ok ? "done   " + x.key : "FAILED " + x.key + " " + x.error + " " + (x.detail || ""));
      if (r.stopped) { console.log("Stopped because of an error. Fix it and run the command again; finished items are kept."); process.exit(1); }
      if (!r.remaining) break;
    }
    console.log("Finished.");
    return;
  }
  throw new Error("Unknown command " + cmd);
})().catch((e) => { console.error(e.message); process.exit(1); });
