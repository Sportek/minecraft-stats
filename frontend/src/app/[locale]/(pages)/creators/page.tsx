import { CreatorsDirectory } from "@/components/creators/creators-directory";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { buildAlternates } from "@/lib/domain-server";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Creators.directory" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: buildAlternates(locale, "/creators"),
  };
}

export default async function CreatorsPage({ params }: Props) {
  setRequestLocale((await params).locale);
  const creators = await getCreators();
  if (!creators) notFound();
  const t = await getTranslations("Creators.directory");

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 py-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
        <Link href="/links" className="text-sm font-semibold text-accent hover:underline">
          {t("createYours")}
        </Link>
      </header>
      <CreatorsDirectory creators={creators.filter((creator) => creator.listed)} />
    </main>
  );
}
