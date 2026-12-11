---
name: telegram-topics
description: How the WiseQuest bot uses Telegram Topics (forum threads) in the group. Four fixed topics: 📋 Requests (one card per request, edited as work progresses), 💡 Daily ideas, 📊 Reports and 🚨 Bot alerts; General stays for chat and new requests. Covers detecting whether Topics are on, creating, naming, closing and reopening topics, where every kind of message goes, links, and the fallback when Topics are off. Used by the hourly assistant, the daily idea, the weekly report and the health check whenever they send a message.
---

# Telegram topics: four fixed topics

The group was getting hard to follow with many replies and tasks in one chat. With **Topics** turned on, the group becomes a list of threads:

```
WiseQuest
├ 💬 General              chat, new /todo, the pinned help
├ 💡 Daily ideas          #idea #input #sitecheck #plan
├ 📊 Reports              #report #stats
├ 📋 Requests             #request: one card per request
└ 🚨 Bot alerts           #alert
```

There are **no per-request topics** (owner rule, 2026-12-10). Each message carries one hashtag (`telegram-voice`).

## 1. Are Topics on? (every run, before sending anything)

- `getChat(-1004488348585)`: Topics are on when `is_forum` is `true`.
- `getChatMember(chat, <bot id from getMe>)`: the bot can manage topics when `status` is `administrator` and `can_manage_topics` is `true`.
- **Topics off:** work exactly as before, in the single chat, with hashtags. Ignore the rest of this file.
- **Topics on but the bot can't manage them:** send everything to General (no `message_thread_id`) with hashtags. Once a day at most, post in General with `#alert`: "Topics are on, but the bot cannot create topics yet. An owner can fix this in Group settings → Administrators → the bot → allow 'Manage topics'." Record `state.topics.missing_right_alert_date`.
- **Topics on and the bot can manage them:** follow this file.

## 2. Fixed topics (created once)

Keep their ids in `state.topics` (on `claude/telegram-state`): `{requests, ideas, reports, alerts}` (each a `message_thread_id`). If one is missing, the **hourly assistant** creates it with `createForumTopic` and saves the id:

| Key | Name | Icon colour (`icon_color`) | What goes there |
|---|---|---|---|
| `requests` | 📋 Requests | `9367192` (green) | one request card per request (task-queue 3), `/status <id>` and `/requests` answers, and the one optional screenshot reply to a card |
| `ideas` | 💡 Daily ideas | `16766590` (yellow) | daily ideas (#idea), input requests (#input), the Thursday site check (#sitecheck), `/idea`, `/page`, `/check`, `/plan` replies, and their reminders |
| `reports` | 📊 Reports | `7322096` (blue) | the weekly report and its reminder (#report), `/report`, statistics commands (#stats) |
| `alerts` | 🚨 Bot alerts | `16478047` (red) | health alerts, missed-message notices, the topics-right notice (#alert) |

- **A short guide pinned in each fixed topic.** Right after creating a fixed topic (or if `state.topics.<key>_guide` is missing), post this guide in it and pin it (`pinChatMessage`, `disable_notification: true`); save its id as `state.topics.<key>_guide`. If pinning isn't allowed, keep the message unpinned.
  - 📋 Requests: "📌 Each request gets one message here, updated whenever something changes: ⏳ waiting → ✍ in progress → ✅ done, with the website version before → after and a link to the exact change. The bot's reaction on it (and on your /todo) shows the status: 👀 seen · ✍ working · 💯 done · 🤔 a question for you · 🙏 cannot be done. The bot only sends a second message when it needs more information. Reply to a card to change something, or press ↩️ Undo on it. #request"
  - 💡 Daily ideas: "📌 This topic has the daily improvement idea (6 AM Pacific, except Fridays) and the Thursday site check. 👍 or the 👍 Do it button = please do it · 👎 or 👎 Skip = skip it · reply to adjust it. Button taps are handled within the hour. Ideas marked 🙋 need your input: just reply with what they ask for. #idea"
  - 📊 Reports: "📌 This topic has the Friday website report, with the full analysis as a PDF, and the answers to statistics commands. Please like the report once you have read it. #report"
  - 📊 and 💡 guides are in formal English; one Arabic line (e.g. حياكم الله) may open them.
  - 🚨 Bot alerts: "📌 This topic has alerts about the bot itself (for example if it stops running). Only the owners need to act here. #alert"
- Only the hourly assistant creates topics and writes `state.topics`. The daily idea, weekly report and health check **read** `state.topics` and send with `message_thread_id`; if the topic they need is missing, they send to General (the hourly assistant creates it on its next run).
- If sending to a stored topic fails because it was deleted ("message thread not found"), send to General instead, and the hourly assistant recreates the topic and saves the new id.
- **General** (no `message_thread_id`): normal chat, new `/todo` requests (the bot only reacts there; their card goes to 📋 Requests), `/help`, `/queue`, `/history`, quiet-day check-ins, and the pinned help message.
- A command sent inside a topic is answered **in that same topic** (`message_thread_id` = the message's).
- **Keep General calm:** statistics commands (`/stats`, `/top`, `/live`, `/sources`, `/where`, `/devices`, `/downloads`, `/trend`, `/compare`, `/journey`, `/feedback`, `/report`) and `/page` sent in General are answered in **📊 Reports**; in General, reply with one short line linking to the answer ("The answer is in 📊 Reports: <link>"), tagged `#stats`.

## 3. Requests: one fixed topic, one card per request

- New requests are still sent wherever people write them (usually General). The bot **does not reply there**: it only reacts (👀, ✍, 💯, 🤔, 🙏) and puts the request into a **request card** in 📋 Requests (task-queue section 3). A screenshot the person attached is copied under the card only if the card's details need it (`copyMessage`, at most one).
- **Messages people write in 📋 Requests:** a reply to a card belongs to that card's requests (an answer, "looks good", a change or undo for one of them; a further change to the same page joins that request as a new task). A new request written there is a new request, like in General. Commands work there too.
- **One-time move from per-request topics (first run after 2026-12-10):**
  1. Create 📋 Requests (section 2) and its pinned guide.
  2. For requests still open (queued, in progress, needs-info or preview), post request cards there, one card per request, and set the reactions on their request messages.
  3. `deleteForumTopic` every topic in `state.requests[].topic_id` (the owners asked for this, knowing it deletes their messages; the history is in REQUESTS.md), then remove `topic_id` from those requests. Ignore "topic not found". Record `state.topics.request_topics_deleted = <date>`.
  4. No announcement message: the pinned guide in 📋 Requests explains it.
  5. Done on 2026-12-10 (📋 Requests = 464). Four topics could not be deleted because they contain members' messages and the bot lacks the **Delete messages** admin right: `state.topics.request_topics_left`. Each run, retry `deleteForumTopic` for them; remove each from the list once deleted (or "topic not found"). Never post about it.
- Never create a topic per request again.

## 3b. Tidy up the bot's temporary notes

Some bot messages only matter until something happens. Once that happens, **delete them** (`deleteMessage`; bots can delete their own messages within 48 hours) so they don't clutter the chat:
- "I will answer this in the next hour": delete it once the answer is posted.
- The "Shall I add this to the queue?" offer (only for unclear messages): delete it once it is accepted (the request card replaces it), declined or expired.
- A one-line "the answer is in 📊 Reports" pointer: keep it (it is the link).
Track them in `state.temp_messages` = `[{message_id, until: "<what ends it>", sent_at}]`. Never delete messages that people reacted to with anything other than the expected 👍, never delete request cards, ideas or reports, and never delete messages written by people.

## 4. Links to topics

- A topic link: `https://t.me/c/4488348585/<topic_id>` (the chat id without the `-100` prefix). A link to one message inside it: `https://t.me/c/4488348585/<topic_id>/<message_id>`.
- A request card link: `https://t.me/c/4488348585/<state.topics.requests>/<card_message_id>`. `/status <id>`, `/queue` and `/requests` link each request to its card.

## 5. Reading updates in topics

- Every incoming message has `message_thread_id` and `is_topic_message` when it was sent inside a topic. Map it: `state.topics.requests` → request cards (a reply to a card → its requests); `state.topics.ideas` → replies about ideas; otherwise General.
- Ignore service messages about topics (`forum_topic_created`, `forum_topic_edited`, `forum_topic_closed`, `forum_topic_reopened`, `general_forum_topic_hidden`/`unhidden`).
- Reactions (`message_reaction`) carry only the message id; look up which message they belong to as before.
- Replies still work inside topics: keep using `reply_parameters` to the message you answer, together with `message_thread_id`.

## 6. Sending

Every `sendMessage`, `sendDocument`, `sendMediaGroup`, `sendPhoto` and `copyMessage` to the group includes `message_thread_id` as decided above (omit it for General). `reply_parameters` to a message in another topic does not work; reply in the message's own topic instead.

## Lessons

<!-- Newest first. -->
- 2026-12-10: Owner found per-request topics, the General pointer and several messages per request too noisy. Now: one 📋 Requests topic, one edited card per batch of requests, reactions on the /todo instead of extra messages, old request topics deleted (owner confirmed).
- 2026-12-06: Owner chose one topic per request, plus fixed topics for daily ideas, reports and alerts. Waiting for an owner to turn Topics on and give the bot "Manage topics".
