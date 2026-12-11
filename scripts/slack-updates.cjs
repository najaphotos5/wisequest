/**
 * The ONE way the hourly assistant reads Slack (slack skill). Read-only: Slack has no "ack", so it is always safe to repeat.
 *
 *   node scripts/slack-updates.cjs [--since <unix seconds>] [--days N] [--lookback-days N]
 *
 * Reads #general and every direct message to the bot: every message from --since (default: the last --days, default 3),
 * PLUS every post of the last --lookback-days (default 14) with its whole thread, so a new reply or reaction on an
 * OLDER post (yesterday's idea, a request from last week, a "✅ Live" reply someone reacts ↩️ to) is never missed.
 * Messages older than --since carry "old": true; their reactions are current. The routine compares everything with
 * state.slack (seen message ts, recorded reactions) to find what is new; nothing here changes Slack.
 *
 * Prints JSON { since, lookback, bot_user_id, channels: { requests: [...], dm: [...] }, counts } ("requests" = #general).
 * Each message: { ts, thread_ts?, user, bot?, text, reactions: [{name, users}], files: [{name, mimetype}], reply_count?, channel }.
 * Token: env SLACK_BOT_TOKEN (never printed).
 */
const TOKEN = process.env.SLACK_BOT_TOKEN;
if (!TOKEN) { console.error("SLACK_BOT_TOKEN is not set"); process.exit(1); }
const CHANNELS = { requests: "C0CRK8CL3QE" }; // #general, the one channel since 2026-12-11
// #main (the previous channel) is still read until 2026-12-25 so replies in its old threads are not missed (slack skill).
if (Date.now() < Date.parse("2026-12-25T00:00:00Z")) CHANNELS.old_main = "C0CRG0VHDDK";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args[i + 1]) : d; };
const since = opt("--since", Math.floor(Date.now() / 1000) - opt("--days", 3) * 86400);
const lookback = Math.min(since, Math.floor(Date.now() / 1000) - opt("--lookback-days", 14) * 86400);

const get = async (m, params) => {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`https://slack.com/api/${m}?${new URLSearchParams(params)}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (r.status === 429 && attempt < 4) { await new Promise((s) => setTimeout(s, (Number(r.headers.get("retry-after")) || 2) * 1000)); continue; }
    const j = await r.json();
    if (!j.ok) throw new Error(`${m}: ${j.error}`);
    return j;
  }
};

const slim = (m, channel) => ({
  channel,
  ts: m.ts,
  ...(Number(m.ts) < since ? { old: true } : {}),
  ...(m.thread_ts && m.thread_ts !== m.ts ? { thread_ts: m.thread_ts } : {}),
  user: m.user ?? null,
  ...(m.bot_id ? { bot: true } : {}),
  ...(m.subtype ? { subtype: m.subtype } : {}),
  text: m.text ?? "",
  reactions: (m.reactions || []).map((r) => ({ name: r.name, users: r.users })),
  files: (m.files || []).map((f) => ({ name: f.name, mimetype: f.mimetype })),
  ...(m.reply_count ? { reply_count: m.reply_count, latest_reply: m.latest_reply } : {}),
});

async function readChannel(id) {
  const out = [];
  let cursor;
  do {
    const j = await get("conversations.history", { channel: id, oldest: String(lookback), limit: "200", ...(cursor ? { cursor } : {}) });
    for (const m of j.messages) {
      out.push(slim(m, id));
      if (m.reply_count) {
        const rep = await get("conversations.replies", { channel: id, ts: m.ts, limit: "200" });
        for (const r of rep.messages.slice(1)) out.push(slim(r, id));
      }
    }
    cursor = j.response_metadata?.next_cursor;
  } while (cursor);
  return out.sort((a, b) => Number(a.ts) - Number(b.ts));
}

(async () => {
  const me = await get("auth.test", {});
  const channels = {};
  for (const [name, id] of Object.entries(CHANNELS)) {
    try { channels[name] = await readChannel(id); }
    catch (e) { if (name === "requests") throw e; channels[name] = []; console.error(`slack-updates: skipped ${name} (${e.message})`); }
  }
  const ims = await get("conversations.list", { types: "im", limit: "200" });
  channels.dm = [];
  for (const im of ims.channels) channels.dm.push(...(await readChannel(im.id)));
  const counts = Object.fromEntries(Object.entries(channels).map(([k, v]) => [k, v.filter((m) => !m.old).length]));
  counts.older_posts_checked = Object.values(channels).flat().filter((m) => m.old).length;
  console.error(`slack-updates: since ${new Date(since * 1000).toISOString()} · ${JSON.stringify(counts)}`);
  console.log(JSON.stringify({ since, lookback, bot_user_id: me.user_id, channels, counts }, null, 2));
})().catch((e) => { console.error(`slack-updates failed: ${e.message}`); process.exit(1); });
