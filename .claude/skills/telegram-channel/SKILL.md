---
name: telegram-channel
description: The WiseQuest Telegram CHANNEL (trial, alongside the group): its ids, what the bot posts there, how requests arrive from channel comments or private messages, one channel post per request with its comment thread, reactions and buttons on channel posts, and how the trial ends. Used by every routine that sends Telegram messages (hourly assistant, daily idea, weekly report, stories) while the trial is on.
---

# The WiseQuest channel (trial, running alongside the group)

The owners are trying a **channel** with comments as the future home of the bot, because every post there gets its own comment thread. **During the trial the group keeps working exactly as before**: nothing in the other skills changes for the group. This skill adds the channel on top. When the owners are happy, they will say so, and the group is retired (section 7).

| Chat | Id | What it is |
|---|---|---|
| WiseQuest group | `-1004488348585` | the current group with Topics (unchanged) |
| **Wisequest** channel | `-1005792559357` | only admins (and the bot) post; everyone reads, reacts and comments |
| **Wisequest Chat** | `-1005844438301` | the channel's linked discussion group: every channel post is copied here automatically and its comments are replies to that copy |

The bot is an admin of both the channel (post, edit, delete) and Wisequest Chat. `scripts/telegram-updates.cjs` labels every update with `where`: `group`, `channel`, `comments` (Wisequest Chat), `private` (someone's private chat with the bot) or `other` (ignore). State for the channel lives in `state.channel` on `claude/telegram-state`:
`{id, comments_id, threads: {"<channel post id>": <Wisequest Chat message id>}, guide_message_id, started: "2026-12-11"}`.

## 1. Comment threads (how replies work)

- When the bot (or an admin) posts in the channel, Telegram copies the post into Wisequest Chat. That copy arrives as a `message` update with `where: "comments"`, `is_automatic_forward: true` and `forward_origin: {type: "channel", message_id: <channel post id>}`. **Save** `state.channel.threads[<channel post id>] = <its message_id>`.
- A comment under a post is a message in Wisequest Chat whose `message_thread_id` (or `reply_to_message`) is that copy's id. Use `threads` to know which channel post (idea, report, request card…) it is about.
- **To reply in a post's comments** (e.g. a question about a request): `sendMessage` to `-1005844438301` with `reply_parameters: {message_id: <the copy's id, or the comment you answer>}`. If the copy's id isn't known yet (the post was made this run), wait for the next run.

## 2. What the bot posts in the channel

Everything people should see, **in addition to** the group during the trial:
- **Daily idea, Thursday site check, 🙋 input requests:** after sending to the group, send the same message to the channel with `copyMessage` (from the group message to `-1005792559357`, passing the same `reply_markup` so the buttons work there too). Save it as `channel_message_id` in the same `suggestions.json` entry.
- **Weekly report** (PDF with caption) and its highlights video: `copyMessage` each to the channel; save `channel_message_id` / `channel_video_message_id` in `reports.json`.
- **Stories:** `copyMessages` of the album to the channel; save `channel_message_id` in `stories.json`.
- **Request cards** for requests that came from the channel side (section 3).
- **Not in the channel:** reminders, the evening "Waiting for you" note, quiet-day check-ins, statistics answers, `/status`-type answers and alerts. Those stay in the group (or are answered where they were asked, section 5), to keep the channel calm.
- Every post follows `telegram-voice` (headline, Arabic opening and closing, version line, tags) and is sent with `node scripts/telegram-send.cjs`. Channel posts are silent (`disable_notification: true`) except daily ideas, the weekly report and request cards.

## 3. Requests from the channel side

A request can come from:
- a **comment** in Wisequest Chat that is a `/todo`, or clearly asks for a website change (telegram-commands "Requests without /todo"), including a reply under an idea that adjusts it;
- a **private message** to the bot (`where: "private"`) that is a `/todo` or a clear request;
- a **channel post by an owner** starting with `/todo` (only admins can post in the channel).

It joins the same queue and numbering as group requests, with `requests[<id>].source = "channel"` (or `"private"`), plus `request_chat_id` and the request's `message_id` in that chat.

**One message per request:** its **request card** (task-queue section 3, same content, same `#request #r<id>` tags) is a **post in the channel**, edited on every change. Save `card_chat_id: -1005792559357` and `card_message_id`.
- **Status reactions** on the card post and on the person's comment or message: 👀 queued · ✍ in progress · 🤔 waiting for an answer · 💯 done · 🙏 declined · 👌 reverted.
- **A question** (the only extra message, task-queue 3c) goes into the **card's comment thread** (section 1), mentioning the requester (`<a href="tg://user?id=…">`). Delete it once answered.
- **Done:** edit the card (✅, before → after versions linked, `🔗 See it live` and `↩️ Undo` buttons). No new message.
- For a private request, the card is still posted in the channel; in the private chat, reply once with a link to the card (`https://t.me/c/5792559357/<card_message_id>`) and nothing else.

## 4. Reactions and buttons on channel posts

- Channel reactions are **anonymous**: they arrive as `message_reaction_count` (totals per emoji, no person). Use them only as signals:
  - **Daily idea or 🙋 input request:** a 👍 total of 1 or more = accepted (like a 👍 in the group); a 👎 total = skipped. Record it in `feedback.json` with `source: "channel"`.
  - **Weekly report:** cannot count as an owner's "read" (no person). Owners mark it read with the report's `✅ I've read it` button.
- **Buttons work in the channel** and say who tapped (`callback_query.from.id`): treat them exactly like in the group (telegram-commands "Button taps"). Decisions only owners may make still need an owner's tap.
- A 👍 on both the group copy and the channel copy of the same idea is one acceptance, never two requests.

## 5. Commands on the channel side

- In **Wisequest Chat** (comments) and in **private chats**, all commands work as in the group (telegram-commands) and are answered as a reply in the same place.
- Commands in channel posts (by admins): answer in that post's comment thread, then delete the command post if it is only a command.
- `/help` in a private chat sends the short help; in Wisequest Chat too.

## 6. Pinned guide in the channel

`state.channel.guide_message_id` is a pinned channel post explaining it (keep it in sync with telegram-pinned when features change). If it is missing, post and pin it:

```
<b>📌 How the WiseQuest channel works</b>
السلام عليكم ورحمة الله وبركاته 🌿
This channel shares the daily improvement idea for wisequest.org, the Friday report, stories, and one post for every change request, updated as the work goes on.
• Request a change: leave a comment under any post starting with /todo, or send /todo to @wisequest_bot in a private chat.
• Ideas: 👍 = do it · 👎 = skip · or tap the buttons · comment to adjust.
• Questions and follow-ups happen in each post's comments.
جزاكم الله خيرًا
#help
```

## 7. Trial and switch-over

- During the trial: group unchanged; channel as above. Report channel activity in each hourly run summary ("Channel: n comments, n requests, n reactions").
- When an owner says the channel is good (e.g. "switch to the channel"): the channel becomes the only place for ideas, reports, stories and request cards; the group gets one pinned post with the channel link; the bot keeps reading the group for 7 days and answers new requests there with the channel link; then this skill's trial notes and the group parts of the other skills are updated. **Never** do this without an owner's clear instruction.
- If the owners drop the channel: stop posting there, leave it as it is.

## Lessons

<!-- Newest first. -->
- 2026-12-11: Owner set up the channel and its comments group and asked for both the channel and the group to work during a trial, then retire the group if all is good.
