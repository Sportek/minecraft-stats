import { ClaimHandleForm } from "@/components/creators/claim-handle-form";
import { CreatorCard } from "@/components/creators/creator-card";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { buildAlternates } from "@/lib/domain-server";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const revalidate = 300;

const FEATURES = ["blocks", "server", "stats"] as const;
const QUESTIONS = ["free", "who", "tracking", "indexing"] as const;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Creators.links" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: buildAlternates(locale, "/links"),
  };
}

export default async function LinksLandingPage({ params }: Props) {
  setRequestLocale((await params).locale);
  const creators = await getCreators();
  if (!creators) notFound();
  const t = await getTranslations("Creators.links");
  const examples = creators.filter((creator) => creator.listed).slice(0, 4);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-12 py-10">
      <header className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">{t("intro")}</p>
        <ClaimHandleForm />
      </header>

      <ul className="grid gap-3 md:grid-cols-3">
        {FEATURES.map((feature) => (
          <li key={feature} className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">{t(`features.${feature}.title`)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(`features.${feature}.text`)}</p>
          </li>
        ))}
      </ul>

      {examples.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold tracking-tight">{t("examples")}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {examples.map((creator) => (
              <li key={creator.handle}>
                <CreatorCard creator={creator} />
              </li>
            ))}
          </ul>
          <Link href="/creators" className="text-sm font-semibold text-accent hover:underline">
            {t("allCreators")}
          </Link>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">{t("faqTitle")}</h2>
        {QUESTIONS.map((question) => (
          <div key={question}>
            <h3 className="font-semibold">{t(`faq.${question}.question`)}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t(`faq.${question}.answer`)}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
