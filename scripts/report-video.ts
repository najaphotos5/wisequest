/**
 * Weekly highlights video: a ~1 minute vertical (1080×1920) MP4 made from story-style slides, with charts and counters
 * that animate in. Used by the weekly report (weekly-report skill) and can be run by hand.
 *
 *   npx tsx scripts/report-video.ts <spec.json> [--out <file.mp4>]      → prints JSON { video, seconds, slides }
 *
 * The spec is the story-cards spec (see scripts/story-cards.ts), plus optional per-slide fields:
 *   "seconds": how long the slide stays (default 7; cover and closing default 5)
 *   "animate": false to skip the grow-in animation (default: true for stat, ranking, trend and compare slides)
 * Slides are joined with 0.5 s cross-fades. No audio.
 *
 * Needs ffmpeg: env FFMPEG_PATH, else `ffmpeg` on the PATH, else the `ffmpeg-static` npm package if it is installed
 * OUTSIDE the repo and its folder is given in env FFMPEG_STATIC_DIR (never add it to package.json).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const arg = (name: string, def?: string) => {
  const i = args.indexOf(`--${name}`);
  return i > -1 ? args[i + 1] : def;
};
const SPEC = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--out");
if (!SPEC) {
  console.error("usage: npx tsx scripts/report-video.ts <spec.json> [--out <file.mp4>]");
  process.exit(1);
}
const OUT = path.resolve(arg("out", path.join(os.tmpdir(), `wisequest-week-${new Date().toISOString().slice(0, 10)}.mp4`))!);
const spec: { slides: { type: string; seconds?: number; animate?: boolean }[] } = JSON.parse(fs.readFileSync(SPEC, "utf8"));
const WORK = fs.mkdtempSync(path.join(os.tmpdir(), "wq-video-"));

function ffmpegPath(): string {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return "ffmpeg";
  } catch {}
  if (process.env.FFMPEG_STATIC_DIR) {
    const p = require(path.join(process.env.FFMPEG_STATIC_DIR, "node_modules/ffmpeg-static"));
    if (p && fs.existsSync(p)) return p;
  }
  throw new Error("ffmpeg not found (set FFMPEG_PATH, install ffmpeg, or set FFMPEG_STATIC_DIR)");
}
const FF = ffmpegPath();
const ff = (a: string[]) => execFileSync(FF, ["-y", "-loglevel", "error", ...a], { stdio: ["ignore", "ignore", "inherit"], timeout: 300000 });
const card = (n: number, extra: string[]) =>
  execFileSync("npx", ["tsx", path.join(ROOT, "scripts/story-cards.ts"), SPEC!, "--out", WORK, "--only", String(n), ...extra], { cwd: ROOT, stdio: ["ignore", "ignore", "inherit"] });

const FRAMES = 12, FPS = 30, ANIM_FPS = 20, X = 0.5;
const ANIMATED = new Set(["stat", "ranking", "trend", "compare"]);
const clips: { file: string; seconds: number }[] = [];

spec.slides.forEach((s, idx) => {
  const n = idx + 1;
  const seconds = s.seconds ?? (s.type === "cover" || s.type === "closing" ? 5 : 7);
  const clip = path.join(WORK, `clip-${n}.mp4`);
  const animate = s.animate ?? ANIMATED.has(s.type);
  if (animate) {
    for (let k = 1; k <= FRAMES; k++) card(n, ["--progress", String(k / FRAMES), "--suffix", `-f${String(k).padStart(2, "0")}`]);
    const hold = Math.max(0.5, seconds - FRAMES / ANIM_FPS);
    ff(["-framerate", String(ANIM_FPS), "-i", path.join(WORK, `slide-${n}-f%02d.png`),
      "-vf", `tpad=stop_mode=clone:stop_duration=${hold},fps=${FPS},format=yuv420p`, "-t", String(seconds), "-c:v", "libx264", "-crf", "20", clip]);
  } else {
    card(n, ["--suffix", "-still"]);
    ff(["-loop", "1", "-t", String(seconds), "-i", path.join(WORK, `slide-${n}-still.png`), "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-crf", "20", clip]);
  }
  clips.push({ file: clip, seconds });
});

// Join with cross-fades.
const inputs = clips.flatMap((c) => ["-i", c.file]);
let filter = "", prev = "0:v", acc = clips[0].seconds;
for (let i = 1; i < clips.length; i++) {
  filter += `[${prev}][${i}:v]xfade=transition=fade:duration=${X}:offset=${(acc - X).toFixed(2)}[x${i}];`;
  prev = `x${i}`;
  acc += clips[i].seconds - X;
}
if (clips.length === 1) ff([...inputs, "-c:v", "libx264", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]);
else ff([...inputs, "-filter_complex", filter + `[${prev}]format=yuv420p[out]`, "-map", "[out]", "-r", String(FPS), "-c:v", "libx264", "-crf", "21", "-movflags", "+faststart", OUT]);

fs.rmSync(WORK, { recursive: true, force: true });
console.log(JSON.stringify({ video: OUT, seconds: Math.round(acc * 10) / 10, slides: clips.length }));
