---
name: telegram-topics
description: How the WiseQuest bot uses Telegram Topics (forum threads) in the group, once owners turn Topics on. Each request gets its own topic ("#12 · Add Ramadan page") where all its questions, previews, done replies and follow-ups go, closed when finished; daily ideas, reports and bot alerts each have one fixed topic; General stays for chat and new requests. Covers detecting whether Topics are on, creating, naming, closing and reopening topics, where every kind of message goes, links, and the fallback when Topics are off. Used by the hourly assistant, the daily idea, the weekly report and the health check whenever they send a message.
---

# Telegram topics: one thread per request

The group was getting hard to follow with many replies and tasks in one chat. With **Topics** turned on, the group becomes a list of threads:

```
WiseQuest
├ 💬 General              chat, new /todo, the pinned help
├ 💡 Daily ideas          #idea #input #sitecheck #plan
├ 📊 Reports              #report #stats
├ 🚨 Bot alerts           #alert
├ #12 · Add Ramadan page          (open: everything about request 12)
├ #13 · Fix Quran link            (open)
└ ✅ #11 · Jesus page video       (closed when done)
```

Hashtags (`telegram-voice`) stay on every message in every topic.

## 1. Are Topics on? (every run, before sending anything)

- `getChat(-1004488348585)`: Topics are on when `is_forum` is `true`.
- `getChatMember(chat, <bot id from getMe>)`: the bot can manage topics when `status` is `administrator` and `can_manage_topics` is `true`.
- **Topics off:** work exactly as before, in the single chat, with hashtags. Ignore the rest of this file.
- **Topics on but the bot can't manage them:** send everything to General (no `message_thread_id`) with hashtags. Once a day at most, post in General with `#alert`: "Topics are on, but the bot cannot create topics yet. An owner can fix this in Group settings → Administrators → the bot → allow 'Manage topics'." Record `state.topics.missing_right_alert_date`.
- **Topics on and the bot can manage them:** follow this file.

## 2. Fixed topics (created once)

Keep their ids in `state.topics` (on `claude/telegram-state`): `{ideas, reports, alerts}` (each a `message_thread_id`). If one is missing, the **hourly assistant** creates it with `createForumTopic` and saves the id:

| Key | Name | Icon colour (`icon_color`) | What goes there |
|---|---|---|---|
| `ideas` | 💡 Daily ideas | `16766590` (yellow) | daily ideas (#idea), input requests (#input), the Thursday site check (#sitecheck), `/idea`, `/page`, `/check`, `/plan` replies, and their reminders |
| `reports` | 📊 Reports | `7322096` (blue) | the weekly report and its reminder (#report), `/report`, statistics commands (#stats) |
| `alerts` | 🚨 Bot alerts | `16478047` (red) | health alerts, missed-message notices, the topics-right notice (#alert) |

- **A short guide pinned in each fixed topic.** Right after creating a fixed topic (or if `state.topics.<key>_guide` is missing), post this guide in it and pin it (`pinChatMessage`, `disable_notification: true`); save its id as `state.topics.<key>_guide`. If pinning isn't allowed, keep the message unpinned.
  - 💡 Daily ideas: "📌 This topic has the daily improvement idea (6 AM Pacific, except Fridays) and the Thursday site check. 👍 or the 👍 Do it button = please do it · 👎 or 👎 Skip = skip it · reply to adjust it. Button taps are handled within the hour. Ideas marked 🙋 need your input: just reply with what they ask for. #idea"
  - 📊 Reports: "📌 This topic has the Friday website report, with the full analysis as a PDF, and the answers to statistics commands. Please like the report once you have read it. #report"
  - 📊 and 💡 guides are in formal English; one Arabic line (e.g. حياكم الله) may open them.
  - 🚨 Bot alerts: "📌 This topic has alerts about the bot itself (for example if it stops running). Only the owners need to act here. #alert"
- Only the hourly assistant creates topics and writes `state.topics`. The daily idea, weekly report and health check **read** `state.topics` and send with `message_thread_id`; if the topic they need is missing, they send to General (the hourly assistant creates it on its next run).
- If sending to a stored topic fails because it was deleted ("message thread not found"), send to General instead, and the hourly assistant recreates the topic and saves the new id.
- **General** (no `message_thread_id`): normal chat, new `/todo` requests, `/help`, `/status`, `/queue`, `/history`, quiet-day check-ins, and the pinned help message.
- A command sent inside a topic is answered **in that same topic** (`message_thread_id` = the message's).
- **Keep General calm:** statistics commands (`/stats`, `/top`, `/live`, `/sources`, `/where`, `/devices`, `/downloads`, `/trend`, `/compare`, `/journey`, `/feedback`, `/report`) and `/page` sent in General are answered in **📊 Reports**; in General, reply with one short line linking to the answer ("The answer is in 📊 Reports: <link>"), tagged `#stats`.

## 3. One topic per request

**When a request is created** (a `/todo`, an accepted offer, an accepted idea or weekly action, an answer to an input request):
1. `createForumTopic` with name `#<id> · <short title>` (at most 128 characters; plain words, no names) and icon colour `9367192` (green). Save `requests[<id>].topic_id`.
2. Reply **under the original message, where it was sent** (usually General or Daily ideas), with one short line, e.g. "I have opened a topic for this request: <topic link>. All updates will be there." plus the tags `#request #r<id>`.
3. Post the first message in the new topic: a short summary of the request (in formal English, with the requester's words summarised, never quoted with a name), the task split and queue position (task-queue section 3). Copy any screenshot the person attached with `copyMessage` into the topic, so the topic has the full context.

**Everything about that request goes into its topic** (`message_thread_id` = `topic_id`): questions and needs-info, task splits, queue position changes, previews and their screenshots, done replies and before/after screenshots, `/revert` results, the "did you see it?" follow-up and any reminder. Tags stay `#request #r<id>`.

**Messages people write inside a request's topic** belong to that request:
- answers to the bot's questions, preview approvals or change requests, "looks good", reactions;
- a further change about the same page or work joins the same request as a new task (task-queue section 1, follow-up rule), even without `/todo`;
- a clearly different request (another page or subject) written there: ask once whether to open a new request for it.
- Commands (`/status 12`, `/revert 12.2`) work there too.

**Closing:**
- When every task of the request is done, declined or reverted, and the "did you see it?" follow-up has been answered or sent, **close** the topic with `closeForumTopic` and rename it with `editForumTopic` to `✅ #<id> · <title>`. Do this 24 hours after the last done message at the earliest, so people have time to react.
- Before closing, post one last line in the topic: "This request is complete, so I am closing this topic. To change anything, please send a new /todo in General or reply /revert <id>." with the tags.
- **Reopen** it (`reopenForumTopic`, name back without ✅) if someone sends `/revert <id>` or asks for a change to that request, and continue there.
- Never delete topics.

**Requests before Topics:** requests that started in the single chat stay there until finished; only new requests get topics.

## 3b. Tidy up the bot's temporary notes

Some bot messages only matter until something happens. Once that happens, **delete them** (`deleteMessage`; bots can delete their own messages within 48 hours) so they don't clutter the chat:
- "I will answer this in the next hour": delete it once the answer is posted.
- The "Shall I add this to the queue?" offer: delete it once it is accepted (the request topic link replaces it), declined or expired.
- A one-line "the answer is in 📊 Reports" pointer: keep it (it is the link).
Track them in `state.temp_messages` = `[{message_id, until: "<what ends it>", sent_at}]`. Never delete messages that people reacted to with anything other than the expected 👍, never delete done messages, previews, questions, ideas or reports, and never delete messages written by people.

## 4. Links to topics

- A topic link: `https://t.me/c/4488348585/<topic_id>` (the chat id without the `-100` prefix). A link to one message inside it: `https://t.me/c/4488348585/<topic_id>/<message_id>`.
- `/status <id>` and `/queue` include each open request's topic link.

## 5. Reading updates in topics

- Every incoming message has `message_thread_id` and `is_topic_message` when it was sent inside a topic. Map it: a request's `topic_id` → that request; `state.topics.ideas` → replies about ideas; otherwise General.
- Ignore service messages about topics (`forum_topic_created`, `forum_topic_edited`, `forum_topic_closed`, `forum_topic_reopened`, `general_forum_topic_hidden`/`unhidden`).
- Reactions (`message_reaction`) carry only the message id; look up which message they belong to as before.
- Replies still work inside topics: keep using `reply_parameters` to the message you answer, together with `message_thread_id`.

## 6. Sending

Every `sendMessage`, `sendDocument`, `sendMediaGroup`, `sendPhoto` and `copyMessage` to the group includes `message_thread_id` as decided above (omit it for General). `reply_parameters` to a message in another topic does not work; reply in the message's own topic instead.

## Lessons

<!-- Newest first. -->
- 2026-12-06: Owner chose one topic per request, plus fixed topics for daily ideas, reports and alerts. Waiting for an owner to turn Topics on and give the bot "Manage topics".
