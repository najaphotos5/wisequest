import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { Children, isValidElement } from "react";
import type { ComponentProps, ReactNode } from "react";
import credits from "@/data/image-credits.json";
import { YouTube } from "./YouTube";
import { InstagramReel } from "./InstagramReel";
import { PillarCards } from "./PillarCards";
import { asset } from "@/lib/asset";

function VideoEmbed({ src, title = "Embedded video" }: { src: string; title?: string }) {
  return (
    <span className="not-prose my-6 block aspect-video overflow-hidden rounded-xl border border-line bg-surface-2">
      <iframe src={src} title={title} loading="lazy" allowFullScreen className="h-full w-full" />
    </span>
  );
}

const videoGridClass = "grid gap-4 sm:grid-cols-2";

/** A grid of videos. With `show={3}`, only the first 3 appear; the rest sit behind a "Show more videos" button (nothing is removed). */
function VideoGrid({ children, show }: { children: ReactNode; show?: number }) {
  const items = Children.toArray(children).filter(isValidElement);
  if (!show || items.length <= show) {
    return <div className={`not-prose my-8 ${videoGridClass}`}>{children}</div>;
  }
  const more = items.length - show;
  return (
    <div className="not-prose my-8">
      <div className={videoGridClass}>{items.slice(0, show)}</div>
      <details className="group mt-4">
        <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-brand transition hover:border-brand [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show {more} more {more === 1 ? "video" : "videos"}</span>
          <span className="hidden group-open:inline">Hide the extra videos</span>
        </summary>
        <div className={`mt-4 ${videoGridClass}`}>{items.slice(show)}</div>
      </details>
    </div>
  );
}

/** File size of a local download, read at build time from public/ so it never goes out of date. Empty for links to other sites or files not in public/. */
function fileSize(href: string): string {
  if (/^https?:\/\//.test(href)) return "";
  try {
    const bytes = fs.statSync(path.join(process.cwd(), "public", href)).size;
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${Math.round(bytes / (1024 * 1024))} MB`;
  } catch {
    return "";
  }
}

/** Puts the size inside the note's "(PDF)" label, e.g. "(PDF · 38 MB)"; otherwise adds it at the end. */
function withSize(note: string, size: string): string {
  if (!size) return note;
  return /\((PDF|MP3|image)\b/.test(note) ? note.replace(/\((PDF|MP3|image)\b/, `($1 · ${size}`) : `${note.replace(/[.\s]+$/, "")} (${size})`;
}

export function Download({ href, title, note, thumb, badge }: { href: string; title: string; note?: string; thumb?: string; badge?: string }) {
  const ext = href.split(".").pop()?.toUpperCase() ?? "FILE";
  const external = /^https?:\/\//.test(href);
  const size = fileSize(href);
  return (
    <a
      href={external ? href : asset(href)}
      target="_blank"
      rel="noopener noreferrer"
      className="not-prose my-3 flex items-center gap-4 rounded-xl border border-line bg-surface p-4 no-underline transition hover:border-brand"
    >
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset(thumb)} alt="" loading="lazy" className="h-20 w-14 shrink-0 rounded-md border border-line bg-surface-2 object-cover object-top shadow-sm" />
      ) : (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">{badge ?? ext}</span>
      )}
      <span className="min-w-0">
        <span className="block font-semibold text-ink">{title}</span>
        <span className="block text-sm text-muted">{withSize(note ?? `Read online or download (${ext})`, size)}</span>
      </span>
    </a>
  );
}

export function Verse({ children, cite }: { children: ReactNode; cite: string }) {
  return (
    <figure className="not-prose my-8 rounded-2xl border-l-4 border-accent bg-surface p-6 shadow-sm">
      <blockquote className="font-serif text-lg leading-relaxed text-ink">{children}</blockquote>
      <figcaption className="mt-3 text-sm font-semibold text-brand">{cite}</figcaption>
    </figure>
  );
}

export function Callout({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="not-prose my-8 rounded-2xl bg-brand-soft p-6">
      {title && <p className="font-serif text-lg font-semibold text-ink">{title}</p>}
      <div className="mt-2 space-y-3 text-ink [&_a]:font-semibold [&_a]:text-brand [&_a]:underline [&_a.btn-primary]:text-brand-ink [&_a.btn-primary]:no-underline">{children}</div>
    </aside>
  );
}

export function Steps({ children }: { children: ReactNode }) {
  return <ol className="not-prose my-8 space-y-4 [counter-reset:step]">{children}</ol>;
}

export function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="relative rounded-2xl border border-line bg-surface p-5 pl-16 [counter-increment:step] before:absolute before:left-5 before:top-5 before:grid before:h-8 before:w-8 before:place-items-center before:rounded-full before:bg-brand before:text-sm before:font-bold before:text-brand-ink before:content-[counter(step)]">
      <p className="font-semibold text-ink">{title}</p>
      <div className="mt-1 space-y-2 text-muted [&_a]:font-semibold [&_a]:text-brand [&_a]:underline">{children}</div>
    </li>
  );
}

export function ButtonLink({ href, children, variant = "primary" }: { href: string; children: ReactNode; variant?: "primary" | "ghost" }) {
  const className = `${variant === "primary" ? "btn-primary" : "btn-ghost"} not-prose no-underline`;
  // Links to other websites open in a new tab.
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function A({ href = "", ...props }: ComponentProps<"a">) {
  if (href.startsWith("/") && !/\.\w{2,4}$/.test(href)) return <Link href={href} {...props} />;
  return <a href={asset(href)} {...props} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })} />;
}

function Img(props: ComponentProps<"img">) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading="lazy" {...props} src={typeof props.src === "string" ? asset(props.src) : props.src} alt={props.alt ?? ""} />;
}

export function Figure({ src, alt, caption, wide, href }: { src: string; alt: string; caption?: string; wide?: boolean; href?: string }) {
  // With an href the whole picture is a link and is shown uncropped (e.g. a chart); otherwise it keeps the 16:9 crop.
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img src={asset(src)} alt={alt} loading="lazy" className={`w-full rounded-xl shadow-md ${href ? "h-auto" : "aspect-[16/9] object-cover"}`} />;
  return (
    <figure className={`not-prose my-10 ${wide ? "lg:-mx-24" : ""}`}>
      {href ? (
        <a href={asset(href)} target="_blank" rel="noopener noreferrer" className="block transition hover:opacity-90">
          {img}
        </a>
      ) : (
        img
      )}
      {caption && <figcaption className="mt-2 text-sm text-muted">{caption}</figcaption>}
    </figure>
  );
}

const compareKinds = {
  islam: { label: "Islamic View", mark: "🕌", cell: "bg-brand-soft", note: "A summary of the teaching, with its Quran reference" },
  jesus: { label: "Jesus’ View", mark: "✝️", cell: "bg-brand-soft", note: undefined },
  church: { label: "Church Teachings", mark: "❌", cell: "bg-rose-50", note: undefined },
} as const;

// Same table on every screen: on phones it keeps its columns and scrolls sideways, with # and Aspect pinned on the left.
const compareCols = "grid grid-cols-[2rem_6.25rem_12.5rem_12.5rem_12.5rem] md:grid-cols-[2.5rem_minmax(7rem,0.7fr)_1fr_1fr_1fr]";
const pinNum = "sticky left-0 z-10 md:static";
const pinAspect = "sticky left-8 z-10 shadow-[3px_0_6px_-3px_rgba(0,0,0,0.25)] md:static md:shadow-none";

export function CompareChart({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="not-prose my-8 lg:-mx-24">
      {title && <h2 className="mb-4 text-center font-serif text-2xl font-semibold text-ink md:text-3xl">{title}</h2>}
      <p className="mb-2 text-center text-xs text-muted md:hidden">Swipe sideways to see all columns →</p>
      <div className="overflow-x-auto overscroll-x-contain rounded-xl border border-line bg-surface shadow-sm">
        <div role="table" aria-label={title ?? "Comparison of the Islamic view, Jesus’ view, and Church teachings"} className="min-w-[46rem] md:min-w-0">
          <div role="row" className={`divide-x divide-white/20 bg-brand text-xs font-bold text-white md:text-sm ${compareCols}`}>
            <span role="columnheader" className={`bg-brand px-1 py-3 text-center ${pinNum}`}>#</span>
            <span role="columnheader" className={`bg-brand px-3 py-3 md:px-4 ${pinAspect}`}>Aspect</span>
            {Object.values(compareKinds).map((k) => (
              <span key={k.label} role="columnheader" className="px-3 py-3 md:px-4">
                {k.label} {k.mark}
                {k.note && <span className="block text-[0.7rem] font-normal opacity-90 md:text-xs">{k.note}</span>}
              </span>
            ))}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function CompareTopic({ num, title, children }: { num?: number | string; title: string; children: ReactNode }) {
  return (
    <div role="row" className={`divide-x divide-line border-t border-line ${compareCols}`}>
      <div role="cell" className={`bg-surface px-1 py-3 text-center text-xs font-semibold text-muted md:py-4 md:text-sm ${pinNum}`}>
        {num}
      </div>
      <div role="rowheader" className={`bg-surface-2 px-3 py-3 font-serif text-sm font-semibold leading-snug text-ink md:px-4 md:py-4 md:text-base ${pinAspect}`}>
        {title}
      </div>
      {children}
    </div>
  );
}

export function CompareView({ kind, source, children }: { kind: keyof typeof compareKinds; source?: string; children: ReactNode }) {
  return (
    <div role="cell" className={`px-3 py-3 text-sm leading-relaxed text-ink md:px-4 md:py-4 md:text-[0.95rem] ${compareKinds[kind].cell}`}>
      {children}
      {source && (
        <p className="mt-2 border-t border-line pt-2 text-xs text-muted md:text-sm">
          <span className="font-semibold">Quran reference:</span> {source.replace(/^Quran\s*/, "")}
        </p>
      )}
    </div>
  );
}

function PhotoCredits() {
  return (
    <ul className="text-sm">
      {Object.entries(credits).map(([key, c]) => (
        <li key={key}>
          <a href={c.source} target="_blank" rel="noopener noreferrer">{c.title}</a>
          {c.creator ? ` by ${c.creator}` : ""} ({c.license})
        </li>
      ))}
    </ul>
  );
}

export const mdxComponents = { PhotoCredits, Figure, YouTube, InstagramReel, PillarCards, VideoEmbed, VideoGrid, Download, Verse, Callout, Steps, Step, ButtonLink, CompareChart, CompareTopic, CompareView, a: A, img: Img };
