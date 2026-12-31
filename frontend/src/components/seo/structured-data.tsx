import { useCategoryLabel } from "@/components/rankings/categories";
import { DISCORD_INVITE_URL } from "@/lib/discord";
import { resolveAssetUrl } from "@/lib/domain";
import { localeHome } from "@/lib/locale-home";
import { serverPath } from "@/lib/server-url";
import { Category, Server } from "@/types/server";
import { useTranslations } from "next-intl";

/**
 * Sérialise un objet JSON-LD pour une insertion sûre dans un <script>.
 * `JSON.stringify` n'échappe ni `<` ni `>` ni `/`, donc une valeur contenant
 * `</script>` (ex. un nom de serveur attaquant-contrôlé) pourrait fermer la
 * balise et injecter du HTML/JS. On neutralise `<`, `>` et `&`.
 */
export function toJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll("<", String.raw`\u003c`)
    .replaceAll(">", String.raw`\u003e`)
    .replaceAll("&", String.raw`\u0026`);
}

// Short UI locale (next-intl) → BCP47 tag for schema.org `inLanguage`.
const BCP47: Record<string, string> = { fr: "fr-FR", en: "en-US", es: "es-ES" };

function bcp47(locale?: string): string {
  return BCP47[locale ?? ""] ?? "en-US";
}

/**
 * A plain `<script>` rather than `next/script`, which injects its content after hydration:
 * crawlers that do not run JavaScript would never see it.
 */
const JsonLd = ({ data }: Readonly<{ data: unknown }>) => (
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(data) }} />
);

interface Crumb {
  name: string;
  /** Address without its locale, "" for the home page. */
  path: string;
}

const breadcrumbList = (locale: string, items: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: `${localeHome(locale)}${path}`,
  })),
});

export function BreadcrumbStructuredData({ locale, items }: Readonly<{ locale: string; items: Crumb[] }>) {
  return <JsonLd data={{ "@context": "https://schema.org", ...breadcrumbList(locale, items) }} />;
}

export function FaqStructuredData({ items }: Readonly<{ items: { question: string; answer: string }[] }>) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return <JsonLd data={data} />;
}

interface ServerStructuredDataProps {
  server: Server;
  categories: Category[];
  players: number | null;
  locale: string;
}

export function ServerStructuredData({ server, categories, players, locale }: Readonly<ServerStructuredDataProps>) {
  const categoryLabel = useCategoryLabel();
  const t = useTranslations("Servers.meta");
  const tBreadcrumb = useTranslations("Rankings.breadcrumb");
  const path = serverPath(server.id, server.name);
  const url = `${localeHome(locale)}${path}`;

  const data = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": url,
    url,
    name: t("title", { name: server.name }),
    inLanguage: bcp47(locale),
    isPartOf: { "@id": `${localeHome(locale)}#website` },
    datePublished: server.createdAt,
    dateModified: server.lastStatsAt ?? server.createdAt,
    mainEntity: {
      "@type": "GameServer",
      name: server.name,
      url,
      image: server.imageUrl ? resolveAssetUrl(`${server.imageUrl}.webp`) : undefined,
      keywords: categories.map((category) => categoryLabel(category.name)).join(", "),
      serverStatus: `https://schema.org/${players === null ? "OfflineTemporarily" : "Online"}`,
      playersOnline: players ?? 0,
      game: { "@type": "VideoGame", name: "Minecraft" },
    },
    breadcrumb: breadcrumbList(locale, [
      { name: tBreadcrumb("home"), path: "" },
      { name: tBreadcrumb("servers"), path: "/rankings/players" },
      { name: server.name, path },
    ]),
  };

  return <JsonLd data={data} />;
}

const publisher = (locale: string) => {
  const home = localeHome(locale);
  return {
    "@type": "Organization",
    "@id": `${home}#organization`,
    name: "Minecraft Stats",
    url: home,
    logo: `${new URL(home).origin}/images/minecraft-stats/logo.svg`,
    sameAs: ["https://github.com/Sportek/minecraft-stats", DISCORD_INVITE_URL],
  };
};

export function WebsiteStructuredData({ locale }: Readonly<{ locale: string }>) {
  const t = useTranslations("Home.meta");
  const home = localeHome(locale);

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${home}#website`,
        name: "Minecraft Stats",
        description: t("description"),
        url: home,
        inLanguage: bcp47(locale),
        publisher: { "@id": `${home}#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${home}/rankings/players?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      publisher(locale),
    ],
  };

  return <JsonLd data={data} />;
}

interface BlogPostStructuredDataProps {
  post: {
    title: string;
    slug: string;
    description: string;
    coverImage: string | null;
    publishedAt: string;
    updatedAt: string;
    author: string;
  };
  locale: string;
}

export function BlogPostStructuredData({ post, locale }: Readonly<BlogPostStructuredDataProps>) {
  const path = `/blog/${post.slug}`;
  const url = `${localeHome(locale)}${path}`;

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        image: post.coverImage
          ? resolveAssetUrl(post.coverImage)
          : `${new URL(url).origin}/og/${locale}/blog/${post.slug}`,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: { "@type": "Person", name: post.author },
        publisher: publisher(locale),
        mainEntityOfPage: url,
        url,
        inLanguage: bcp47(locale),
      },
      breadcrumbList(locale, [
        { name: "Minecraft Stats", path: "" },
        { name: "Blog", path: "/blog" },
        { name: post.title, path },
      ]),
    ],
  };

  return <JsonLd data={data} />;
}

interface RankingsStructuredDataProps {
  /** Titre du classement (ex. "Top serveurs par joueurs en ligne"). */
  name: string;
  description: string;
  /** URLs absolues canoniques de la page et de l'accueil de la locale courante. */
  pageUrl: string;
  homeUrl: string;
  items: { rank: number; name: string; url: string }[];
  locale?: string;
}

/**
 * JSON-LD d'une page de classement : `CollectionPage` portant l'`ItemList` (l'ordre
 * exact et l'URL de chaque serveur classé) et le fil d'Ariane.
 */
export function RankingsStructuredData({
  name,
  description,
  pageUrl,
  homeUrl,
  items,
  locale,
}: Readonly<RankingsStructuredDataProps>) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": pageUrl,
        url: pageUrl,
        name,
        description,
        inLanguage: bcp47(locale),
        isPartOf: { "@id": `${homeUrl}#website` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        ...(items.length > 0 && {
          mainEntity: {
            "@type": "ItemList",
            name,
            numberOfItems: items.length,
            itemListOrder: "https://schema.org/ItemListOrderDescending",
            itemListElement: items.map(({ rank, name: serverName, url }) => ({
              "@type": "ListItem",
              position: rank,
              name: serverName,
              url,
            })),
          },
        }),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Minecraft Stats", item: homeUrl },
          { "@type": "ListItem", position: 2, name, item: pageUrl },
        ],
      },
    ],
  };

  return <JsonLd data={structuredData} />;
}
