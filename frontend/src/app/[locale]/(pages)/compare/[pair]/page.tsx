import { CompareView, CopyLinkButton } from "@/components/compare/compare-view";
import { PopularComparisons } from "@/components/compare/popular-comparisons";
import { toRankingPage } from "@/components/rankings/server-row";
import { getRanking } from "@/http/rankings";
import { getServer } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { comparePath, parseCompareIds } from "@/lib/compare-url";
import { buildAlternates } from "@/lib/domain-server";
import { isServerIndexable } from "@/lib/server-url";
import { HttpError } from "@/app/_cheatcode";
import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";

export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

type Props = Readonly<{ params: Promise<{ locale: string; pair: string }> }>;

const getEntry = cache(async (id: number) => {
  try {
    const { server, categories, growthStat } = await getServer(id, { revalidate });
    return { server, categories, growthStat };
  } catch (error) {
    // Unknown or hidden server: there is nothing to compare at this address.
    if (error instanceof HttpError && (error.status === 404 || error.status === 410)) notFound();
    throw error;
  }
});

const getEntries = async (pair: string) => {
  const ids = parseCompareIds(pair);
  if (!ids) notFound();
  return Promise.all(ids.map(getEntry));
};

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
  // One address per pair whatever the order, so both orders count as one page.
  const canonical = comparePath(entries.map(({ server }) => server).sort((a, b) => a.id - b.id));
  const isIndexable = entries.length === 2 && entries.every(({ server }) => isServerIndexable(server.lastStatsAt));

  return {
    title: t("pairTitle", { names: await getTitle(names) }),
    description: t("pairDescription", { names: list }),
    alternates: buildAlternates(locale, canonical),
    robots: isIndexable ? undefined : { index: false, follow: true },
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
  const title = await getTitle(entries.map(({ server }) => server.name));

  return (
    <main className="flex-1 space-y-4 py-4 sm:space-y-6 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
      <h1 className="text-3xl font-extrabold tracking-tight break-words sm:text-4xl">{title}</h1>
      <CompareView key={pair} entries={entries} />
      <PopularComparisons servers={popular?.rows ?? []} />
    </main>
  );
}
