import { readingMinutes } from "@/lib/article";
import { cn } from "@/lib/utils";
import { Post } from "@/types/post";
import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";

// `locale` is threaded in as a prop because these helpers render in both server
// and client trees, so they can't read it from a hook.
export const formatPostDate = (value: Date | string, locale: string) =>
  new Date(value).toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

const formatViews = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

export const PostDate = ({ post, locale }: { post: Post; locale: string }) => {
  const t = useTranslations("Blog");
  return (
    <>
      <time dateTime={new Date(post.publishedAt ?? post.createdAt).toISOString()}>
        {formatPostDate(post.publishedAt ?? post.createdAt, locale)}
      </time>
      <span>{t("minutes", { minutes: readingMinutes(post.content) })}</span>
    </>
  );
};

/** Compact "eye + count" view tally of the admin list. */
export const PostViews = ({ count, locale, className }: { count: number; locale: string; className?: string }) => {
  const t = useTranslations("Blog");
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}
      title={t("viewsCount", { count })}
    >
      <Eye className="h-3.5 w-3.5" />
      {formatViews(count, locale)}
    </span>
  );
};
