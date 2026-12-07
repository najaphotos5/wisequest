import type { Metadata } from "next";
import { shareImageFor } from "./visuals";
import { site } from "./site";

/**
 * Link-preview metadata (Open Graph + Twitter card) so links shared in
 * WhatsApp, Telegram and social media show a picture. Each page uses its own
 * cover photo (resized copies in public/img/share, under 300 KB); pages
 * without one use the default WiseQuest photo.
 *
 * Next.js replaces the parent's `openGraph` object instead of merging it, so
 * the shared fields are repeated here.
 */
export function shareMetadata(path: string, title: string, description: string): Pick<Metadata, "openGraph" | "twitter"> {
  const image = { url: shareImageFor(path), width: 1200, height: 630, alt: `${title} | ${site.name}` };
  return {
    openGraph: {
      siteName: site.name,
      type: "website",
      locale: "en_US",
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}
