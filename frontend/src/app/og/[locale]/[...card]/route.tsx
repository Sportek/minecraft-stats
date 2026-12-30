import { isRankingSort } from "@/http/rankings";
import { ApiError } from "@/http/client";
import { routing } from "@/i18n/routing";
import { articleImage, rankingImage, serverImage, siteImage } from "@/lib/og/cards";
import { hasLocale } from "next-intl";

export const revalidate = 600;

export function generateStaticParams() {
  return [];
}

function buildImage(locale: string, [kind, id, ...rest]: string[]) {
  if (rest.length > 0) return null;
  if (kind === "site" && !id) return siteImage(locale);
  if (kind === "servers" && /^[1-9]\d{0,8}$/.test(id ?? "")) return serverImage(locale, Number(id));
  if (kind === "rankings" && id && isRankingSort(id)) return rankingImage(locale, id);
  if (kind === "blog" && /^[a-z0-9-]{1,200}$/.test(id ?? "")) return articleImage(locale, id);
  return null;
}

/** Link previews. A server hidden or unknown to the API has none. */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; card: string[] }> }) {
  const { locale, card } = await params;
  const notFound = new Response(null, { status: 404 });
  if (!hasLocale(routing.locales, locale)) return notFound;

  try {
    return (await buildImage(locale, card)) ?? notFound;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 410)) return notFound;
    // Anything else is transient: throwing keeps it out of the cache.
    throw error;
  }
}
