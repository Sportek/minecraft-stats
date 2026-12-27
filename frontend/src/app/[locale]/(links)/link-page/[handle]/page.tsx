import BrandLogo from "@/components/brand-logo";
import { ThemeProvider } from "@/components/dark-mode/provider";
import { Block } from "@/components/link-page/blocks";
import { CanonicalHandleRedirect } from "@/components/link-page/canonical-handle-redirect";
import { ShareButton } from "@/components/link-page/share-button";
import { LinkPageStructuredData } from "@/components/link-page/structured-data";
import { getLinkPage } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { BRAND_LOGO } from "@/lib/brand";
import { resolveAssetUrl } from "@/lib/domain";
import { getOpenGraphLocales } from "@/lib/domain-server";
import { linkPageUrl, readableOn } from "@/lib/link-page";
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
  const accent = page.accentColor
    ? { "--color-accent": page.accentColor, "--color-accent-foreground": readableOn(page.accentColor) }
    : undefined;

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      forcedTheme={page.theme === "auto" ? undefined : page.theme}
      disableTransitionOnChange
    >
      {handle !== page.handle && <CanonicalHandleRedirect handle={page.handle} />}
      <LinkPageStructuredData page={page} />
      <div className="flex flex-1 flex-col bg-canvas text-foreground" style={accent as React.CSSProperties}>
        <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col gap-2.5 p-5">
          <div className="flex items-center justify-between">
            <BrandLogo size={20} />
            <ShareButton url={linkPageUrl(page)} title={page.displayName} />
          </div>

          <header className="flex flex-col items-center gap-2 pb-1 text-center">
            {page.avatarUrl ? (
              <Image
                src={resolveAssetUrl(page.avatarUrl)}
                alt=""
                width={96}
                height={96}
                priority
                className="size-24 rounded-[22px] object-cover"
              />
            ) : (
              <span className="flex size-24 items-center justify-center rounded-[22px] bg-accent text-4xl font-extrabold text-accent-foreground">
                {page.displayName.charAt(0).toUpperCase()}
              </span>
            )}
            <h1 className="mt-1 text-3xl font-bold tracking-tight">{page.displayName}</h1>
            {page.bio && <p className="whitespace-pre-line text-sm text-muted-foreground">{page.bio}</p>}
          </header>

          {page.blocks.map((block) => (
            <Block key={block.id} block={block} />
          ))}

          <footer className="mt-auto flex flex-col items-center gap-2 pt-4 text-xs text-muted-foreground">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-[13px] font-semibold text-foreground"
            >
              <Image src={BRAND_LOGO} alt="" width={16} height={16} />
              {t("createYours")}
            </Link>
            <Link href="/privacy" className="hover:underline">
              {t("privacy")}
            </Link>
          </footer>
        </main>
      </div>
    </ThemeProvider>
  );
}
