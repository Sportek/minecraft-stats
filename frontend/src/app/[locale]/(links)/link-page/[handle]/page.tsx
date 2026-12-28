import BrandLogo from "@/components/brand-logo";
import { ThemeProvider } from "@/components/dark-mode/provider";
import { Block } from "@/components/link-page/blocks";
import { CanonicalHandleRedirect } from "@/components/link-page/canonical-handle-redirect";
import { LinkTracker } from "@/components/link-page/link-tracker";
import { ReportButton } from "@/components/link-page/report-button";
import { ShareButton } from "@/components/link-page/share-button";
import { PageHeader } from "@/components/link-page/page-header";
import { ServerBlock } from "@/components/link-page/server-block";
import { LinkPageStructuredData } from "@/components/link-page/structured-data";
import { getLinkPage } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { BRAND_LOGO } from "@/lib/brand";
import { resolveAssetUrl } from "@/lib/domain";
import { getOpenGraphLocales } from "@/lib/domain-server";
import { accentStyle, linkPageShareUrl, linkPageUrl } from "@/lib/link-page";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { notFound } from "next/navigation";

interface Props {
  params: Promise<{ locale: string; handle: string }>;
}

export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const page = await getLinkPage(handle);
  if (!page) return { robots: { index: false } };

  const t = await getTranslations({ locale: page.locale, namespace: "Links" });
  const description = page.bio ?? t("metaDescription", { name: page.displayName });
  const url = linkPageUrl(page);
  const title = `${page.displayName} (@${page.handle})`;

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: page.indexable === false ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "profile",
      siteName: "Minecraft Stats",
      title,
      description,
      url,
      locale: getOpenGraphLocales(page.locale).locale,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function LinkPagePage({ params }: Props) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const page = await getLinkPage(handle);
  if (!page) notFound();

  const t = await getTranslations("Links");

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      forcedTheme={page.theme === "auto" ? undefined : page.theme}
      disableTransitionOnChange
    >
      {handle === page.handle ? (
        <LinkTracker handle={page.handle} />
      ) : (
        <CanonicalHandleRedirect handle={page.handle} />
      )}
      <LinkPageStructuredData page={page} />
      <div className="flex flex-1 flex-col bg-canvas text-foreground" style={accentStyle(page.accentColor)}>
        <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-2.5 p-5">
          <div className="flex items-center justify-between">
            <BrandLogo size={20} />
            <ShareButton url={linkPageShareUrl(page)} title={page.displayName} />
          </div>

          <PageHeader page={page} />

          {page.blocks.map((block) => (
            <Block key={block.id} block={block} serverBlock={ServerBlock} />
          ))}

          <footer className="mt-auto flex flex-col items-center gap-2 pt-4 text-xs text-muted-foreground">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-[13px] font-semibold text-foreground"
            >
              <Image src={BRAND_LOGO} alt="" width={16} height={16} />
              {t("createYours")}
            </Link>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:underline">
                {t("privacy")}
              </Link>
              <ReportButton handle={page.handle} />
            </div>
          </footer>
        </main>
      </div>
    </ThemeProvider>
  );
}
