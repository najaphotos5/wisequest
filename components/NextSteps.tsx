import { ImageCard, SectionTitle } from "./visual";

const steps = [
  { title: "Have a question?", body: "Ask a friendly, knowledgeable Muslim. No pressure, no judgment.", href: "/contact", image: "/img/talk.jpg", section: "Contact" },
  { title: "Read the Quran", body: "Get a free English translation by mail, or read it online today.", href: "/resources/free-quran", image: "/img/free-quran.jpg", section: "Resources" },
  { title: "Meet us in person", body: "Join a relaxed weekly Quran 101 session with refreshments.", href: "/local", image: "/img/local.jpg", section: "Local" },
];

type Step = (typeof steps)[number];

export function NextSteps({ extra, custom }: { extra?: Step; custom?: Step[] }) {
  // With an extra card: it comes first and "Have a question?" moves to the end.
  // With custom cards: exactly those cards are shown (for pages with their own logical next steps).
  const list = custom ?? (extra ? [extra, ...steps.slice(1), steps[0]] : steps);
  const wide = Boolean(extra) || (custom?.length ?? 0) >= 4;
  return (
    <section aria-labelledby="next-steps" className="bg-surface-2 py-16">
      <SectionTitle id="next-steps">Your next step</SectionTitle>
      <div className={`mx-auto mt-10 grid gap-6 px-4 ${wide ? "max-w-7xl md:grid-cols-2 lg:grid-cols-4" : "max-w-6xl md:grid-cols-3"}`}>
        {list.map((s) => <ImageCard key={s.href} {...s} />)}
      </div>
    </section>
  );
}
