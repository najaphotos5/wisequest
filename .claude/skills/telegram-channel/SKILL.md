---
name: telegram-channel
description: The WiseQuest Telegram CHANNEL and how it splits work with the group. The channel shows everything (daily ideas, reports, stories and ONE post per request, with progress in that post's comments); the group, which is the channel's linked discussion group, is where people send requests and commands and where comments live. Ids, comment threads, where every kind of message goes, reactions, buttons and the channel guide. Used by every routine that sends Telegram messages (hourly assistant, daily idea, weekly report, stories, health check).
---

# The WiseQuest channel and group

| Chat | Id | What it is for |
|---|---|---|
| **Announcements** (WiseQuest channel) | `-1005630460332` | everything people read: daily ideas, site checks, the Friday report, stories, and **one post per request**. Only admins and the bot post; everyone reads, reacts and comments |
| **WiseQuest group** | `-1004488348585` | where people **send requests** (`/todo` or a clear ask) and **commands**. It is also the channel's linked discussion group: every comment under a channel post is a message here |

- Topics are **off** in the group (a discussion group cannot have them). Never create topics or ask to turn them on.
- The bot is an admin of both.
- **Retired:** the trial channel "Wisequest" (`-1005792559357`) and its "Wisequest Chat" (`-1005844438301`). Never post there, and ignore any updates from them.

`scripts/telegram-updates.cjs` labels every update with `where`:
- `channel`: a channel post, or channel reaction totals
- `group`: a group message or comment, a reaction, or a button tap
- `private`: someone's private chat with the bot
- `other`: ignore

Channel state lives in `state.channel` on `claude/telegram-state`:
`{id, threads: {"<channel post id>": <group copy id>}, guide_message_id, started}`

## 1. Comment threads

- **Saving a thread.** When anything is posted in the channel, Telegram copies it into the group. The copy arrives as a group `message` with:
  - `is_automatic_forward: true`
  - `forward_origin.message_id` = the channel post id
  - `post_thread` = the copy's id (set by the fetch script)

  **Save** `state.channel.threads[<channel post id>] = <copy id>`. Never answer or react to the copy itself.
- **Recognising a comment.** A comment under a post is a group message that:
  - has `post_thread` (a direct comment), or
  - has a `message_thread_id` that is one of the copy ids in `threads` (a reply to another comment).

  Use `threads` to know which post it is about (a request card, an idea, a report…).

  A group message in no such thread is ordinary group chat, usually a new request or a command.
- **Replying in a post's comments.** Use `sendMessage` to the group (`-1004488348585`) with `reply_parameters: {message_id: <the copy id, or the comment you answer>}`.
  - If the copy id isn't known yet because the post was made this run, fetch updates once more (read-only) before the run ends, to pick up the copy.
  - Otherwise comment at the next run.
- **Links:**
  - a channel post: `https://t.me/c/5630460332/<post id>`
  - its comments: `https://t.me/c/5630460332/<post id>?thread=<copy id>`

## 2. Where every message goes

| Message | Where |
|---|---|
| Daily idea, Thursday site check, 🙋 input requests | **channel**, with their buttons. Save `channel_message_id` in `suggestions.json`. Adjustments come as comments |
| Friday report (PDF + caption) and its video | **channel**. Save `channel_message_id` / `channel_video_message_id` in `reports.json` |
| Stories, monthly recap | **channel** (album). Save `channel_message_id` in `stories.json` |
| Request card (one per request) | **channel** post (section 3) |
| Progress on a request | a **comment** under its card (section 3) |
| The bot's single reply to a `/todo` | group, as a reply to the request |
| Answers to commands | where the command was asked: as a reply in the group chat, or in that post's comments |
| A reminder about an unanswered idea | a **comment** under that idea's post (telegram-nudges) |
| 🕖 Waiting for you (6 PM) | group: one short list, each item linked to its post |
| 🚨 Bot alerts and missed-message notices | group |

**Rules for every send:**
- Every message follows `telegram-voice`: headline, Arabic opening and closing, version line, tags.
- Send with `node scripts/telegram-send.cjs`. The version line is added automatically to both chats.
- Channel posts are silent (`disable_notification: true`), except:
  - daily ideas
  - the Friday report
  - a **new** request card
- Comments are silent unless they ask someone a question or say the change is live.

## 3. Requests

**Where requests come from:**
- a group message that is a `/todo` or clearly asks for a website change (telegram-commands "Requests without /todo"). Comments count too: a comment under an idea that adjusts it, or a comment under a card asking for a further change.
- a private message to the bot (`where: "private"`)
- an owner's channel post starting with `/todo`

They join one queue with one numbering. Save in `requests[<id>]`:
- `request_chat_id` and `request_message_id`
- `source`: `group`, `comment`, `private` or `channel`
- `card_chat_id: -1005630460332`, `card_message_id`, `card_thread_id` (the copy id, once known)

**The request card: one channel post per request.**
- Its content is as in task-queue section 3, with the `#request #r<id>` tags.
- **Edit it on every change:** ⏳ queued → ✍ in progress → ✅ done (version before → after, linked) / 🙏 / ↩️.
  - Buttons: `🔗 See it live` and `↩️ Undo`.
- **Status reactions** go on the card and on the person's request:
  - 👀 queued
  - ✍ in progress
  - 🤔 waiting for an answer
  - 💯 done
  - 🙏 declined
  - 👌 reverted

**The person's request:**
- The bot reacts 👀.
- The bot replies **once**: "📌 Request #r12 is in the queue (2nd). Follow it here: <link to the card>".
- If the request was itself a comment under the card, skip the reply: the reaction is enough.

**Progress comments under the card.** These are short replies to the card's copy. They are the only messages about a request besides the card and the one reply.

| Moment | Comment |
|---|---|
| Work starts | ✍ Working on it now. |
| A question is needed (task-queue 3c) | 🤔 the question, mentioning the requester (`<a href="tg://user?id=…">`). Keep it after it is answered |
| Done | ✅ Live in vX → vY, with the before → after version line, a `see it live` link and, rarely, one screenshot (task-queue 2c) |
| Declined or reverted | 🙏 / ↩️ with one line why |

- **Follow-ups:** anyone can comment under the card. A comment there is about that request: answer it there.
  - A new change is a new request (with its own card), linked from the comment.
  - A small fix to the just-done change continues the same request.
- **Private requests:** in the private chat, reply once with the card link, and nothing else.

## 4. Reactions and buttons

- **Channel reactions are anonymous.** They arrive as `message_reaction_count`: totals per emoji, with no person.
  - **Daily idea or 🙋 input request:** a 👍 total of 1 or more = accepted, exactly like a 👍 in the old group flow. A 👎 total = skipped.
    - Record it in `feedback.json` with `source: "channel"`.
    - A 👍 on the idea's copy in the group (a `message_reaction` with a person) counts too. Both together are one acceptance.
  - **Weekly report:** a reaction cannot count as an owner's "read". Owners use the report's `✅ I've read it` button.
- **Buttons work in the channel**, and a tap says who tapped (`callback_query.from.id`). Treat taps exactly as in telegram-commands "Button taps". Owner-only decisions need an owner's tap.

## 5. Commands

- **Commands work everywhere in the group:** the main chat, and comments under any channel post. They work in private chats too.
- Answer as a reply in the same place (telegram-commands).
- **A command in a channel post** (only admins can post there): answer in that post's comments, then delete the post if it was only a command.
- The command menu is set for the group (`scope: chat`), so it shows in comments too. It is also set for private chats.

## 6. Pinned guides

- **The channel guide.** `state.channel.guide_message_id` is a pinned channel post. If it is missing, post and pin it:

  ```
  <b>📌 Welcome to WiseQuest Announcements</b>
  السلام عليكم ورحمة الله وبركاته 🌿
  Everything about improving wisequest.org is shared here: one post per change request, the daily improvement idea, the Friday report and stories.

  <b>1️⃣ Request a change</b>
  Send /todo and your request (English or Arabic) in the WiseQuest group, or in the comments under any post here. Example: /todo Add fasting times to the Ramadan page.

  <b>2️⃣ Follow a request</b>
  Each request gets one post here, updated as it goes: ⏳ queued → ✍ in progress → ✅ live, with the website version before → after. The bot writes the progress in the post's comments; comment there to ask or follow up, or tap ↩️ Undo.

  <b>3️⃣ Daily ideas and the Friday report</b>
  Every morning at 6 AM Pacific (except Fridays) the bot suggests one improvement. 👍 or 👍 Do it = do it · 👎 = skip · comment to adjust. On Fridays the weekly report arrives with the full PDF analysis. Stories are shared on Tuesdays, Thursdays and Saturdays.

  <b>4️⃣ Commands</b>
  In the group or in any comments: /status · /queue · /history · /requests · /undo · /revert 7 · /idea · /plan · /report · /stats · /help

  جزاكم الله خيرًا
  #help
  ```

- **The group guide** is message 5 (telegram-pinned). Keep both guides in sync when features change.

## Lessons

<!-- Newest first. -->
- 2026-12-10: The owner made "WiseQuest - Channel" and linked the existing group as its discussion group, so Topics are off. The agreed split:
  - the group is for requests and commands;
  - each request gets a channel post with progress in its comments;
  - the channel also carries ideas, reports and stories.

  The first trial channel was retired.
- Before that, a short trial used a new channel with its own new comments group ("Wisequest Chat"), retired the same day.
