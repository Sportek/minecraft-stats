import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildAlternates, getOpenGraphLocales } from "@/lib/domain-server";
import { serverPath } from "@/lib/server-url";
import { getFilterOptions, getRanking, isRankingSort, RANKING_LIMIT, RANKING_SORTS } from "@/http/rankings";
import AdSlot from "@/components/ads/ad-slot";
import { RankingExplorer } from "@/components/rankings/explorer";
import { toRankingPage } from "@/components/rankings/server-row";
import { Link } from "@/i18n/navigation";
import type { Category, Language } from "@/types/server";
import { RankingsStructuredData } from "@/components/seo/structured-data";

// ISR : la page est régénérée au plus toutes les 10 min, aligné sur le cache backend.
export const revalidate = 600;

// Un tri inconnu doit répondre un vrai 404 : avec le loading.tsx, le `notFound()` du
// rendu arriverait après l'envoi du statut 200 (soft-404).
export const dynamicParams = false;

const OG_IMAGE = "/images/minecraft-stats/og-image.webp";

type Props = {
  params: Promise<{ locale: string; sort: string }>;
};

export function generateStaticParams() {
  return RANKING_SORTS.map((sort) => ({ sort }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, sort } = await params;
  if (!isRankingSort(sort)) {
    return {};
  }

  const { canonical, languages } = buildAlternates(locale, `/rankings/${sort}`);
  const t = await getTranslations({ locale, namespace: "Rankings" });
  const og = getOpenGraphLocales(locale);
  const title = t(`sections.${sort}.metaTitle`);
  const description = t(`sections.${sort}.metaDescription`);

  // `openGraph` et `twitter` remplacent ceux du layout racine au lieu de les
  // fusionner : on redonne donc site, locale et image, sinon la page les perd
  // (et hérite du titre d'accueil côté Twitter).
  return {
    title,
    description,
    keywords: t(`sections.${sort}.metaKeywords`),
    openGraph: {
      type: "website",
      siteName: "Minecraft Stats",
      title,
      description,
      url: canonical,
      locale: og.locale,
      alternateLocale: og.alternateLocale,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: title, type: "image/webp" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE],
      creator: "@MinecraftStats",
    },
    alternates: { canonical, languages },
  };
}

const Ranking = async ({ params }: Props) => {
  const { locale, sort } = await params;
  setRequestLocale(locale);
  if (!isRankingSort(sort)) {
    notFound();
  }

  const t = await getTranslations("Rankings");

  const [initial, [categories, languages]] = await Promise.all([
    getRanking(sort, RANKING_LIMIT)
      .then(toRankingPage)
      .catch(() => null),
    getFilterOptions().catch((): [Category[], Language[]] => [[], []]),
  ]);

  const title = t(`sections.${sort}.title`);

  return (
    <>
      <RankingsStructuredData
        name={title}
        description={t(`sections.${sort}.metaDescription`)}
        pageUrl={buildAlternates(locale, `/rankings/${sort}`).canonical}
        homeUrl={buildAlternates(locale).canonical}
        items={(initial?.rows ?? []).map((row, i) => ({
          rank: i + 1,
          name: row.name,
          url: buildAlternates(locale, serverPath(row.id, row.name)).canonical,
        }))}
        locale={locale}
      />

      <p className="text-sm text-ink-muted">
        <Link href="/" className="underline underline-offset-3 hover:text-ink">
          {t("breadcrumb.home")}
        </Link>{" "}
        / <b className="text-ink">{t("breadcrumb.servers")}</b>
      </p>
      <div className="space-y-2">
        <h1 className="text-[clamp(26px,4vw,38px)] leading-tight font-extrabold tracking-tight text-balance">{title}</h1>
        <p className="max-w-[75ch] text-ink-muted">{t(`sections.${sort}.description`)}</p>
      </div>

      <RankingExplorer sort={sort} initial={initial} categories={categories} languages={languages} />

      <AdSlot placement="rankings" />

      <section className="space-y-1.5 pt-4">
        <h2 className="text-[21px] font-bold tracking-tight">{t("aboutTitle")}</h2>
        <p className="max-w-[85ch] text-[15.5px] text-ink-muted">{t(`sections.${sort}.about`)}</p>
      </section>
    </>
  );
};

export default Ranking;
