import { PostDate } from "@/components/blog/post-meta";
import { Link } from "@/i18n/navigation";
import { keepPunctuation } from "@/lib/article";
import { BRAND_LOGO } from "@/lib/brand";
import { isStoredAsset, resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Post } from "@/types/post";
import Image from "next/image";

interface PostCardProps {
  post: Post;
  locale: string;
  featured?: boolean;
  titleAs?: "h2" | "h3";
}

const FEATURED_SIZES = "(max-width: 767px) 100vw, 640px";
const CARD_SIZES = "(max-width: 639px) 112px, (max-width: 1023px) 50vw, 420px";

/** The featured card leads the list; the others are rows on a phone. */
const PostCard = ({ post, locale, featured = false, titleAs: Title = "h2" }: PostCardProps) => (
  <Link
    href={`/blog/${post.slug}`}
    className={cn(
      "group flex text-ink hover:border-data sm:overflow-hidden sm:rounded-lg border-line sm:border sm:bg-tile",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
      featured ? "flex-col md:grid md:grid-cols-2" : "items-center max-sm:py-2.5 sm:flex-col sm:items-stretch"
    )}
  >
    <div
      className={cn(
        "relative shrink-0 self-stretch overflow-hidden bg-sky max-sm:rounded-lg",
        featured ? "aspect-video md:aspect-auto md:min-h-72" : "w-28 sm:aspect-video sm:w-full"
      )}
    >
      {post.coverImage ? (
        <Image src={resolveAssetUrl(post.coverImage)} alt="" className="object-cover" sizes={featured ? FEATURED_SIZES : CARD_SIZES} priority={featured} unoptimized={!isStoredAsset(post.coverImage)} fill />
      ) : (
        <Image src={BRAND_LOGO} alt="" width={48} height={48} className="absolute inset-0 m-auto" />
      )}
    </div>
    <div className={cn("flex min-w-0 flex-1 flex-col gap-2", featured ? "justify-center pt-4 sm:p-4 md:p-8" : "pl-3 sm:p-4")}>
      <Title
        className={cn(
          "font-extrabold tracking-tight text-balance wrap-break-word group-hover:underline",
          featured ? "text-xl leading-tight md:text-3xl" : "text-base leading-snug sm:text-lg"
        )}
      >
        {keepPunctuation(post.title)}
      </Title>
      {post.excerpt && (
        <p className={cn("text-sm text-ink-muted", featured ? "line-clamp-3 md:text-base" : "line-clamp-3 max-sm:hidden")}>
          {post.excerpt}
        </p>
      )}
      <p className={cn("flex flex-wrap gap-x-4 pt-1 text-sm text-ink-muted", !featured && "mt-auto")}>
        <PostDate post={post} locale={locale} />
      </p>
    </div>
  </Link>
);

export default PostCard;
