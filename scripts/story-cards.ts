/**
 * Story cards: tall 1080×1920 PNG slides (phone-story format) for the WiseQuest Telegram group, made from a small
 * JSON spec. Used by the `stories` skill (twice a week, only when there is something worth showing).
 *
 *   npx tsx scripts/story-cards.ts <spec.json> [--out <dir>] [--html] [--only <n>] [--progress <0..1>] [--suffix <s>]
 *     → prints JSON { slides: [png paths] }. --only renders slide n (1-based); --progress draws charts and counters part-way
 *       (for animation frames, used by scripts/report-video.ts); --suffix is added to the file names.
 *
 * Spec:
 *   { "period": "30 Nov – 6 Dec",
 *     "slides": [
 *       { "type": "cover",   "kicker": "This week at", "title": "WiseQuest", "subtitle": "30 Nov – 6 Dec", "image": "public/img/domes.jpg" },
 *       { "type": "stat",    "label": "Visitors this week", "value": "65", "delta": "▲ 55% vs last week", "good": true,
 *                            "note": "129 page views",
 *                            "chart": { "kind": "columns", "title": "Visitors per day", "labels": ["Sat", …], "values": [9, …] } },
 *       { "type": "list",    "title": "Improved this week", "items": [{ "title": "Jesus page", "text": "Key points and chapters" }] },
 *       { "type": "ranking", "title": "Most-read pages", "subtitle": "Average reading time", "items": [{ "label": "Jesus in Islam", "value": 107, "display": "1 min 47 s" }] },
 *       { "type": "trend",   "title": "Visitors per week", "labels": ["8 Nov", …], "values": [12, …], "display": ["12", …] },
 *       { "type": "compare", "title": "This week vs last week", "items": [{ "label": "Visitors", "display": "65", "prevDisplay": "42", "delta": "▲ 55%", "good": true }] },
 *       { "type": "list", "tone": "attention", "title": "Needs attention", "items": [ … ] },   (orange markers instead of ticks)
 *       { "type": "quote",   "text": "…", "source": "…" },          (only verified text: see the stories skill)
 *       { "type": "closing", "title": "Explore more", "text": "…", "url": "wisequest.org", "image": "public/img/books.jpg" } ] }
 *
 * Renders with the Chrome that is already installed (like report-pdf.ts), so no extra packages are needed. Uses the site's
 * own fonts from the built site (`out/`, run `npm run build` first); falls back to system fonts. Images are paths in the repo.
 * Chart rules (dataviz): one series per chart (no legend: the title names it), thin marks with rounded data-ends from the
 * baseline, a recessive grid, direct labels only on the highlighted value, text in ink colours (never the series colour).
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
const SPEC = args.find((a, i) => !a.startsWith("--") && !["--out", "--only", "--progress", "--suffix"].includes(args[i - 1]));
if (!SPEC) {
  console.error("usage: npx tsx scripts/story-cards.ts <spec.json> [--out <dir>] [--html]");
  process.exit(1);
}
const OUT = path.resolve(arg("out", path.join(os.tmpdir(), `wisequest-story-${new Date().toISOString().slice(0, 10)}`))!);
const KEEP_HTML = args.includes("--html");
const ONLY = arg("only") ? Number(arg("only")) : undefined;
const P = Math.max(0, Math.min(1, Number(arg("progress", "1"))));
const EP = 1 - Math.pow(1 - P, 3); // ease-out
const SUFFIX = arg("suffix", "");

type Item = { title?: string; text?: string; label?: string; value?: number; display?: string; prevDisplay?: string; delta?: string; good?: boolean };
type Chart = { kind: "columns"; title?: string; labels: string[]; values: number[] };
type Slide = {
  type: "cover" | "stat" | "list" | "ranking" | "trend" | "quote" | "closing" | "compare"; tone?: "attention";
  kicker?: string; title?: string; subtitle?: string; image?: string; label?: string; value?: string; delta?: string;
  good?: boolean; note?: string; chart?: Chart; items?: Item[]; labels?: string[]; values?: number[]; display?: string[];
  text?: string; source?: string; url?: string;
};
const spec: { period?: string; slides: Slide[] } = JSON.parse(fs.readFileSync(SPEC, "utf8"));

const C = { bg: "#ffffff", soft: "#e3f6f0", surface2: "#f2f4f5", ink: "#1b1f23", muted: "#5d6670", line: "#e3e7ea", brand: "#0fa37f", accent: "#f18a1c" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const fileUrl = (p: string) => "file://" + path.resolve(ROOT, p);

/** The site's fonts (Kanit, Open Sans, Amiri) from the built CSS, so slides match the website. */
function fonts(): { css: string; display: string; body: string; arabic: string } {
  const fallback = { css: "", display: "system-ui, sans-serif", body: "system-ui, sans-serif", arabic: "serif" };
  const cssDir = path.join(ROOT, "out/_next/static/css");
  if (!fs.existsSync(cssDir)) return fallback;
  const all = fs.readdirSync(cssDir).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(cssDir, f), "utf8")).join("\n");
  const faces = all.match(/@font-face\s*{[^}]*}/g) ?? [];
  const fam = (want: string) => faces.map((f) => /font-family:\s*['"]?([^;'"]+)/.exec(f)?.[1]).find((n) => n && n.includes(want));
  const css = faces.map((f) => f.replace(/url\((['"]?)\/_next\//g, `url($1file://${ROOT}/out/_next/`)).join("\n");
  const d = fam("Kanit"), b = fam("Open_Sans"), a = fam("Amiri");
  return {
    css,
    display: d ? `'${d}', system-ui, sans-serif` : fallback.display,
    body: b ? `'${b}', system-ui, sans-serif` : fallback.body,
    arabic: a ? `'${a}', serif` : fallback.arabic,
  };
}
const F = fonts();

const W = 1080, H = 1920, PAD = 88;

/** Vertical columns, one series. The highest (or last) column is highlighted and labelled. */
function columns(labels: string[], values: number[], w: number, h: number): string {
  const max = Math.max(1, ...values);
  const n = values.length, gap = n <= 3 ? 60 : 18, bw = Math.max(8, Math.min(n <= 3 ? 240 : 90, (w - gap * (n - 1)) / n)), base = h - 56;
  const hi = values.indexOf(Math.max(...values));
  const grid = [0.5, 1].map((t) => `<line x1="0" x2="${w}" y1="${base - (base - 40) * t}" y2="${base - (base - 40) * t}" stroke="${C.line}" stroke-width="2"/>`).join("");
  const bars = values.map((v, i) => {
    const x = i * (bw + gap) + (w - (n * bw + (n - 1) * gap)) / 2, bh = Math.max(6, ((base - 40) * v * EP) / max), y = base - bh;
    const fill = i === hi ? C.accent : C.brand;
    const r = Math.min(8, bw / 2);
    const label = i === hi && P >= 1 ? `<text x="${x + bw / 2}" y="${y - 16}" text-anchor="middle" font-size="34" font-weight="700" fill="${C.ink}">${esc(v)}</text>` : "";
    return `<path d="M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${base} Z" fill="${fill}"/>${label}
      <text x="${x + bw / 2}" y="${h - 12}" text-anchor="middle" font-size="28" fill="${C.muted}">${esc(labels[i])}</text>`;
  }).join("");
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${esc(F.body)}">${grid}<line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="${C.muted}" stroke-width="2"/>${bars}</svg>`;
}

/** A line over time, one series, 2-unit-thick line, markers, last point highlighted and labelled. */
function line(labels: string[], values: number[], display: string[] | undefined, w: number, h: number): string {
  const max = Math.max(1, ...values), min = 0, n = values.length, top = 70, base = h - 60, left = 20, right = w - 20;
  const X = (i: number) => left + (n === 1 ? (right - left) / 2 : ((right - left) * i) / (n - 1));
  const Y = (v: number) => base - ((base - top) * (v * EP - min)) / (max - min || 1);
  const pts = values.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
  const grid = [0.5, 1].map((t) => `<line x1="0" x2="${w}" y1="${base - (base - top) * t}" y2="${base - (base - top) * t}" stroke="${C.line}" stroke-width="2"/>`).join("");
  const marks = values.map((v, i) => {
    const last = i === n - 1;
    return `<circle cx="${X(i)}" cy="${Y(v)}" r="${last ? 14 : 9}" fill="${last ? C.accent : C.brand}" stroke="${C.bg}" stroke-width="4"/>` +
      (last && P >= 1 ? `<text x="${X(i)}" y="${Y(v) - 30}" text-anchor="${n > 1 ? "end" : "middle"}" font-size="38" font-weight="700" fill="${C.ink}">${esc(display?.[i] ?? v)}</text>` : "");
  }).join("");
  const xl = labels.map((l, i) => (i === 0 || i === n - 1 || n <= 6) ? `<text x="${X(i)}" y="${h - 14}" text-anchor="${i === 0 ? "start" : i === n - 1 ? "end" : "middle"}" font-size="28" fill="${C.muted}">${esc(l)}</text>` : "").join("");
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${esc(F.body)}">${grid}<line x1="0" x2="${w}" y1="${base}" y2="${base}" stroke="${C.muted}" stroke-width="2"/>
    <polyline points="${pts}" fill="none" stroke="${C.brand}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>${marks}${xl}</svg>`;
}

/** Horizontal bars for a ranking (top pages): label above each bar, value at its end. */
function ranking(items: Item[], w: number): string {
  const max = Math.max(1, ...items.map((i) => i.value ?? 0));
  return items.slice(0, 5).map((it, i) => `
    <div class="rank">
      <div class="rank-label"><span class="rank-n">${i + 1}</span>${esc(it.label)}</div>
      <div class="rank-row"><div class="rank-bar" style="width:${Math.max(4, ((it.value ?? 0) / max) * (w - 260) * EP)}px;background:${i === 0 ? C.accent : C.brand}"></div>
      <div class="rank-val" style="opacity:${P >= 1 ? 1 : 0}">${esc(it.display ?? it.value)}</div></div>
    </div>`).join("");
}

function slideHtml(s: Slide, index: number, total: number): string {
  const inner = W - PAD * 2;
  let body = "";
  switch (s.type) {
    case "cover":
      body = `${s.image ? `<div class="cover-img" style="background-image:url('${fileUrl(s.image)}')"></div>` : ""}
        <div class="cover-text"><div class="kicker">${esc(s.kicker)}</div><h1 class="big">${esc(s.title)}</h1><div class="sub">${esc(s.subtitle ?? spec.period)}</div></div>`;
      break;
    case "stat":
      body = `${s.chart ? "" : `<div style="margin:auto 0">`}<div class="label">${esc(s.label)}</div><div class="hero">${esc(/^\d+$/.test(s.value ?? "") ? Math.round(Number(s.value) * EP) : s.value)}</div>
        ${s.delta ? `<div class="delta ${s.good === false ? "bad" : "good"}">${esc(s.delta)}</div>` : ""}
        ${s.note ? `<div class="note">${esc(s.note)}</div>` : ""}
        ${s.chart ? `<div class="chart"><div class="chart-title">${esc(s.chart.title)}</div>${columns(s.chart.labels, s.chart.values, inner, 760)}</div>` : "</div>"}`;
      break;
    case "list":
      body = `<h2>${esc(s.title)}</h2><div class="list">${(s.items ?? []).slice(0, 5).map((it) => `
        <div class="item${s.tone === "attention" ? " warn" : ""}"><div class="tick">${s.tone === "attention" ? "!" : "✓"}</div><div><div class="item-title">${esc(it.title)}</div>${it.text ? `<div class="item-text">${esc(it.text)}</div>` : ""}</div></div>`).join("")}</div>`;
      break;
    case "compare":
      body = `<h2>${esc(s.title)}</h2>${s.subtitle ? `<div class="note">${esc(s.subtitle)}</div>` : ""}<div class="cmp">${(s.items ?? []).slice(0, 4).map((it) => `
        <div class="cmp-row"><div class="cmp-label">${esc(it.label)}</div>
          <div class="cmp-nums"><div><div class="cmp-now">${esc(it.display)}</div><div class="cmp-cap">this week</div></div>
          <div><div class="cmp-prev">${esc(it.prevDisplay)}</div><div class="cmp-cap">last week</div></div>
          ${it.delta ? `<div class="cmp-delta ${it.good === false ? "bad" : "good"}">${esc(it.delta)}</div>` : ""}</div></div>`).join("")}</div>`;
      break;
    case "ranking":
      body = `<h2>${esc(s.title)}</h2>${s.subtitle ? `<div class="note">${esc(s.subtitle)}</div>` : ""}<div class="ranks">${ranking(s.items ?? [], inner)}</div>`;
      break;
    case "trend":
      body = `<h2>${esc(s.title)}</h2>${s.subtitle ? `<div class="note">${esc(s.subtitle)}</div>` : ""}<div class="chart tall">${line(s.labels ?? [], s.values ?? [], s.display, inner, 1150)}</div>`;
      break;
    case "quote":
      body = `<div class="quote-mark">❝</div><div class="quote ${/[؀-ۿ]/.test(s.text ?? "") ? "ar" : ""}">${esc(s.text)}</div><div class="note">${esc(s.source)}</div>`;
      break;
    case "closing":
      body = `<h2>${esc(s.title)}</h2>${s.text ? `<div class="closing-text">${esc(s.text)}</div>` : ""}${s.image ? `<div class="closing-img" style="background-image:url('${fileUrl(s.image)}')"></div>` : ""}<div class="url">${esc(s.url ?? "wisequest.org")}</div>`;
      break;
  }
  const dots = Array.from({ length: total }, (_, i) => `<span class="${i === index ? "on" : ""}"></span>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${F.css}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;background:${C.bg};color:${C.ink};font-family:${F.body};overflow:hidden}
.page{position:relative;width:${W}px;height:${H}px;padding:150px ${PAD}px 140px;display:flex;flex-direction:column}
.top{z-index:2;position:absolute;left:${PAD}px;right:${PAD}px;top:56px;display:flex;justify-content:space-between;align-items:center}
.brand{font-family:${F.display};font-weight:600;font-size:38px;color:${C.ink};display:flex;align-items:center;gap:14px}
.brand i{display:inline-block;width:22px;height:22px;border-radius:6px;background:${C.brand}}
.dots{display:flex;gap:10px}.dots span{width:34px;height:8px;border-radius:4px;background:${C.line}}.dots span.on{background:${C.ink}}
h1,h2{font-family:${F.display};font-weight:600;line-height:1.05}
h2{font-size:88px;margin-bottom:28px}
.big{font-size:150px}
.kicker,.label{font-size:44px;color:${C.muted};font-weight:600}
.sub{font-size:48px;color:${C.muted};margin-top:16px}
.hero{font-family:${F.display};font-weight:700;font-size:300px;line-height:1;margin:20px 0 8px}
.delta{font-size:52px;font-weight:700}.delta.good{color:${C.ink}}.delta.bad{color:${C.ink}}
.delta.good::before{content:"";display:inline-block;width:24px;height:24px;border-radius:50%;background:${C.brand};margin-right:16px;vertical-align:middle}
.delta.bad::before{content:"";display:inline-block;width:24px;height:24px;border-radius:50%;background:${C.accent};margin-right:16px;vertical-align:middle}
.note{font-size:40px;color:${C.muted};margin-top:14px;line-height:1.35}
.chart{margin-top:auto;background:${C.surface2};border-radius:36px;padding:44px 0 36px}.chart svg{display:block;margin:0 auto}
.chart.tall{margin-top:auto}
.chart-title{font-size:36px;color:${C.muted};font-weight:600;margin:0 44px 24px}
.chart{padding-left:0;padding-right:0}
.list{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;margin-top:10px}
.item{display:flex;gap:32px;align-items:flex-start;background:${C.soft};border-radius:32px;padding:36px 40px}
.tick{flex:none;width:64px;height:64px;border-radius:50%;background:${C.brand};color:#fff;font-size:40px;font-weight:700;display:flex;align-items:center;justify-content:center}
.item-title{font-family:${F.display};font-weight:600;font-size:50px;line-height:1.15}
.item-text{font-size:38px;color:${C.muted};margin-top:8px;line-height:1.35}
.item.warn{background:#fdf0e2}.item.warn .tick{background:${C.accent}}
.cmp{flex:1;display:flex;flex-direction:column;justify-content:space-evenly}
.cmp-row{border-top:2px solid ${C.line};padding-top:30px}
.cmp-label{font-size:44px;color:${C.muted};font-weight:600;margin-bottom:12px}
.cmp-nums{display:flex;align-items:flex-end;gap:70px}
.cmp-now{font-family:${F.display};font-weight:700;font-size:130px;line-height:1}
.cmp-prev{font-family:${F.display};font-weight:600;font-size:72px;line-height:1;color:${C.muted}}
.cmp-cap{font-size:30px;color:${C.muted};margin-top:8px}
.cmp-delta{margin-left:auto;font-size:48px;font-weight:700;align-self:center}
.cmp-delta.good::before{content:"";display:inline-block;width:22px;height:22px;border-radius:50%;background:${C.brand};margin-right:14px;vertical-align:middle}
.cmp-delta.bad::before{content:"";display:inline-block;width:22px;height:22px;border-radius:50%;background:${C.accent};margin-right:14px;vertical-align:middle}
.ranks{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;margin-top:20px}
.rank-label{font-size:52px;font-weight:600;margin-bottom:14px;display:flex;align-items:center;gap:20px}
.rank-n{width:56px;height:56px;border-radius:50%;background:${C.ink};color:#fff;font-size:32px;display:flex;align-items:center;justify-content:center}
.rank-row{display:flex;align-items:center;gap:24px}.rank-bar{height:64px;border-radius:0 10px 10px 0}
.rank-val{font-size:48px;color:${C.ink};font-weight:700;white-space:nowrap}
.cover-img{position:absolute;inset:0;background-size:cover;background-position:center}
.cover-img::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.15) 0%,rgba(255,255,255,.55) 45%,#fff 72%)}
.cover-text{position:relative;margin-top:auto;margin-bottom:120px}
.quote-mark{font-size:200px;color:${C.brand};line-height:1;margin-top:120px}
.quote{font-family:${F.display};font-size:72px;line-height:1.3;margin:20px 0 40px}
.quote.ar{font-family:${F.arabic};direction:rtl;text-align:right;font-size:84px;line-height:1.7}
.closing-text{font-size:48px;line-height:1.4;color:${C.muted};margin-top:10px}
.closing-img{flex:1;margin:56px 0;border-radius:36px;background-size:cover;background-position:center}
.url{margin-top:auto;margin-bottom:40px;align-self:flex-start;font-family:${F.display};font-weight:600;font-size:64px;color:#fff;background:${C.brand};border-radius:999px;padding:30px 60px}
.foot{z-index:2;position:absolute;left:${PAD}px;right:${PAD}px;bottom:52px;display:flex;justify-content:space-between;font-size:30px;color:${C.muted}}
</style></head><body><div class="page">
<div class="top"><div class="brand"><i></i>WiseQuest</div><div class="dots">${dots}</div></div>
${body}
<div class="foot"><span>${s.type === "cover" ? "" : esc(spec.period)}</span><span>wisequest.org</span></div>
</div></body></html>`;
}

function chrome(): string {
  const c = [process.env.CHROME_PATH, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/pw-browsers/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const found = c.find((p) => p && fs.existsSync(p));
  if (!found) throw new Error("No Chrome/Chromium found (set CHROME_PATH).");
  return found;
}

fs.mkdirSync(OUT, { recursive: true });
const pngs: string[] = [];
spec.slides.forEach((s, i) => {
  if (ONLY && ONLY !== i + 1) return;
  const html = path.join(OUT, `slide-${i + 1}${SUFFIX}.html`);
  const png = path.join(OUT, `slide-${i + 1}${SUFFIX}.png`);
  fs.writeFileSync(html, slideHtml(s, i, spec.slides.length));
  execFileSync(chrome(), ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
    `--window-size=${W},${H}`, "--virtual-time-budget=4000", "--allow-file-access-from-files", `--screenshot=${png}`, `file://${html}`], { stdio: "ignore", timeout: 120000 });
  if (!KEEP_HTML) fs.unlinkSync(html);
  pngs.push(png);
});
console.log(JSON.stringify({ slides: pngs }));
