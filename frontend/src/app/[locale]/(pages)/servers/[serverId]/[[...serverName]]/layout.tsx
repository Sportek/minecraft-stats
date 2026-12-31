import { HttpError } from "@/app/_cheatcode";
import { ServerCreators } from "@/components/creators/server-creators";
import { translateCategory } from "@/components/rankings/categories";
import { CreatorsProvider } from "@/components/serveur/page/creators-slot";
import { getServer } from "@/http/server";
import { getLastStat } from "@/utils/stats";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { buildAlternates, getOpenGraphLocales } from "@/lib/domain-server";
import { IS_STAGING } from "@/lib/brand";
import { ogImage } from "@/lib/og/image";
import { isServerIndexable, serverPath } from "@/lib/server-url";
import { getPathname } from "@/i18n/navigation";
import { permanentRedirect } from "next/navigation";

// ISR — la metadata (OG, title, description) est rebuild toutes les 10 minutes
// au lieu d'être re-fetched à chaque requête (P.4.3 ; remplace force-dynamic).
export const revalidate = 600;

// Empty list = no server is prerendered at build time, but each one is cached on its
// first visit and then revalidated (ISR). Without it, a dynamic segment is rendered
// on every request.
export function generateStaticParams() {
  return [];
}

export const generateMetadata = async (props: {
  params: Promise<{ locale: string; serverId: string; serverName: string[] }>;
}): Promise<Metadata> => {
  const params = await props.params;
  const t = await getTranslations({ locale: params.locale, namespace: "Servers" });
  const tCategories = await getTranslations({ locale: params.locale, namespace: "Rankings.categories" });
  const tFilters = await getTranslations({ locale: params.locale, namespace: "Rankings.filters" });
  try {
    const server = await getServer(Number(params.serverId));
    const lastStat = getLastStat(server.stats);
    const playerCount = lastStat?.playerCount ?? 0;
    const categoryLabels = server.categories.map((c) => translateCategory(tCategories, c.name));
    const categories = categoryLabels.join(", ");
    const languageNames = new Intl.DisplayNames([params.locale], { type: "language", fallback: "none" });
    const languages = server.server.languages.map((l) => (l.code === "other" ? tFilters("otherLanguage") : (languageNames.of(l.code) ?? l.name))).join(", ");

    // Dead servers (no successful ping for a month) are thin pages Google drops as
    // "crawled, currently not indexed". Tell it explicitly rather than letting it guess.
    const indexable = !IS_STAGING && isServerIndexable(server.server.lastStatsAt);

    const title = t("meta.title", { name: server.server.name });
    const image = ogImage(params.locale, `servers/${server.server.id}`, server.server.name);
    const description = t("meta.description", {
      name: server.server.name,
      categories,
      playerCount,
      languages,
    });

    const { canonical, languages: alternateLanguages } = buildAlternates(
      params.locale,
      serverPath(server.server.id, server.server.name),
    );
    const og = getOpenGraphLocales(params.locale);

    return {
      title,
      description,
      keywords: [server.server.name, ...categoryLabels, t("meta.keywords")].join(", "),
      authors: [{ name: "Minecraft Stats" }],
      openGraph: {
        title,
        description,
        type: "website",
        url: canonical,
        images: [image],
        siteName: "Minecraft Stats",
        locale: og.locale,
        alternateLocale: og.alternateLocale,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
        creator: "@MinecraftStats",
      },
      alternates: {
        canonical,
        languages: alternateLanguages,
      },
      robots: {
        index: indexable,
        follow: true,
        googleBot: {
          index: indexable,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
    };
  } catch (error) {
    // Seul un vrai 404 (ou un 410 : serveur masqué par son propriétaire) doit
    // figer le titre dédié + noindex dans le cache ISR (revalidate 600). Sur une
    // erreur transitoire (429, 5xx, timeout), on hérite des metadata parentes
    // pour ne pas désindexer un serveur valide pendant 10 minutes.
    const status = error instanceof HttpError ? error.status : null;
    if (status !== 404 && status !== 410) {
      console.error("generateMetadata: échec inattendu", error);
      return {};
    }
    const title = status === 410 ? t("meta.hiddenTitle") : t("meta.notFoundTitle");
    const description = status === 410 ? t("meta.hiddenDescription") : t("meta.notFoundDescription");
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        siteName: "Minecraft Stats",
      },
      robots: {
        index: false,
        follow: true,
      },
    };
  }
};

const Layout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; serverId: string; serverName?: string[] }>;
}) => {
  const { locale, serverId, serverName } = await params;
  setRequestLocale(locale);

  // The slug after the id is purely cosmetic — the page only reads serverId — so
  // every spelling (raw display name, wrong slug, missing slug) serves identical
  // content. Collapse them onto the canonical slug with a permanent (308) redirect
  // so Google transfers signals and stops bucketing the variants as
  // "duplicate without user-selected canonical".
  let canonicalPath: string | null = null;
  try {
    const { server } = await getServer(Number(serverId));
    canonicalPath = serverPath(server.id, server.name);
  } catch {
    // Unknown/unreachable server — let the client page render its not-found state.
  }

  if (canonicalPath) {
    const requestedPath = `/servers/${serverId}${serverName?.length ? `/${serverName.join("/")}` : ""}`;
    if (requestedPath !== canonicalPath) {
      // getPathname re-adds the locale prefix (as-needed) that permanentRedirect needs.
      permanentRedirect(getPathname({ href: canonicalPath, locale }));
    }
  }

  return (
    <CreatorsProvider creators={canonicalPath && <ServerCreators serverId={Number(serverId)} />}>{children}</CreatorsProvider>
  );
};

export default Layout;
