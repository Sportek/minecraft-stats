import { groupClass } from "@/components/serveur/page/panel";
import { keepPunctuation } from "@/lib/article";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type { Post } from "@/types/post";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { HomeSection } from "./section";

export function LatestArticlesSection({ posts }: Readonly<{ posts: Post[] }>) {
  const format = useFormatter();
  const t = useTranslations("Home.articles");
  if (posts.length === 0) return null;

  return (
    <HomeSection title={t("title")} link={{ href: "/blog", label: t("seeAll") }}>
      {/* The only swiped section on phones. */}
      <ul className="flex gap-3.5 max-sm:snap-x max-sm:snap-mandatory max-sm:overflow-x-auto max-sm:[scrollbar-width:none] max-sm:-mx-5 max-sm:scroll-px-5 max-sm:px-5 sm:grid sm:gap-3 md:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id} className={cn(groupClass, "relative w-[84%] shrink-0 snap-start overflow-hidden hover:bg-panel sm:w-auto")}>
            <div className="relative aspect-video overflow-hidden rounded-lg bg-panel sm:rounded-none">
              {post.coverImage && <Image src={resolveAssetUrl(post.coverImage)} alt="" fill unoptimized className="object-cover" />}
            </div>
            <div className="pt-3 sm:p-3">
              <p className="text-xs text-ink-muted">{format.dateTime(new Date(post.createdAt), { dateStyle: "medium" })}</p>
              <h3 className="mt-1 text-sm leading-snug font-bold">
                <Link href={`/blog/${post.slug}`} className="line-clamp-2 after:absolute after:inset-0">
                  {keepPunctuation(post.title)}
                </Link>
              </h3>
            </div>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
