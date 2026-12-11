---
name: task-queue
description: How the hourly WiseQuest Telegram assistant turns requests into tasks (usually one task per request; split only for a real reason), decides instead of asking (questions only when truly needed), keeps ONE shared queue, works on exactly one task per hourly run, tells people the queue order, and lets them reorder it. Used by the hourly /todo routine (Step 3).
---

# Task queue: one task per hour

**Channel:** every request card is a **post in WiseQuest - Channel**, and its progress goes in that post's comments (telegram-channel section 3). Topics are off. Send everything with `node scripts/telegram-send.cjs` (bot-operations 1c).

Every website change waits in **one shared queue**. Each hourly run works on **exactly one task**, the first ready one in the queue, and publishes it. The next run takes the next task.

**Quality first.** One task per run means the whole hour goes to doing that task really well. A task may hold several small changes (section 1). Each task must be finished to a high standard before it is published (see "Quality bar" below). Small tasks are also easier to check and to undo.

## Quality bar (every task, before publishing)

A task is only done when all of these are true. If one fails, fix it in the same run. If it can't be fixed, don't publish: ask, or leave the task `queued` with a note for the next run.

1. **Matches the request exactly.** Re-read the task text and the original request (and any follow-ups). Every part of this task is done, and nothing else was changed. Quotes and given wording are copied character for character.
2. **Reads well.** Re-read the changed page text from start to finish in the built output.
   - It should have plain, warm English, short sentences and correct spelling and grammar.
   - Headings, lists and the tone must match the rest of the page and follow the update-site skill's wording rules.
   - There must be no leftover placeholder text, no duplicated content, and nothing that contradicts what the page already says.
3. **Looks right.** Check the built page at desktop width and at phone width (about 390 px).
   - The layout must not be broken, the text must not overflow, tables and grids must stay readable, and images and videos must load with proper alt text and captions.
   - Compare against how the page looked before, so nothing else moved or broke.
   - If a headless browser is available in the run (e.g. a Chromium already installed), take screenshots at both widths and look at them. Don't add packages to the project for this. Otherwise, check the built HTML and the Tailwind classes for phone layouts: `sm:`/`md:` breakpoints, `overflow-x-auto` on wide content, no fixed widths wider than the screen.
4. **Works.**
   - `npm run build && npm run check-links` must pass, with no new warnings.
   - Links go where they should, buttons and videos work, and dark/light theme and dev mode still look fine.
5. **Respectful and accurate.**
   - Religious content uses only sourced wording (see the main rules).
   - Claims of fact are ones the request or the site already supports. Nothing invented.
6. **Live check.** After publishing, open the live page with a cache-buster (`?t=<time>`). Confirm the change is there and looks the same as in the preview.

In the "done" reply, describe exactly what changed, so people can check it themselves. Never call a task done if you skipped a step: say what is left instead.

## State (in `state.json` on `claude/telegram-state`)

- `queue`: ordered list of task keys waiting, e.g. `["9.1", "11.1", "11.2", "12.1"]`. The front is worked on first.
- On each request: `tasks: [{n, title, status, pr?, merge_sha?, version?}]`.
  - `title` is a short plain description of the change, e.g. "Add 'Jesus in Islam' section under the videos". Never put names in it.
  - `status`: `queued` · `working` · `preview` · `needs-info` · `done` · `declined` · `reverted`.
  - Preview tasks also have `preview_message_id` and `preview_at` (unix seconds).
- The request's own status is `queued` while it has tasks left, and `done` when every task is done or declined.
- Old fields (`branch`, `pr`, `merge_sha` on the request) still work for requests made before the queue existed.

## 1. Turn a request into tasks: usually ONE

Do this for every new request: a `/todo`, an accepted idea or a website request. Also do it for a needs-info request once it has been answered.

**Default: one request = one task.** Many small tasks and many messages confuse the group (owner feedback, 2026-12-07). A task can contain several changes; the card lists them all. Splitting is the exception.

- **Keep together in one task** (even if the person numbered or listed them):
  - all changes on the **same page** (e.g. "new title, bold the last paragraph, spell check" = 1 task; "remove 2 videos, rename the section, add a featured video and set its title" = 1 task)
  - the **same small change on several pages** (e.g. "add this video to the Quran and History pages" = 1 task)
  - a change plus the small things it needs (a new page **and** its card on the homepage and its menu link = 1 task, unless the page itself is long)
  - corrections and additions that arrive while the task hasn't started: update the task
- **Split only when there is a real reason**, and then into as few tasks as possible (**at most 3**):
  - one part is **waiting for an answer** (see 1b) and the others can go ahead
  - the work is genuinely **too big to do really well in one run** (e.g. writing a whole new long page **and** redesigning another page), or it is on **unrelated pages with substantial work on each**
- A **separate request** sent with `/todo` is its own request, as usual. A follow-up without `/todo` from the same person about the same request (a reply, or within 2 hours while it isn't finished) **joins the existing task** if that task hasn't started, or becomes **one** new task at the back of the queue if it has.
- **Save everything the task needs, when the request arrives** (later runs can't read old Telegram messages, so anything not saved is lost and the person gets asked again; this happened with requests #40 and #43). Each task in `state.json` gets a `details` field with the full instructions: the page link, every change, and **word for word** any text meant for the website (new titles, sentences to add or bold, captions, video titles). Website text is public anyway, so saving it is allowed; never save names or other chat. Answers to the bot's questions are added to `details` the same way, the run they arrive.
- **Before asking anything, read the task's `details` and the request's other saved fields.** If the answer is there, use it.
- Each task's instructions are the matching part of the request (or the idea's `todo`), complete and exact. **Save any wording meant for the website** (a new title, a sentence to add, a video title) word for word in the task in `state.json`: it will be public on the site anyway, and saving it means nobody is asked again. Never save names or other chat text. Quran/hadith wording is copied word for word, never split mid-quote.
- Add the task(s) to the **back** of `queue`, in order.
- Then react 👀. Add it to the request card (section 3a) only; don't post a separate "I have divided this into tasks" message. If you split, the card shows the parts and one short line says why.

**Requests already split under the old rules:** at the start of a run, if a request has two or more `queued` tasks that section 1 would keep together (same page, or the same small change), merge them into one task (combine their `details`), update the queue and the status card. Don't post a message about it.

## 1b. Decide, don't ask (questions are the exception)

The owners prefer **a reasonable change they can undo over a question**: every change can be undone with `/revert` or the ↩️ Undo button. Each question delays the work by at least an hour and adds messages.

**Before asking, use everything you have:**
- the request itself, any screenshot or photo (do **everything** visible in it), the message it replies to, and the card it belongs to
- the person's earlier requests and the bot's recent work (e.g. "the page" = the page just changed or being discussed); never ask "which page?" when the context shows it
- the wording saved in `state.json` for this request, the daily idea's `todo`, and the site itself (where similar things are, the site's style)
- `npm run original -- <path>` for "put it back like before"

**Then decide:** pick the most likely meaning, make the change, and say in the card's details what you assumed, in one line: "I assumed you meant the Quran page; if you meant another page, reply here and I will move it (or press ↩️ Undo)."

**Ask only when** one of these is true:
1. **Only the person has the information** and it isn't anywhere you can find: the exact new wording they want shown but didn't give, a link/file/video/photo they mention but didn't attach, a phone number, a date or a time.
2. **Religious text**: which verse or hadith, its wording or its source. Never guess these.
3. **Two very different readings with a big, visible difference** (e.g. "remove the videos": all 39 or the two broken ones?) where a wrong guess would annoy more than a question.
4. **Owner-only decisions** the request touches (e.g. removing a whole page, the Palestine page, collecting emails).

**When you do ask:**
- **In the request card, once** (section 3c), with **every** question for that request in it, numbered, and options where possible ("A or B? Reply with a letter."). Never a second round unless the answer raised something new.
- Meanwhile, do the parts you can: only the unclear part waits (`needs-info`), the rest goes ahead.
- If there is no answer after the reminder and the evening note (telegram-nudges), and a safe default exists, do the default and say so; otherwise leave it waiting.
- Never ask for confirmation of a clear request, never ask "are you sure?" (except the Undo button), and never ask questions whose answer doesn't change what you do.

## 2. Each hourly run: one task

1. First handle reverts, commands and reorder requests (sections 4–5 and the telegram-commands skill). Answering questions doesn't count as the run's task.
   - **If publishing is paused** (`state.paused`, set by an owner with `/pause`): stop here. Keep recording, splitting and queueing new requests, and mention in replies that publishing is paused, but don't work on or publish tasks.
   - **Old previews first:** any task still in `preview` (section 2b) is published now, whether or not anyone answered. Publishing it counts as this run's one publish.
2. Take the **first task in `queue` whose status is `queued`**.
   - Skip tasks that are `needs-info`: they keep their place, and the next ready task goes ahead.
   - If the queue is empty, finish quietly.
3. Work on it exactly as the main prompt describes. That means its own branch (`claude/todo-<id>-<n>`, also used as the PR `head`), its own version bump, its own PR, published and checked live. Meet every point of the **Quality bar** before publishing, and take the time you need: this is the only task this run. Then remove it from `queue` and set it to `done` with its `pr`, `merge_sha` and `version`.
4. If the task turns out to need information: ask (🤔 + numbered questions), set the task to `needs-info` and leave it in the queue. If time is left, you may start the next ready task, but **never publish more than one task per run**.
5. If the task isn't allowed: decline that task only (🙏 + reason), set it to `declined`, remove it from the queue. The other tasks of the request carry on.

## 2b. Publish first, undo if needed (no previews)

**Publish changes straight away, including the homepage, the menu, the footer, site-wide design and changes across many pages.** The owners prefer seeing the change live and undoing it if they don't like it over being asked first (owner feedback, 2026-12-07). Every change can be undone with `/revert` or the ↩️ Undo button.

For a bigger change (homepage, menu, site-wide, 5+ pages, renaming or moving a page), the card's details say so plainly, in one line: "This changes the homepage for every visitor. If you would prefer it differently, reply here with what to change, or press ↩️ Undo to put it back." Add screenshots only if section 2c says they help. Never ask for approval first. When a page is renamed or moved, always add the redirect from the old address in the same task.

**There are no previews: never ask whether to publish** (owner rule, 2026-12-10; this replaces any mention of previews in the routine prompt, e.g. "big or sensitive tasks get a preview"). This includes videos the bot cannot watch and long religious text. Make the change, publish it, and in the card ask them to check it and say how to undo it:
- **A video a member suggested** (the bot cannot watch it): "I cannot watch videos myself, so please take a look at it on the page. If it isn't right, reply with what to change, or press ↩️ Undo to remove it."
- **More than ~300 words of religious content** (beliefs, verses, hadith; still copied word for word from the source, never invented): "Please read the new text on the page. If anything should be worded differently, reply here, or press ↩️ Undo to put it back."
- When a video has no title from the person, use a plain neutral title and invite a better one in the card ("Reply with a title you prefer and I will use it"). That is not a question that blocks publishing.

**Previews still waiting** from the old rules (status `preview`): publish them at the start of the next run (it counts as that run's one publish), delete the old preview message's buttons (`editMessageReplyMarkup` with an empty keyboard), and update the request card with the check-and-undo line.

## 2c. Screenshots (only when they help)

**Default: no screenshots** (this replaces any "always send before/after screenshots" in the routine prompt or older rules). Send them only when the picture shows something the done message's words can't (owner rule, 2026-12-10: screenshots that add little, highlight the wrong thing or look the same before and after are worse than none). Most done messages are text only, with the `🔗 See it live` link.

**Send screenshots only when ALL of these are true:**
1. The change is **visual**: something moved, a layout changed, a new section, card or photo appeared, a photo was replaced, or a design detail changed. A sentence like "Moved the suffering card inside Questions people ask" is clearer with a picture; "Retitled the video" is not.
2. **Before and after look clearly different** at a glance. If they would look nearly the same, send nothing.
3. The image shows **real content**, not a placeholder: a video card with no cover (grey box, "Tap to play"), an empty embed, a loading state or a blank area is never worth a screenshot.
4. The yellow outline is **on the change itself** and nothing else. Open both PNGs and check. If the outline is on the wrong block, on a whole section, or on something unchanged, retake once with better `--text`/`--selector`; if it is still wrong, send no screenshots.

**Never send screenshots for:** wording or spelling edits (quote the old → new words in the message instead), title or link-text changes, search titles, descriptions and other metadata, share images, removals where "after" shows only what was already there, embedded videos without a real cover, the same element added on several pages (describe it, with links), and bot or skill changes.

**One picture is often enough:** for a new section, card or photo, send only the "After". Use a before/after pair only when the point is the difference (a move, a replacement, a layout change). At most one pair per task.

When they do help, reply to the "done" message with a phone-width **before** and **after** screenshot of **the part that changed**, as a media group with the captions "🔴 BEFORE (old text)" and "🟢 AFTER (new text, now live)". For a brand-new page there is only "After". People should see exactly what changed without opening the site. **Never** send the top of the page, the footer, or anything unrelated.

**How to take them: always use `scripts/screenshot.cjs` with `--text`.** It finds the words on the page (opening "Show the full page" on chapter pages), scrolls them to the middle of the screen, outlines that block in yellow and takes the screenshot. If the words aren't found, it exits with code 2 and takes no screenshot.

```bash
mkdir -p /tmp/shot && cd /tmp/shot && [ -d node_modules/playwright ] || (npm init -y >/dev/null && npm i playwright@1 >/dev/null); cd -   # once per run, outside the repo
# BEFORE: on the live site, BEFORE merging, using words from the OLD text of the changed part
node scripts/screenshot.cjs "https://wisequest.org/<path>/?t=$(date +%s)" /tmp/shot/before.png --text "<words from changed block 1, old text>" --text "<block 2, old text>" --label Before
# AFTER: on the live site, once the deploy is confirmed, using words from the NEW text
node scripts/screenshot.cjs "https://wisequest.org/<path>/?t=$(date +%s)" /tmp/shot/after.png --text "<words from changed block 1, new text>" --text "<block 2, new text>" --label After
```

- **Highlight every changed block:** give one `--text` per changed paragraph, list item, table cell or heading in that area, so **all** of them are outlined in yellow, not just the first. Use the same blocks, in the same order, for before and after.
- **Always label:** `--label Before` and `--label After`. This stamps a large red BEFORE or green AFTER ✓ tag on the image, plus a coloured strip at the top, so the two can't be confused.
- **Choosing `--text`:** pick words that appear **only** in the changed block, e.g. the start of the edited sentence, a new heading, or a table cell. Copy them exactly. Quotes and apostrophes may be straight or curly.
- **Removed content:** for "before", use the removed words. For "after", use words from the block that now sits in its place, or a nearby heading.
- **Framing is automatic** (the script prints `mode` in its JSON line):
  - `screen`: the changed blocks fit on one phone screen, centred.
  - `long`: they are taller than the screen, so one long screenshot covers all of them plus a little context (up to 2400 px).
  - `long-cut`: even longer, so the image is cut at 2400 px and fades out with "… the change continues below". That is fine. Mention in the done reply that the screenshot shows the first part.
  - `top`: no `--text` was given (brand-new page).
- **Changed places far apart on the page** (e.g. the top and the bottom): show the more important one, and describe the other in words.
- **Wide tables:** the script scrolls the table sideways so the changed cell is visible next to the frozen columns. Give the cell's own words.
- **Non-text changes** (a photo, a button, a video): use `--selector "<css>"` (e.g. `--selector "figure img[src*='mosque']"`) instead of, or together with, `--text`.
- **Every new or changed block counts:** include new headings and introductions too, not just the edited sentences.
- **Tested cases (2026-11-25):** one paragraph · two paragraphs · tall section (long) · very tall (long-cut) · cells in each table column on a phone · text inside a collapsed chapter · text that also appears in the footer (the article wins) · text not on the page (exit 2, no image) · a new page (top) · a photo by selector · desktop width. Re-run these after changing the script.
- **Desktop-only layout changes:** add `--width 1280 --height 800`.
- **Check before sending:** open every PNG and look at it against the four conditions above. If any fails, send no screenshots (the card alone) and note why in the run summary.
- **Sending:** `sendMediaGroup` with `multipart/form-data` (attach://before, attach://after), or `sendPhoto` for a single "After". The done text is the caption (section 3b).
- **Tools:** the script uses the preinstalled Chrome (the Playwright browser download is blocked in the cloud). Never add Playwright to the project's package.json.
- **If anything fails:** skip the screenshots and mention it only in the run summary. Never let screenshots delay or block publishing.

## 3. Messages: ONE card per request, progress in its comments (owner rules, 2026-12-10)

Each request gets **one channel post**, its **request card**, which is **edited** whenever something changes. The bot **reacts on the card** to show its status at a glance.

All other messages about the request are limited to:
- **one reply** to the person's request in the group, linking to the card;
- **short progress comments** under the card: started, a question, done, declined or reverted (telegram-channel section 3).

There is no separate split or queue message, no "did you see it?" follow-up, and no reminder. The bot also reacts on the person's own request with the same status.

### 3a. The request card

- **One card per request.** Several changes asked in one message are one request (its tasks are lines in the card). Separate `/todo` messages are separate requests, each with its own card. Accepted daily ideas get their own card.
- **Where:** a post in **WiseQuest - Channel** (`-1005630460332`), sent with a notification when new. Not pinned. Save `requests[<id>].card_chat_id`, `card_message_id`, and `card_thread_id` (its copy in the group, telegram-channel section 1).
- **Content** (formal English, the Arabic line second, sent with `node scripts/telegram-send.cjs`):
  ```
  <b>📌 Request #61 · Remove two videos from Who is God</b>
  حيّاكم الله، وجزاكم الله خيرًا 🌿
  ✅ Removed "How this is deceiving" · <a>v01.47.08</a> → <a>v01.47.09</a> · <a>changes</a> · <a>see it live</a>
  ✍ Remove "The soul & self" (in progress)        (one line per task; one line in total for a one-task request)
  🤔 Waiting for your answer: <a>the question</a>    (only while a question is open)
  <blockquote expandable>What was asked (summary) · what changed · what you assumed, if anything · <a>the /todo</a>
  Whole queue: 1. … 2. … (only when other requests are waiting too)</blockquote>
  Updated 6:48 AM
  🏷 <a>v01.47.08</a> → <a>v01.47.09</a> · 🛠 Website changed       (the latest change in this card; otherwise the live version · 💬 No website change yet)
  #request #r61
  ```
  - Statuses: ⏳ queued (with queue position) · ✍ in progress · 🤔 needs your answer · ✅ done (before → after versions) · 🙏 declined (with the reason) · ↩️ reverted.
  - Version links from `npx tsx scripts/version-log.ts links <merge_sha>` (telegram-voice rule 5). Bigger changes add the undo line from section 2b, and an assumption you made adds one line in the details.
  - Buttons when done: `🔗 See it live` and `↩️ Undo` (callback `u:<id>`; for several tasks, one `↩️ Undo <n>` per task, at most 6).
  - When the request is finished, add a closing duʿāʾ line above the version line.
- **Edit it** (`node scripts/telegram-send.cjs editMessageText …`) every run in which anything about its requests changes: queued, started, done, reverted, waiting for an answer, or moved in the queue. Ignore "message is not modified". If the card is gone, post a new card and save its id.
- **Keep the card under 4,000 characters:** fold older done lines into the details if needed.
- **Status reactions** (`setMessageReaction`, one at a time, on **both the card and the person's request message**): 👀 queued · ✍ in progress · 🤔 waiting for an answer · 💯 done · 🙏 declined · 👌 reverted. Change them together whenever the status changes.

### 3b. When a task is done

1. Update the card's line to ✅ with the before → after versions and links, and set the 💯 reaction on the card and on the request message.
2. Post the **done comment** under the card, as a reply to its copy in the group:
   - "✅ Live in vX → vY", with the version line and a `see it live` link;
   - screenshots only when section 2c says they help, as one photo with that text as its caption;
   - mention the requester, so they are notified.
3. Save `version_before` with the task, and update `request-log.json` on `claude/telegram-state` (same worktree and retry rules as `state.json`): `requests.<id>.asked` = one or two sentences summarising what was asked (written when the request is queued), and `requests.<id>.tasks.<n>` = one sentence on what this task changed on the site (or `changed` for a one-task request, `outcome` when it ends without a change: answered, declined, on hold). Summaries only: never a person's name, never their message word for word (the repo is public). Then run `npx tsx scripts/version-log.ts publish` (failures there never block the card).

### 3c. Questions (the one exception)

Questions are rare (section 1b). When one is truly needed:
- **Format:** **one comment** under the card (a reply to its copy in the group), sent **with** a notification.
  - Headline: `<b>🤔 Question · #<id> <title></b>`.
  - **Every** question is numbered, with lettered options ("Reply with A or B").
- **Mention the requester** with a name link (`<a href="tg://user?id=<id>">…</a>`), so they are notified even if they don't follow the post.
- The card shows `🤔 Waiting for your answer` linking to it, and both reactions (card and request message) become 🤔.
- A reply that answers it, under the card or to the request message, is the answer. Keep the question in the thread, so the conversation reads in order, and continue.
- No reminder message: an open question appears in the 6 PM "Waiting for you" note (telegram-nudges A4).

## 4. Changing the order

- People can reorder by **replying to any queue message or request message**, or by writing in the group. For example: "move 3 to 1", "do task 3 first", "put the photo task last", "قدّم المهمة 3".
  - Positions refer to the numbers in the latest queue message.
  - A clear description of a task also works ("the Local page one first").
- **Who:** anyone can move their **own** request's tasks. Owners can move anything. Moving someone else's task ahead of yours needs an owner. If it isn't allowed or isn't clear, ask kindly.
- A task already in progress stays where it is.
- After reordering, reply with the new queue order (same format) and a short friendly line.
- `/queue` from anyone shows the current queue order (same format). If nothing is waiting, say the queue is empty with a fitting phrase.
- `/queue remove N`: the requester (for their own task) or an owner removes a waiting task. Set it to `declined` and say so.

## 5. Reverts

- `/revert <id>.<n>` undoes one task (its `merge_sha`).
- `/revert <id>` undoes every done task of that request, newest first, in one revert branch and PR.
- Also remove that request's waiting tasks from the queue, if any.
- Reverts are handled before the run's task and don't count as it.
- **For a revert:** post a short ↩️ comment under the card. The request's line in its card turns `↩️ #<id> … · <a>vA</a> → <a>vB</a> · reverted` (versions from `version-log.ts links <revert merge_sha>`), and the bot reacts 👍 on the `/revert` or `/undo` message (or answers the button tap). If the card can't be edited, post a new card for that request.

## Rules

- If you change these rules (commands, ordering, reverts), also update the pinned help message: see `.claude/skills/telegram-pinned/SKILL.md`.

- Only one task is published per run. Reverts are extra, and needs-info questions are free.
- The queue is first come, first served unless people reorder it.
- Ideas from the daily suggestion join the queue like any request when accepted.
- **Backlog items:** when an accepted idea with a `backlog_id` is published, update that item in `backlog.json` on `claude/telegram-state`: if it has more `steps`, add 1 to `next_step` and set `status: "open"`; otherwise set `status: "done"`. If its idea got 👎, set `snooze_until` to 4 weeks from today. Change only that item.
- Never drop a task silently: every task ends as done, declined or reverted, with a message.
