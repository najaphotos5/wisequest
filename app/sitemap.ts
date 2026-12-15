import type { MetadataRoute } from "next";
import { listPages, listSlugs } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

const appRoutes = ["", "learn", "qa", "contact", "local", "local/mosques", "resources/free-quran"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const hidden = new Set((await listPages("pages")).filter((p) => p.meta.noindex).map((p) => p.slug));
  const paths = [...appRoutes, ...listSlugs("pages").filter((s) => !hidden.has(s)), ...listSlugs("qa").map((s) => `qa/${s}`)];
  return paths.map((p) => ({ url: `${site.url}/${p}${p ? "/" : ""}` }));
}
