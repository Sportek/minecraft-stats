import PostCard from "@/components/blog/post-card";
import { PostDate } from "@/components/blog/post-meta";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { PageTitle, SectionTitle } from "@/components/content/headings";
import { TableOfContents } from "@/components/content/table-of-contents";
import { ApiError } from "@/http/client";
import { getPostBySlug, getPosts } from "@/http/post";
import { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BlogPostStructuredData } from "@/components/seo/structured-data";
import ArticleBody from "@/components/blog/article-body";
import ArticleFeedback from "@/components/blog/article-feedback";
import ArticleViewTracker from "@/components/blog/article-view-tracker";
import { keepPunctuation, withHeadingIds } from "@/lib/article";
import { cn } from "@/lib/utils";
import { isStoredAsset, resolveAssetUrl } from "@/lib/domain";
import { buildAlternatesForSlugs, getOpenGraphLocales, localeOrigin } from "@/lib/domain-server";
import { renderMarkdown } from "@/lib/markdown";
import { ogImage } from "@/lib/og/image";
import { PostLocale } from "@/types/post";

// ISR — chaque page d'article est rebuild en arrière-plan toutes les 10 minutes (P.4.3)
export const revalidate = 600;

// Empty list = articles are cached on their first visit rather than prerendered at
// build time. Without it, a dynamic segment is rendered on every request.
export function generateStaticParams() {
  return [];
}

// generateMetadata et le composant de page demandent le même article : on
// mémoïse l'appel sur la durée de la requête. La locale fait partie de la clé de
// cache, sinon le contenu fallback d'une locale fuiterait sur une autre.
const loadPost = cache((slug: string, locale: PostLocale) => getPostBySlug(slug, locale));

const OTHER_ARTICLES = 3;

const backLinkClass = "text-sm font-medium text-accent underline underline-offset-[3px]";

const ARTICLE_PROSE = [
  "prose prose-lg dark:prose-invert max-w-none text-ink",
  "prose-headings:font-extrabold prose-headings:tracking-tight prose-headings:text-ink",
  "prose-h2:mt-9 prose-h2:mb-3 prose-h2:scroll-mt-36 prose-h2:text-2xl lg:prose-h2:scroll-mt-24",
  "prose-h3:mt-6 prose-h3:mb-2 prose-h3:scroll-mt-36 prose-h3:text-xl lg:prose-h3:scroll-mt-24",
  "prose-p:mb-5 prose-p:leading-8 prose-p:text-ink prose-li:text-ink prose-strong:text-ink",
  "prose-a:font-medium prose-a:text-accent prose-a:underline-offset-[3px]",
  "prose-img:rounded-lg prose-img:border prose-img:border-line",
  "prose-blockquote:border-l-data prose-blockquote:bg-panel prose-blockquote:px-4 prose-blockquote:py-2 prose-blockquote:not-italic prose-blockquote:text-ink-muted",
  "prose-code:rounded-md prose-code:bg-panel prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-code:text-ink prose-code:before:content-none prose-code:after:content-none",
  "prose-pre:border prose-pre:border-line prose-pre:bg-panel prose-pre:text-sm prose-pre:text-ink [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "max-sm:[&_table]:block max-sm:[&_table]:overflow-x-auto",
].join(" ");

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const origin = localeOrigin(locale);
  const t = await getTranslations({ locale, namespace: "Blog" });

  try {
    const post = await loadPost(slug, locale as PostLocale);

    const { canonical, languages } = buildAlternatesForSlugs(post.localeUsed, post.slugs);
    const image = ogImage(locale, `blog/${post.slug}`, post.title);

    return {
      title: post.title,
      description: post.excerpt || post.title,
      alternates: {
        canonical,
        languages,
        types: {
          "application/rss+xml": `${origin}/feed.xml`,
        },
      },
      openGraph: {
        title: post.title,
        description: post.excerpt || post.title,
        type: "article",
        url: canonical,
        // Reflects the language actually rendered (fallback-aware).
        locale: getOpenGraphLocales(post.localeUsed).locale,
        publishedTime: post.publishedAt?.toString(),
        modifiedTime: post.updatedAt?.toString(),
        authors: [post.author.username],
        images: [image],
      },
      twitter: {
        card: "summary_large_image",
        title: post.title,
        description: post.excerpt || post.title,
        images: [image],
      },
    };
  } catch (error) {
    if (!isNotFound(error)) throw error;
    return {
      title: t("notFound.metaTitle"),
      description: t("notFound.metaDescription"),
      robots: { index: false, follow: true },
    };
  }
}

export default async function BlogPostPage({ params }: Readonly<Props>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Blog" });

  try {
    const post = await loadPost(slug, locale as PostLocale);
    const { html, entries } = withHeadingIds(renderMarkdown(post.content));
    const latest = await getPosts(1, OTHER_ARTICLES + 1, locale as PostLocale, { revalidate: 600 }).catch(() => null);
    const others = (latest?.data ?? []).filter((other) => other.id !== post.id).slice(0, OTHER_ARTICLES);

    return (
      <main className="w-full flex-1 pt-6 pb-10 sm:pb-6 lg:py-10">
        {/* Records a best-effort, consent-exempt view once per session. */}
        <ArticleViewTracker slug={post.slug} />

        {/* Structured Data for SEO — inLanguage reflects the rendered language. */}
        <BlogPostStructuredData
          locale={post.localeUsed}
          post={{
            title: post.title,
            slug: post.slug,
            description: post.excerpt || post.title,
            coverImage: post.coverImage,
            publishedAt: (post.publishedAt ?? post.createdAt).toString(),
            updatedAt: (post.updatedAt ?? post.createdAt).toString(),
            author: post.author.username,
          }}
        />

        <div className="flex flex-col justify-center gap-x-14 lg:grid lg:grid-cols-[16rem_minmax(0,45rem)]">
          {/* Sticky as a direct child of the column, so that the bar follows the whole article on a phone. */}
          <div className="sticky top-16 z-30 -mx-5 mb-4 bg-page px-5 py-2 sm:-mx-4 sm:px-4 max-lg:border-b max-lg:border-line lg:top-24 lg:m-0 lg:flex lg:max-h-[calc(100vh-7rem)] lg:flex-col lg:gap-3 lg:self-start lg:p-0">
            <Link href="/blog" className={cn(backLinkClass, "max-lg:hidden")}>
              {t("allArticles")}
            </Link>
            <ReadingProgress targetId="article-body" label={t("progress")} />
            {entries.length > 0 && (
              <TableOfContents label={t("contents")} entries={entries} className="min-h-0 max-lg:hidden lg:static lg:max-h-none" />
            )}
          </div>

          <article className="min-w-0 max-w-[45rem] wrap-break-word">
            <Link href="/blog" className={cn(backLinkClass, "mb-3 inline-block lg:hidden")}>
              {t("allArticles")}
            </Link>
            <PageTitle className="md:text-[2.6rem] md:leading-[1.1]">{keepPunctuation(post.title)}</PageTitle>
            <p className="mt-3 mb-5 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-ink-muted">
              <span>
                {t.rich("by", { name: post.author.username, strong: (name) => <strong className="text-ink">{name}</strong> })}
              </span>
              <PostDate post={post} locale={locale} />
            </p>

            {post.coverImage && (
              <div className="relative mb-6 aspect-video w-full overflow-hidden rounded-lg bg-panel">
                <Image src={resolveAssetUrl(post.coverImage)} alt={post.title} className="object-cover" sizes="(max-width: 767px) 100vw, 720px" priority unoptimized={!isStoredAsset(post.coverImage)} fill />
              </div>
            )}

            <div id="article-body">
              <ArticleBody html={html} className={ARTICLE_PROSE} />
            </div>

            <ArticleFeedback slug={post.slug} />
          </article>
        </div>

        {others.length > 0 && (
          <section className="mt-14">
            <SectionTitle>{t("otherArticles")}</SectionTitle>
            <div className="grid max-sm:divide-y max-sm:divide-line max-sm:border-t-2 max-sm:border-line max-sm:pt-2 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {others.map((other) => (
                <PostCard key={other.id} post={other} locale={locale} titleAs="h3" />
              ))}
            </div>
          </section>
        )}
      </main>
    );
  } catch (error) {
    // Any other failure must bubble up: with ISR, Next then keeps serving the last
    // good version instead of caching a 404 for a transient API error.
    if (!isNotFound(error)) throw error;
    // Return a real 404 (not a soft 200 page) so search engines drop missing posts.
    notFound();
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}
