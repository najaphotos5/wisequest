---
name: bot-operations
description: Reliability rules for the WiseQuest Telegram routines. Covers the run lock (two runs never overlap), detecting and announcing missed messages after a gap, health alerts to the owners when runs fail, the separate health-check routine, and daylight-saving-proof scheduling. Required at the START and END of every hourly assistant run.
---

# Bot operations: lock, gaps, health, schedule

All state lives in `state.json` on branch `claude/telegram-state`. It holds ids, times and counts only. Never store names, message text, tokens or error output that could contain secrets.

## 1. Run lock (start of every hourly run, before getUpdates)

1. `git fetch origin claude/telegram-state` and read `state.lock` = `{started_at, run}`. `started_at` is in unix seconds, and `run` is a short id such as the UTC time.
2. If `state.lock` exists and `now − started_at < 75 minutes`, another run is still working. **Stop immediately and quietly:** don't call getUpdates, don't send anything, don't push. Report "skipped: previous run still active" in the summary.
3. Otherwise (no lock, or a stale one older than 75 minutes), take the lock:
   - set `state.lock = {started_at: now, run: "<UTC time>"}`
   - commit "state: lock <UTC time>" and push
   - If the push is rejected because the branch moved, fetch again and go back to step 2. Another run may have just taken it.
4. At the **end** of the run, write `state.lock = null` in the same final state commit. Also do this when the run stops early because of an error, if at all possible.

## 1b. Reading Telegram: always through the script

**Never write your own getUpdates call.** Every run reads Telegram the same way, so a missed message can always be traced:

```bash
node scripts/telegram-updates.cjs fetch <state.offset> > /tmp/updates.json   # does NOT confirm anything; safe to repeat
# … process /tmp/updates.json → .updates (only chat -1004488348585) …
node scripts/telegram-updates.cjs ack <nextOffset from the JSON>             # only after processing, and after saving state.offset
```

- `fetch` always asks for `message`, `message_reaction`, `callback_query` (button taps), `channel_post` and `message_reaction_count` (anonymous channel reaction totals). Each update has `where` (`group`, `channel`, `private`, `other`), and a comment under a channel post also has `post_thread` (telegram-channel).
- It cross-checks with Telegram's pending count and retries up to 3 times when Telegram says messages are waiting but returns none.
- It prints a summary line (number of updates, ids, age of the oldest). **Copy that line into the run summary.**
- If a message turns out to be much older than the previous run, say so in the run summary ("arrived late from Telegram: sent HH:MM, first seen HH:MM"). That makes delivery delays visible.

## 1c. Every run: read these skills and check the chats (after taking the lock)

The routine prompt is short on purpose; the rules live in the skills. **Every hourly run reads all of these before sending anything**, because each one changes how messages look or where they go:
- `.claude/skills/telegram-voice/SKILL.md`: wording, the headline first line, HTML formatting, expandable details, silent sends, buttons and hashtags
- `.claude/skills/telegram-channel/SKILL.md`: **where each message goes** (channel posts, comment threads, the group), requests and their progress comments
- `.claude/skills/slack/SKILL.md`: the Slack trial (one channel, #requests, plus DMs; each feature in its own thread; ideas discussed in their threads; reactions instead of buttons)
- `.claude/skills/telegram-topics/SKILL.md`: Topics are off; never recreate them; tidying temporary notes
- `.claude/skills/telegram-commands/SKILL.md`, `.claude/skills/task-queue/SKILL.md` and `.claude/skills/telegram-nudges/SKILL.md`

**Sending (every routine):** send or edit every group or channel message with `node scripts/telegram-send.cjs <method> <body.json> [--file field=path]`, never raw curl. It adds the live version line to any message that lacks one (telegram-voice rule 5), so no message goes out without a version, and resends as plain text if Telegram rejects the HTML.

**Chats check (EVERY run, before processing updates, even when nothing new arrived):**
- `getChat(-1004488348585)`: the group's `linked_chat_id` should be the channel `-1005630460332`, and `is_forum` should be off.
- `getChatMember` on the channel for the bot: it should be an administrator that can post, edit and delete.
- If something is wrong, post one `#alert` to the owners in the group, at most once a day (telegram-topics section 1).
- If `state.channel.guide_message_id` is missing, post and pin the channel guide (telegram-channel section 6).
- Put one line in the run summary: "Chats: channel linked yes/no · bot admin yes/no · channel: n posts, n comments, n reactions".

## 2. Missed messages (start of every run, after taking the lock)

Telegram keeps unread updates for only 24 hours.
- Read `state.last_run_at`, the unix time when the previous run finished successfully.
- If it is more than **20 hours** ago, some messages may have expired. After processing updates, post **one** message:
  - an Arabic apology opening (telegram-voice)
  - then formal English: "I was unable to check the group between <start> and <end> (Pacific time). Some messages from that period may not have reached me. If you sent a request then and have not received a reply, please send it again."
- At the end of every successful run, run `npx tsx scripts/version-log.ts publish` (regenerates REQUESTS.md and VERSIONS.md on the `claude/version-log` branch from main's history; it pushes only when something changed, and a failure is logged in the run summary, never alerted), then set `state.last_run_at = now`.

## 3. Health alerts

The hourly run keeps `state.health = {failures, last_error_kind, alerted_at}`.
- `last_error_kind` is one short label: `telegram`, `build`, `deploy`, `merge`, `push`, `github`, `quota` or `other`. No error text. Use `quota` when the run hit a usage or rate limit, or ran out of time before finishing.
- **A failed run** is one that could not finish its main work: the build or check-links failed on main itself, merging or deploying failed, the state push failed after retries, or GitHub was unreachable. Then add 1 to `failures` and set `last_error_kind`.
- **A successful run** sets `failures = 0`.
- **Alert** when `failures ≥ 2` and there has been no alert in the last 12 hours (`alerted_at`). Post one short message to the group:
  - send it in the group (telegram-channel section 2), never in the channel
  - mention both owners as `<a href="tg://user?id=5763295123">owner</a>` and `<a href="tg://user?id=5186537636">owner</a>`, with `parse_mode: HTML`
  - add one formal English line per problem, e.g. "The last 2 runs could not publish: the website build is failing on main. Please take a look."
  - then set `alerted_at`
  - If Telegram itself is the problem, you cannot post. The health-check routine (section 4) covers that case.
- When things work again after an alert, post one short line saying it has recovered, and clear `alerted_at`.

## 3b. Running out of quota (usage limits)

When a run can't finish because of usage or rate limits, there is usually nothing it can post at that moment.
- Before stopping, if possible, record `last_error_kind: "quota"` and `quota_hit_at` in state, and release the lock.
- **The next run that works** should mention the delay in its first message to the group, or in its first reply to whoever was waiting, with Arabic humour from the telegram-voice "Out of quota" row (if `HUMOUR_LEVEL` is 1 or more; at 0, an apology phrase such as نعتذر منكم), e.g. "كلود خلّص بطاريته اليوم 🪫😅". Then explain in formal English: "Some requests were delayed because the assistant reached its usage limit. Everything is back to normal, and I am working through the queue now."
- Do this once per incident, then clear `quota_hit_at`.
- The same applies when a run notices it is starting much later than expected (more than 2 hours since `last_run_at`).

## 4. Health-check routine (separate, every 3 hours)

A small separate routine, "WiseQuest health check", runs every 3 hours. It **never** calls getUpdates and never changes the website.
- It reads `state.json` from `claude/telegram-state`.
- If `last_run_at` is more than **3 hours** old (the hourly assistant has stopped running or keeps failing before it finishes), it posts **one** alert to the group, mentioning both owners as in section 3:
  - "The hourly assistant has not completed a run since <time> (Pacific). Requests are not being processed. Messages older than 24 hours will be lost, so please check the routine at https://claude.ai/code/routines."
  - It then records `{alerted_at}` in `health-check.json` on the same branch. That is the only file it writes.
  - It alerts at most once per 12 hours.
- Once `last_run_at` is fresh again, it clears `alerted_at` and stays silent.

## 5. Daylight-saving-proof schedules

Cron times are in UTC, and Pacific time shifts on the second Sunday of March and the first Sunday of November.
- **Daily idea (6 AM Pacific, every day except Friday) and weekly report (Friday 6 AM Pacific):** each routine is scheduled at **both** possible UTC hours, and its skill starts with a guard: "If the current hour in America/Los_Angeles is not <the target hour>, stop immediately without doing anything."
  - daily: crons at 13:00 and 14:00 UTC, Saturday–Thursday (`0 13,14 * * 0-4,6`); its skill also stops on Fridays
  - weekly: Fridays at 13:00 and 14:00 UTC (`0 13,14 * * 5`)
  - stories (`stories` skill, Tuesday, Thursday and Saturday 10 AM Pacific, always posted, in the channel): 17:00 and 18:00 UTC on Tuesdays, Thursdays and Saturdays (`0 17,18 * * 2,4,6`), guard 10:00–10:59 AM.
  - site review (`site-review` skill, Friday 12:30 AM Pacific, around midnight when no other routine is busy: the hourly assistant runs at :01 and finishes in ~10 minutes, the health check at :15): Fridays at 07:30 and 08:30 UTC (`30 7,8 * * 5`), guard 12:00–12:59 AM
  - 6 AM Pacific is 14:00 UTC in winter (PST) and 13:00 UTC in summer (PDT).
- **The hourly assistant** runs every hour, so it needs no change. Its time-of-day rules (reminders, the evening note) always use America/Los_Angeles time.

## 6. Pause

When owners send `/pause`, `state.paused = {since}`; `/resume` clears it (see telegram-commands).
- **While paused:** keep reading and recording requests, splitting and queueing them, and replying (with a note that publishing is paused). Do **not** work on or publish queued tasks.
- **Still allowed while paused:** reverts (`/revert`, `/undo`), which restore the site, and the read-only commands.
