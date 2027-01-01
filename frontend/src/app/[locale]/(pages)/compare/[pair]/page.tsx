import { CompareView, CopyLinkButton } from "@/components/compare/compare-view";
import { PopularComparisons } from "@/components/compare/popular-comparisons";
import { toRankingPage } from "@/components/rankings/server-row";
import { getRanking, getServersByIds } from "@/http/rankings";
import { getPathname, Link } from "@/i18n/navigation";
import { comparePath, parseCompareIds } from "@/lib/compare-url";
import { BreadcrumbStructuredData } from "@/components/seo/structured-data";
import { pageMetadata } from "@/lib/page-metadata";
import { isServerIndexable } from "@/lib/server-url";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";

export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

type Props = Readonly<{ params: Promise<{ locale: string; pair: string }> }>;

// One call whatever the number of servers: the API allows few per minute to each caller.
const getEntries = cache(async (pair: string) => {
  const ids = parseCompareIds(pair);
  if (!ids) notFound();
  const { data } = await getServersByIds(ids, { revalidate });
  return ids.map((id) => {
    // Unknown or hidden server: there is nothing to compare at this address.
    const entry = data.find(({ server }) => server.id === id) ?? notFound();
    return { server: entry.server, categories: entry.categories, growthStat: entry.growthStat };
  });
});

// One address per comparison whatever the order, so both orders count as one page.
const canonicalPath = (entries: { server: { id: number; name: string } }[]) =>
  comparePath(entries.map(({ server }) => server).sort((a, b) => a.id - b.id));

const getTitle = async (names: string[]) => {
  const [t, format] = await Promise.all([getTranslations("Compare"), getFormatter()]);
  return names.length === 1 ? names[0] : t("question", { names: format.list(names, { type: "disjunction" }) });
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, pair } = await params;
  setRequestLocale(locale);
  const entries = await getEntries(pair);
  const t = await getTranslations("Compare.meta");
  const names = entries.map(({ server }) => server.name);
  const list = (await getFormatter()).list(names, { type: "conjunction" });
  const isIndexable = entries.length === 2 && entries.every(({ server }) => isServerIndexable(server.lastStatsAt));

  return {
    ...pageMetadata({
      locale,
      path: canonicalPath(entries),
      title: t("pairTitle", { names: await getTitle(names) }),
      description: t("pairDescription", { names: list }),
    }),
    ...(!isIndexable && { robots: { index: false, follow: true } }),
  };
}

export default async function ComparisonPage({ params }: Props) {
  const { locale, pair } = await params;
  setRequestLocale(locale);
  const [entries, popular, t] = await Promise.all([
    getEntries(pair),
    getRanking("players", 8).then(toRankingPage).catch(() => null),
    getTranslations("Compare.view"),
  ]);
  // One spelling per comparison, so a made-up slug does not fill the page cache.
  const path = comparePath(entries.map(({ server }) => server));
  if (path !== `/compare/${pair}`) permanentRedirect(getPathname({ href: path, locale }));
  const title = await getTitle(entries.map(({ server }) => server.name));

  return (
    <main className="flex-1 space-y-8 pt-4 pb-10 sm:space-y-6 sm:py-6">
      <BreadcrumbStructuredData
        locale={locale}
        items={[
          { name: t("home"), path: "" },
          { name: t("compare"), path: "/compare" },
          { name: title, path: canonicalPath(entries) },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:mb-4">
        <nav aria-label={t("breadcrumbAria")} className="flex items-center gap-2 text-sm text-ink-muted">
          <Link href="/" className="underline underline-offset-2 hover:text-ink">
            {t("home")}
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/compare" className="font-semibold text-ink underline-offset-2 hover:underline">
            {t("compare")}
          </Link>
        </nav>
        <CopyLinkButton />
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight break-words max-sm:mb-5 sm:text-4xl">{title}</h1>
      <CompareView key={pair} entries={entries} />
      <PopularComparisons servers={popular?.rows ?? []} />
    </main>
  );
}
