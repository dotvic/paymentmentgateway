"use strict";
// Audio explanations: each guide and lesson can have a narrated MP3 made once with ElevenLabs text-to-speech and stored on the data volume.
// Listeners are served the saved file, so listening costs nothing. Generation is an admin action, previews the character count first,
// and only regenerates items whose text changed. Without ELEVENLABS_API_KEY nothing is generated and no Listen buttons appear.

module.exports = function ({ ctx, esc }) {
  const fs = require("fs"), pathMod = require("path"), crypto = require("crypto");
  const { send, bad, readBody } = ctx;
  const K = require("../content/knowledge"), COURSES = require("../content/academy");
  const DIR = process.env.AUDIO_DIR || pathMod.join(pathMod.dirname(process.env.DB_FILE || process.env.DATA_FILE || "./data.json"), "audio");
  const VOICE = () => process.env.ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
  const MODEL = () => process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2";
  const CHUNK = 4000, CPM = 900; // characters per request, characters spoken per minute (estimate)

  // markdown to something pleasant to listen to
  function speech(title, lead, md) {
    const out = [];
    let fence = false;
    for (let line of String(md).split("\n")) {
      if (/^\s*```/.test(line)) { fence = !fence; continue; }
      if (fence || /^( {4}|\t)/.test(line) || /^\s*\|/.test(line) || /^\s*[-*_]{3,}\s*$/.test(line)) continue;
      line = line.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*_]/g, "").replace(/<[^>]+>/g, "").trim();
      if (!line) { out.push(""); continue; }
      const h = line.match(/^#{1,6}\s+(.*)$/);
      if (h) { out.push("", h[1].replace(/[.:]?$/, "."), ""); continue; }
      line = line.replace(/^[-*+]\s+/, "").replace(/^\d+[.)]\s+/, "").replace(/^>\s*/, "");
      out.push(/[.!?:;)]$/.test(line) ? line : line + ".");
    }
    const body = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return [title.replace(/[.]?$/, "."), lead, body].filter(Boolean).join("\n\n");
  }
  function items() {
    const list = [];
    for (const p of K.pages) if (p.slug !== "glossary" && p.category !== "Reference") list.push({ key: "k:" + p.slug, label: p.title, text: speech(p.title, p.summary, p.markdown) });
    for (const c of COURSES) c.lessons.forEach((l, i) => list.push({ key: `l:${c.id}:${i}`, label: `${c.title}: ${l.title}`, text: speech(l.title, "", l.md) }));
    return list;
  }
  const file = (key, ext) => pathMod.join(DIR, key.replace(/:/g, "-") + "." + ext);
  const hash = (t) => crypto.createHash("sha256").update(t + "|" + VOICE() + "|" + MODEL()).digest("hex").slice(0, 16);
  const meta = (key) => { try { return JSON.parse(fs.readFileSync(file(key, "json"), "utf8")); } catch { return null; } };
  const has = (key) => { try { return fs.existsSync(file(key, "mp3")); } catch { return false; } };
  const configured = () => !!process.env.ELEVENLABS_API_KEY;

  function chunks(text) {
    const parts = [], paras = text.split(/\n\n+/); let cur = "";
    for (let p of paras) {
      while (p.length > CHUNK) { const cut = p.lastIndexOf(". ", CHUNK); const at = cut > 500 ? cut + 1 : CHUNK; if (cur) { parts.push(cur); cur = ""; } parts.push(p.slice(0, at)); p = p.slice(at).trim(); }
      if (cur && (cur + "\n\n" + p).length > CHUNK) { parts.push(cur); cur = ""; }
      cur = cur ? cur + "\n\n" + p : p;
    }
    if (cur) parts.push(cur);
    return parts;
  }
  async function tts(text) {
    const r = await fetch(`${process.env.ELEVENLABS_API_BASE || "https://api.elevenlabs.io"}/v1/text-to-speech/${encodeURIComponent(VOICE())}?output_format=mp3_44100_64`, {
      method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: MODEL() }), signal: AbortSignal.timeout(120000),
    });
    if (!r.ok) { const e = new Error("ElevenLabs returned " + r.status); e.status = r.status; e.detail = (await r.text().catch(() => "")).slice(0, 200); throw e; }
    return Buffer.from(await r.arrayBuffer());
  }
  async function generate(it) {
    const bufs = []; for (const c of chunks(it.text)) bufs.push(await tts(c));
    fs.mkdirSync(DIR, { recursive: true });
    const tmp = file(it.key, "mp3") + ".tmp"; fs.writeFileSync(tmp, Buffer.concat(bufs)); fs.renameSync(tmp, file(it.key, "mp3"));
    fs.writeFileSync(file(it.key, "json"), JSON.stringify({ hash: hash(it.text), chars: it.text.length, voice: VOICE(), model: MODEL(), at: new Date().toISOString() }));
  }
  const status = (it) => { const m = has(it.key) && meta(it.key); return !m ? "missing" : m.hash === hash(it.text) ? "ok" : "stale"; };

  // used by pages: a native audio player, shown only when a file exists
  ctx.audio = {
    player(key) {
      if (!has(key)) return "";
      const [kind, ...rest] = key.split(":"), name = rest.join("-"), m = meta(key), mins = m ? Math.max(1, Math.round(m.chars / CPM)) : 1;
      return `<div class="panel listen" style="display:block;max-width:760px"><strong>Listen to this</strong> <span class="hint">about ${mins} min · voice generated by AI</span><audio controls preload="none" style="display:block;width:100%;margin-top:8px" src="/audio/${kind}/${esc(name)}.mp3"></audio></div>`;
    },
  };

  return {
    async handle(req, res, path, m) {
      const mt = path.match(/^\/audio\/([kl])\/([a-z0-9-]+)\.mp3$/);
      if (!mt || (m !== "GET" && m !== "HEAD")) return false;
      const f = pathMod.join(DIR, mt[1] + "-" + mt[2] + ".mp3");
      let st; try { st = fs.statSync(f); } catch { send(res, 404, { error: { code: "not_found", message: "No audio for this page yet" } }); return true; }
      const h = { "content-type": "audio/mpeg", "accept-ranges": "bytes", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" };
      const rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
      if (rg) {
        let a = rg[1] === "" ? Math.max(0, st.size - Number(rg[2])) : Number(rg[1]), b = rg[1] !== "" && rg[2] !== "" ? Math.min(Number(rg[2]), st.size - 1) : st.size - 1;
        if (!(a <= b) || a >= st.size) { res.writeHead(416, { "content-range": "bytes */" + st.size }); res.end(); return true; }
        res.writeHead(206, { ...h, "content-range": `bytes ${a}-${b}/${st.size}`, "content-length": b - a + 1 });
        if (m === "HEAD") res.end(); else fs.createReadStream(f, { start: a, end: b }).pipe(res); return true;
      }
      res.writeHead(200, { ...h, "content-length": st.size });
      if (m === "HEAD") res.end(); else fs.createReadStream(f).pipe(res);
      return true;
    },
    async admin(req, res, path, m) {
      if (m === "GET" && path === "/admin/audio/plan") {
        const rows = items().map((it) => ({ key: it.key, label: it.label, chars: it.text.length, status: status(it) }));
        const todo = rows.filter((r) => r.status !== "ok");
        send(res, 200, { configured: configured(), voice: VOICE(), model: MODEL(), total_items: rows.length, done: rows.length - todo.length, to_generate: todo.length, chars_to_generate: todo.reduce((s, r) => s + r.chars, 0), items: rows }); return true;
      }
      if (m === "POST" && path === "/admin/audio/generate") {
        if (!configured()) throw bad(409, "not_configured", "ELEVENLABS_API_KEY is not set on this app");
        const b = await readBody(req), all = items(), limit = Math.min(Math.max(Number(b.limit) || 3, 1), 6);
        let pick = b.items === "all" ? all : all.filter((it) => Array.isArray(b.items) && b.items.includes(it.key));
        if (!pick.length) throw bad(400, "invalid_request", 'Give items as a list of keys such as ["k:tokenization"] or "all"');
        const todo = pick.filter((it) => b.force || status(it) !== "ok"), batch = todo.slice(0, limit), results = [];
        if (b.dry_run) { send(res, 200, { dry_run: true, would_generate: todo.map((it) => ({ key: it.key, chars: it.text.length })), chars: todo.reduce((s, it) => s + it.text.length, 0) }); return true; }
        for (const it of batch) {
          try { await generate(it); results.push({ key: it.key, ok: true, chars: it.text.length }); }
          catch (e) { results.push({ key: it.key, ok: false, error: e.message, detail: e.detail }); if ([401, 402, 429].includes(e.status)) break; }
        }
        send(res, 200, { generated: results.filter((r) => r.ok).length, results, remaining: Math.max(0, todo.length - results.filter((r) => r.ok).length), stopped: results.some((r) => !r.ok) }); return true;
      }
      return false;
    },
  };
};
