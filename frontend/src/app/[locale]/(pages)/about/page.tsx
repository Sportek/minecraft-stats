import { Metadata } from "next";
import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { buildAlternates } from "@/lib/domain-server";
import { PageTitle, SectionTitle } from "@/components/content/headings";
import { getWebsiteStats } from "@/http/server";
import { cn } from "@/lib/utils";
import { ogImage } from "@/lib/og/image";

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> => {
  const { locale } = await params;
  const { canonical, languages } = buildAlternates(locale, "/about");
  const t = await getTranslations({ locale, namespace: "StaticPages" });

  return {
    title: t("about.meta.title"),
    description: t("about.meta.description"),
    keywords: t("about.meta.keywords"),
    openGraph: {
      title: t("about.meta.ogTitle"),
      images: [ogImage(locale, "site", "Minecraft Stats")],
      description: t("about.meta.ogDescription"),
      type: "website",
      url: canonical,
    },
    alternates: {
      canonical,
      languages,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
};

const PRINCIPLES = [
  { key: "sameMethod", icon: "compare" },
  { key: "noPaidRank", icon: "moderation" },
  { key: "labelledAds", icon: "advertising" },
] as const;

const DATA_PATH = [
  { key: "ping", icon: "tracked-servers" },
  { key: "count", icon: "online-players" },
  { key: "chart", icon: "chart" },
  { key: "rank", icon: "records" },
] as const;

const FIGURES = [
  { key: "totalServers", icon: "tracked-servers", color: "bg-(--block-blue) text-(--block-on-color) [--top:var(--block-blue-highlight)] [--bottom:var(--block-blue-shade)]" },
  { key: "playersOnline", icon: "online-players", color: "bg-(--block-green) text-(--block-on-color) [--top:var(--block-green-highlight)] [--bottom:var(--block-green-shade)]" },
  { key: "totalRecords", icon: "records", color: "bg-(--medal-gold) text-(--medal-gold-ink) [--top:var(--medal-gold-light)] [--bottom:var(--medal-gold-shade)]" },
] as const;

const PixelIcon = ({ name, className }: { name: string; className?: string }) => (
  <Image src={`/images/icons/${name}.webp`} alt="" width={40} height={40} className={cn("size-10", className)} />
);

const About = async ({ params }: { params: Promise<{ locale: string }> }) => {
  setRequestLocale((await params).locale);
  const [t, format, stats] = await Promise.all([getTranslations("StaticPages.about"), getFormatter(), getWebsiteStats().catch(() => null)]);

  return (
    <main className="w-full flex-1 py-8 md:py-10">
      <div className="text-center">
        <PageTitle>{t("title")}</PageTitle>
        <p className="mx-auto mt-3 max-w-[36ch] text-xl leading-snug font-semibold tracking-tight text-balance text-ink md:text-[27px]">
          {t("lead")}
        </p>
      </div>

      <ul className="mt-7 grid gap-3 md:grid-cols-3 md:gap-[18px]">
        {PRINCIPLES.map(({ key, icon }) => (
          <li key={key} className="flex gap-3.5 rounded-lg border border-line bg-tile p-4 md:flex-col md:p-6">
            <PixelIcon name={icon} className="shrink-0" />
            <div>
              <h2 className="text-lg font-bold tracking-tight text-ink">{t(`principles.${key}.title`)}</h2>
              <p className="mt-1 text-[15px] text-ink-muted">{t(`principles.${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>

      <SectionTitle className="mt-10">{t("path.title")}</SectionTitle>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-[18px]">
        {DATA_PATH.map(({ key, icon }) => (
          <li
            key={key}
            className="group relative flex gap-3.5 lg:block [&:not(:last-child)]:lg:after:absolute [&:not(:last-child)]:lg:after:top-6 [&:not(:last-child)]:lg:after:right-1 [&:not(:last-child)]:lg:after:left-16 [&:not(:last-child)]:lg:after:h-1.5 [&:not(:last-child)]:lg:after:bg-[repeating-linear-gradient(90deg,var(--line)_0_6px,transparent_6px_12px)]"
          >
            <PixelIcon name={icon} className="shrink-0 lg:mb-3 lg:size-13" />
            <div>
              <h3 className="text-[17px] leading-tight font-bold tracking-tight text-ink">{t(`path.${key}.title`)}</h3>
              <p className="mt-1 text-[15px] text-ink-muted">{t(`path.${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>

      {stats && (
        <>
          <SectionTitle className="mt-10">{t("figures.title")}</SectionTitle>
          <dl className="grid grid-cols-3 gap-2 md:gap-3.5">
            {FIGURES.map(({ key, icon, color }) => (
              <div
                key={key}
                className={cn(
                  "flex min-w-0 items-center gap-3.5 rounded-md border-[3px] border-navy px-2.5 pt-3 pb-4 shadow-[inset_0_5px_var(--top),inset_0_-8px_var(--bottom)] md:px-[18px]",
                  color
                )}
              >
                <PixelIcon name={icon} className="hidden shrink-0 md:block" />
                <div className="flex min-w-0 flex-col-reverse">
                  <dt className="text-xs font-semibold wrap-break-word md:text-sm">{t(`figures.${key}`)}</dt>
                  <dd className="text-lg font-extrabold tracking-tight tabular-nums md:text-[28px]">
                    {format.number(stats[key], key === "totalRecords" ? { notation: "compact", maximumFractionDigits: 1 } : {})}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </>
      )}
    </main>
  );
};

export default About;
