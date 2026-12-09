import type { Metadata } from "next";
import { shareMetadata } from "@/lib/share";
import { QuranRequestForm } from "@/components/forms/QuranRequestForm";
import { Download } from "@/components/mdx";
import { PageHeader } from "@/components/PageShell";

const title = "Get a Free English Quran by Mail";
const description = "Request a free English translation of the Quran by mail, at no cost and with no obligation. You can also read, listen to and download it online today.";

export const metadata: Metadata = {
  title,
  description,
  ...shareMetadata("/resources/free-quran", title, description),
};

export default function FreeQuranPage() {
  return (
    <>
      <PageHeader path={"/resources/free-quran"} meta={{ section: "Resources", title: "Get a free Quran", description: "We'll mail you a free English translation of the meanings of the Quran. No cost, no obligation." }} />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-[2fr_1fr]">
        <section aria-labelledby="by-mail">
          <h2 id="by-mail" className="mb-6 font-serif text-2xl font-semibold">Request a copy by mail</h2>
          <QuranRequestForm />
        </section>
        <aside>
          <h2 className="font-serif text-xl font-semibold">Can’t wait? Read it now</h2>
          <Download href="/wp/2024-01-translation_of_the_quran.pdf" title="Download and listen to the Holy Quran in your preferred language" note="Full translation (PDF)" />
          <a href="https://www.tvquran.com/en/scholar/332/profile/quran-with-translation-english" className="mt-3 block font-semibold text-brand" target="_blank" rel="noopener noreferrer">Listen with English translation ↗</a>
          <a href="https://gtaf.org/apps/quran" className="mt-2 block font-semibold text-brand" target="_blank" rel="noopener noreferrer">Quran app for Android & iPhone ↗</a>
        </aside>
      </div>
    </>
  );
}
