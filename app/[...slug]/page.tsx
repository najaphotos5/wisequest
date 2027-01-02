import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { imageFor } from "@/lib/visuals";
import { NextSteps } from "@/components/NextSteps";
import { PageFeedback } from "@/components/PageFeedback";
import { DevPageInfo } from "@/components/DevPageInfo";
import { ArticleBody } from "@/components/ArticleBody";
import { PageHeader } from "@/components/PageShell";
import { NxPageHero } from "@/components/nx";
import { getPage, listSlugs } from "@/lib/content";
import { renderMdx } from "@/lib/mdx";
import { shareMetadata } from "@/lib/share";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;

/** Routes implemented in app/ rather than content/pages (for breadcrumbs). */
const APP_ROUTES = ["learn", "local", "qa", "contact", "resources/free-quran"];

export function generateStaticParams() {
  return listSlugs("pages").map((s) => ({ slug: s.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getPage("pages", (await params).slug.join("/"));
  if (!page) return {};
  return { title: page.meta.title, description: page.meta.description, ...(page.meta.noindex ? { robots: { index: false, follow: false } } : {}), alternates: { canonical: `/${page.slug}` }, ...shareMetadata(`/${page.slug}`, page.meta.title, page.meta.description) };
}

export default async function ContentPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPage("pages", slug.join("/"));
  if (!page) notFound();
  if (page.meta.bare) return (await renderMdx(page.body)).content;

  const known = new Set([...APP_ROUTES, ...listSlugs("pages")]);
  const crumbs = slug
    .slice(0, -1)
    .map((_, i) => ({ path: slug.slice(0, i + 1).join("/"), label: slug[i].replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()) }))
    .filter((c) => known.has(c.path))
    .map((c) => ({ href: `/${c.path}`, label: c.label }));

  return (
    <article lang={page.meta.lang} className={page.slug === "learn/erp" ? "theme-erp" : page.slug.startsWith("next/") ? "nx" : undefined}>
      {page.slug.startsWith("next/") ? (
        <NxPageHero slug={page.slug} title={page.meta.title} description={page.meta.description} />
      ) : (
        <PageHeader path={`/${page.slug}`} meta={page.meta} crumbs={crumbs.length ? [{ label: "Home", href: "/" }, ...crumbs] : []} />
      )}
      <ArticleBody
        page={page}
        footer={
          <>
            {page.meta.sources && page.meta.sources.length > 0 && (
              <section aria-labelledby="sources">
                <h2 id="sources">Sources</h2>
                <ul>{page.meta.sources.map((s) => <li key={s}>{s}</li>)}</ul>
              </section>
            )}
            {page.meta.updated && (
              <p className="text-sm text-muted">
                Last updated <time dateTime={page.meta.updated}>{new Date(page.meta.updated).toLocaleDateString("en-US", { dateStyle: "long" })}</time>
              </p>
            )}
          </>
        }
      />
      <PageFeedback placement="inline" />
      <NextSteps
        custom={
          page.slug === "ask"
            ? [
                { title: "Meet Prophet Muhammad ﷺ", body: "His honesty, his mercy and what historians say about his life.", href: "/learn/muhammad", image: imageFor("/learn/muhammad"), section: "Learn" },
                { title: "Read the Quran", body: "Examine the final revelation for yourself with a free English translation.", href: "/resources/free-quran", image: imageFor("/resources/free-quran"), section: "Resources" },
                { title: "Ready to take the step?", body: "One sincere sentence. Here is how to become Muslim.", href: "/become-muslim", image: "/img/become-muslim.jpg", section: "Take a step" },
                { title: "Have a question?", body: "Ask a friendly, knowledgeable Muslim. No pressure, no judgment.", href: "/contact", image: "/img/talk.jpg", section: "Contact" },
              ]
            : undefined
        }
        extra={
          page.slug === "learn/erp"
            ? { title: "Four questions every human being should ask", body: "Does God exist? Why so many religions? Which one is true? What happens after death?", href: "/ask", image: imageFor("/ask"), section: "Q&A" }
            : page.slug === "learn/search-for-truth"
            ? { title: "Start with the essentials", body: "New to Islam? Begin with three simple answers: what Islam is, who God is and what the Quran is.", href: "/#essentials", image: imageFor("/start"), section: "Start Here" }
            : undefined
        }
      />
      <DevPageInfo page={page} kind="pages" />
    </article>
  );
}
