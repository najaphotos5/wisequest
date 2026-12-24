import type { Metadata } from "next";
import Link from "next/link";
import { asset } from "@/lib/asset";
import { NxCta, NxHookCard } from "@/components/nx";

export const metadata: Metadata = {
  title: "WiseQuest, the new site (preview)",
  description: "A private preview of the restructured WiseQuest website. It is not public and is hidden from search engines.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/next" },
};

const hooks = [
  { lead: "Career", question: "You spent years preparing for your career. How long have you spent preparing for your life's purpose?", tone: "peach" },
  { lead: "Money", question: "You know your net worth. What is your life's worth?", tone: "sky" },
  { lead: "Retirement", question: "You have a retirement account. Do you have a plan for what comes after this life?", tone: "mint" },
  { lead: "Health", question: "We spend billions trying to live longer. But how often do we ask why we are living?", tone: "rose" },
  { lead: "Education", question: "We spend nearly two decades learning how to make a living. How much time do we spend learning how to live?", tone: "sun" },
  { lead: "Time", question: "We are obsessed with saving time. But what exactly are we saving it for?", tone: "sky" },
  { lead: "Success", question: "What if you climbed the ladder of success, only to discover it was leaning against the wrong wall?", tone: "mint", href: "/next/life-success" },
  { lead: "Legacy", question: "Your résumé tells people what you accomplished. What will your legacy say about who you were?", tone: "peach" },
];

const steps = [
  ["A question we all share", "Something from ordinary life that everyone recognises."],
  ["A moment to reflect", "What we usually do, and what we usually overlook."],
  ["A deeper question", "The one underneath the first."],
  ["What Islam teaches", "The answer of the prophets, with its source shown, so you can check it."],
  ["An invitation to explore", "One next step, whenever you are ready."],
];

export default function NextHome() {
  return (
    <div className="nx">
      <section className="nx-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div>
            <p className="nx-eyebrow">A new way to explore the big questions</p>
            <h1 className="nx-display mt-3 text-4xl leading-[1.1] sm:text-6xl">
              You know your net worth.
              <br />
              <span className="nx-grad">What is your life worth?</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-[var(--nx-muted)]">
              A calm, friendly place to ask the questions that matter, to hear what the prophets of God taught about them, and to look at the evidence for yourself. No pressure and no sales pitch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <NxCta href="/next/life-success">What makes a life successful?</NxCta>
              <NxCta href="/next/prophet-muhammad" ghost>Meet Prophet Muhammad ﷺ</NxCta>
            </div>
          </div>
          <div className="relative mx-auto grid w-full max-w-lg grid-cols-2 gap-4" aria-hidden={false}>
            <div className="nx-photo -rotate-2 self-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("/img/purpose.jpg")} alt="A person on a hilltop with arms raised over a sunny valley" className="aspect-[3/4] w-full object-cover" />
            </div>
            <div className="mt-10 space-y-4">
              <div className="nx-photo rotate-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset("/img/family.jpg")} alt="A smiling family waving together" className="aspect-[4/3] w-full object-cover" />
              </div>
              <div className="nx-photo -rotate-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset("/img/peace.jpg")} alt="A person on a jetty beside a calm mountain lake" className="aspect-[4/3] w-full object-cover" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="nx-questions">
        <p className="nx-eyebrow">Start where you are</p>
        <h2 id="nx-questions" className="nx-display mt-2 text-3xl sm:text-4xl">Eight ordinary ideas, eight unexpected questions</h2>
        <p className="mt-3 max-w-2xl text-[var(--nx-muted)]">Pick the one that speaks to you. Each is a door, not a trick.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {hooks.map((h, i) => (
            <NxHookCard key={h.lead} n={String(i + 1).padStart(2, "0")} {...h} />
          ))}
        </div>
        <p className="mt-6 text-sm text-[var(--nx-muted)]">
          More journeys are on the way. For now, <Link className="nx-link" href="/next/questions">read all eight on one page</Link>.
        </p>
      </section>

      <section className="nx-band">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <p className="nx-eyebrow">How every journey works</p>
          <h2 className="nx-display mt-2 text-3xl sm:text-4xl">Five calm steps, the same every time</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {steps.map(([t, b], i) => (
              <li key={t} className="nx-card bg-white p-5">
                <span className="nx-chip">{i + 1}</span>
                <p className="nx-display mt-3 text-lg leading-snug">{t}</p>
                <p className="mt-2 text-sm text-[var(--nx-muted)]">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="nx-people">
        <p className="nx-eyebrow">Or begin with a person, or a hard question</p>
        <h2 id="nx-people" className="nx-display mt-2 text-3xl sm:text-4xl">Honest answers, with sources</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Link href="/next/prophet-muhammad" className="nx-card nx-lift overflow-hidden bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/img/start.jpg")} alt="A white mosque with a minaret under a blue sky" className="aspect-[16/9] w-full object-cover" />
            <div className="p-6">
              <h3 className="nx-display text-2xl">Meet the man</h3>
              <p className="mt-2 text-[var(--nx-muted)]">Who was Prophet Muhammad ﷺ, what was his character like, and why do so many people love him?</p>
              <span className="mt-4 inline-block font-bold nx-link">Meet Prophet Muhammad ﷺ →</span>
            </div>
          </Link>
          <Link href="/next/aisha" className="nx-card nx-lift overflow-hidden bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/img/forgiveness.jpg")} alt="Bright white clouds in a deep blue sky" className="aspect-[16/9] w-full object-cover" />
            <div className="p-6">
              <h3 className="nx-display text-2xl">Ask the hard question</h3>
              <p className="mt-2 text-[var(--nx-muted)]">Some questions are difficult and deserve an honest answer, not a dodge. Read one on the marriage of the Prophet ﷺ to Aisha.</p>
              <span className="mt-4 inline-block font-bold nx-link">Read the answer →</span>
            </div>
          </Link>
        </div>
        <p className="mt-6 text-[var(--nx-muted)]">
          Or begin with God: <Link className="nx-link" href="/start/god">Who is God?</Link> · <Link className="nx-link" href="/learn/quran">What is the Quran?</Link> · <Link className="nx-link" href="/learn/jesus">Jesus in Islam</Link> · <Link className="nx-link" href="/qa">Questions people ask</Link>
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-16">
        <div className="nx-card nx-tone-sun p-8 text-center">
          <h2 className="nx-display text-2xl sm:text-3xl">We are open about who we are</h2>
          <p className="mx-auto mt-3 max-w-2xl">
            This is a Muslim website, written to share the message of Islam with respect and care. We do not hide that, and we do not try to trick anyone into reading it.
          </p>
          <p className="mx-auto mt-5 max-w-2xl rounded-2xl bg-white/70 p-4 text-sm text-[var(--nx-muted)]">
            <strong className="text-[var(--nx-ink)]">This is a private preview.</strong> It is hidden from search engines and nothing on the live site links to it. The live site at <Link className="nx-link" href="/">wisequest.org</Link> stays exactly as it is until the owners approve this one. Please tell us what to keep, change or remove.
          </p>
        </div>
      </section>
    </div>
  );
}
