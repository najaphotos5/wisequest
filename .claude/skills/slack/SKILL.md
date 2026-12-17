---
name: slack
description: "The WiseQuest Slack workspace: the ONLY place the bot talks to people (Telegram was retired on 2026-12-11). Commands are real Slack slash commands (/todo, /progress, /queue…) through the Google relay. ONE channel, #general, holds everything. A feature request gets its own thread (the person's message is the thread): the bot answers and reports progress there, says when the feature is live, and the person replies there for more changes to that feature. Ideas, reports and stories are posted in the channel and discussed in their threads. Ids, reading with scripts/slack-updates.cjs, sending with scripts/slack-send.cjs, mrkdwn formatting, reactions instead of buttons, /commands, and how owners are recognised. Used by every routine that sends or reads bot messages."
---

# Slack: where the bot works

**Slack is the only place the bot talks to people.** Telegram was retired on 2026-12-11 (owner's instruction): never call the Telegram API, never post there, and ignore `TELEGRAM_BOT_TOKEN` if it is still set.

**One channel for everything: `#general`** (`C0CRK8CL3QE`). Every feature lives in **its own thread** there. It moved here from `#main` (`C0CRG0VHDDK`) on 2026-12-11 because Slack's #general can never be removed and every member is always in it; older notes saying "#main" or "#requests" mean this channel. #main was deleted on 2026-12-11 with all its threads; requests and posts from before the move no longer exist in Slack (their records stay in the state branch).

**Reports channel `#reports`** (`C0CSN5Y7FTJ`, created 2026-12-11): the Friday weekly report (PDF with its summary, the highlights video in its thread) and every `/report` PDF go here as top-level posts; their discussion happens in their threads. The bot reads it (slack-updates.cjs) exactly like #general: replies in a report's thread are answered there, owners' reactions count as "read" (bot-nudges A3), and a clear change request in a report thread becomes a normal request (its own top-level post in #general, linked from the report thread). Nothing else is posted in #reports.

**Internal developer channel `#internal_dev`** (`C0CTWPT454Y`, private, created 2026-12-15 by the owner): a second place for requests, with **lower priority** (owner rule, 2026-12-16). The bot reads it (slack-updates.cjs, `channels.internal`) and treats it exactly like #general for requests and commands: a `/todo` (relay message), a clear change request, or a top-level message there is a request whose **thread stays in #internal_dev** (`slack: {channel: "C0CTWPT454Y", ts}`), with the same reactions, status card, "✅ is live" reply and `undo`. Commands typed there are answered there. Its requests get `low: true` and their tasks wait **behind every task from #general, the website and direct messages** (task-queue section 2): the bot works on them only when no other task is ready. When a #internal_dev request is queued, its reply says it is in the internal queue and will be done after the other channel's requests. Nothing else is posted there: no ideas, reports, stories, reminders about ideas, or the evening note (its waiting items may still appear in the evening note in #general without quoting them). Never repeat its content in #general or anywhere public (the repo is public): in queue lists shown in #general, a low-priority task appears only as "#<id> internal task".

**Reference channel `#resources`** (`C0CRBUQBGF9`, created 2026-12-11): one pinned message by the bot (ts `1797011729.191949`) with the useful links: the website's main pages, dev mode, the pinned guide, GitHub, the changelog and version logs, Google Analytics and the owners' admin links. The bot does **not** read or answer there; everything interactive stays in `#general`. When a link in it changes (a page is renamed, a new log or tool is added), edit that message with `slack-send.cjs chat.update` (channel `C0CRBUQBGF9`, the ts above). Never post anything else there.

| What | Id |
|---|---|
| Workspace | Wisequest (`T0CRF0RC9GB`), wisequest.slack.com |
| `#general` | `C0CRK8CL3QE`: requests, commands, ideas, reports, stories; each in its own thread |
| `#internal_dev` | `C0CTWPT454Y` (private): low-priority requests and commands, threads stay there |
| The bot | WiseQuest app, bot user `U0CSFMHLNKA` |

- **Read** with `node scripts/slack-updates.cjs --since <state.slack.last_read - 3600>`. It also re-reads every post of the last 14 days with its full thread (`"old": true`), so replies and reactions on older posts are never missed. It is read-only (Slack has no "ack"): it returns every message, thread reply and reaction (with who reacted) in `#general`, `#reports`, `#internal_dev` (`channels.internal`) and the bot's direct messages. Compare with `state.slack` to find what is new, then set `state.slack.last_read` = now at the end of the run.
- **Send** with `node scripts/slack-send.cjs <method> <body.json>` (`chat.postMessage`, `chat.update`, `reactions.add`/`remove`, `pins.add`, or `upload` with `--file`). It adds the version line when missing. Never use curl for writes. Write the JSON body to a file (zsh `echo` breaks `\n`).
- Token: `SLACK_BOT_TOKEN` (cloud environment; locally `security find-generic-password -a wisequest -s slack-bot-token -w`). Never print it.
- State lives in `state.slack` on `claude/telegram-state`: `{last_read, seen: {"<ts>": true}, owners: [user ids], contact: "<user id>" (the only person the bot pings, section 1b), guide_ts: {requests}, threads: {"<thread ts>": {kind: "request"|"idea"|"report"|"story"|"command", id}}}`.
- Permalink to a message or thread: `https://wisequest.slack.com/archives/C0CRK8CL3QE/p<ts without the dot>`.

## 1. Who is an owner

Slack user ids, saved in `state.slack.owners`. Start with the workspace owner and admins: `users.info` → `is_owner` or `is_admin`. Owner-only decisions (pause/resume, priority, reverting someone else's change) need an owner's message or reaction.

## 1b. Who the bot pings (owner rule, 2026-12-13)

The bot mentions (`<@…>`) **only one person: the main developer contact**, whose Slack user id is `state.slack.contact`. Never mention anyone else, owners included, and never use `<!here>` or `<!channel>`. Mention the contact:
- in every **daily idea** post (top-level in `#general`, on the line after the headline) and in its reminder;
- in every **report or analysis**: the Friday weekly report and every `/report` post in `#reports` (the line after the headline), its reminder (bot-nudges A3), and answers to statistics commands he asked for;
- in **replies to his own messages**: his requests (queued, question, live, declined), his questions and his comments in any thread;
- in the 🕖 Waiting for you note and 🚨 bot alerts.
Everyone else gets their replies in their own thread **without a mention**: Slack already notifies people about replies in threads they started or replied in. Wherever another skill says "mention the requester" or "mention the owners", follow this section instead. `state.slack.owners` still decides who may use owner-only commands; it no longer decides who is pinged.

## 2. Formatting (Slack mrkdwn, not HTML)

- Headline: `*📌 Request #12 · Ramadan page*` (bold with single `*`). Italic `_…_`, links `<https://…|label>`, quotes `> …`, lists with `•`.
- Escape `&`, `<`, `>` in text you didn't write as `&amp;`, `&lt;`, `&gt;`.
- Mentions: `<@U123>`, only for the contact (section 1b).
- No expandable blocks: long details go in the thread.
- `bot-voice` applies (Arabic opening and closing, formal English, humour level, Islamic phrases, version line rule 5 with Slack links `<URL|v01.50.00>`, no hashtags: `#` starts a command).
- **Thread replies never use `reply_broadcast`**, so the channel stays a clean list of features, ideas and reports.

## 3. Feature requests: one thread per feature

**What counts as a new request:** a new top-level message in `#general` that starts with `/todo` (also accept `@WiseQuest todo` / `<@U0CSFMHLNKA> todo` and a plain `todo …`), or that clearly asks for a website change (bot-commands "Requests without /todo"); or a direct message to the bot that is a request (answer in the DM thread the same way). They join **the same queue and numbering** as all other requests (`task-queue`). Save in `requests[<id>]`: `source: "slack"`, `slack: {channel, ts}` (the message that starts the thread; for the relay, the relay message) and `slack_user` (the requester), and `state.slack.threads[ts] = {kind: "request", id}`.

**The thread is the request.** Everything about it happens in the thread of the person's message:
1. React `:eyes:` on the person's message.
2. Reply **once** in its thread: "📌 Request #12 is in the queue (2nd). I will reply here when it is live." Mention the person only if they are the contact (section 1b).
3. **One status card, edited, not new replies** (owner rule, 2026-12-16; task-queue 3a): the bot's reply when the request is queued is its status card, built with `node scripts/request-card.cjs` and **edited with `chat.update`** at every step (queued ⏳, started ✍️, checked, live ✅, question 🤔, not done 🙏, undone ↩️), each with the time it happened. The only new bot replies in the thread are the one-line `✅ #12 is live · see it live` (edits don't notify, this does), a 🤔 question when truly needed (task-queue 3c), and answers to what people write there. Mention the person only if they are the contact (section 1b).
4. **Status reactions** on the person's message: `eyes` queued · `writing_hand` in progress · `thinking_face` question · `100` done · `pray` declined · `ok_hand` reverted. Remove the previous one when it changes.

**Replies in the thread = more about this feature.** Any reply by a person in a request's thread is about that feature:
- A question or comment: answer in the thread.
- A further change to the same feature ("also make it bigger", "add the Arabic too"): a **follow-up task of the same request** (`task-queue`: same request id, next task number, e.g. #12.2), queued like any task. Add the new task to the request's status card (edit it; it shows the task line and its place in the queue) and post the one-line "✅ #12.2 is live" in the same thread when done.
- Something unrelated: answer in the thread that it is a new request, and treat it as one (its own thread: ask the person to post it in the channel, or, if clear, queue it and keep its progress in this thread, saying so).
- A reply `undo` (or a ↩️ `leftwards_arrow_with_hook` reaction on the done reply) from the requester or an owner: revert that change (ask once before reverting a large change).

### 3b. Website requests (dev mode → GitHub issue)

The website's dev mode sends a request through its relay, which opens a GitHub issue labelled `todo` (hourly routine Step 1b). For each new one, post a top-level message in `#general`: `*📝 Website request #<id> · <title>*` with the request text quoted and the page link. **That message is the request's thread**: everything else follows section 3 (mention nobody unless the issue names a Slack user). Also comment on the GitHub issue as the routine says.

### 3a. Commands start with `/` (slash commands through the relay)

Every bot command is a **real Slack slash command** (owner's decision, 2026-12-11): `/todo`, `/progress 12`, `/queue`… The Slack app registers all of them (the app manifest's `slash_commands`), each pointing at the Google Apps Script relay `scripts/slack-relay.gs` (deployed from the owner's jadnaja15 Google account). Slack needs an answer within 3 seconds and the bot runs hourly, so the relay answers the person privately at once and posts a **relay message as the bot** in `#general`:
- `📝 /todo from <@U123>:` followed by the request as a quote → treat it exactly like a request from **U123** (the requester is U123, not the bot; mention U123 only if U123 is the contact, section 1b). The relay message is the request's thread.
- `📝 <@U123> asked: /progress 12` → the `/progress 12` command from U123, answered in that message's thread.
A `/todo` also wakes the hourly assistant at once (bot-operations, wake-up runs), so the bot usually starts within minutes. These two formats are the **only** bot messages the hourly run handles as input; never answer or react to any other bot message.

- Slack reserves some names, so three commands are named differently: **`/progress`** (status; `/status` is reserved), **`/quiet`** (pause reminders; `/mute` is reserved), **`/helpful`** (visitors' "Was this page helpful?" answers; `/feedback` is reserved).
- **Typed as text** (Slack doesn't run slash commands inside threads, and people may write `#todo` or `@WiseQuest todo` out of habit): a message whose text starts with `/cmd`, `#cmd` or `@WiseQuest cmd` is the same command. In a request's thread, plain replies (`undo`, more changes) need no command at all.
- When adding a command: add it to the app manifest (App Manifest page) with the relay URL, to bot-commands, and to the pinned guide. Never create a channel named like a command.

## 4. Ideas, reports and stories: posted in the channel, discussed in their threads

- **Daily idea, Thursday site check, 🙋 input requests:** a top-level post in `#general` (save `slack_ts` in `suggestions.json` and `state.slack.threads[ts] = {kind: "idea", id}`). Last line: "React 👍 to do it, 👎 to skip, or reply in the thread with your suggestions."
  - `+1` / `white_check_mark` = accept (accept) → it becomes a request: post the request's status card in the idea's thread (task-queue 3a), and from then on **the idea's thread is the request's thread** (status card and "✅ is live" there, as section 3).
  - `-1` = skip.
  - **Replies in the idea's thread** are suggestions: adjust the idea (an accepted adjustment = accepted idea, with the change), answer questions, and treat a further clear ask there as a follow-up task of that idea's request. A reply that is a new, different suggestion becomes its own request (say so in the thread).
- **Friday report:** `upload` the PDF with the report as `initial_comment`, the video in its thread. Owners react to it once read (any reaction by an owner = read, bot-nudges A3). Replies in its thread are answered there; clear asks become requests in that thread.
- **Stories:** upload the first slide with the caption, the rest in its thread.
- **Reminders** about an unanswered idea: one reply in that idea's thread (bot-nudges), mentioning the contact (section 1b).
- **🕖 Waiting for you (6 PM):** one top-level message with permalinks to the threads that wait for someone.
- **🚨 Bot alerts:** top-level, mentioning the contact (section 1b).

## 5. Commands

Commands work in `#general`, `#internal_dev` and in direct messages to the bot, written **`/<command>`**, e.g. `/progress 12` (also accepted: `@WiseQuest status 12`, and in a direct message the bare word): `status`, `status 12`, `queue`, `history`, `requests`, `undo`, `revert 7`, `idea`, `plan`, `report`, `page <name>`, `check`, `stats` and the other statistics commands, `mute`, `help`; owners: `pause`, `resume`, `priority 12`. Only a message that **starts** with `#` + the command word (or `@WiseQuest` + the command word) counts. Bot messages are never commands (a reply in a request's thread needs no command: it is about that feature, section 3). Answer in that message's thread (bot-commands for content); `status 12` and `requests` link to each request's thread (permalink).

## 6. What goes where

| Message | Where |
|---|---|
| A request's status card (edited at every step), its questions and the one-line "✅ is live" | the request's thread |
| Follow-ups on a feature (more changes, questions) | the same thread |
| Daily idea, site check, 🙋 input requests, stories | top-level in `#general`; discussion in their threads |
| Friday report, `/report` PDFs | top-level in `#reports` (`C0CSN5Y7FTJ`); discussion in their threads |
| Command answers | thread of the command message (or the DM), in the channel it was typed in |
| Anything about a `#internal_dev` request | its thread in `#internal_dev` |
| Reminders | the idea's thread |
| 🕖 Waiting for you, 🚨 alerts | top-level in `#general` |

Top-level posts notify the channel; thread replies notify the people who started or replied in the thread plus anyone mentioned. Only the contact is ever mentioned (section 1b).

## 7. Pinned guide

`state.slack.guide_ts.requests` is the pinned bot message in `#general`. If it is missing, post and pin it (`pins.add`). Update it whenever commands or what people can do change (bot-commands).

```
*📌 How to use the WiseQuest bot*
السلام عليكم ورحمة الله وبركاته 🌿
Everything happens in this channel, and every feature has its own thread.

*1️⃣ Ask for a feature or change*
Type `/todo` and your request here, in English or Arabic. Example: /todo Add fasting times to the Ramadan page
• Which page? Paste the link, e.g. wisequest.org/learn/quran
• What should change, and why? A screenshot helps.
Your request then appears in this channel; within the hour the bot reacts 👀 and answers in its thread.

*2️⃣ Follow it in its thread*
The bot keeps one status card in the thread and updates it at every step, with the time of each: ✅ received · ⏳ queued · ✍️ started · ✅ checked on computer and phone · ✅ live (website version before → after). You get a short notification when it is live. Reply in the thread to ask something or to add more changes to the same feature (no /todo needed there). Reply `undo` there to undo it.

*3️⃣ Ideas, the weekly report and stories*
Every morning at 6 AM Pacific (except Fridays) the bot posts one improvement idea here: react 👍 to do it, 👎 to skip, or reply in its thread with your own suggestions. On Fridays the weekly report with the full PDF analysis arrives in <#C0CSN5Y7FTJ>; owners, react to it once read. `/report` sends one there any time. Stories are shared on Tuesdays, Thursdays and Saturdays.

*4️⃣ The queue*
The bot completes one task each hour and checks it on computer and phone. `/queue move 3 to 1` = change the order (your own tasks; owners can move any) · `/queue remove 3` = remove one of your waiting tasks.

*5️⃣ Commands* (type / in the message box to see them all)
`/progress` · `/progress 12` · `/queue` · `/history` · `/requests` · `/undo` · `/revert 7` / `/revert 7.2` · `/idea` · `/report` · `/page jesus` · `/plan` · `/check` · `/quiet` · `/help`
📊 `/stats` · `/top` · `/live` · `/sources` · `/where` · `/devices` · `/downloads` · `/trend` · `/compare` · `/journey` · `/helpful` (add 7, 28 or 90 for days, e.g. `/top 28`)
Owners only: `/pause` · `/resume` · `/priority 12`

*6️⃣ Reactions from the bot*
👀 seen · ✍ working on it · 💯 done and live · 🤔 a question for you · 🙏 cannot be done · 👌 undone (the same steps, with times, are on the status card; ⬜ = not yet)

*7️⃣ Reminders and problems*
An idea with no answer gets one reminder in its thread after 3 hours (8 AM–9 PM); at 6 PM a 🕖 Waiting for you note lists anything still waiting. `/quiet` pauses reminders until the next morning. No reply within two hours? Please send it again.
📖 For Quran verses or hadith, please include the source (e.g. Quran 2:255, Sahih Muslim 26). The bot never invents or rewords religious text.
جزاكم الله خيرًا
```

## 8. Run summary

Add to each hourly run summary: "Slack: n new messages, n requests, n reactions".

## Lessons

<!-- Newest first. -->
- 2026-12-16: Owner: fewer replies. Each request has one status card, edited at every step with emoji and the time of each step (`scripts/request-card.cjs`, task-queue 3a); the only new replies are a needed question and a one-line "✅ is live" (edits never notify).
- 2026-12-13: Owner: ping only the main developer contact (`state.slack.contact`) on daily ideas, reports and analysis, and replies to his questions; never mention anyone else (section 1b of the slack skill).
- 2026-12-11: Owner: "Remove telegram and telegram logic." Slack is now the only place; the Telegram skills and scripts were deleted (the state branch keeps its old name `claude/telegram-state`).
- 2026-12-11: Owner asked for only one channel: #requests renamed #main; #announcements, #random and #wisequestwebpage deleted. Slack posting made independent of Telegram (the weekly report of 2026-12-11 was lost because Telegram failed and the routine stopped before Slack).
- 2026-12-11: Owner asked for ONE Slack channel: each feature gets its own thread (reply there when done; the person replies there for more on the same feature), and ideas are discussed in their threads. #announcements retired; commands start with # (/todo, /progress; first @WiseQuest, then # the same day; a `/todo` relay was built but left unconnected).
- 2026-12-11: Owner asked to move from Telegram to Slack; workspace, #requests, #announcements and the WiseQuest app were set up, running alongside Telegram as a trial.
