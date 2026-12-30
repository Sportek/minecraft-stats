"use client";

import { getPosts } from "@/http/post";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/domain";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import useSWR from "swr";
import { HomeSection } from "./section";

export function LatestArticlesSection() {
  const format = useFormatter();
  const t = useTranslations("Home.articles");
  const { data } = useSWR(["posts", 1, 3], () => getPosts(1, 3));
  const posts = data?.data ?? [];
  if (posts.length === 0) return null;

  return (
    <HomeSection title={t("title")} link={{ href: "/blog", label: t("seeAll") }}>
      <ul className="grid gap-3 md:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id} className="relative overflow-hidden rounded-lg border border-line bg-tile hover:bg-panel">
            <div className="relative aspect-video bg-panel">
              {post.coverImage && <Image src={resolveAssetUrl(post.coverImage)} alt="" fill unoptimized className="object-cover" />}
            </div>
            <div className="p-3">
              <p className="text-xs text-ink-muted">{format.dateTime(new Date(post.createdAt), { dateStyle: "medium" })}</p>
              <h3 className="mt-1 text-sm leading-snug font-bold">
                <Link href={`/blog/${post.slug}`} className="line-clamp-2 after:absolute after:inset-0">
                  {post.title}
                </Link>
              </h3>
            </div>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
