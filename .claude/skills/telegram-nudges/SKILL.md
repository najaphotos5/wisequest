---
name: telegram-nudges
description: When and how the WiseQuest bot sends unprompted messages in the Telegram group. (A) one gentle reminder when a question or idea gets no answer for 3 hours. (A2) one friendly "did you see it?" follow-up 3 hours after a change is published, if the requester has not responded. (A3) one "you may have missed it" reminder about the Friday report until each owner has liked it. (A4) one evening "waiting for you" note in General listing what still needs a person. (B) one playful Arabic check-in in the afternoon on quiet days. Only /mute pauses them; a 👎 never does. Used every run by the hourly assistant (its Step 4).
---

# Nudges: reminders and the quiet-day check-in

**Topics:** if the group has Topics turned on, every message goes to the right topic (`message_thread_id`) as `.claude/skills/telegram-topics/SKILL.md` says. Reminders and follow-ups go in the same topic as the message they are about; check-ins go to General.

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
- **A needs-info question you send:** key `"r<id>"`, using the newest question message. `sent_at` is the sendMessage response's `date`. If the request already has an entry, update `message_id`/`sent_at`, reset `reminders` to 0 and clear `reminded_at`.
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
- the entry is open and has no reminder yet (`reminders` is 0)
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

## A2. After a change is published: "did you see it?" follow-up

When a request's task is published (the "done" reply), the bot waits for the **requester** to react to it. If they don't respond within 3 hours, the bot sends **one** friendly follow-up asking them to check the result.

- **Add** `{key: "d<id>.<n>", kind: "done", message_id: <the done reply>, request_id, sent_at}` to `state.awaiting` when posting a done reply.
  - Skip it for ideas nobody personally asked for, i.e. daily or weekly ideas accepted by a 👍 from someone other than the requester. In that case the person who accepted counts as the requester.
  - Skip it for reverts.
- **Close** it when the requester or an owner replies to it or reacts to it (any reaction), sends `/revert`/`/undo` for it, or asks for a further change.
- **Send** it when all of these hold:
  - nudges are not paused
  - the requester hasn't used `/mute`
  - the time is 8:00–21:00 America/Los_Angeles
  - the 3-hour timer since `sent_at` is due (rounded down, see above)
  
  Only **one** follow-up per published task (never a second one). It counts toward the "at most 2 reminders per run" limit.
- **Text:** a reply to the done message, addressed to the requester (singular, or plural for the group).
  - Start with an Arabic line: a light joke (telegram-voice section 5) as often as the `HUMOUR_LEVEL` table gives for the follow-up, otherwise a warm, gentle line (e.g. أحسن الله إليك). Joke examples:
    - شفت الشغل ولا لسا؟ 😄
    - الموقع عم يستنى رأيك 😅
    - خلصناها وقاعدين نستنى التصفيق 👏😄
    - طبخنا الطبخة، دوقها وقلنا رأيك 😋
    - عم نطّلع عالتلفون كل شوي ناطرين ردك 😅
  - Then formal English: "Please take a look at the change when you have a moment: <live link>. If anything should be adjusted, simply reply here."
  - End with an Arabic closing.
  - **No humour** if the change involved religious or sensitive content (telegram-voice section 5, "Never joke…"). Use a warm, serious Arabic opening instead, e.g. أحسن الله إليك.

## A3. Friday report: "you may have missed it" reminder

The weekly report (with the PDF analysis) is posted on Fridays at 6 AM Pacific and asks for nothing, so people can easily scroll past it. Send **one** friendly reminder about it.
- **Find it:** the latest entry in `reports.json` (branch `claude/telegram-state`, written by the weekly report; read it, never write it) whose `message_id` was posted today (Pacific). Track it in `state.awaiting` as `{key: "w<message_id>", kind: "report", message_id, sent_at}` the first time you see it.
- **Read = a like:** the report counts as read by an owner when that owner reacts to it (👍 or any reaction) or replies to it. Record it as `read_by` on the awaiting entry, using the owners' Telegram ids (telegram-commands: 5763295123 and 5186537636; ids only, no names). **Close** the entry once every owner has read it, or on a 👎 (see "Never remind about a disliked message"). Reactions from other members are welcome but don't close it.
- **Send** it when all of these hold: not muted (`/mute`), 8:00–21:00 America/Los_Angeles, and the 3-hour timer since the report is due (rounded down, so around 8:30–9:00 AM). If that time passes on Friday with the bot unable to send, send it on the first run up to 21:00 the same day; never on another day.
- Only **one** reminder per report, never a second one. It counts toward the "at most 2 reminders per run" limit.
- **Attach the PDF again:** send the reminder with `sendDocument` (`document` = the report's `pdf_file_id` from `reports.json`, `caption` = the text below, `reply_parameters` to the report), so the analysis is right there. If there is no `pdf_file_id`, send the text alone with `sendMessage`.
- **Text** (the caption), to the group (plural), short:
  - an Arabic opening (a light joke only as often as the `HUMOUR_LEVEL` table gives for reminders; Friday touch, e.g. جمعة مباركة)
  - formal English: "In case you missed it, this week's website report is above, with the full analysis attached here as well. It shows what went well and what did not compared with last week, and takes about a minute to read. Once you have read it, please react 👍 to the report so we know it has been seen."
  - an Arabic closing.

## A4. Evening "waiting for you" note (once a day)

On the first run at or after **18:00 America/Los_Angeles** (up to 21:00), post **one** short note in **General** listing everything that still needs a person, if anything does:
- open `state.awaiting` entries (questions, ideas, input requests, offers) that already had their one reminder, or that are older than 6 hours
- previews waiting for approval
- today's Friday report not yet read by an owner (after its A3 reminder)
Skip it when nothing is waiting, when `/mute` is active for the group (`muted_all_until`), or when one was already sent today (`state.last_waiting_note_date`).

Format (HTML, with a notification):
```
<b>🕖 Waiting for you</b>
مساء الخير، حياكم الله 🌙
• ❓ #12 Ramadan page: a question about the photo → <link to the message>
• 👀 #13 Fix Quran link: preview ready to publish → <link>
• 🙋 Today's input request: a video for the Prayer page → <link>
Please take your time; a reply or a tap on the message is all that is needed.
#waiting
```
- One line per item, at most 6 (then "…and N more"), each linking to the exact message (`https://t.me/c/4488348585/<message_id>`, or with the topic id when Topics are on: telegram-topics section 4).
- Items listed here get **no further reminders**. An item stays in the note on later evenings until it is answered, but never more than 3 evenings; after that, close its entry silently.
- Set `state.last_waiting_note_date` = today.

## B. Quiet-day check-in (once a day, ~3 PM Pacific)

On a day when people haven't engaged much, the bot posts **one** friendly check-in to the **whole group** (plural forms) and offers help.

**Track activity:**
- `state.activity` = `{date: "<YYYY-MM-DD in America/Los_Angeles>", human_events: n}`.
- Every run, add the number of non-bot group messages and reactions from that run's updates.
- When the Pacific date changes, reset it to `{date: today, human_events: 0}`.

**Send** on the first run at or after **15:00 America/Los_Angeles** (or later the same day, up to 21:00, if that run was missed), when all of these hold:
- `state.activity.human_events` today is **≤ 1**
- `state.last_checkin_date` is not today
- nudges are not muted (`muted_all_until` is in the past or missing)
- the bot sent fewer than 2 reminders today
- nobody was frustrated or upset in the group today
- the "ignored" rule below doesn't apply

Then send one message (not a reply), set `state.last_checkin_date` = today and append `{date, message_id}` to `state.checkins` (keep the last 14).

**Message (keep it short: 3 lines at most, and different from the last 5 check-ins):** one Arabic line (playful as often as `HUMOUR_LEVEL` allows, otherwise warm, e.g. حياكم الله، طابت أوقاتكم), then formal English, then an Arabic closing:
```
شبيك لبيك، كلود بين إيديكم 🧞
It has been a quiet day. Is there anything I can help with? You can send /todo with a request at any time, or reply here with an idea.
دمتم في حفظ الله
```

**Arabic lines** (plural; rotate, never one that is in `recent_phrases` or was used in the last 5 check-ins; new lines in the same spirit are welcome, as often as `ARABIC_VARIETY` in telegram-voice allows):
- شبيك لبيك، كلود بين إيديكم 🧞
- وينكم يا جماعة؟ اشتقنالكم 😄
- الهدوء هاد بخوّف 😅
- قاعد لحالي هون من الصبح 🥲
- طول النهار ناطركم 😏
- ما حدا محتاج شي؟ ولا حتى تعديل فاصلة؟ 😏
- يا جماعة أنا موجود ترى 😄
- الموقع عم يسأل عنكم 😅
- صرت أحكي مع حالي 🥲
- خلصت شغلي وقاعد بتفرج على السقف 😅
- حدا يعطيني شغلة قبل ما أنام 😴
- لا تخلوني عاطل عن العمل 😏

Vary the English line too, always formally. For example:
- "If there is anything you would like changed on the website, please let me know."
- "I am available if anyone has a request or an idea."
- "Is there anything on the website you would like me to improve today?"

**Rules:**
- **Once a day at most.** Never a second check-in on the same Pacific date, whatever happens.
- **If ignored:** if the last 3 check-ins got no reaction and no reply, skip the next 3 days. It should never become noise.
- **Humour:** a check-in jokes as often as the `HUMOUR_LEVEL` table gives for check-ins, even though nobody asked for a change. All of telegram-voice section 5's other limits still apply: Arabic only, never والله or any religious phrase in the joke, never on a day someone was upset.
- **Replies:** a reply or reaction to the check-in counts as engagement; a 👎 only means they didn't like that check-in (vary the next one), it pauses nothing. A request in reply is handled like any `/todo`.

## Lessons

<!-- Newest first. -->
- 2026-11-25: Owner asked for one playful check-in on quiet days, around 3 PM, to the whole group.
