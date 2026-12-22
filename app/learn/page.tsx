import type { Metadata } from "next";
import { shareMetadata } from "@/lib/share";
import { PageHeader } from "@/components/PageShell";
import { ImageCard } from "@/components/visual";
import { listPages } from "@/lib/content";
import { imageFor } from "@/lib/visuals";

const title = "Learn About Islam";
const description = "Articles and videos on the Quran, Prophet Muhammad ﷺ, Jesus in Islam, women in Islam, and history.";

export const metadata: Metadata = {
  title,
  description,
  ...shareMetadata("/learn", title, description),
};

export default async function LearnIndex() {
  const pages = (await listPages("pages")).filter((p) => p.slug.startsWith("learn/") || p.slug === "purpose-of-life" || p.slug.startsWith("start"));
  const order = ["start", "start/god", "purpose-of-life", "learn/quran", "learn/muhammad", "learn/muhammad/teachings", "learn/jesus", "learn/women", "learn/why-cant-we-see-god", "learn/history", "learn/palestine", "learn/ai-insights", "learn/erp"];
  pages.sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  return (
    <>
      <PageHeader path={"/learn"} meta={{ section: "Learn", title: "Learn about Islam", description: "Explore at your own pace. Every article ends with ways to ask questions or go deeper." }} />
      <ul className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:grid-cols-2 lg:grid-cols-3">
        {pages.map((p) => (
          <li key={p.slug}>
            <ImageCard href={`/${p.slug}`} image={imageFor(`/${p.slug}`)} section={p.meta.section ?? "Learn"} title={p.meta.title} body={p.meta.description} />
          </li>
        ))}
      </ul>
    </>
  );
}
