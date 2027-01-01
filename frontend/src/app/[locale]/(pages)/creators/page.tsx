import { cn } from "@/lib/utils";
import { groupClass } from "@/components/serveur/page/panel";
import { CreatorsDirectory } from "@/components/creators/creators-directory";
import { PageTitle, SectionTitle } from "@/components/content/headings";
import { BlockButton } from "@/components/ui/block-button";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const revalidate = 300;

// Rendered on first visit: the image build runs before the API it needs is deployed.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Creators.directory" });
  return pageMetadata({ locale, path: "/creators", title: t("metaTitle"), description: t("metaDescription") });
}

export default async function CreatorsPage({ params }: Props) {
  setRequestLocale((await params).locale);
  const creators = await getCreators();
  if (!creators) notFound();
  const t = await getTranslations("Creators.directory");
  const listed = creators.filter((creator) => creator.listed);
  const createButton = (
    <BlockButton asChild className="max-sm:w-full">
      <Link href="/links">{t("createYours")}</Link>
    </BlockButton>
  );

  return (
    <main className="flex w-full flex-1 flex-col gap-6 pt-8 pb-10 sm:pb-8 md:py-12">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <PageTitle>{t("title")}</PageTitle>
          <p className="mt-2 max-w-xl text-ink-muted">{t("intro")}</p>
        </div>
        {listed.length > 0 && <div className="shrink-0">{createButton}</div>}
      </section>

      {listed.length > 0 ? (
        <CreatorsDirectory creators={listed} />
      ) : (
        <section className={cn(groupClass, "flex flex-col items-center gap-4 py-16 text-center sm:px-6")}>
          <div>
            <SectionTitle className="mb-1 max-sm:mb-1">{t("emptyTitle")}</SectionTitle>
            <p className="max-w-md text-sm text-ink-muted">{t("emptyText")}</p>
          </div>
          {createButton}
        </section>
      )}
    </main>
  );
}
