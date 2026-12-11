---
name: slack
description: The WiseQuest Slack workspace (trial alongside Telegram). #requests is where people ask for website changes and send commands; #announcements has one post per request (progress in its thread), the daily idea, the Friday report and stories. Ids, reading with scripts/slack-updates.cjs, sending with scripts/slack-send.cjs, mrkdwn formatting, reactions instead of buttons, commands without "/", and how owners are recognised. Used by every routine that sends bot messages (hourly assistant, daily idea, weekly report, stories) while the Slack trial is on.
---

# Slack (trial, running alongside Telegram)

The owners are moving the bot from Telegram to Slack. **During the trial, Telegram keeps working exactly as before**; everything below is done **in addition**. When an owner says Slack is good ("switch to Slack"), Telegram is retired (section 8).

| What | Id |
|---|---|
| Workspace | Wisequest (`T0CRF0RC9GB`), wisequest.slack.com |
| `#requests` | `C0CRG0VHDDK`: people post requests and commands; the bot replies in the thread |
| `#announcements` | `C0CSFLF3AM6`: one post per request, daily ideas, the Friday report, stories |
| The bot | WiseQuest app, bot user `U0CSFMHLNKA` (in both channels) |

- **Read** with `node scripts/slack-updates.cjs --since <state.slack.last_read - 3600>`. It is read-only (Slack has no "ack"): it returns every message, thread reply and reaction (with who reacted) in both channels and the bot's direct messages. Compare with `state.slack` to find what is new, then set `state.slack.last_read` = now at the end of the run.
- **Send** with `node scripts/slack-send.cjs <method> <body.json>` (`chat.postMessage`, `chat.update`, `reactions.add`/`remove`, `pins.add`, or `upload` with `--file`). It adds the version line when missing. Never use curl for writes. Write the JSON body to a file (zsh `echo` breaks `\n`).
- Token: `SLACK_BOT_TOKEN` (cloud environment; locally `security find-generic-password -a wisequest -s slack-bot-token -w`). Never print it.
- State lives in `state.slack` on `claude/telegram-state`: `{last_read, seen: {"<ts>": true}, owners: [user ids], guide_ts: {requests, announcements}, posts: {...}}`.

## 1. Who is an owner

Slack user ids, saved in `state.slack.owners`. Start with the workspace owner and admins: `users.info` → `is_owner` or `is_admin`. A Telegram owner id never applies in Slack. Owner-only decisions (pause/resume, priority, reverting someone else's change) need an owner's message or reaction.

## 2. Formatting (Slack mrkdwn, not HTML)

- Headline: `*📌 Request #12 · Ramadan page*` (bold with single `*`). Italic `_…_`, links `<https://…|label>`, quotes `> …`, lists with `•`.
- Escape `&`, `<`, `>` in text you didn't write as `&amp;`, `&lt;`, `&gt;`.
- Mentions: `<@U123>`. Channels: `<#C0CSFLF3AM6>`.
- No expandable blocks: put long details in the **thread** under the post instead.
- `telegram-voice` applies unchanged (Arabic opening and closing, formal English, humour level, Islamic phrases, version line rule 5 with Slack links `<URL|v01.50.00>`, the tag line). Hashtags are plain text in Slack (not tappable), so keep one tag line for consistency.

## 3. Requests

**Where they come from:** a new message in `#requests` (not in a thread) that starts with `todo` (or `/todo`, `todo:`), or that clearly asks for a website change (telegram-commands "Requests without /todo"); a direct message to the bot that is a request; or a reply in a request post's thread asking for a further change.

Slack treats a message starting with `/` as a Slack command and rejects unknown ones, so people write `todo …` without the slash. Accept both.

They join **the same queue and numbering** as Telegram requests (`task-queue`). Save in `requests[<id>]`: `source: "slack"`, `slack: {channel, ts}` (the person's message) and `slack_card: {channel: "C0CSFLF3AM6", ts}`.

**Flow, per request:**
1. React `:eyes:` on the person's message.
2. Post the **request card** in `#announcements` (task-queue 3a content, in mrkdwn), with a notification. Save its `ts`.
3. Reply **once** in the person's thread in `#requests`: "📌 Request #12 is in the queue (2nd). Follow it here: <permalink>" (permalink: `https://wisequest.slack.com/archives/C0CSFLF3AM6/p<ts without the dot>`).
4. **Edit the card** (`chat.update`) on every change: ⏳ → ✍ → ✅ / 🙏 / ↩️, with the version before → after.
5. **Progress replies in the card's thread** (`thread_ts` = card ts): "✍ Working on it now", a question 🤔 (mention the requester `<@U…>`), "✅ Live in vX → vY" with the version line and `<https://wisequest.org/…|see it live>`, or 🙏 / ↩️ with one line why. Use `reply_broadcast: false`.
6. **Status reactions** on the card and on the person's message: `eyes` queued · `writing_hand` in progress · `thinking_face` question · `100` done · `pray` declined · `ok_hand` reverted. Remove the previous one when it changes.

## 4. Reactions instead of buttons

Slack buttons need a server that is always on, and the bot only runs hourly, so **there are no buttons**. Reactions do the same job, and Slack says **who** reacted:

| On | Reaction | Means |
|---|---|---|
| a daily idea or 🙋 input request | `+1` / `white_check_mark` | do it (accept, like the Telegram 👍) |
| | `-1` | skip it |
| a done request card | `leftwards_arrow_with_hook` (↩️) | undo it (the requester or an owner; ask once in the thread before reverting a large change) |
| the Friday report | any reaction by an owner | read (telegram-nudges A3) |

Every message that expects one says so in a last line, e.g. "React 👍 to do it, 👎 to skip, or reply in the thread to adjust."

## 5. Commands

Commands work in `#requests` and in direct messages, **without the slash** or with `@WiseQuest`: `status`, `status 12`, `queue`, `history`, `requests`, `undo`, `revert 7`, `idea`, `plan`, `report`, `page <name>`, `check`, `stats` and the other statistics commands, `mute`, `help`; owners: `pause`, `resume`, `priority 12`. Only a message that **starts** with the command word (or `@WiseQuest <command>`) counts. Answer in that message's thread (telegram-commands for content).

## 6. What goes where

| Message | Where |
|---|---|
| Request card (one per request) | `#announcements` |
| Progress, questions, follow-ups on a request | the card's thread |
| The one reply to a request, command answers | thread of the person's message in `#requests` (or the DM) |
| Daily idea, Thursday site check, 🙋 input requests | `#announcements` (save `slack_ts` in `suggestions.json`) |
| Friday report (`upload` the PDF with the report as `initial_comment`) and its video (`upload` in the report's thread) | `#announcements` (save `slack_ts` in `reports.json`) |
| Stories (upload each slide; the first with the caption, the rest in its thread) | `#announcements` |
| Reminders about an unanswered idea | that idea's thread |
| 🕖 Waiting for you (6 PM) | `#requests`, one message with permalinks |
| 🚨 Bot alerts | `#requests`, mentioning the owners |

Posts in `#announcements` notify; thread replies notify only the people in the thread, plus anyone mentioned.

## 7. Pinned guides

`state.slack.guide_ts.requests` and `.announcements` are pinned bot messages. If one is missing, post and pin it (`pins.add`). Keep them in sync with telegram-pinned when features change.

`#requests` guide:
```
*📌 How to request a change to wisequest.org*
السلام عليكم ورحمة الله وبركاته 🌿
• Write `todo` and your request here, in English or Arabic. Example: todo Add fasting times to the Ramadan page
• A link to the page and a screenshot help.
• The bot answers within the hour: 👀 means it is queued, and it replies with a link to your request's post in #announcements, where the progress is written in the thread.
• Commands (no slash needed): status · status 12 · queue · history · requests · undo · revert 7 · idea · plan · report · stats · mute · help
جزاكم الله خيرًا
#help
```

`#announcements` guide (the full help, like the Telegram pinned message; keep the two in sync):
```
*📌 How to use the WiseQuest bot*
السلام عليكم ورحمة الله وبركاته 🌿
Requests and commands go in #requests. This channel has one post for every request, the daily improvement idea, the Friday report and stories.

*1️⃣ Request a change to wisequest.org*
Write `todo` and your request in #requests (or in a direct message to WiseQuest), in English or Arabic. Example: todo Add a page about Ramadan with fasting times for Sacramento
• Which page? Paste the link, e.g. wisequest.org/learn/quran
• What should change, and why? A screenshot helps.
Clear requests without `todo` are queued too.

*2️⃣ Follow a request*
Each request gets ONE post here, updated as it goes: ⏳ queued → ✍ in progress → ✅ live, with the website version before → after, linked to the exact change. The bot writes the progress in the post's thread: reply there to ask or follow up. Every change goes live straight away; react ↩️ on the post to undo it.

*3️⃣ Daily ideas, the weekly report and stories*
Every morning at 6 AM Pacific (except Fridays) the bot posts one improvement idea; on Thursdays it is a site check. React 👍 to do it, 👎 to skip, or reply in the thread to adjust. 🙋 ideas need your input: just reply. On Fridays the weekly report arrives with the full PDF analysis; owners, react to it once read. Stories are shared on Tuesdays, Thursdays and Saturdays.

*4️⃣ The queue*
The bot completes one task each hour and checks it on computer and phone. New requests join the end of the queue. "move 3 to 1" = change the order (your own tasks; owners can move any) · `queue remove 3` = remove one of your waiting tasks.

*5️⃣ Commands* (in #requests or a direct message, no slash needed)
`status` · `status 12` · `queue` · `history` · `requests` · `undo` · `revert 7` / `revert 7.2` · `idea` · `report` · `page jesus` · `plan` · `check` · `mute` · `help`
📊 `stats` · `top` · `live` · `sources` · `where` · `devices` · `downloads` · `trend` · `compare` · `journey` · `feedback` (add 7, 28 or 90 for days, e.g. top 28)
Owners only: `pause` · `resume` · `priority 12`

*6️⃣ Reactions from the bot*
👀 seen · ✍ working on it · 💯 done and live · 🤔 a question for you · 🙏 cannot be done · 👌 undone

*7️⃣ Reminders and problems*
An idea with no answer gets one reminder in its thread after 3 hours (8 AM–9 PM); at 6 PM a 🕖 Waiting for you list in #requests shows anything still waiting. `mute` pauses reminders until the next morning. Owners are alerted if the bot stops; no reply within two hours? Please send it again.
📖 For Quran verses or hadith, please include the source (e.g. Quran 2:255, Sahih Muslim 26). The bot never invents or rewords religious text.
جزاكم الله خيرًا
#help
```

## 8. Trial and switch-over

- During the trial, every routine that posts to Telegram also posts the same content to Slack as above. A request is handled once, wherever it came from; its card is posted in both places (Telegram channel and Slack `#announcements`) and both are edited.
- Add to each hourly run summary: "Slack: n new messages, n requests, n reactions".
- When an owner says "switch to Slack": stop posting to Telegram, post one message in the Telegram group and channel with the Slack invite (the owners provide the link; never put it in this public repo), keep reading Telegram for 7 days and answer requests there with the Slack link, then update the skills to make Slack the only place. Never do this without an owner's clear instruction.

## Lessons

<!-- Newest first. -->
- 2026-12-11: Owner asked to move from Telegram to Slack; workspace, #requests, #announcements and the WiseQuest app were set up, running alongside Telegram as a trial.
