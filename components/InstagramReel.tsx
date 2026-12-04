"use client";

import { useState } from "react";

/** Instagram reel embed: shows a card first and only loads Instagram's player on click. */
export function InstagramReel({ id, title = "Instagram video" }: { id: string; title?: string }) {
  const [play, setPlay] = useState(false);
  const url = `https://www.instagram.com/reel/${id}/`;
  return (
    <figure className="not-prose my-6">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-xl border border-line bg-surface-2">
        {play ? (
          <iframe
            src={`${url}embed/`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setPlay(true)} className="group absolute inset-0 grid h-full w-full place-items-center p-6 text-center" aria-label={`Play video: ${title}`}>
            <span className="grid justify-items-center gap-4">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 shadow-lg transition group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-[#0f5c55]" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
              </span>
              <span className="text-base font-semibold">{title}</span>
              <span className="text-sm text-muted">Tap to play (Instagram)</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-center text-sm text-muted">
        {title} ·{" "}
        <a href={url} target="_blank" rel="noopener">
          Open on Instagram
        </a>
      </figcaption>
    </figure>
  );
}
