---
name: task-queue
description: "How the hourly WiseQuest assistant turns requests into tasks (usually one task per request; split only for a real reason), decides instead of asking (questions only when truly needed), keeps ONE shared queue, works on exactly one task per hourly run, tells people the queue order, and lets them reorder it. Used by the hourly /todo routine (Step 3)."
---

# Task queue: one task per hour

**Slack:** every request lives in **its own thread in Slack `#general`**: its status card (edited at each step, section 3a), questions and the one-line "✅ is live" reply all go there (slack skill section 3). Send everything with `node scripts/slack-send.cjs`.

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

**Default: one request = one task.** Many small tasks and many messages confuse people (owner feedback, 2026-12-07). A task can contain several changes; the thread reply lists them all. Splitting is the exception.

- **Keep together in one task** (even if the person numbered or listed them):
  - all changes on the **same page** (e.g. "new title, bold the last paragraph, spell check" = 1 task; "remove 2 videos, rename the section, add a featured video and set its title" = 1 task)
  - the **same small change on several pages** (e.g. "add this video to the Quran and History pages" = 1 task)
  - a change plus the small things it needs (a new page **and** its card on the homepage and its menu link = 1 task, unless the page itself is long)
  - corrections and additions that arrive while the task hasn't started: update the task
- **Split only when there is a real reason**, and then into as few tasks as possible (**at most 3**):
  - one part is **waiting for an answer** (see 1b) and the others can go ahead
  - the work is genuinely **too big to do really well in one run** (e.g. writing a whole new long page **and** redesigning another page), or it is on **unrelated pages with substantial work on each**
- A **separate request** sent with `/todo` is its own request, as usual. A follow-up without `/todo` from the same person about the same request (a reply, or within 2 hours while it isn't finished) **joins the existing task** if that task hasn't started, or becomes **one** new task at the back of the queue if it has.
- **Save everything the task needs, when the request arrives** (save it in state when the request arrives, so later runs never need to ask again; this happened with requests #40 and #43). Each task in `state.json` gets a `details` field with the full instructions: the page link, every change, and **word for word** any text meant for the website (new titles, sentences to add or bold, captions, video titles). Website text is public anyway, so saving it is allowed; never save names or other chat. Answers to the bot's questions are added to `details` the same way, the run they arrive.
- **Before asking anything, read the task's `details` and the request's other saved fields.** If the answer is there, use it.
- Each task's instructions are the matching part of the request (or the idea's `todo`), complete and exact. **Save any wording meant for the website** (a new title, a sentence to add, a video title) word for word in the task in `state.json`: it will be public on the site anyway, and saving it means nobody is asked again. Never save names or other chat text. Quran/hadith wording is copied word for word, never split mid-quote.
- Add the task(s) to the **back** of `queue`, in order. Tasks of a **low-priority request** (`low: true`, from `#internal_dev`, slack skill) get `low: true` too.
- Then react 👀. Mention the tasks in the request's thread reply (section 3a) only; don't post a separate "I have divided this into tasks" message. If you split, list the parts and say why in one line.

**Requests already split under the old rules:** at the start of a run, if a request has two or more `queued` tasks that section 1 would keep together (same page, or the same small change), merge them into one task (combine their `details`), update the queue and the status card. Don't post a message about it.

## 1b. Decide, don't ask (questions are the exception)

The owners prefer **a reasonable change they can undo over a question**: every change can be undone with `/revert`, or a reply `undo` in its thread. Each question delays the work by at least an hour and adds messages.

**Before asking, use everything you have:**
- the request itself, any screenshot or photo (do **everything** visible in it), and everything else in its thread
- the person's earlier requests and the bot's recent work (e.g. "the page" = the page just changed or being discussed); never ask "which page?" when the context shows it
- the wording saved in `state.json` for this request, the daily idea's `todo`, and the site itself (where similar things are, the site's style)
- `npm run original -- <path>` for "put it back like before"

**Then decide:** pick the most likely meaning, make the change, and say in the thread what you assumed, in one line: "I assumed you meant the Quran page; if you meant another page, reply here and I will move it (or press ↩️ Undo)."

**Ask only when** one of these is true:
1. **Only the person has the information** and it isn't anywhere you can find: the exact new wording they want shown but didn't give, a link/file/video/photo they mention but didn't attach, a phone number, a date or a time.
2. **Religious text**: which verse or hadith, its wording or its source. Never guess these.
3. **Two very different readings with a big, visible difference** (e.g. "remove the videos": all 39 or the two broken ones?) where a wrong guess would annoy more than a question.
4. **Owner-only decisions** the request touches (e.g. removing a whole page, the Palestine page, collecting emails).

**When you do ask:**
- **In the request's thread, once** (section 3c), with **every** question for that request in it, numbered, and options where possible ("A or B? Reply with a letter."). Never a second round unless the answer raised something new.
- Meanwhile, do the parts you can: only the unclear part waits (`needs-info`), the rest goes ahead.
- If there is no answer after the reminder and the evening note (bot-nudges), and a safe default exists, do the default and say so; otherwise leave it waiting.
- Never ask for confirmation of a clear request, never ask "are you sure?" (except before undoing a large change), and never ask questions whose answer doesn't change what you do.

## 2. Each hourly run: one task

1. First handle reverts, commands and reorder requests (sections 4–5 and the bot-commands skill). Answering questions doesn't count as the run's task.
   - **If publishing is paused** (`state.paused`, set by an owner with `/pause`): stop here. Keep recording, splitting and queueing new requests, and mention in replies that publishing is paused, but don't work on or publish tasks.
   - **Old previews first:** any task still in `preview` (section 2b) is published now, whether or not anyone answered. Publishing it counts as this run's one publish.
2. Take the **first task in `queue` whose status is `queued` and that is not `low`**. Only if there is none, take the first `queued` `low` task (from `#internal_dev`): those are done only once everything else is finished (owner rule, 2026-12-16).
   - Skip tasks that are `needs-info`: they keep their place, and the next ready task goes ahead.
   - If the queue is empty, finish quietly.
3. Work on it exactly as the main prompt describes. That means its own branch (`claude/todo-<id>-<n>`, also used as the PR `head`), its own version bump, its own PR, published and checked live. Meet every point of the **Quality bar** before publishing, and take the time you need: this is the only task this run. Then remove it from `queue` and set it to `done` with its `pr`, `merge_sha` and `version`.
4. If the task turns out to need information: ask (🤔 + numbered questions), set the task to `needs-info` and leave it in the queue. If time is left, you may start the next ready task, but **never publish more than one task per run**.
5. If the task isn't allowed: decline that task only (🙏 + reason), set it to `declined`, remove it from the queue. The other tasks of the request carry on.

## 2b. Publish first, undo if needed (no previews)

**Publish changes straight away, including the homepage, the menu, the footer, site-wide design and changes across many pages.** The owners prefer seeing the change live and undoing it if they don't like it over being asked first (owner feedback, 2026-12-07). Every change can be undone with `/revert` or the ↩️ Undo button.

For a bigger change (homepage, menu, site-wide, 5+ pages, renaming or moving a page), the "✅ is live" reply says so plainly, in one line: "This changes the homepage for every visitor. If you would prefer it differently, reply here with what to change, or reply `undo` to put it back." Add screenshots only if section 2c says they help. Never ask for approval first. When a page is renamed or moved, always add the redirect from the old address in the same task.

**There are no previews: never ask whether to publish** (owner rule, 2026-12-10; this replaces any mention of previews in the routine prompt, e.g. "big or sensitive tasks get a preview"). This includes videos the bot cannot watch and long religious text. Make the change, publish it, and in the thread ask them to check it and say how to undo it:
- **A video a member suggested** (the bot cannot watch it): "I cannot watch videos myself, so please take a look at it on the page. If it isn't right, reply with what to change, or reply `undo` here to remove it."
- **More than ~300 words of religious content** (beliefs, verses, hadith; still copied word for word from the source, never invented): "Please read the new text on the page. If anything should be worded differently, reply here, or reply `undo` to put it back."
- When a video has no title from the person, use a plain neutral title and invite a better one in the thread ("Reply with a title you prefer and I will use it"). That is not a question that blocks publishing.

**Previews still waiting** from the old rules (status `preview`): publish them at the start of the next run (it counts as that run's one publish), and post the check-and-undo line in the request's thread.

## 2c. Screenshots (only when they help)

**Default: no screenshots** (this replaces any "always send before/after screenshots" in the routine prompt or older rules). Send them only when the picture shows something the done message's words can't (owner rule, 2026-12-10: screenshots that add little, highlight the wrong thing or look the same before and after are worse than none). Most done messages are text only, with the `🔗 See it live` link.

**Send screenshots only when ALL of these are true:**
1. The change is **visual**: something moved, a layout changed, a new section, card or photo appeared, a photo was replaced, or a design detail changed. A sentence like "Moved the suffering card inside Questions people ask" is clearer with a picture; "Retitled the video" is not.
2. **Before and after look clearly different** at a glance. If they would look nearly the same, send nothing.
3. The image shows **real content**, not a placeholder: a video card with no cover (grey box, "Tap to play"), an empty embed, a loading state or a blank area is never worth a screenshot.
4. The yellow outline is **on the change itself** and nothing else. Open both PNGs and check. If the outline is on the wrong block, on a whole section, or on something unchanged, retake once with better `--text`/`--selector`; if it is still wrong, send no screenshots.

**Never send screenshots for:** wording or spelling edits (quote the old → new words in the message instead), title or link-text changes, search titles, descriptions and other metadata, share images, removals where "after" shows only what was already there, embedded videos without a real cover, the same element added on several pages (describe it, with links), and bot or skill changes.

**One picture is often enough:** for a new section, card or photo, send only the "After". Use a before/after pair only when the point is the difference (a move, a replacement, a layout change). At most one pair per task.

When they do help, add to the "✅ is live" reply in the thread a phone-width **before** and **after** screenshot of **the part that changed**, as two uploads with the comments "🔴 BEFORE (old text)" and "🟢 AFTER (new text, now live)". For a brand-new page there is only "After". People should see exactly what changed without opening the site. **Never** send the top of the page, the footer, or anything unrelated.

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
- **Check before sending:** open every PNG and look at it against the four conditions above. If any fails, send no screenshots and note why in the run summary.
- **Sending:** `node scripts/slack-send.cjs upload` into the request's thread (`thread_ts`), one file per image; the done text is the first image's `initial_comment` (section 3b).
- **Tools:** the script uses the preinstalled Chrome (the Playwright browser download is blocked in the cloud). Never add Playwright to the project's package.json.
- **If anything fails:** skip the screenshots and mention it only in the run summary. Never let screenshots delay or block publishing.

## 3. Messages: one thread per request (owner rules, 2026-12-11)

Each request lives in **one Slack thread** in `#general`: the person's `/todo` message (or the accepted idea, or the website-request post) starts it, and **every** bot message about the request is a reply in that thread (never `reply_broadcast`). The bot also shows the status with a **reaction on the thread's first message**.

### 3a. The status card (owner rule, 2026-12-16: edit, don't add replies)

Each request has **one status card**: the bot's first reply in its thread, **edited at every step** with `chat.update` instead of posting new replies. It shows every step with an emoji and the **time it happened** (Pacific):
```
*📌 Request #66 · Jesus page: remove a phrase*
حيّاكم الله، وجزاكم الله خيرًا 🌿
✅ Received · Sun 13 Dec, 10:46 AM
✅ Queued · 10:52 AM
✅ Started · 11:03 AM
✅ Checked on computer and phone · 11:09 AM
✅ Live · 11:11 AM · v01.58.02 → v01.58.03 · see it live
⏱ 25 min from request to live
Reply `undo` here (or react ↩️) to undo it.
🏷 version line
```
Steps not reached yet show ⬜; the current one shows ⏳ queued (with its place in line), ✍️ in progress, 🤔 waiting for an answer, 🙏 not done (with the reason) or ↩️ undone. Several tasks get one line each under the steps.

- **Never write the card by hand:** build it with `node scripts/request-card.cjs <state.json> <id> [--greeting "<Arabic opening>"]` from the saved state, then send it with `slack-send.cjs chat.postMessage` (`thread_ts` = the thread, the first time; save the ts as `requests[<id>].card_ts`) or `chat.update` (`ts` = `card_ts`, every later step).
- **Record the time of each step** the moment it happens (`date -u +%Y-%m-%dT%H:%M:%SZ`), as ISO UTC in `requests[<id>].steps`: `received` (the person's message time, from its ts), `queued`, `question`, `answered`, `declined`, `reverted`; and per task in `tasks[n].steps`: `started`, `checked` (desktop and phone check passed), `live` (deploy confirmed), `reverted`. Also save `tasks[n].version_before`, `version`, `live_url`, and `requests[<id>].reason` when declined. Then rebuild and edit the card. The same times go into `request-log.json` as `requests.<id>.steps` (times only, nothing else).
- When the request is queued, **post the card** (Queued ⏳ with its place in line). Add one line under the card's headline only when needed: an assumption you made, or the parts and why if you split it. Mention the requester only if they are the contact (slack skill section 1b).
- Starting a task, passing the checks, a declined or undone request: **edit the card only**, never a new reply.
- Requests from before this rule (no `card_ts`): at their next step, post one card in their thread and save it; from then on edit it.
- Save `requests[<id>].slack = {channel, ts: <thread ts>}` and `state.slack.threads[<thread ts>] = {kind: "request", id}`.
- **Status reactions** on the thread's first message stay (Slack names): `eyes` queued · `writing_hand` in progress · `thinking_face` waiting for an answer · `100` done · `pray` declined · `ok_hand` reverted. Remove the previous one (`reactions.remove`) when it changes.
- The only **new replies** in a request's thread are: the one-line **done** reply (3b), a **question** (3c), and answers to what people write there.

### 3b. When a task is done

1. Record `tasks[n].steps.live`, edit the card, and set the `100` reaction (for the last task of the request; `writing_hand` stays while others remain).
2. Post **one short reply** (edits never notify anyone, this does): `✅ #<id> is live · <https://wisequest.org/…|see it live>` (for one task of several: `✅ #<id>.<n> is live …`), plus at most one line on what changed if it is not obvious from the card. Mention the requester only if they are the contact (slack skill section 1b); others are notified because they follow their thread. Screenshots, only when section 2c says they help, are uploaded with this reply as the first image's comment. When the whole request is finished, add a closing duʿāʾ line.
3. Save `version_before` with the task, and update `request-log.json` on `claude/telegram-state` (same worktree and retry rules as `state.json`): `requests.<id>.asked` = one or two sentences summarising what was asked (written when the request is queued), and `requests.<id>.tasks.<n>` = one sentence on what this task changed on the site (or `changed` for a one-task request, `outcome` when it ends without a change: answered, declined, on hold), and `requests.<id>.steps` = the step times. Summaries only: never a person's name, never their message word for word (the repo is public). Then run `npx tsx scripts/version-log.ts publish` (failures there never block the reply).

### 3c. Questions (the one exception)

Questions are rare (section 1b). When one is truly needed:
- **One reply** in the request's thread (mention the requester only if they are the contact, slack skill section 1b): `*🤔 Question · #<id> <title>*`, then **every** question numbered, with lettered options ("Reply with A or B").
- The reaction becomes `thinking_face`; record `steps.question` and edit the card (🤔 line). When the answer arrives, record `steps.answered` and edit the card again.
- A reply in the thread that answers it is the answer; continue from there.
- No reminder message: an open question appears in the 6 PM "Waiting for you" note (bot-nudges A4).

## 4. Changing the order

- People can reorder by replying in any request's or queue message's thread, or by writing in #general. For example: "move 3 to 1", "do task 3 first", "put the photo task last", "قدّم المهمة 3".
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
- **For a revert:** record `steps.reverted` (request and task), set `revert_reason` if one was given, and **edit the card** (↩️ Undone line with its time; versions from `version-log.ts links <revert merge_sha>` go in `version_before`/`version` of a `reverted` note if useful). No new reply: set the `ok_hand` reaction on the thread's first message and react `+1` on the `/revert` / `undo` message, which tells the person it was done.

## Rules

- If you change these rules (commands, ordering, reverts), also update the pinned guide in #general (slack skill section 7).

- Only one task is published per run. Reverts are extra, and needs-info questions are free.
- The queue is first come, first served unless people reorder it, except that `low` tasks (`#internal_dev`) always wait until no other task is ready. When showing the queue, list the normal tasks first, then the low ones under "Internal (after the others)"; in #general show a low task only as "#<id> internal task". An owner's `/priority <N>` on a low request clears its `low` flag.
- Ideas from the daily suggestion join the queue like any request when accepted.
- **Backlog items:** when an accepted idea with a `backlog_id` is published, update that item in `backlog.json` on `claude/telegram-state`: if it has more `steps`, add 1 to `next_step` and set `status: "open"`; otherwise set `status: "done"`. If its idea got 👎, set `snooze_until` to 4 weeks from today. Change only that item.
- Never drop a task silently: every task ends as done, declined or reverted, with a message.
