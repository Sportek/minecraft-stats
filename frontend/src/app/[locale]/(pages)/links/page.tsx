import { ClaimHandleForm } from "@/components/creators/claim-handle-form";
import { CreatorCard } from "@/components/creators/creator-card";
import { LinkPagePreview } from "@/components/creators/link-page-preview";
import { Button } from "@/components/ui/button";
import { getCreators } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { buildAlternates } from "@/lib/domain-server";
import { BarChart3, Blocks, Check, Radio } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

export const revalidate = 300;

// Rendered on first visit: the image build runs before the API it needs is deployed.
export function generateStaticParams() {
  return [];
}

const PERKS = ["free", "noAds", "open"] as const;
const FEATURES = [
  { key: "blocks", Icon: Blocks },
  { key: "server", Icon: Radio },
  { key: "stats", Icon: BarChart3 },
] as const;
const STEPS = ["address", "links", "share"] as const;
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
  const examples = creators.filter((creator) => creator.listed).slice(0, 3);

  return (
    <main className="flex w-full flex-1 flex-col gap-16 pb-16">
      <section className="grid items-center gap-12 pt-10 md:pt-14 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-balance text-foreground md:text-5xl">
            {t.rich("title", { accent: (chunks) => <span className="text-accent">{chunks}</span> })}
          </h1>
          <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">{t("intro")}</p>
          <div className="mt-8">
            <ClaimHandleForm />
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-center gap-1.5">
                <Check className="size-4 text-accent" aria-hidden="true" />
                {t(`perks.${perk}`)}
              </li>
            ))}
          </ul>
        </div>
        <LinkPagePreview />
      </section>

      <ul className="grid gap-4 md:grid-cols-3">
        {FEATURES.map(({ key, Icon }) => (
          <li key={key} className="rounded-xl border border-border bg-card p-6 shadow-xs">
            <span className="flex size-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold tracking-tight">{t(`features.${key}.title`)}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(`features.${key}.text`)}</p>
          </li>
        ))}
      </ul>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">{t("stepsTitle")}</h2>
        <ol className="grid divide-y divide-border rounded-xl border border-border bg-card md:grid-cols-3 md:divide-x md:divide-y-0">
          {STEPS.map((step, index) => (
            <li key={step} className="px-6 py-5">
              <span className="text-2xl font-extrabold text-accent">{index + 1}</span>
              <h3 className="mt-2 text-sm font-semibold">{t(`steps.${step}.title`)}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{t(`steps.${step}.text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {examples.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">{t("examples")}</h2>
            <Link href="/creators" className="text-sm font-semibold text-accent hover:underline">
              {t("allCreators")}
            </Link>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {examples.map((creator) => (
              <li key={creator.handle}>
                <CreatorCard creator={creator} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-border bg-card text-card-foreground shadow-xs">
        <h2 className="border-b border-border px-6 py-5 text-lg font-semibold tracking-tight">{t("faqTitle")}</h2>
        <div className="divide-y divide-border">
          {QUESTIONS.map((question) => (
            <details key={question} className="group px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
                <span>{t(`faq.${question}.question`)}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-lg font-semibold leading-none text-accent transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-muted-foreground">{t(`faq.${question}.answer`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border border-accent/40 bg-accent/10 px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{t("closing.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("closing.text")}</p>
        </div>
        <Button asChild variant="accent" size="lg" className="px-5 font-semibold">
          <Link href="/account/links">{t("claim")}</Link>
        </Button>
      </section>
    </main>
  );
}
