import { MetadataRoute } from "next";
import { connection } from "next/server";
import { getCreators } from "@/http/link-page";
import { getPosts } from "@/http/post";
import { getRanking, RANKING_SORTS } from "@/http/rankings";
import { getServers } from "@/http/server";
import { comparePath, popularPairs } from "@/lib/compare-url";
import { buildAlternates, buildAlternatesForSlugs, getDomainConfig, localeOrigin } from "@/lib/domain-server";
import { linkPageUrl } from "@/lib/link-page";
import { isServerIndexable, serverPath } from "@/lib/server-url";
import type { PostLocale } from "@/types/post";

const HOUR = 3600;
const POSTS_PER_PAGE = 100;

const PAGES = [
  "",
  ...RANKING_SORTS.map((sort) => `/rankings/${sort}`),
  "/compare",
  "/blog",
  "/community",
  "/about",
  "/contact",
  "/cgu",
  "/privacy",
];

async function getAllPosts(locale: PostLocale) {
  const { data, meta } = await getPosts(1, POSTS_PER_PAGE, locale, { revalidate: HOUR });
  const others = await Promise.all(
    Array.from({ length: Math.max(0, meta.lastPage - 1) }, (_, index) =>
      getPosts(index + 2, POSTS_PER_PAGE, locale, { revalidate: HOUR })
    )
  );
  return [...data, ...others.flatMap((page) => page.data)];
}

/**
 * Each domain lists the languages it hosts: French on .fr, English and Spanish on .com.
 * A failed request fails the whole sitemap: crawlers then keep the previous one, while a
 * shortened one would read as hundreds of removed pages.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Keeps `next build` from running this, and failing with the API.
  await connection();
  const { baseUrl } = await getDomainConfig();
  const locales: PostLocale[] = new URL(baseUrl).hostname.endsWith("minecraft-stats.fr") ? ["fr"] : ["en", "es"];

  const [servers, posts, creators, top] = await Promise.all([
    getServers({ revalidate: HOUR }),
    getAllPosts(locales[0]),
    getCreators().catch(() => null),
    getRanking("players", 8).catch(() => null),
  ]);

  const entries = (path: string): MetadataRoute.Sitemap =>
    locales.map((locale) => {
      const { canonical, languages } = buildAlternates(locale, path);
      return { url: canonical, alternates: { languages } };
    });

  return [
    ...PAGES.flatMap((path) => entries(path)),
    ...popularPairs(top?.data.map(({ server }) => server) ?? []).flatMap((pair) => entries(comparePath(pair))),
    ...posts.flatMap((post) =>
      locales
        .filter((locale) => post.slugs[locale])
        .map((locale) => {
          const { canonical, languages } = buildAlternatesForSlugs(locale, post.slugs);
          return { url: canonical, lastModified: post.updatedAt, alternates: { languages } };
        })
    ),
    // Dead servers are noindex: listing them would spend crawl budget for nothing.
    ...servers
      .filter(({ server }) => isServerIndexable(server.lastStatsAt))
      .flatMap(({ server }) => entries(serverPath(server.id, server.name))),
    ...(creators ? ["/links", "/creators"].flatMap((path) => entries(path)) : []),
    // A link page has a single address, on the domain of its own language.
    ...(creators ?? [])
      .filter((creator) => localeOrigin(creator.locale) === localeOrigin(locales[0]))
      .map((creator) => ({ url: linkPageUrl(creator), lastModified: creator.updatedAt })),
  ];
}
