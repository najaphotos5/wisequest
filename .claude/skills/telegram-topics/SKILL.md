---
name: telegram-topics
description: Topics (forum threads) in the WiseQuest group are OFF since 2026-12-10, because the group became the linked discussion group of the WiseQuest channel. The channel and its comment threads replace them (telegram-channel). This file says never to recreate topics, what replaced each old topic, and how to tidy up the bot's temporary notes. Used by every routine that sends Telegram messages.
---

# Telegram topics: retired

On 2026-12-10 the owners linked the WiseQuest group (`-1004488348585`) to **WiseQuest - Channel** (`-1005630460332`) as its discussion group. Telegram does not allow Topics in a discussion group, so Topics are off and the group is one chat.

**All routing is in `telegram-channel` section 2.** The old topics map to the new places like this:

| Old topic | Now |
|---|---|
| 💬 General | the group: requests, commands, the 🕖 Waiting for you note |
| 📋 Requests | one **channel post** per request, with progress in its comments |
| 💡 Daily ideas | channel posts (ideas, site checks, 🙋 input requests) |
| 📊 Reports | channel posts (Friday report, stories); statistics answers go where they were asked |
| 🚨 Bot alerts | the group |

## 1. Rules

- **Never** call `createForumTopic`, never send `message_thread_id` for topics, and never ask the owners to turn Topics on.
- **Topics turned on again:** if `getChat(-1004488348585).is_forum` is ever `true` again, the channel link was probably removed. In that case:
  - Send everything to the group without `message_thread_id`.
  - Post one `#alert` to the owners, at most once a day: "The group has Topics on again, so it can no longer be the channel's comments group. Please turn Topics off, or tell me how you'd like to continue."
- `state.topics` is kept only as history: `{off_since: "2026-12-10", old: {...}}`. Don't use its ids.
- Ignore service messages about topics (`forum_topic_*`, `general_forum_topic_*`).

## 2. Tidy up the bot's temporary notes

Some bot messages only matter until something happens. Once that happens, **delete them** with `deleteMessage`, so they don't clutter the chat. Bots can delete their own messages within 48 hours.

| Temporary note | When to delete it |
|---|---|
| "I will answer this in the next hour" | once the answer is posted |
| The "Shall I add this to the queue?" offer (only for unclear messages) | once it is accepted (the card replaces it), declined, or expired |

Track these notes in `state.temp_messages`: `[{chat_id, message_id, until: "<what ends it>", sent_at}]`.

**Never delete:**
- messages people reacted to with anything other than the expected 👍
- request cards, progress comments, ideas or reports
- messages written by people

## Lessons

<!-- Newest first. -->
- 2026-12-10 (later): The group became the channel's discussion group, so Topics were turned off. The channel posts and their comment threads replace the topics.
- 2026-12-10: One 📋 Requests topic with one card per request replaced the per-request topics, which were deleted.
- 2026-12-06: Topics were turned on with one topic per request, plus fixed topics.
