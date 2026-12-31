import { ServerCreators } from "@/components/creators/server-creators";
import { translateCategory } from "@/components/rankings/categories";
import { CreatorsProvider } from "@/components/serveur/page/creators-slot";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { IS_STAGING } from "@/lib/brand";
import { pageMetadata } from "@/lib/page-metadata";
import { isServerIndexable, serverPath } from "@/lib/server-url";
import { getPathname } from "@/i18n/navigation";
import { permanentRedirect } from "next/navigation";
import { loadServer } from "./load-server";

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
  const t = await getTranslations({ locale: params.locale, namespace: "Servers.meta" });
  const tCategories = await getTranslations({ locale: params.locale, namespace: "Rankings.categories" });
  const result = await loadServer(params.serverId);
  if (result.status !== "found") {
    const reason = result.status === "hidden" ? "hidden" : "notFound";
    const title = t(`${reason}Title`);
    const description = t(`${reason}Description`);
    return {
      title,
      description,
      openGraph: { title, description, type: "website", siteName: "Minecraft Stats" },
      robots: { index: false, follow: true },
    };
  }

  const { server, categories } = result.data;
  // Dead servers (no successful ping for a month) are thin pages Google drops as
  // "crawled, currently not indexed". Tell it explicitly rather than letting it guess.
  const isIndexable = !IS_STAGING && isServerIndexable(server.lastStatsAt);

  return {
    ...pageMetadata({
      locale: params.locale,
      path: serverPath(server.id, server.name),
      title: t("title", { name: server.name }),
      description: t("description", {
        name: server.name,
        hasCategories: String(categories.length > 0),
        address: server.address.toLowerCase(),
        peak: server.peakPlayerCount ?? 0,
        categories: categories.map((category) => translateCategory(tCategories, category.name)).join(", "),
      }),
      image: `servers/${server.id}`,
    }),
    ...(!isIndexable && { robots: { index: false, follow: true } }),
  };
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
  const result = await loadServer(serverId);
  const canonicalPath = result.status === "found" ? serverPath(result.data.server.id, result.data.server.name) : null;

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
