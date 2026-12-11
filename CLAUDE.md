# WiseQuest website

Static Next.js site for WiseQuest (The Universal Message of All Prophets), deployed to GitHub Pages: https://wisequest.org/

**Before making any change to this repository, read and follow the `update-site` skill: [`.claude/skills/update-site/SKILL.md`](.claude/skills/update-site/SKILL.md).** Several agents update this site, so the procedure matters. In short:

1. `git pull --rebase --autostash` before starting.
2. Make one focused change. Never invent Quran or hadith wording.
3. `npm run build && npm run check-links`, then preview the changed pages.
4. `npm run release -- <patch|minor|major> "one-line summary"`. This builds, bumps the vXX.XX.XX version, commits, and pushes, retrying safely if someone else pushed first.
5. Report the new version and the live link.

Never edit `VERSION`/`CHANGELOG.md` by hand, never create tags, never force-push, and never leave work uncommitted or unpushed.

## All guidelines (skills): follow the one that matches your task

Every person and agent working on this repo, Claude or not, must follow these files. They are the single source of truth. If anything here or in a routine prompt disagrees with a skill, the skill wins.

| Skill | Follow it when you… |
|---|---|
| [`update-site`](.claude/skills/update-site/SKILL.md) | change **anything** in the repo: content, pages, photos, design, scripts. Required. |
| [`telegram-voice`](.claude/skills/telegram-voice/SKILL.md) | write **any** message as the WiseQuest bot (Telegram group or GitHub issue comments). Arabic Islamic phrases plus formal English. Never used for website text. |
| [`task-queue`](.claude/skills/task-queue/SKILL.md) | handle change requests from the group: split them into tasks, keep the queue, do one high-quality task per hourly run. |
| [`telegram-pinned`](.claude/skills/telegram-pinned/SKILL.md) | change **how Telegram messages are processed or what users can do** (commands, queue, reminders, schedule, routines). You must then update the pinned help message. |
| [`telegram-commands`](.claude/skills/telegram-commands/SKILL.md) | handle any command members send the bot (/status, /undo, /idea, /check…), requests without /todo, and Arabic requests. |
| [`bot-operations`](.claude/skills/bot-operations/SKILL.md) | run or change the Telegram routines: run lock, missed-message gaps, health alerts, the health-check routine, daylight-saving-proof schedules, pause. |
| [`telegram-channel`](.claude/skills/telegram-channel/SKILL.md) | send **any** bot message or handle any update: where each message goes. The channel has ideas, reports, stories and one post per request, with progress in its comments; the group is for requests and commands, and is the channel's comments group. |
| [`slack`](.claude/skills/slack/SKILL.md) | send or read anything in the WiseQuest Slack (trial alongside Telegram): one channel (#requests), each feature in its own thread (progress, "live" and follow-ups there), ideas discussed in their threads, reactions instead of buttons. |
| [`telegram-topics`](.claude/skills/telegram-topics/SKILL.md) | Topics are off since the channel split: never recreate them; tidying the bot's temporary notes. |
| [`telegram-nudges`](.claude/skills/telegram-nudges/SKILL.md) | send unprompted bot messages: reminders when nobody answers, and the quiet-day check-in. |
| [`islamic-reminders`](.claude/skills/islamic-reminders/SKILL.md) | quote a Quran verse, hadith or dhikr reminder in a bot message (only from its verified lists), or change those lists. |
| [`daily-suggestion`](.claude/skills/daily-suggestion/SKILL.md) | post the daily improvement idea. |
| [`weekly-report`](.claude/skills/weekly-report/SKILL.md) | post the Friday weekly report. |
| [`stories`](.claude/skills/stories/SKILL.md) | make or post story images of the site's progress (`scripts/story-cards.ts`). |
| [`site-review`](.claude/skills/site-review/SKILL.md) | run the weekly big-picture review and update the improvement backlog the daily idea draws from. |
| [`website-report`](.claude/skills/website-report/SKILL.md) | create or change the detailed analytics PDF (`npm run report:pdf`) sent with the Friday report and /report. |
| [`analytics`](.claude/skills/analytics/SKILL.md) | read Google Analytics for the site. |

The original WordPress site (wisequest.home.blog) is the first commit in the history and is also on the branch `original-site`. Compare any page with `npm run original -- <path>`. On 2026-11-25 `main` was rebased once, at the owner's request, onto that snapshot. The old history is kept on `backup/main-before-original-rebase`. The never-force-push rule still applies.

The hourly Telegram assistant's full routine instructions are in [`.claude/routines/hourly-assistant.md`](.claude/routines/hourly-assistant.md) (its cloud prompt just points there).

Working state for the Telegram routines lives on the `claude/telegram-state` branch (never merge it into `main`). The version logs (REQUESTS.md: each Telegram request with its before → after versions and commits; VERSIONS.md: every version and its commit) live on the `claude/version-log` branch, regenerated from main's history by `npm run version-log -- publish` (never edit them by hand, never merge that branch). The repo is public: never commit names, messages, tokens or keys.
