import Link from "next/link";
import type { ReactNode } from "react";
import { asset } from "@/lib/asset";

/**
 * "Sunrise" design for the private /next/ preview (request #99, stage 3).
 * Bright, warm and rounded; photos are always light and inviting (owner rule, 2026-12-24).
 * Styles live in app/globals.css under .nx.
 */

/** Cover photos for the preview pages (all bright, positive photos already credited in data/image-credits.json). */
export const nxImages: Record<string, { src: string; alt: string }> = {
  "next/life-success": { src: "/img/purpose.jpg", alt: "A person standing on a hilltop with arms raised, looking over a sunny valley" },
  "next/questions": { src: "/img/peace.jpg", alt: "A person sitting on a wooden jetty above a calm mountain lake" },
  "next/aisha": { src: "/img/family.jpg", alt: "A smiling family waving together in a bright kitchen" },
  "next/prophet-muhammad": { src: "/img/start.jpg", alt: "A white mosque with a minaret under a blue sky" },
};

export function NxPageHero({ title, description, slug }: { title: string; description?: string; slug: string }) {
  const img = nxImages[slug];
  return (
    <header className="nx-hero-soft">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-[1.2fr_1fr] md:py-16">
        <div>
          <nav aria-label="Breadcrumb" className="mb-4 text-sm font-semibold">
            <Link href="/next" className="nx-link">← New site preview</Link>
          </nav>
          <h1 className="nx-display text-4xl leading-tight sm:text-5xl">{title}</h1>
          {description && <p className="mt-4 max-w-xl text-lg text-[var(--nx-muted)]">{description}</p>}
        </div>
        {img && (
          <div className="nx-photo mx-auto w-full max-w-md rotate-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(img.src)} alt={img.alt} className="aspect-[4/3] w-full object-cover" />
          </div>
        )}
      </div>
    </header>
  );
}

export function NxCta({ href, children, ghost }: { href: string; children: ReactNode; ghost?: boolean }) {
  return (
    <Link href={href} className={ghost ? "nx-btn nx-btn-ghost" : "nx-btn"}>
      {children}
    </Link>
  );
}

export function NxHookCard({ n, tone, lead, question, href }: { n: string; tone: string; lead: string; question: string; href?: string }) {
  const inner = (
    <>
      <span className="nx-chip">{n}</span>
      <p className="mt-4 text-sm font-semibold uppercase tracking-wider opacity-70">{lead}</p>
      <p className="nx-display mt-2 text-xl leading-snug">{question}</p>
      {href && <span className="mt-4 inline-block text-sm font-bold">Follow this question →</span>}
    </>
  );
  const cls = `nx-card nx-tone-${tone} flex h-full flex-col p-6`;
  return href ? (
    <Link href={href} className={`${cls} nx-lift`}>{inner}</Link>
  ) : (
    <div className={cls}>{inner}</div>
  );
}
