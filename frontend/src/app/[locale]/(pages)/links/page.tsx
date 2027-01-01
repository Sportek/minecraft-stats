import { ClaimHandleForm } from "@/components/creators/claim-handle-form";
import { CreatorCard } from "@/components/creators/creator-card";
import { PageTitle, SectionTitle } from "@/components/content/headings";
import { ruleClass } from "@/components/serveur/page/panel";
import { FaqStructuredData } from "@/components/seo/structured-data";
import { FaqList } from "@/components/ui/faq-list";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/page-metadata";

import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const revalidate = 300;

// Rendered on first visit: the image build runs before the API it needs is deployed.
export function generateStaticParams() {
  return [];
}

const FEATURES = [
  { key: "server", icon: "tracked-servers" },
  { key: "stats", icon: "chart" },
  { key: "directory", icon: "online-players" },
] as const;
const EXAMPLES = 3;
const QUESTIONS = ["free", "who", "tracking", "indexing"] as const;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Creators.links" });
  return pageMetadata({ locale, path: "/links", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function LinksLandingPage({ params }: Props) {
  setRequestLocale((await params).locale);
  const examples = await getCreators({ limit: EXAMPLES });
  if (!examples) notFound();
  const t = await getTranslations("Creators.links");
  const questions = QUESTIONS.map((question) => ({
    question: t(`faq.${question}.question`),
    answer: t(`faq.${question}.answer`),
  }));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 py-10 sm:gap-12 md:py-14">
      <section className="flex flex-col items-center gap-4 text-center">
        <PageTitle className="max-w-2xl md:text-5xl">{t("title")}</PageTitle>
        <p className="max-w-md text-ink-muted">{t("intro")}</p>
        <ClaimHandleForm />
      </section>

      <ul className="grid gap-6 border-b border-line pb-8 max-sm:border-b-2 sm:pb-10 md:grid-cols-3">
        {FEATURES.map(({ key, icon }) => (
          <li key={key} className="flex items-center gap-3">
            <Image src={`/images/icons/${icon}.webp`} alt="" width={40} height={40} className="size-10 shrink-0" />
            <div>
              <h2 className="text-sm font-bold">{t(`features.${key}.title`)}</h2>
              <p className="text-sm text-ink-muted">{t(`features.${key}.text`)}</p>
            </div>
          </li>
        ))}
      </ul>

      {examples.length > 0 && (
        <section>
          <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-3">
            <SectionTitle className="mb-0 max-sm:mb-0">{t("examples")}</SectionTitle>
            <Link href="/creators" className="text-sm font-semibold text-data underline underline-offset-4">
              {t("allCreators")}
            </Link>
          </div>
          <ul className="grid gap-4 md:grid-cols-3">
            {examples.map((creator) => (
              <li key={creator.handle} className="min-w-0">
                <CreatorCard creator={creator} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={ruleClass}>
        <SectionTitle>{t("faqTitle")}</SectionTitle>
        <FaqStructuredData items={questions} />
        <FaqList items={questions} />
      </section>
    </main>
  );
}
