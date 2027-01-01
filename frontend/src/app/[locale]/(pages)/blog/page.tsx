import PostCard from "@/components/blog/post-card";
import { PageTitle } from "@/components/content/headings";
import { BlockButton } from "@/components/ui/block-button";
import { getPosts } from "@/http/post";
import { PostLocale } from "@/types/post";
import { localeOrigin } from "@/lib/domain-server";
import { pageMetadata } from "@/lib/page-metadata";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";

const PAGE_SIZE = 12;

// ISR — la page est rebuild en arrière-plan toutes les heures (P.4.3)
export const revalidate = 3600;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
};

function parsePage(value?: string): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Blog" });
  const page = parsePage((await searchParams).page);
  const metadata = pageMetadata({
    locale,
    path: page > 1 ? `/blog?page=${page}` : "/blog",
    title: page > 1 ? t("metaTitlePage", { page }) : t("metaTitle"),
    description: t("description"),
  });

  return {
    ...metadata,
    alternates: {
      ...metadata.alternates,
      types: {
        "application/rss+xml": `${localeOrigin(locale)}/feed.xml`,
      },
    },
  };
}

export default async function BlogPage({ params, searchParams }: Readonly<Props>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Blog" });
  const page = parsePage((await searchParams).page);
  const posts = await getPosts(page, PAGE_SIZE, locale as PostLocale);
  const { currentPage, lastPage } = posts.meta;
  if (page > 1 && page > lastPage) notFound();

  // Only the first page leads with a large card.
  const featured = currentPage === 1 ? posts.data[0] : undefined;
  const others = featured ? posts.data.slice(1) : posts.data;
  const previousHref = currentPage === 2 ? "/blog" : `/blog?page=${currentPage - 1}`;

  const pageLink = (href: string, rel: "prev" | "next", label: string, isAvailable: boolean) =>
    isAvailable ? (
      <BlockButton asChild size="sm" variant="stone">
        <Link href={href} rel={rel}>
          {label}
        </Link>
      </BlockButton>
    ) : (
      <BlockButton size="sm" variant="stone" disabled>
        {label}
      </BlockButton>
    );

  return (
    <main className="w-full flex-1 space-y-8 pt-8 pb-10 sm:space-y-5 sm:pb-8">
      <PageTitle>{t("title")}</PageTitle>

      {posts.data.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line py-20 text-center text-ink-muted">{t("empty")}</p>
      ) : (
        <>
          {featured && <PostCard post={featured} locale={locale} featured />}
          {others.length > 0 && (
            <div className="grid max-sm:divide-y max-sm:divide-line max-sm:border-t-2 max-sm:border-line max-sm:pt-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {others.map((post) => (
                <PostCard key={post.id} post={post} locale={locale} />
              ))}
            </div>
          )}
          {lastPage > 1 && (
            <nav className="flex items-center justify-center gap-4 pt-3" aria-label={t("pagination.label")}>
              {pageLink(previousHref, "prev", t("pagination.previous"), currentPage > 1)}
              <span className="text-sm text-ink-muted">{t("pagination.pageOf", { currentPage, lastPage })}</span>
              {pageLink(`/blog?page=${currentPage + 1}`, "next", t("pagination.next"), currentPage < lastPage)}
            </nav>
          )}
        </>
      )}
    </main>
  );
}
