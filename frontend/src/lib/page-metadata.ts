import type { Metadata } from "next";
import { buildAlternates, getOpenGraphLocales } from "./domain-server";
import { ogImage } from "./og/image";

interface PageMetadata {
  locale: string;
  /** Address without its locale, "" for the home page. */
  path: string;
  title: string;
  description: string;
  /** Path of the preview image, see `ogImage`. */
  image?: string;
}

/**
 * Title, description, canonical, hreflang and link preview of an indexable page.
 * Next replaces the layout's `openGraph` and `twitter` instead of merging them, so a
 * page that sets only a title would keep the home page's preview.
 */
export function pageMetadata({ locale, path, title, description, image = "site" }: PageMetadata) {
  const alternates = buildAlternates(locale, path);
  const images = [ogImage(locale, image, title)];

  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: "Minecraft Stats",
      title,
      description,
      url: alternates.canonical,
      images,
      ...getOpenGraphLocales(locale),
    },
    twitter: { card: "summary_large_image", title, description, images, creator: "@MinecraftStats" },
  } satisfies Metadata;
}
