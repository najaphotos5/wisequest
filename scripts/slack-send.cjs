/**
 * The ONE way any WiseQuest routine posts, edits or reacts in Slack (slack skill). It guarantees the version line on every message and never prints the token.
 *
 *   node scripts/slack-send.cjs <method> <body.json | -> [--file path] [--dry-run]
 *
 * <method>  any Slack Web API write method: chat.postMessage, chat.update, chat.delete, reactions.add, reactions.remove,
 *           pins.add, ... plus the shortcut "upload", which uploads --file to body.channel (optionally in body.thread_ts)
 *           with body.initial_comment as its text (files.getUploadURLExternal → upload → files.completeUploadExternal).
 * body      JSON body (a file path, or - for stdin). Text is Slack mrkdwn: *bold*, _italic_, <url|label>, > quote.
 * --dry-run prints the final body (with the version line added) and sends nothing.
 *
 * Version line: for chat.postMessage, chat.update and upload, if the text has no line starting with "🏷", it inserts
 * "🏷 <COMMIT_URL|vX> · 💬 No website change" above a final hashtag line (or at the end). Messages that report a change
 * write their own before → after line with `npx tsx scripts/version-log.ts links <sha>`; this is only the safety net.
 *
 * Token: env SLACK_BOT_TOKEN (never printed). Prints JSON { ok, ts?, channel?, file_id?, error?, version_line_added }.
 * For upload, ts is the message that carries the file (save it as slack_ts; reply in its thread with thread_ts).
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const REPO_URL = "https://github.com/najaphotos5/wisequest";
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const fileIdx = args.indexOf("--file");
const filePath = fileIdx >= 0 ? args[fileIdx + 1] : null;
const positional = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--file");
const [method, bodyArg] = positional;
if (!method || !bodyArg) {
  console.error("usage: node scripts/slack-send.cjs <method> <body.json|-> [--file path] [--dry-run]");
  process.exit(1);
}
const TOKEN = process.env.SLACK_BOT_TOKEN;
if (!TOKEN && !dry) {
  console.error("SLACK_BOT_TOKEN is not set");
  process.exit(1);
}
const body = JSON.parse(bodyArg === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(bodyArg, "utf8"));

function currentVersion() {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], cwd: path.resolve(__dirname, "..") }).trim();
  try { git("fetch", "-q", "origin", "main"); } catch {}
  try {
    const sha = git("rev-parse", "origin/main");
    return { version: git("show", `${sha}:VERSION`), url: `${REPO_URL}/commit/${sha}` };
  } catch {
    try { return { version: fs.readFileSync(path.resolve(__dirname, "../VERSION"), "utf8").trim(), url: null }; } catch { return null; }
  }
}

let added = false;
function withVersion(text) {
  if (typeof text !== "string" || /^\s*🏷/m.test(text)) return text;
  const v = currentVersion();
  if (!v) return text;
  const line = `🏷 ${v.url ? `<${v.url}|${v.version}>` : v.version} · 💬 No website change`;
  const lines = text.replace(/\s+$/, "").split("\n");
  if (/^\s*(#\w+\s*)+$/.test(lines[lines.length - 1])) lines.splice(lines.length - 1, 0, line);
  else lines.push(line);
  added = true;
  return lines.join("\n");
}

if (["chat.postMessage", "chat.update"].includes(method)) body.text = withVersion(body.text ?? "");
// No link previews by default (the version line links to GitHub, which would otherwise expand into a large card).
if (method === "chat.postMessage") { body.unfurl_links ??= false; body.unfurl_media ??= false; }
if (method === "upload") body.initial_comment = withVersion(body.initial_comment ?? "");

if (dry) {
  console.log(JSON.stringify({ dry_run: true, method, version_line_added: added, body, file: filePath }, null, 2));
  process.exit(0);
}

const api = (m, payload, form = false) =>
  fetch(`https://slack.com/api/${m}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": form ? "application/x-www-form-urlencoded" : "application/json; charset=utf-8" },
    body: form ? new URLSearchParams(payload) : JSON.stringify(payload),
  }).then((r) => r.json());

(async () => {
  let out;
  if (method === "upload") {
    if (!filePath) { console.error("upload needs --file <path>"); process.exit(1); }
    const bytes = fs.readFileSync(filePath);
    const filename = body.filename || path.basename(filePath);
    const u = await api("files.getUploadURLExternal", { filename, length: String(bytes.length) }, true);
    if (!u.ok) { console.log(JSON.stringify({ ok: false, error: u.error, version_line_added: added })); process.exit(1); }
    const up = await fetch(u.upload_url, { method: "POST", body: bytes });
    if (!up.ok) { console.log(JSON.stringify({ ok: false, error: `upload HTTP ${up.status}`, version_line_added: added })); process.exit(1); }
    const done = await api("files.completeUploadExternal", {
      files: [{ id: u.file_id, title: body.title || filename }],
      channel_id: body.channel,
      ...(body.thread_ts ? { thread_ts: body.thread_ts } : {}),
      ...(body.initial_comment ? { initial_comment: body.initial_comment } : {}),
    });
    out = { ok: done.ok, file_id: u.file_id, ...(done.ok ? {} : { error: done.error }) };
    // The message ts of the shared file (so a routine can save it as slack_ts or reply in its thread).
    // Slack fills in "shares" a moment after the upload, so ask a few times.
    if (done.ok) {
      for (let i = 0; i < 6 && !out.ts; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const info = await fetch(`https://slack.com/api/files.info?file=${u.file_id}`, { headers: { Authorization: `Bearer ${TOKEN}` } }).then((r) => r.json());
        const shares = { ...(info.file?.shares?.public || {}), ...(info.file?.shares?.private || {}) };
        const share = (shares[body.channel] || [])[0];
        if (share) out.ts = share.ts;
      }
      out.channel = body.channel;
    }
  } else {
    const j = await api(method, body);
    out = { ok: j.ok, ...(j.ts ? { ts: j.ts } : {}), ...(j.channel ? { channel: j.channel } : {}), ...(j.ok ? {} : { error: j.error }) };
    // "already_reacted" / "no_reaction" are harmless for reaction updates.
    if (!j.ok && ["already_reacted", "no_reaction", "already_pinned"].includes(j.error)) out.ok = true;
  }
  console.log(JSON.stringify({ ...out, version_line_added: added }));
  process.exit(out.ok ? 0 : 1);
})();
