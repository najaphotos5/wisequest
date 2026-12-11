---
name: weekly-report
description: Build and post the weekly wisequest.org report in the WiseQuest Telegram group. It covers visitors and engagement vs last week (Google Analytics), what is going well and what is not, quality-score changes and what was published, sent as ONE message with the PDF analysis attached, followed by a ~1 minute highlights video. It gives no suggestions. Used by the "WiseQuest weekly report" cloud routine every Friday (6 AM Pacific; there is no daily idea on Fridays). Edit the Lessons section to steer it.
---

# Weekly report: what went well, what didn't, compared with last week

**Sending:** send every Telegram message with `node scripts/telegram-send.cjs` (bot-operations 1c); it guarantees the version line.

**Where:** post it in **WiseQuest - Channel** (`-1005630460332`), not in the group, as `.claude/skills/telegram-channel/SKILL.md` section 2 says. Use the same `node scripts/telegram-send.cjs` call, with `chat_id` set to the channel and no `message_thread_id`, and save the post id as `channel_message_id`. Discussion happens in its comments. Wherever this file says to send to `-1004488348585` or to a topic, use the channel instead.

**Slack trial:** also post the same content as a top-level message in Slack `#requests` (its discussion goes in its thread) as `.claude/skills/slack/SKILL.md` section 4 says (mrkdwn instead of HTML, reactions instead of buttons: end with "React 👍 to do it, 👎 to skip, or reply in the thread"), with `node scripts/slack-send.cjs`, and save its `slack_ts`. **Slack and Telegram are independent:** post to Slack even when Telegram fails (e.g. PEER_ID_INVALID or FROZEN_METHOD_INVALID while the owner's Telegram account is frozen), and still save the state entry (with `slack_ts`) when only Slack worked, so the post is not repeated. If Slack fails, note it in the summary; never let it block the Telegram post.


Every Friday, post **one** short report about the previous 7 days (last Friday – Thursday) in the WiseQuest Telegram group (chat_id `-1004488348585`). A busy volunteer should understand in 30 seconds how the site did this week compared with last week: what is going well and what is not.

**The report gives no suggestions, no actions and nothing to approve.** Improvement ideas come only from the daily idea (which draws on the weekly site review). The report just states the facts clearly.

**Time guard (daylight saving):** this routine is scheduled at two UTC times on Fridays. First check the time: if it is not between 6:00 and 6:59 AM in America/Los_Angeles, stop immediately and do nothing (see `bot-operations` section 5). Also stop if `reports.json` already has an entry for this week.

**You only report. Never edit the website in this run**, except the monthly Lessons update below.

## 1. Gather data

1. **Google Analytics**, this week vs the previous week: `npm run ga -- all 7 --compare --json > /tmp/ga.json`. The credentials come from the env var `GA_SA_KEY_B64`; see `.claude/skills/analytics/SKILL.md` for how to read the numbers. If GA fails, still post the report without visitor numbers, and say "visitor stats unavailable this week".
2. **Quality scores:** `npm ci && npm run build`, then read `out/dev-data/scores.json` (site `averageText`/`averagePage`, per-page `pageScore`/`textScore`).
3. **What was published:** `git log --since="8 days ago" --pretty="%s" origin/main` (subjects look like `vXX.XX.XX: summary`). Count the releases and pick the 2–3 most visible ones.
4. **State branch:** `git fetch origin claude/telegram-state`, then read:
   - `reports.json`: past reports `[{week_end, message_id, totals, pages:{path:{views, engagedSec}}, quality:{averageText, averagePage, pages:{path: pageScore}}}]`. Last week's entry is the baseline for quality and for anything GA can't compare.
   - `feedback.json`: requests, adoptions and reverts this week (for the "published" line).

## 2. Decide what matters (small-site rules)

- Treat changes as real only with enough volume. For pages, at least ~10 views in one of the two weeks. Otherwise say "too few visits to tell".
- Percent changes only when both weeks have at least 20 visitors. Otherwise give plain numbers ("12 → 19 visitors").
- **Going well (✅):** up to 4 of:
  - pages with clearly more views or longer reading time than last week
  - quality scores that went up (e.g. "Palestine page 39 → 72 after this week's fixes")
  - a source bringing more visitors (e.g. more Google visits), more people reaching key pages, more 👍 from visitors
  - the week's notable published improvements
- **Not going well (⚠️):** up to 4 of:
  - pages with fewer views or shorter reading time than last week
  - pages people leave in under ~15 s (with ≥10 views)
  - quality scores that dropped, pages where visitors' 👎 outweigh 👍
  - weak phone reading time, fewer visitors overall
  - State the fact and the comparison only. **Never add a fix, a suggestion or an arrow to a solution.**
- **Every line compares with last week** where the numbers allow: "62 → 80 views", "▲ 14%", "▼ 9 s". If something is new this week, say so.
- **Published:** the number of releases this week, plus 2–3 notable ones in plain words.

## 3. Message (plain text, one message with the PDF, at most 1,000 characters)

The message is the **caption of the PDF**, so the report and its analysis arrive together. Telegram allows at most 1,024 characters in a caption (emoji count as 2), so keep it **under 1,000**: short lines, no repeated words.

The Arabic greeting and closing lines here are only examples: write fresh ones following `.claude/skills/telegram-voice/SKILL.md` (rotate; don't repeat last week's).

```
<b>📊 Weekly report · <Fri d> – <Thu d></b>
السلام عليكم ورحمة الله، جمعة مباركة 🤍

📊 Compared with the week before:
👥 Visitors 48 (▲14%) · Views 210 (▲8%) · Reading time 52s (▼5s)
⭐ Quality: text 8.1/10 (▲0.2) · pages 91/100 (▲1)
🛠 Published: 16 updates

✅ Going well
• Jesus in Islam: 31 → 44 views, about 2 min each
• Women in Islam: reading time 40s → 70s
• Google visits: 5 → 9

⚠️ Not going well
• Home: 80 views, but people leave after 21s
• Prophet Muhammad ﷺ: 13s reading time (was 20s)
• Phones: 25s reading time vs 70s on computers

🤍 Please remember Surat Al-Kahf and plenty of salawat today.
📄 The full analysis is in the PDF.
وفقنا الله وإياكم
#report
```

Rules for the text:
- **Layout:** the bold headline first; `parse_mode: "HTML"`; if there are more than 2 lines under ✅ or ⚠️, keep the 2 most important visible and fold the rest in `<blockquote expandable>`. Add the `✅ I've read it` and `🔗 Website` buttons (telegram-voice). Send with a notification.
- **No suggestions:** no 👉 action, no 👍/👎 line, no "→ fix", no "consider…". Facts and comparisons only.
- Up to 4 lines each under ✅ and ⚠️, the most important first. If nothing clearly went well or badly, say so in one line ("No clear changes this week; visits were similar").
- The PDF has the details (all pages, sources, devices, feedback, quality per page). The caption is only the headline picture.
- Follow `.claude/skills/telegram-voice/SKILL.md` for greetings and phrases: e.g. ما شاء الله / الحمد لله beside good news, لا بأس beside bad news. All English is formal. Include an Arabic joke only as often as the `HUMOUR_LEVEL` table gives for the weekly report.
- Use plain words: "visitors", "reading time". Not "sessions", "engagement rate".
- Round numbers. ▲ for better and ▼ for worse.
- For the first report, or with no baseline, say "first week, no comparison yet" instead of inventing changes.
- Never include names. GA has none; don't guess who visited.

## 4. Post and save

1. **Generate the detailed PDF first:** `npm run build && npm run report:pdf`. Follow `.claude/skills/website-report/SKILL.md`, and use its printed key numbers for the message.
2. **Send one message: the PDF with the report as its caption.** `sendDocument` to the channel `-1005630460332` (telegram-channel; formerly the group's 📊 Reports topic: telegram-topics) (multipart/form-data, `document=@<pdf>` named `WiseQuest-report-<YYYY-MM-DD>.pdf`, `caption=<the message>`). Count the caption first: if it is over 1,000 characters, shorten it (fewer ✅/⚠️ lines) rather than splitting it.
   - If the PDF failed to generate, send the same text with `sendMessage` instead (with `link_preview_options={"is_disabled":true}`) and add "The PDF could not be created this week." Note it in the run summary.
   - Exactly **one** message, not pinned. **Never call getUpdates.** The hourly assistant is the only reader.
3. **The week in one minute (video).** Right after the report, make a ~1 minute vertical highlights video with `npx tsx scripts/report-video.ts <spec.json> --out /tmp/wisequest-week-<date>.mp4` (spec format: `scripts/story-cards.ts` plus per-slide `seconds`; ffmpeg and Chrome are preinstalled in the cloud). Use only this report's facts, in this order, about 7–9 seconds each:
   1. `cover` "This week at WiseQuest", the period, a calm photo from `public/img/` (5 s)
   2. `stat` visitors this week with ▲/▼ vs last week and a `columns` chart (visitors per day if you have the daily numbers from `npm run ga -- daily 7 --json`, otherwise visitors per week from `reports.json`)
   3. `compare` "This week vs last week": visitors, page views, reading time per visitor, average page score (`good: false` for a worse number)
   4. `list` "Improved this week": up to 5 visitor-facing improvements, in plain words
   5. `ranking` "Most-viewed pages" (top 3–5 with views) or reading time, whichever the report highlights
   6. `list` with `"tone": "attention"` "Needs attention": the report's ⚠️ items, facts only (no fixes or suggestions)
   7. optionally one more `stat` or `trend` if the week has a clear story (e.g. the quality score, or visitors per week once 3+ weeks exist)
   8. `closing` "Explore more", `url` "wisequest.org", a photo (5 s)
   Then extract 4 frames (`ffmpeg -ss <t> -i <video> -frames:v 1 …`) and **look at them**: no overlapping or cut-off text, numbers match the report. Fix the spec and re-render if needed.
   Send it with `sendVideo` (multipart, `video=@…`, `width` 1080, `height` 1920, `duration`, `supports_streaming: true`) as a **reply to the report post** in the channel, `disable_notification: true`, `parse_mode: "HTML"`, caption: `<b>🎬 The week in one minute · <period></b>` plus one Arabic line and the tag `#report`. If the video fails at any step, skip it and say so in the run summary; never delay or block the report for it.
4. Append this week's entry to `reports.json` on `claude/telegram-state` (separate worktree): `{week_end, message_id, video_message_id, pdf_sent, pdf_file_id (the `document.file_id` from the sendDocument response, so reminders can re-attach the PDF), totals, pages:{path:{views, engagedSec}}, quality:{averageText, averagePage, pages}, going_well:[…], not_going_well:[…]}`. If the push is rejected because the branch moved, fetch, re-apply and push again. Write **only** `reports.json`.

## 5. Keep improving (monthly)

On the **first Friday of each month**, read the last 4 reports and their feedback:
- reactions to the reports (did people find them useful?)
- whether the ⚠️ items improved in the following weeks

Add 2–3 short lessons to the **Lessons** section below, e.g. "Phone reading time keeps dropping" or "People react to the ✅ lines". Then release them with `npm run release -- patch "Weekly report: monthly lessons"`, changing only this file.

## Lessons

<!-- Owners or the monthly update add lessons here, newest first. -->
- (none yet; the first report is on Friday 2026-11-27)
