import { BlockButton } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/domain";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { Creator } from "@/types/link-page";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { bandClass } from "./section";

export function LinkPagesBand({ creator }: Readonly<{ creator: Creator | null }>) {
  const t = useTranslations("Home.linkPages");

  return (
    <section className={cn(bandClass, "grid items-center gap-5 md:grid-cols-2")}>
      <div>
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("title")}</h2>
        <p className="mt-2 mb-4 text-sm text-ink-muted">{t("text")}</p>
        <div className="flex flex-wrap gap-2">
          <BlockButton asChild>
            <Link href="/links">{t("create")}</Link>
          </BlockButton>
          <BlockButton asChild variant="stone">
            <Link href="/creators">{t("directory")}</Link>
          </BlockButton>
        </div>
      </div>
      {creator && (
        <a href={linkPageShareUrl(creator)} className="mx-auto w-full max-w-xs rounded-md border-2 border-navy bg-tile p-4 text-center hover:bg-panel">
          <span className="flex items-center justify-center gap-1.5 text-xs font-bold text-ink-muted">
            <Image src="/images/icons/fire.webp" alt="" width={18} height={18} />
            {t("mostViewed")}
          </span>
          {creator.avatarUrl && (
            <Image src={resolveAssetUrl(creator.avatarUrl)} alt="" width={64} height={64} className="mx-auto mt-3 size-16 rounded-md object-cover" />
          )}
          <span className="mt-2 block truncate font-extrabold">{creator.displayName}</span>
          <span className="line-clamp-2 text-sm text-ink-muted">{creator.bio}</span>
        </a>
      )}
    </section>
  );
}
