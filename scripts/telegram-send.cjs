/**
 * The ONE way any WiseQuest routine sends or edits a bot message in the Telegram group (bot-operations 1c).
 * It guarantees the version line (telegram-voice rule 5) is on every message, and falls back to plain text if HTML fails.
 *
 *   node scripts/telegram-send.cjs <method> <body.json | -> [--file field=path ...] [--dry-run]
 *
 * <method>  any Bot API method (sendMessage, editMessageText, sendPhoto, sendDocument, sendVideo, sendMediaGroup, editMessageCaption,
 *           deleteMessage, setMessageReaction, createForumTopic, deleteForumTopic, pinChatMessage, ...).
 * body      JSON body (a file path, or - for stdin). For uploads, refer to files as "attach://<field>" and pass --file <field>=<path>.
 * --dry-run prints the final body (with the version line added) and sends nothing.
 *
 * Version line: for text and captions sent to a group chat (negative chat_id), if the text has no line starting with "🏷",
 * it inserts "🏷 <a href=COMMIT>vX</a> · 💬 No website change" above the final hashtag line (or at the end).
 * The version is VERSION on origin/main and the link is its latest commit (same as `scripts/version-log.ts current`).
 * Messages that report a change must write their own line (before → after) with `version-log.ts links`; this is only the safety net.
 *
 * Token: env TELEGRAM_BOT_TOKEN (never printed). Prints JSON { ok, message_id?, result?, error?, version_line_added }.
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const REPO_URL = "https://github.com/najaphotos5/wisequest";
const args = process.argv.slice(2);
const dry = args.includes("--dry-run");
const files = [];
for (let i = 0; i < args.length; i++) if (args[i] === "--file") files.push(args[++i]);
const positional = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--file");
const [method, bodyArg] = positional;
if (!method || !bodyArg) {
  console.error("usage: node scripts/telegram-send.cjs <method> <body.json|-> [--file field=path ...] [--dry-run]");
  process.exit(1);
}
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN && !dry) {
  console.error("TELEGRAM_BOT_TOKEN is not set");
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
function withVersion(text, html) {
  if (typeof text !== "string" || /^\s*🏷/m.test(text)) return text;
  const v = currentVersion();
  if (!v) return text;
  const tag = html && v.url ? `<a href="${v.url}">${v.version}</a>` : v.url ? `${v.version} (${v.url})` : v.version;
  const line = `🏷 ${tag} · 💬 No website change`;
  const lines = text.replace(/\s+$/, "").split("\n");
  const last = lines[lines.length - 1];
  if (/^\s*(#\w+\s*)+$/.test(last)) lines.splice(lines.length - 1, 0, line);
  else lines.push(line);
  added = true;
  return lines.join("\n");
}

const toGroup = Number(body.chat_id) < 0;
const isHtml = (o) => (o.parse_mode || "").toUpperCase() === "HTML";
if (toGroup) {
  if (["sendMessage", "editMessageText"].includes(method)) body.text = withVersion(body.text, isHtml(body));
  if (["sendPhoto", "sendDocument", "sendVideo", "sendAnimation", "editMessageCaption"].includes(method)) {
    body.caption = withVersion(body.caption ?? "", isHtml(body));
    if (body.caption.length > 1024) console.error("warning: caption is over 1,024 characters; shorten it");
  }
  if (method === "sendMediaGroup" && Array.isArray(body.media) && body.media[0]) {
    body.media[0].caption = withVersion(body.media[0].caption ?? "", isHtml(body.media[0]));
  }
}

if (dry) {
  console.log(JSON.stringify({ dry_run: true, method, version_line_added: added, body }, null, 2));
  process.exit(0);
}

async function send(b) {
  const url = `https://api.telegram.org/bot${TOKEN}/${method}`;
  let res;
  if (files.length) {
    const form = new FormData();
    for (const [k, v] of Object.entries(b)) form.append(k, typeof v === "string" ? v : JSON.stringify(v));
    for (const f of files) {
      const [field, p] = [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)];
      form.append(field, new Blob([fs.readFileSync(p)]), path.basename(p));
    }
    res = await fetch(url, { method: "POST", body: form });
  } else {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  }
  return res.json();
}

const stripHtml = (t) => (typeof t === "string" ? t.replace(/<a href="([^"]+)">([^<]*)<\/a>/g, "$2 ($1)").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : t);

(async () => {
  let j = await send(body);
  if (!j.ok && /can't parse entities/i.test(j.description || "")) {
    // HTML rejected: resend the same text as plain text (telegram-voice), never skip the message.
    const plain = { ...body };
    delete plain.parse_mode;
    for (const k of ["text", "caption"]) if (plain[k]) plain[k] = stripHtml(plain[k]);
    if (Array.isArray(plain.media)) plain.media = plain.media.map((m) => { const c = { ...m }; delete c.parse_mode; if (c.caption) c.caption = stripHtml(c.caption); return c; });
    j = await send(plain);
  }
  const r = j.result;
  const message_id = Array.isArray(r) ? r[0]?.message_id : r?.message_id;
  const extra = Array.isArray(r) ? { message_ids: r.map((m) => m.message_id) } : r && typeof r === "object" && message_id === undefined ? { result: r } : r === true ? {} : {};
  console.log(JSON.stringify({ ok: j.ok, message_id, ...extra, ...(j.ok ? {} : { error: j.description }), version_line_added: added }));
  process.exit(j.ok ? 0 : 1);
})();
