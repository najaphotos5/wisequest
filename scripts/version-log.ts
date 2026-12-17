/**
 * Version links and version logs, so anyone can find the exact change behind a version or a request.
 *
 *   npx tsx scripts/version-log.ts current            → JSON {version, sha, url} of the live version (latest commit on origin/main)
 *   npx tsx scripts/version-log.ts links <merge_sha>  → JSON {before, after}: the version before and after that commit, each with
 *                                                       the commit it links to (before = the latest commit at that time = its parent)
 *   npx tsx scripts/version-log.ts build [--out dir]  → writes VERSIONS.md (every version) and REQUESTS.md (requests) to dir
 *   npx tsx scripts/version-log.ts publish            → builds both files and pushes them to the `claude/version-log` branch
 *
 * The version of a commit is the VERSION file in that commit (commit subjects are not trusted: some say "vv…" or a stale number).
 * When several commits share a version, each is listed; a version's link is always its LATEST commit at that time.
 * Requests are matched through the merged pull request's branch (claude/todo-<request>-<task>, claude/revert-<request>, read with
 * `gh api`), then the bot's state (state.json: merge_sha or version). Summaries (asked / changed / per task) come from
 * request-log.json on claude/telegram-state, written by the bot (task-queue). Never copy names or messages into it.
 * Never merge `claude/version-log` into main; it is regenerated from main's history on every publish.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const REPO = "najaphotos5/wisequest";
const GH = `https://github.com/${REPO}`;
const LOG_BRANCH = "claude/version-log";
const commitUrl = (sha: string) => `${GH}/commit/${sha}`;
const sh = (cmd: string, args: string[], input?: string) =>
  execFileSync(cmd, args, { encoding: "utf8", input, stdio: [input ? "pipe" : "ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }).trim();
const git = (...a: string[]) => sh("git", a);

const [cmd, ...rest] = process.argv.slice(2);
const opt = (n: string) => (rest.indexOf(`--${n}`) > -1 ? rest[rest.indexOf(`--${n}`) + 1] : undefined);

function fetchMain() {
  try { git("fetch", "-q", "origin", "main"); } catch { /* offline: use what we have */ }
}

/** VERSION file contents for many commits at once (empty string when the commit has no VERSION file). */
function versionsOf(shas: string[]): Map<string, string> {
  const out = sh("git", ["cat-file", "--batch"], shas.map((s) => `${s}:VERSION`).join("\n") + "\n");
  const map = new Map<string, string>();
  const lines = out.split("\n");
  let i = 0;
  for (const s of shas) {
    const head = lines[i++] ?? "";
    if (head.endsWith("missing")) { map.set(s, ""); continue; }
    map.set(s, (lines[i++] ?? "").trim());
    i++; // blank line after each object
  }
  return map;
}

type Commit = { sha: string; date: string; subject: string; version: string; pr?: number };
function mainHistory(): Commit[] {
  const raw = git("log", "--first-parent", "--format=%H%x09%cs%x09%s", "origin/main");
  const rows = raw.split("\n").filter(Boolean).map((l) => {
    const [sha, date, ...s] = l.split("\t");
    const subject = s.join("\t");
    const pr = subject.match(/\(#(\d+)\)\s*$/);
    return { sha, date, subject, version: "", pr: pr ? Number(pr[1]) : undefined };
  });
  const v = versionsOf(rows.map((r) => r.sha));
  rows.forEach((r) => (r.version = v.get(r.sha) ?? ""));
  return rows.filter((r) => r.version); // newest first
}

const clean = (subject: string) => subject.replace(/^v+\d+\.\d+\.\d+:\s*/, "").replace(/\s*\(#\d+\)\s*$/, "").replace(/\|/g, "\\|");
const vlink = (c: { version: string; sha: string }) => `[${c.version}](${commitUrl(c.sha)})`;

function current() {
  fetchMain();
  const sha = git("rev-parse", "origin/main");
  return { version: versionsOf([sha]).get(sha), sha, url: commitUrl(sha) };
}

function links(mergeSha: string) {
  fetchMain();
  const after = git("rev-parse", mergeSha);
  const before = git("rev-parse", `${after}^1`);
  const v = versionsOf([before, after]);
  return {
    before: { version: v.get(before), sha: before, url: commitUrl(before) },
    after: { version: v.get(after), sha: after, url: commitUrl(after) },
    changes: `${GH}/compare/${before.slice(0, 12)}...${after.slice(0, 12)}`,
  };
}

/** PR number → head branch, from GitHub (merged PRs only). */
function prBranches(): Map<number, string> | null {
  try {
    const out = sh("gh", ["api", "--paginate", `repos/${REPO}/pulls?state=closed&per_page=100`, "--jq", '.[] | select(.merged_at != null) | "\\(.number)\\t\\(.head.ref)"']);
    return new Map(out.split("\n").filter(Boolean).map((l) => { const [n, ref] = l.split("\t"); return [Number(n), ref] as [number, string]; }));
  } catch {
    return null;
  }
}

type StateTask = { n?: number; title?: string; status?: string; pr?: number; merge_sha?: string; version?: string };
type StateReq = { id: number; status?: string; summary?: string; pr?: number; merge_sha?: string; version?: string; tasks?: StateTask[] };
type LogEntry = { asked?: string; changed?: string; outcome?: string; tasks?: Record<string, string>; steps?: Record<string, string> };

/** A JSON file from the bot's state branch (claude/telegram-state), or null. */
function stateFile<T>(name: string): T | null {
  try {
    git("fetch", "-q", "origin", "claude/telegram-state");
  } catch { /* use what we have */ }
  try { return JSON.parse(git("show", `origin/claude/telegram-state:${name}`)) as T; } catch { return null; }
}

const STATUS: Record<string, string> = {
  done: "✅ Done", reverted: "↩️ Reverted", queued: "⏳ Waiting", preview: "👀 Preview waiting", "in-progress": "✍ In progress",
  "needs-info": "🤔 On hold", answered: "💬 Answered, no change needed", declined: "🙏 Declined", ignored: "Not a website request",
};
const md = (t: string) => t.replace(/\|/g, "\\|").replace(/\n+/g, " ");

function build(dir: string) {
  fetchMain();
  const newestFirst = mainHistory();
  const updated = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
  fs.mkdirSync(dir, { recursive: true });

  // Which commit belongs to which request: the PR branch first (claude/todo-<id>-<n>, claude/revert-<id>),
  // then the bot's state (merge_sha, or the version for changes made without a PR).
  const prs = prBranches();
  const state = stateFile<{ requests?: StateReq[] }>("state.json");
  const log = stateFile<{ requests?: Record<string, LogEntry> }>("request-log.json")?.requests ?? {};
  type Ref = { kind: string; id: number; task?: number };
  const refOf = new Map<string, Ref>();
  for (const c of newestFirst) {
    const ref = c.pr ? prs?.get(c.pr) : undefined;
    const m = ref?.match(/^claude\/(todo|revert)-(\d+)(?:-(\d+)|[a-z])?$/);
    if (m) refOf.set(c.sha, { kind: m[1], id: Number(m[2]), task: m[3] ? Number(m[3]) : undefined });
  }
  const bySha = (sha?: string) => (sha ? newestFirst.find((c) => c.sha.startsWith(sha)) : undefined);
  const byVersion = (v?: string) => {
    if (!v) return undefined;
    const want = v.startsWith("v") ? v : `v${v}`;
    const same = newestFirst.filter((c) => c.version === want);
    return same[same.length - 1]; // the commit that introduced that version
  };
  for (const r of state?.requests ?? []) {
    const tasks = r.tasks?.length ? r.tasks : r.status === "done" || r.status === "reverted" ? [{ merge_sha: r.merge_sha, version: r.version ?? r.summary?.match(/\(v?(\d+\.\d+\.\d+)\)/)?.[1] } as StateTask] : [];
    for (const t of tasks) {
      if (t.status && !["done", "reverted"].includes(t.status)) continue;
      const c = bySha(t.merge_sha) ?? byVersion(t.version);
      if (c && !refOf.has(c.sha)) refOf.set(c.sha, { kind: "todo", id: r.id, task: r.tasks?.length ? t.n : undefined });
    }
  }

  // VERSIONS.md: one row per commit on main.
  const seen = new Set<string>();
  const vrows = newestFirst.map((c) => {
    const r = refOf.get(c.sha);
    const dup = seen.has(c.version) ? " (earlier commit with the same version)" : "";
    seen.add(c.version);
    const req = r ? `[#${r.id}${r.task ? `.${r.task}` : ""}](REQUESTS.md#request-${r.id})${r.kind === "revert" ? " ↩️" : ""}` : "";
    return `| ${vlink(c)}${dup} | ${c.date} | ${md(clean(c.subject))} | ${req} |`;
  });
  fs.writeFileSync(path.join(dir, "VERSIONS.md"),
    `# WiseQuest versions\n\nEvery version of wisequest.org, newest first. Each version links to its commit (the exact change). ` +
    `When several commits share a version, the first row is the latest one, which is the one the bot links to.\n` +
    `Requests (Slack, website and earlier Telegram) are listed in [REQUESTS.md](REQUESTS.md).\n\n_Updated ${updated}._\n\n` +
    `| Version | Date | Change | Request |\n|---|---|---|---|\n${vrows.join("\n")}\n`);

  // REQUESTS.md: every request, newest first. "Before" = the parent commit (the latest commit at that time).
  type Row = { c: Commit; ref: Ref; before?: Commit };
  const byReq = new Map<number, Row[]>();
  newestFirst.forEach((c, i) => {
    const ref = refOf.get(c.sha);
    if (ref) byReq.set(ref.id, [...(byReq.get(ref.id) ?? []), { c, ref, before: newestFirst[i + 1] }]);
  });
  const stateById = new Map((state?.requests ?? []).map((r) => [r.id, r]));
  const ids = [...new Set([...byReq.keys(), ...stateById.keys(), ...Object.keys(log).map(Number)])].sort((a, b) => b - a);
  const sections = ids.map((id) => {
    const rows = (byReq.get(id) ?? []).slice().reverse(); // oldest first
    const st = stateById.get(id);
    const e = log[String(id)] ?? {};
    const reverted = st?.status === "reverted" || rows.some((r) => r.ref.kind === "revert");
    const status = reverted ? STATUS.reverted : STATUS[st?.status ?? (rows.length ? "done" : "")] ?? st?.status ?? "";
    const first = rows.find((r) => r.ref.kind === "todo");
    const title = first ? clean(first.c.subject) : (st?.summary ?? "").split(/[;(]/)[0].trim() || e.asked || "Request";
    const parts = [`## Request ${id}`, "", `**${md(title)}**`, "", `Status: ${status}`, ""];
    if (e.asked) parts.push(`**Asked:** ${e.asked}`, "");
    if (e.changed) parts.push(`**Changed:** ${e.changed}`, "");
    if (e.outcome) parts.push(`**Outcome:** ${e.outcome}`, "");
    // Step times recorded by the bot's status card (task-queue 3a), shown in Pacific time.
    if (e.steps && Object.keys(e.steps).length) {
      const fmt = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      const order = ["received", "queued", "question", "answered", "started", "checked", "live", "declined", "reverted"];
      const tl = order.filter((k) => e.steps![k]).map((k) => `${k} ${fmt(e.steps![k])}`).join(" → ");
      const mins = e.steps.received && e.steps.live ? Math.round((Date.parse(e.steps.live) - Date.parse(e.steps.received)) / 60000) : null;
      const took = mins === null ? "" : mins < 60 ? ` (${mins} min to live)` : ` (${Math.round(mins / 6) / 10} h to live)`;
      parts.push(`**Timeline (Pacific):** ${tl}${took}`, "");
    }
    if (rows.length) {
      let k = 0;
      const lines = rows.map((r) => {
        const n = r.ref.kind === "revert" ? undefined : r.ref.task ?? (rows.filter((x) => x.ref.kind === "todo").length > 1 ? ++k : undefined);
        const what = (n && e.tasks?.[String(n)]) || (rows.length === 1 && e.changed) || clean(r.c.subject);
        const changes = r.before ? `${GH}/compare/${r.before.sha.slice(0, 12)}...${r.c.sha.slice(0, 12)}` : commitUrl(r.c.sha);
        const pr = r.c.pr && prs?.has(r.c.pr) ? ` · [PR #${r.c.pr}](${GH}/pull/${r.c.pr})` : "";
        return `| ${r.ref.kind === "revert" ? "↩️ revert" : n ? `task ${n}` : "—"} | ${r.c.date} | ${r.before ? vlink(r.before) : "—"} → ${vlink(r.c)} | ${md(what)} | [changes](${changes})${pr} |`;
      });
      parts.push("| Task | Date | Version (before → after) | What changed | Links |", "|---|---|---|---|---|", ...lines, "");
    }
    // Tasks that never reached the website (declined, waiting): listed so the request is complete.
    const pending = (st?.tasks ?? []).filter((t) => t.status && !["done", "reverted"].includes(t.status));
    for (const t of pending) parts.push(`- Task ${t.n}: ${STATUS[t.status!] ?? t.status}. ${e.tasks?.[String(t.n)] ?? ""}`.trim());
    if (pending.length) parts.push("");
    return parts.join("\n");
  });
  fs.writeFileSync(path.join(dir, "REQUESTS.md"),
    `# WiseQuest requests\n\nEvery request made to the bot (in Slack, from the website, and earlier in Telegram), newest first: what was asked, what changed, and the version before and after, ` +
    `each linked to its commit. "changes" shows exactly what changed. Summaries only: no names or messages are copied here. ` +
    `All versions: [VERSIONS.md](VERSIONS.md).\n\n_Updated ${updated}._\n\n${sections.join("\n")}`);
  return { versions: vrows.length, requests: ids.length };
}

function publish() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wq-vlog-"));
  const wt = path.join(tmp, "wt");
  const exists = (() => { try { return Boolean(git("ls-remote", "--heads", "origin", LOG_BRANCH)); } catch { return false; } })();
  try {
    for (let attempt = 1; attempt <= 4; attempt++) {
      if (exists) {
        git("fetch", "-q", "origin", LOG_BRANCH);
        git("worktree", "add", "-q", "--detach", wt, `origin/${LOG_BRANCH}`);
      } else {
        git("worktree", "add", "-q", "--detach", wt, "origin/main");
        sh("git", ["-C", wt, "checkout", "-q", "--orphan", "version-log-new"]);
        sh("git", ["-C", wt, "rm", "-rq", "--cached", "."]);
        for (const f of fs.readdirSync(wt)) if (f !== ".git") fs.rmSync(path.join(wt, f), { recursive: true, force: true });
      }
      const counts = build(wt);
      sh("git", ["-C", wt, "add", ...["VERSIONS.md", "REQUESTS.md"].filter((f) => fs.existsSync(path.join(wt, f)))]);
      const staged = sh("git", ["-C", wt, "diff", "--cached", "--name-only"]);
      // Only the "Updated" line changed? Nothing to publish.
      const real = staged && sh("git", ["-C", wt, "diff", "--cached", "-U0"]).split("\n").some((l) => /^[+-][^+-]/.test(l) && !/_Updated /.test(l));
      if (!real) { console.log(JSON.stringify({ published: false, reason: "no change", ...counts, url: `${GH}/blob/${LOG_BRANCH}/REQUESTS.md` })); return; }
      sh("git", ["-C", wt, "-c", "user.name=WiseQuest bot", "-c", "user.email=noreply@wisequest.org", "commit", "-qm", "Version log: regenerated from main"]);
      try {
        sh("git", ["-C", wt, "push", "-q", "origin", `HEAD:refs/heads/${LOG_BRANCH}`]);
        console.log(JSON.stringify({ published: true, ...counts, requests_url: `${GH}/blob/${LOG_BRANCH}/REQUESTS.md`, versions_url: `${GH}/blob/${LOG_BRANCH}/VERSIONS.md` }));
        return;
      } catch {
        git("worktree", "remove", "--force", wt); // someone else pushed: regenerate on top of theirs
      }
    }
    throw new Error("could not push the version log after 4 attempts");
  } finally {
    try { git("worktree", "remove", "--force", wt); } catch {}
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (cmd === "current") console.log(JSON.stringify(current()));
else if (cmd === "links" && rest[0]) console.log(JSON.stringify(links(rest[0])));
else if (cmd === "build") console.log(JSON.stringify(build(path.resolve(opt("out") ?? "."))));
else if (cmd === "publish") publish();
else {
  console.error("usage: version-log.ts current | links <merge_sha> | build [--out dir] | publish");
  process.exit(1);
}
