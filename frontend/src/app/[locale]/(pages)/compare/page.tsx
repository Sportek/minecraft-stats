import AdSlot from "@/components/ads/ad-slot";
import { ComparePicker } from "@/components/compare/compare-picker";
import { PopularComparisons } from "@/components/compare/popular-comparisons";
import { toRankingPage } from "@/components/rankings/server-row";
import { getRanking } from "@/http/rankings";
import { buildAlternates } from "@/lib/domain-server";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

export const revalidate = 600;

type Props = Readonly<{ params: Promise<{ locale: string }> }>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Compare.meta");
  return { title: t("title"), description: t("description"), alternates: buildAlternates(locale, "/compare") };
}

export default async function ComparePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [popular, t] = await Promise.all([
    getRanking("players", 8).then(toRankingPage).catch(() => null),
    getTranslations("Compare.empty"),
  ]);

  return (
    <main className="flex-1 space-y-4 py-4 sm:space-y-6 sm:py-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("title")}</h1>
      <section className="space-y-3 rounded-lg bg-sky p-4 sm:p-6">
        <p>{t("text")}</p>
        <ComparePicker />
      </section>
      <AdSlot placement="compare" />
      <PopularComparisons servers={popular?.rows ?? []} />
    </main>
  );
}
