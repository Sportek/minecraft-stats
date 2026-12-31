import { PlatformIcon } from "@/components/link-page/platform-icon";
import ServerImage from "@/components/serveur/card/server-image";
import { CreatorAvatar } from "@/components/creators/creator-avatar";
import { linkPageShareUrl } from "@/lib/link-page";
import type { Creator } from "@/types/link-page";
import { useTranslations } from "next-intl";

export function CreatorCard({ creator }: Readonly<{ creator: Creator }>) {
  const t = useTranslations("Creators.directory");

  return (
    <a
      href={linkPageShareUrl(creator)}
      className="flex h-full flex-col gap-3 rounded-lg border border-line bg-tile p-4 hover:border-data"
    >
      <span className="flex items-center gap-3">
        <CreatorAvatar name={creator.displayName} url={creator.avatarUrl} size={56} />
        <span className="min-w-0">
          <span className="block truncate text-lg font-bold tracking-tight">{creator.displayName}</span>
          <span className="block truncate text-sm text-ink-muted">@{creator.handle}</span>
        </span>
      </span>
      <span className="line-clamp-2 min-h-10 text-sm break-words text-ink-muted">{creator.bio}</span>
      <span className="mt-auto flex flex-col gap-3">
        {creator.server && (
          <span className="flex items-center gap-2 text-sm text-ink-muted">
            <span aria-hidden="true">
              <ServerImage imageUrl={creator.server.imageUrl} name={creator.server.name} className="size-6 rounded text-xs" />
            </span>
            <span className="truncate">
              {t.rich("playsOn", { name: creator.server.name, b: (chunks) => <b className="text-ink">{chunks}</b> })}
            </span>
          </span>
        )}
        <span className="flex min-h-[30px] flex-wrap gap-1.5">
          {creator.platforms.slice(0, 7).map((platform) => (
            <span key={platform.id} title={platform.name}>
              <PlatformIcon item={{ id: platform.id, label: null, url: "", platform }} className="size-[30px] rounded-md" />
              <span className="sr-only">{platform.name}</span>
            </span>
          ))}
        </span>
      </span>
    </a>
  );
}
