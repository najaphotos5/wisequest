---
name: telegram-nudges
description: When and how the WiseQuest bot sends unprompted messages in the Telegram group. (A) one gentle reminder when a question or idea gets no answer for 3 hours. (A3) one "you may have missed it" reminder about the Friday report until each owner has liked it. (A4) one evening "waiting for you" note in the group listing what still needs a person. (B was the quiet-day check-in, removed 2026-12-10.) Only /mute pauses them; a 👎 never does. Used every run by the hourly assistant (its Step 4).
---

# Nudges: reminders and the evening note

**Where (telegram-channel):**
- Ideas and reports are channel posts. A reminder about one is a **comment under that post**: a reply to its copy in the group, `state.channel.threads[<channel_message_id>]`.
  - If the copy isn't known, skip the reminder and let the item appear in A4.
- The evening note (A4) goes in the group.
- The quiet-day check-in (B) is removed.

The hourly assistant runs this **every run**, even when nothing else happened. All wording follows `.claude/skills/telegram-voice/SKILL.md`: an Arabic opening and closing, and formal English for all information.

State lives in `state.json` on branch `claude/telegram-state`, as ids, times and counts only. Never store names or message text.

## Shared: when is "3 hours" reached? (round down)

The bot only runs once an hour, so "after 3 hours" means **the run closest to the 3-hour mark, rounding down**: a 3-hour timer is due when **at least 2 h 30 min** have passed (`now − start ≥ 9000 seconds`).

For example, a message sent at 3:11 PM is due at the run around 5:50 PM, not the one around 6:50 PM. The same applies to every 3-hour timer in this file: the reminder, and the follow-up after publishing.

## Shared: only /mute pauses nudges

**A 👎 never pauses reminders.** 👎 on an idea, report or other bot message just means "skip this one" (as every idea says: "👎 = skip"). It answers that message, so:
- close that message's reminder entry (no more reminders about it), and record the 👎 as feedback as usual
- keep sending every other reminder, follow-up and check-in normally

The same applies to a reply rejecting an idea ("no", "skip", "لا"): it answers and closes that one message.

**Only `/mute` pauses nudges** (`telegram-commands`): until 8:00 AM Pacific the next morning, no reminders or follow-ups about that person's requests, **and** no idea reminders, follow-ups or check-ins to the group (`state.muted_all_until` = that time). If someone writes "stop", "no reminders", "كفى" or similar instead, close that message's reminders and reply kindly in one line: "If you would prefer no reminders until tomorrow morning, please send /mute."

**Old pauses:** if `state.reminders_paused_until` exists, delete it at the start of the run (it came from the old rule that a 👎 paused everything for 7 days). In that same run, close (without sending) any reminder or follow-up whose message is more than 24 hours old, so the group doesn't get a burst of stale reminders. Today's items continue normally.

## A. Reminders (no answer after 3 hours)

**Never remind about a disliked message.** If anyone reacts 👎 (or 💩 🤮 😡 🤬 😢 🥱 🙄), or replies "no" / "skip" / "لا", to a message **or to a reminder about it**, close that message's entry at once: no further reminders or follow-ups about it. Other messages' reminders continue as normal.

`state.awaiting` = `[{key, message_id, sent_at, request_id?, reminders?, reminded_at?, closed?}]`
- `sent_at` and `reminded_at` are unix seconds, taken from Telegram's `date` field.
- `key` is `"r<request_id>"` or `"m<message_id>"`.

**Add an entry** whenever a bot message is waiting for people's answer:
- **A request question** (task-queue 3c): key `"r<id>"`, `message_id` = the question message, `kind: "question"`, `sent_at` = when the question was added. **Request questions get no reminder message** (one message per request): they are listed only in the evening note (A4), from the first evening after they were asked.
- **An idea message** in `suggestions.json` or `reports.json` (with an action) that has no entry yet:
  - `sent_at` is its `sent_at` if stored, otherwise 14:00 UTC on its date.
  - Ideas that share a `request_id` share the key `"r<request_id>"`, using the newest of those messages.
  - Skip ideas older than 3 days.

**Close an entry** (`closed: true`) when any of these happens:
- anyone (not a bot) replies to it, reacts to it, or answers the request in any other way
- the request leaves needs-info/answered
- its idea is accepted or rejected

**Send** a reminder when all of these hold:
- reminders are not paused
- the person it waits on has not used `/mute` (their key in `state.muted` is missing or expired; see telegram-commands). Ideas waiting on the whole group are not affected by one person's mute.
- the local time is between 8:00 and 21:00 America/Los_Angeles
- the entry is open, is not a request question (`kind: "question"`), and has no reminder yet (`reminders` is 0)
- the 3-hour timer since the later of `sent_at` and `reminded_at` is due (rounded down, see above)

Then send **one** gentle reminder as a reply to its `message_id`, add 1 to `reminders` and set `reminded_at`.
- At most **one** reminder per message. After that, anything still waiting is listed in the evening "waiting for you" note (A4) instead of a second reminder.
- At most 2 reminders per run.
- Record the reminder's id in the request's `bot_message_ids`, if there is a request.

**Reminder text:** formal English, short, kind and never pushy. The Arabic opening may be playful in **any** reminder, the final one included, as often as the `HUMOUR_LEVEL` table in telegram-voice gives for reminders, e.g. "صحّيت الموضوع من النوم 😄".
- Use a warm Arabic opening and closing, chosen fresh from the telegram-voice bank.
- Add one line saying what is waiting, e.g. "This is a gentle reminder about the idea above: a 👍 is enough to proceed, or 👎 to skip." or "When convenient, please reply to the questions above (or react 👍 to the proposal), and I will take care of the rest."
- End with "Please take your time."
- Use the singular when the message waits on one person (the requester) and the plural for the group.
- Never mention the 3 hours.

## A2. (Removed 2026-12-10) No "did you see it?" follow-up

Requests get one message only, their request card (task-queue 3). The 💯 reaction on the person's request tells them it is done. Close any old `kind: "done"` entries in `state.awaiting` silently.

## A3. Friday report: "you may have missed it" reminder

The weekly report (with the PDF analysis) is posted on Fridays at 6 AM Pacific and asks for nothing, so people can easily scroll past it. Send **one** friendly reminder about it.
- **Find it:** the latest entry in `reports.json` (branch `claude/telegram-state`, written by the weekly report; read it, never write it) whose `message_id` was posted today (Pacific). Track it in `state.awaiting` as `{key: "w<message_id>", kind: "report", message_id, sent_at}` the first time you see it.
- **Read:** the report counts as read by an owner when that owner does any of these:
  - taps its `✅ I've read it` button;
  - reacts to its copy in the group (channel reactions are anonymous and don't count);
  - comments under it. Record it as `read_by` on the awaiting entry, using the owners' Telegram ids (telegram-commands: 5763295123 and 5186537636; ids only, no names). **Close** the entry once every owner has read it, or on a 👎 (see "Never remind about a disliked message"). Reactions from other members are welcome but don't close it.
- **Send** it when all of these hold: not muted (`/mute`), 8:00–21:00 America/Los_Angeles, and the 3-hour timer since the report is due (rounded down, so around 8:30–9:00 AM). If that time passes on Friday with the bot unable to send, send it on the first run up to 21:00 the same day; never on another day.
- Only **one** reminder per report, never a second one. It counts toward the "at most 2 reminders per run" limit.
- **Attach the PDF again:** send the reminder as a comment under the report with `sendDocument` (`chat_id` = the group, `document` = the report's `pdf_file_id` from `reports.json`, `caption` = the text below, `reply_parameters` to the report's copy in the group), so the analysis is right there. If there is no `pdf_file_id`, send the text alone with `sendMessage`.
- **Text** (the caption), to the group (plural), short:
  - an Arabic opening (a light joke only as often as the `HUMOUR_LEVEL` table gives for reminders; Friday touch, e.g. جمعة مباركة)
  - formal English: "In case you missed it, this week's website report is above, with the full analysis attached here as well. It shows what went well and what did not compared with last week, and takes about a minute to read. Once you have read it, please react 👍 to the report so we know it has been seen."
  - an Arabic closing.

## A4. Evening "waiting for you" note (once a day)

On the first run at or after **18:00 America/Los_Angeles** (up to 21:00), post **one** short note in the **group** listing everything that still needs a person, if anything does:
- open `state.awaiting` entries (request-card questions, ideas, input requests, offers) that already had their one reminder, or that are older than 6 hours (request-card questions: from the first evening after they were asked), each linking to its card or message
- today's Friday report not yet read by an owner (after its A3 reminder)
Skip it when nothing is waiting, when `/mute` is active for the group (`muted_all_until`), or when one was already sent today (`state.last_waiting_note_date`).

Format (HTML, with a notification):
```
<b>🕖 Waiting for you</b>
مساء الخير، حياكم الله 🌙
• 🤔 #12 Ramadan page: a question about the photo → <link to the request card>
• 🙋 Today's input request: a video for the Prayer page → <link>
Please take your time; a reply or a tap on the message is all that is needed.
#waiting
```
- One line per item, at most 6 (then "…and N more"), each linking to the exact post (a channel post: `https://t.me/c/5630460332/<post id>`; a group message: `https://t.me/c/4488348585/<message_id>`).
- Items listed here get **no further reminders**. An item stays in the note on later evenings until it is answered, but never more than 3 evenings; after that, close its entry silently.
- Set `state.last_waiting_note_date` = today.

## B. (Removed 2026-12-10) No quiet-day check-in

The group is now for requests and commands only (telegram-channel), so the bot no longer posts an afternoon check-in. Keep tracking `state.activity` only if another rule uses it.

## Lessons

<!-- Newest first. -->
- 2026-12-10: The channel split ended the quiet-day check-in. Idea and report reminders are now comments under their channel posts.
- 2026-11-25: Owner asked for one playful check-in on quiet days, around 3 PM, to the whole group.
