---
name: telegram-pinned
description: The pinned help message in the WiseQuest Telegram group, which explains what members can do (requests, ideas, queue, reverts, reminders). REQUIRED whenever anyone changes how Telegram messages are processed or what users can do. Update the text below and edit the pinned message so it always matches.
---

# The pinned help message

The WiseQuest Telegram group (chat_id `-1004488348585`) has one pinned message from the bot: **message_id 5**. It tells members what they can do and what to expect. It must **always** match how the bot actually behaves.

## When you must update it

Update it in the same piece of work whenever you change **how Telegram messages are processed or what users can do**. That includes changes to:
- commands: anything in `telegram-commands` (also keep the Telegram command menu in sync, see there)
- how requests are accepted (👍, replies), the task queue or its order, reminders, check-ins, reactions
- the hourly schedule, the daily idea or the weekly report
- any routine prompt or skill that changes the above: the hourly assistant, `task-queue`, `daily-suggestion`, `weekly-report`

Changes that only affect the bot's wording or tone (`telegram-voice`) don't need an update. **Never put anything about conversation tone in the pinned message.**

## How to update it

1. Edit the text in **Current text** below, so the repo is the source of truth. Keep it formal English, plain and short, and under 4,000 characters. Never put the channel's invite link in it (this repo is public). Use no markdown, because it is sent as plain text.
2. Edit the pinned message itself. Don't post a new message, so the pin stays:
   ```bash
   python3 - <<'PY'
   import json, os, re, urllib.request
   text = open(".claude/skills/telegram-pinned/SKILL.md").read().split("<!-- PINNED START -->\n```\n", 1)[1].split("```\n<!-- PINNED END -->", 1)[0].strip()
   body = json.dumps({"chat_id": -1004488348585, "message_id": 5, "text": text, "link_preview_options": {"is_disabled": True}}).encode()
   req = urllib.request.Request(f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/editMessageText", body, {"Content-Type": "application/json"})
   print(json.load(urllib.request.urlopen(req))["ok"])
   PY
   ```
   - Locally, get the token from the Keychain: `security find-generic-password -a wisequest -s telegram-bot-token -w`. Never print it.
   - "message is not modified" means it is already up to date.
3. If message 5 is ever no longer pinned (check `getChat` → `pinned_message`), tell the owners instead of posting a new one. Pinning needs their decision.
4. Release the skill edit with the normal flow (`npm run release`).

## Current text

<!-- PINNED START -->
```
📌 How to use the WiseQuest bot

This group is for requests and commands. Ideas, reports, stories and one post per request are in the WiseQuest channel (open it from the group's info page).

1️⃣ Request a change to wisequest.org
Type /todo followed by your request in the same message, in English or Arabic, here or in the comments under any channel post.
Example: /todo Add a page about Ramadan with fasting times for Sacramento
• Which page? Paste the link, e.g. wisequest.org/learn/quran
• What should change, and why?
• A screenshot helps: attach it and put /todo in the caption.
Clear requests without /todo are queued too.

2️⃣ Daily ideas and the weekly report (in the channel)
Every morning at 6 AM Pacific the bot posts one improvement from its weekly plan. On Thursdays it is a site check for broken links, missing videos and typos. On Fridays, the weekly report replaces it: what went well and what did not vs last week, with the PDF. Three times a week (Tue, Thu, Sat) it shares 📸 story images: owners, please post them as the channel's story.
👍, the Do it button or "approve" = do it
👎 or reply "no" = skip it
To adjust an idea, comment under it. 🙋 ideas need your input: just comment.

3️⃣ The queue: one task per hour
The bot completes one task each hour and checks it on computer and phone. Each request gets ONE post in the channel, updated as it goes: ⏳ → ✍ → ✅ with the version before → after, linked to the exact change. The bot writes the progress in that post's comments; comment there to follow up.
Every change goes live straight away, with no approval step; comment or press ↩️ Undo if you don't like one.
New requests join the end of the queue.
Reply "move 3 to 1" = change the order (your own tasks; owners can move any task)
/queue remove 3 = remove one of your waiting tasks

4️⃣ Commands
/status = what the bot is doing now
/status 12 = history of request 12
/queue = the current queue
/history = last 10 changes
/requests = every request with its version and commit links
/undo = undo the last published change
/revert 7 = undo request 7 · /revert 7.2 = only task 2
/idea = suggest an improvement now
/report = website statistics
/page jesus = statistics and ideas for one page
/plan = the improvement plan
/check = check for broken links, dead videos, slow pages
/mute = no reminders until tomorrow morning
/help = a short version of this message
Owners only: /pause and /resume publishing · /priority 12 = move request 12 to the front

📊 Website statistics (add 7, 28 or 90 for the number of days, e.g. /top 28)
/stats = visitors and views vs the previous period
/top = most viewed pages
/live = people on the site right now
/sources = where visitors come from
/where = visitors by country and city
/devices = mobile vs desktop
/downloads = most downloaded files
/trend = daily visitors chart
/compare = this week vs last week
/journey = how many visitors reach the key pages
/feedback = what visitors answered to "Was this page helpful?"

5️⃣ What the bot's reactions mean
The bot checks every hour, day and night, and answers commands at the next check (here, in comments or in a private chat).
Reactions on your request and its post: 👀 Seen · ✍ Working on it · 💯 Done and live · 🤔 A question for you · 🙏 Cannot be done · 👌 Undone

6️⃣ Reminders
If an idea gets no answer, the bot adds one gentle reminder in its comments after 3 hours (8 AM–9 PM); at 6 PM a 🕖 Waiting for you list here shows anything still waiting, including questions about requests. To pause reminders until the next morning, send /mute; a 👎 only skips that one message.

7️⃣ If something goes wrong
Owners are alerted if the bot stops. No reply within two hours? Please send it again.

🔎 Tap a tag (#r12, #request, #idea) to find messages.
📖 For Quran verses or hadith, please include the source (e.g. Quran 2:255, Sahih Muslim 26). The bot never invents or rewords religious text.
For questions not about the website, please use wisequest.org/contact
```
<!-- PINNED END -->

## Short help (sent for /help)

<!-- HELP START -->
```
📌 Quick help
/todo <request> = request a change (English or Arabic)
👍 on an idea = do it · 👎 = skip
/status · /queue · /history · /requests
/undo = undo the last change · /revert 7 = undo request 7
/idea · /plan · /report · /page <name> · /check
📊 /stats · /top · /live · /sources · /where · /devices · /downloads · /trend · /compare · /journey · /feedback
/mute = no reminders until tomorrow morning
The full guide is in the pinned message.
```
<!-- HELP END -->
