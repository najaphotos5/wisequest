/**
 * The status card of one request (task-queue section 3, slack skill section 3): ONE bot reply in the request's thread,
 * edited at every step instead of posting new replies. This script only builds the text, so the format never drifts.
 *
 *   node scripts/request-card.cjs <state.json> <request id> [--greeting "<Arabic opening line>"]
 *
 * Prints the Slack mrkdwn text. Post it the first time with `slack-send.cjs chat.postMessage` (save the ts as
 * requests[id].card_ts) and afterwards with `slack-send.cjs chat.update` on that ts. slack-send adds the version line.
 *
 * Reads from the request:  id, title (or the first task's title), low, steps, tasks[{n, title, status, steps,
 * version_before, version, live_url, reason}], and state.queue (task keys "12.1") for the queue position.
 * steps = ISO UTC times: received, queued, started, checked, live, question, answered, declined, reverted.
 * Times are shown in America/Los_Angeles; the date only when it differs from the step shown before.
 */
const fs = require("fs");

const [file, idArg] = process.argv.slice(2);
if (!file || !idArg) { console.error("usage: node scripts/request-card.cjs <state.json> <id> [--greeting text]"); process.exit(1); }
const gi = process.argv.indexOf("--greeting");
const greeting = gi > 0 ? process.argv[gi + 1] : "حيّاكم الله، وجزاكم الله خيرًا 🌿";

const state = JSON.parse(fs.readFileSync(file, "utf8"));
const list = Array.isArray(state.requests) ? state.requests : Object.values(state.requests || {});
const req = list.find((r) => String(r.id) === String(idArg));
if (!req) { console.error(`request ${idArg} not found`); process.exit(1); }

const TZ = "America/Los_Angeles";
const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
let lastDay = null;
const when = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const day = dayFmt.format(d).replace(",", "");
  const t = timeFmt.format(d);
  const out = day === lastDay ? t : `${day}, ${t}`;
  lastDay = day;
  return out;
};
const duration = (a, b) => {
  const min = Math.round((new Date(b) - new Date(a)) / 60000);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 48) return m ? `${h} h ${m} min` : `${h} h`;
  return `${Math.round(h / 24)} days`;
};
const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");

const tasks = req.tasks || [];
const steps = { ...(req.steps || {}) };
// Request-level steps fall back to its tasks: started = first task started, checked/live = last task's when all are done.
const allDone = tasks.length > 0 && tasks.every((t) => ["done", "declined", "reverted"].includes(t.status));
const tSteps = (k) => tasks.map((t) => t.steps && t.steps[k]).filter(Boolean).sort();
if (!steps.started && tSteps("started").length) steps.started = tSteps("started")[0];
if (allDone && !steps.checked && tSteps("checked").length) steps.checked = tSteps("checked").at(-1);
if (allDone && !steps.live && tSteps("live").length) steps.live = tSteps("live").at(-1);

// Queue position: normal tasks first, then low ones (task-queue section 2).
const queue = state.queue || [];
const taskOf = (key) => { const [rid, n] = String(key).split("."); const r = list.find((x) => String(x.id) === rid); return { r, t: r && (r.tasks || []).find((x) => String(x.n) === n) }; };
const ordered = [...queue.filter((k) => !taskOf(k).r?.low), ...queue.filter((k) => taskOf(k).r?.low)];
const pos = ordered.findIndex((k) => String(k).split(".")[0] === String(req.id));

const title = req.title || (tasks[0] && tasks[0].title) || req.summary || "Request";
const lines = [`*📌 Request #${req.id} · ${title}*`, greeting];

const status = req.status || "";
const ended = steps.declined ? "declined" : steps.reverted && status === "reverted" ? "reverted" : null;

lines.push(`✅ Received · ${when(steps.received)}`);
const internal = req.low ? "internal queue, after #general" : "";
if (steps.queued) {
  const waiting = !steps.started && !ended;
  const notes = [waiting && pos >= 0 ? `${ordinal(pos + 1)} in line` : "", internal].filter(Boolean).join(", ");
  lines.push(`${waiting ? "⏳" : "✅"} Queued · ${when(steps.queued)}${notes ? ` (${notes})` : ""}`);
} else lines.push(`⬜ Queued${internal ? ` (${internal})` : ""}`);

if (steps.question && (!steps.answered || new Date(steps.answered) < new Date(steps.question)))
  lines.push(`🤔 Waiting for your answer · ${when(steps.question)} (see the question below)`);
else if (steps.question) lines.push(`✅ Question answered · ${when(steps.answered)}`);

if (ended === "declined") {
  lines.push(`🙏 Not done · ${when(steps.declined)}${req.reason ? `: ${req.reason}` : ""}`);
} else {
  const inProgress = steps.started && !steps.live;
  lines.push(steps.started ? `${inProgress && !steps.checked ? "✍️" : "✅"} Started · ${when(steps.started)}` : "⬜ Started");
  lines.push(steps.checked ? `✅ Checked on computer and phone · ${when(steps.checked)}` : "⬜ Checked on computer and phone");
  if (steps.live) {
    const first = tasks.find((t) => t.version_before), last = [...tasks].reverse().find((t) => t.version);
    const vers = first && last ? ` · ${first.version_before} → ${last.version}` : "";
    const url = [...tasks].reverse().find((t) => t.live_url)?.live_url || req.live_url;
    lines.push(`✅ Live · ${when(steps.live)}${vers}${url ? ` · <${url}|see it live>` : ""}`);
  } else lines.push("⬜ Live");
}

// One line per task when there are several.
if (tasks.length > 1) {
  const icon = { done: "✅", in_progress: "✍️", "in-progress": "✍️", working: "✍️", "needs-info": "🤔", declined: "🙏", reverted: "↩️" };
  for (const t of tasks) {
    const at = t.steps && (t.steps.reverted || t.steps.live || t.steps.started);
    lines.push(`   ${icon[t.status] || "⏳"} ${req.id}.${t.n} ${t.title || ""}${at ? ` · ${when(at)}` : ""}`);
  }
}

if (steps.reverted) lines.push(`↩️ Undone · ${when(steps.reverted)}${req.revert_reason ? `: ${req.revert_reason}` : ""}`);
if (steps.live && steps.received) lines.push(`⏱ ${duration(steps.received, steps.live)} from request to live`);
if (steps.live && !steps.reverted) lines.push("Reply `undo` here (or react ↩️) to undo it.");

console.log(lines.join("\n"));
