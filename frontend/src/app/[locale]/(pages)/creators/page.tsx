import { CreatorsDirectory } from "@/components/creators/creators-directory";
import { Button } from "@/components/ui/button";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { buildAlternates } from "@/lib/domain-server";
import { Users } from "lucide-react";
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
  const listed = creators.filter((creator) => creator.listed);
  const createButton = (
    <Button asChild variant="accent" size="lg" className="px-5 font-semibold">
      <Link href="/links">{t("createYours")}</Link>
    </Button>
  );

  return (
    <main className="flex w-full flex-1 flex-col gap-8 pb-16">
      <section className="flex flex-col gap-6 pt-10 md:flex-row md:items-end md:justify-between md:pt-14">
        <div>
          <h1 className="text-3xl font-extrabold leading-[1.08] tracking-tight text-balance text-foreground sm:text-4xl md:text-5xl">
            {t.rich("title", { accent: (chunks) => <span className="text-accent">{chunks}</span> })}
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">{t("intro")}</p>
        </div>
        {listed.length > 0 && <div className="shrink-0">{createButton}</div>}
      </section>

      {listed.length > 0 ? (
        <CreatorsDirectory creators={listed} />
      ) : (
        <section className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <Users className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">{t("emptyTitle")}</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">{t("emptyText")}</p>
          </div>
          {createButton}
        </section>
      )}
    </main>
  );
}
