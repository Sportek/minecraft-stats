import { PublicMessages } from "@/i18n/client-messages";
import { routing } from "@/i18n/routing";
import { BRAND_ENV, BRAND_FAVICON, BRAND_LOGO, IS_STAGING } from "@/lib/brand";
import { CONSENT_SCRIPT } from "@/lib/consent-storage";
import { DOMAIN_CONFIG } from "@/lib/domain";
import { getOpenGraphLocales, localeOrigin } from "@/lib/domain-server";
import { ogImage } from "@/lib/og/image";
import { THEME_SCRIPT } from "@/lib/theme-script";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import "../globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  fallback: ["sans-serif"],
  weight: ["400", "500", "700"],
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Each domain proves ownership with its own Search Console token. Emitting all of
// them keeps the layout independent of the request host — reading the host via
// headers() made every page under [locale] dynamic, defeating ISR.
const GOOGLE_SITE_VERIFICATIONS = [...new Set(Object.values(DOMAIN_CONFIG).map((domain) => domain.googleSearchId))];

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> => {
  const { locale } = await params;
  // Canonical/hreflang are path-specific, so each page declares its own `alternates`
  // (see buildAlternates): the layout no longer knows the request path.
  const origin = localeOrigin(locale);
  const og = getOpenGraphLocales(locale);
  const t = await getTranslations({ locale, namespace: "Home" });

  return {
    metadataBase: new URL(origin),
    title: {
      template: "%s | Minecraft Stats",
      default: t("meta.title"),
    },
    description: t("meta.description"),
    authors: [{ name: "Sportek | Gabriel Landry" }],
    creator: "Sportek | Gabriel Landry",
    publisher: "Minecraft Stats",
    category: "Gaming",
    applicationName: "Minecraft Stats",
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      type: "website",
      siteName: "Minecraft Stats",
      title: t("meta.title"),
      description: t("meta.description"),
      images: [ogImage(locale, "site", "Minecraft Stats")],
      locale: og.locale,
      alternateLocale: og.alternateLocale,
    },
    twitter: {
      card: "summary_large_image",
      title: t("meta.title"),
      description: t("meta.description"),
      images: [ogImage(locale, "site", "Minecraft Stats")],
      creator: "@MinecraftStats",
    },
    robots: {
      index: !IS_STAGING,
      follow: !IS_STAGING,
      googleBot: {
        index: !IS_STAGING,
        follow: !IS_STAGING,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: {
      types: {
        "application/rss+xml": `${origin}/feed.xml`,
      },
    },
    verification: {
      google: GOOGLE_SITE_VERIFICATIONS,
    },
  };
};

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enables static rendering for this layout and its children.
  setRequestLocale(locale);

  return (
    <html lang={locale} data-env={BRAND_ENV} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
        <link rel="icon" href={BRAND_FAVICON} sizes="any" />
        <link rel="apple-touch-icon" href={BRAND_LOGO} />
      </head>
      <body className={cn(inter.className, "h-full min-h-screen w-full flex flex-col")}>
        <PublicMessages>
          {children}
        </PublicMessages>
      </body>
    </html>
  );
}
