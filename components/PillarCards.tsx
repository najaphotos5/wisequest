"use client";

import Link from "next/link";
import { useState } from "react";
import { asset } from "@/lib/asset";

type Pillar = { name: string; short: string; title: string; text: string; link?: { href: string; label: string } };

/** The five pillars as green photo cards; tapping a card opens its details underneath. */
export function PillarCards({ items }: { items: Pillar[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="not-prose relative isolate my-8 overflow-hidden rounded-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/img/prayer.jpg")} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover" />
      <div className="absolute inset-0 -z-10 bg-[#0b5f4b]/85" />
      <div className="px-4 py-10 text-white sm:px-6">
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((p, i) => (
            <li key={p.name} className={i === 4 ? "col-span-2 sm:col-span-1" : undefined}>
              <button
                type="button"
                aria-expanded={open === i}
                aria-controls={`pillar-${i}`}
                onClick={() => setOpen(open === i ? null : i)}
                className={`h-full w-full rounded-xl border p-5 text-center backdrop-blur-sm transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${open === i ? "border-white bg-white/25" : "border-white/20 bg-white/10"}`}
              >
                <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-accent font-display font-bold">{i + 1}</span>
                <span className="mt-3 block font-display text-2xl font-semibold">{p.name}</span>
                <span className="mt-1 block text-sm text-white/85">{p.short}</span>
                <span className="mt-2 block text-xs font-semibold text-white/80" aria-hidden="true">{open === i ? "Hide details ▲" : "Details ▼"}</span>
              </button>
            </li>
          ))}
        </ol>
        {items.map((p, i) => (
          <div key={p.name} id={`pillar-${i}`} role="region" aria-label={p.title} hidden={open !== i} className="mx-auto mt-5 max-w-2xl rounded-2xl bg-surface p-6 text-ink shadow-lg">
            <h3 className="font-display text-xl font-semibold">{p.title}</h3>
            <p className="mt-2 text-base leading-relaxed">{p.text}</p>
            {p.link && <p className="mt-3"><Link href={p.link.href} className="font-semibold text-brand underline">{p.link.label}</Link></p>}
          </div>
        ))}
        {open === null && <p className="mt-5 text-center text-sm text-white/85">Tap a pillar to read about it.</p>}
      </div>
    </div>
  );
}
