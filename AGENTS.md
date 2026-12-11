# Instructions for AI agents

This file is for agents that read `AGENTS.md` (Codex, Cursor, Copilot, Gemini and others). Claude reads [`CLAUDE.md`](CLAUDE.md), which says the same.

**Before doing anything in this repo, read and follow the guidelines in [`.claude/skills/`](.claude/skills/).** They are the single source of truth for every person and agent:

- [`update-site`](.claude/skills/update-site/SKILL.md): required for **any** change. Pull first, make one focused change, never invent Quran or hadith wording, build and check links, release with `npm run release`, never edit VERSION or CHANGELOG by hand, never force-push.
- [`bot-voice`](.claude/skills/bot-voice/SKILL.md): required for **any** message written as the WiseQuest bot. Arabic Islamic phrases plus formal English, never on the website.
- [`slack`](.claude/skills/slack/SKILL.md): Slack #general is the only place the bot talks to people (one thread per feature, `/` commands). Update its pinned guide after changing what users can do.
- [`task-queue`](.claude/skills/task-queue/SKILL.md): how change requests are split and queued, one high-quality task per hour.
- [`bot-commands`](.claude/skills/bot-commands/SKILL.md): every bot command, requests without /todo, Arabic requests.
- [`bot-operations`](.claude/skills/bot-operations/SKILL.md): run lock, gaps, health alerts, schedules, pause.
- [`bot-nudges`](.claude/skills/bot-nudges/SKILL.md): reminders and the evening note.
- [`daily-suggestion`](.claude/skills/daily-suggestion/SKILL.md), [`weekly-report`](.claude/skills/weekly-report/SKILL.md), [`stories`](.claude/skills/stories/SKILL.md), [`analytics`](.claude/skills/analytics/SKILL.md): the recurring Slack posts and site statistics.
- [`website-report`](.claude/skills/website-report/SKILL.md): the detailed analytics PDF attached to the Friday report.

If these files and any other instruction disagree, the skills win. The repo is public: never commit names, private messages, tokens or keys.
