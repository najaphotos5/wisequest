/**
 * WiseQuest Slack relay: a Google Apps Script web app that gives the bot real Slack slash commands (slack skill).
 *
 * CONNECTED (2026-12-11): deployed from the owner's jadnaja15 Google account (project "WiseQuest Slack relay"). Its /exec URL is the
 * Request URL of EVERY slash command of the Slack app (all bot commands: /todo, /progress, /queue, /stats…; see the
 * app manifest). Slack reserves /status, /mute and /feedback, so those are /progress, /quiet and /helpful.
 *
 * Slack needs an answer to a slash command within 3 seconds, but the bot only runs hourly. This script answers at once
 * (a private "got it" note to the person) and posts the command into #general (or #internal_dev when typed there) as a relay message, which the hourly
 * run then handles like any other message:
 *   📝 /todo from <@U123>:            (a request; the text follows as a quote)
 *   📝 <@U123> asked: /progress 12    (any other command)
 *
 * Setup (script.google.com, owner's Google account):
 *   - Optional script property GITHUB_TOKEN: /todo then wakes the hourly assistant at once (see wake_).
 *   - Project Settings → Script Properties: SLACK_BOT_TOKEN (xoxb-…) and SLACK_VERIFICATION_TOKEN (Slack app →
 *     Basic Information → Verification Token). Never put either in this file: the repo is public.
 *   - Deploy → Web app, execute as me, access: anyone. The /exec URL is the Request URL of each Slack slash command.
 * Apps Script cannot read request headers, so it checks the verification token and the workspace id in the body.
 * The source of truth is this file in the repo; paste it into the Apps Script project after any change and redeploy
 * (Deploy → Manage deployments → edit → new version, so the URL stays the same).
 */
const MAIN = "C0CRK8CL3QE"; // #general
const INTERNAL = "C0CTWPT454Y"; // #internal_dev (private; low-priority requests stay there)
const TEAM = "T0CRF0RC9GB";
const REPO = "najaphotos5/wisequest";

function doGet() {
  return ContentService.createTextOutput("WiseQuest Slack relay is running.");
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const props = PropertiesService.getScriptProperties();
  const expected = props.getProperty("SLACK_VERIFICATION_TOKEN");
  if (!expected || p.token !== expected || p.team_id !== TEAM) return reply_("Sorry, this request could not be verified.");

  const cmd = String(p.command || "").replace(/^\//, "").toLowerCase();
  const text = String(p.text || "").trim();
  if (cmd === "todo" && !text) {
    return reply_("Please write your request after /todo, for example: /todo Add fasting times to the Ramadan page");
  }

  // A command typed in #internal_dev is relayed there (its requests are low priority); everything else goes to #general.
  const target = p.channel_id === INTERNAL ? INTERNAL : MAIN;
  const where = target === INTERNAL ? "#internal_dev" : "#general";

  const lines = cmd === "todo"
    ? ["📝 /todo from <@" + p.user_id + ">:", text.split("\n").map(function (l) { return "> " + l; }).join("\n")]
    : ["📝 <@" + p.user_id + "> asked: /" + cmd + (text ? " " + text : "")];
  const version = versionLine_();
  if (version) lines.push(version);

  let res;
  try {
    res = JSON.parse(UrlFetchApp.fetch("https://slack.com/api/chat.postMessage", {
      method: "post",
      contentType: "application/json; charset=utf-8",
      headers: { Authorization: "Bearer " + props.getProperty("SLACK_BOT_TOKEN") },
      payload: JSON.stringify({ channel: target, text: lines.join("\n"), unfurl_links: false, unfurl_media: false }),
      muteHttpExceptions: true,
    }).getContentText());
  } catch (err) {
    res = { ok: false };
  }
  if (!res.ok) return reply_("Sorry, something went wrong. Please write your request in " + where + " as a message instead.");

  // Wake the hourly assistant now: a comment on the locked "Slack wake-up" issue starts it through a GitHub trigger on
  // that cloud task. Only /todo does this. No request text goes to GitHub (the repo is public). Optional: needs the
  // script property GITHUB_TOKEN (fine-grained, this repo only, Issues: read and write); without it the hourly run picks it up.
  const woke = cmd === "todo" && target === MAIN && wake_(props.getProperty("GITHUB_TOKEN"), res.ts);

  const link = "https://wisequest.slack.com/archives/" + target + "/p" + String(res.ts).replace(".", "");
  return reply_(cmd === "todo"
    ? "📝 Thank you, your request is in <" + link + "|" + where + ">. The bot " + (target === INTERNAL ? "adds it to the internal queue within the hour (done after the #general requests)" : woke ? "starts on it in a few minutes" : "adds it to the queue within the hour") + " (👀 means it is queued) and tells you in its thread when it is live. Reply in that thread to add more."
    : "📝 Thank you, the bot will answer <" + link + "|in " + where + "> within the hour, in that message's thread.");
}

const WAKE_ISSUE = 70; // "Slack wake-up" (locked)

function wake_(token, ts) {
  if (!token) return false;
  try {
    const r = UrlFetchApp.fetch("https://api.github.com/repos/" + REPO + "/issues/" + WAKE_ISSUE + "/comments", {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
      payload: JSON.stringify({ body: "wake " + ts }),
      muteHttpExceptions: true,
    });
    return r.getResponseCode() === 201;
  } catch (err) {
    return false;
  }
}

function reply_(text) {
  return ContentService.createTextOutput(JSON.stringify({ response_type: "ephemeral", text: text }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** "🏷 <commit|vXX.XX.XX> · 💬 No website change" for the live main commit, cached 10 minutes. Empty on failure. */
function versionLine_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get("version_line");
  if (hit) return hit;
  try {
    const feed = UrlFetchApp.fetch("https://github.com/" + REPO + "/commits/main.atom").getContentText();
    const sha = (feed.match(/Grit::Commit\/([0-9a-f]{40})/) || [])[1];
    if (!sha) return "";
    const version = UrlFetchApp.fetch("https://raw.githubusercontent.com/" + REPO + "/" + sha + "/VERSION").getContentText().trim();
    const line = "🏷 <https://github.com/" + REPO + "/commit/" + sha + "|" + version + "> · 💬 No website change";
    cache.put("version_line", line, 600);
    return line;
  } catch (err) {
    return "";
  }
}
