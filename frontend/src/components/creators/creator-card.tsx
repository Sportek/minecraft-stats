import { resolveAssetUrl } from "@/lib/domain";
import { linkPageShareUrl } from "@/lib/link-page";
import type { Creator } from "@/types/link-page";
import Image from "next/image";

export function CreatorCard({ creator }: Readonly<{ creator: Creator }>) {
  return (
    <a
      href={linkPageShareUrl(creator)}
      className="flex h-full gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground transition-colors hover:border-accent"
    >
      <Image
        src={resolveAssetUrl(creator.avatarUrl)}
        alt=""
        width={56}
        height={56}
        className="size-14 shrink-0 rounded-xl object-cover"
      />
      <div className="min-w-0">
        <p className="truncate font-semibold">{creator.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">@{creator.handle}</p>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{creator.bio}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          {creator.platforms.slice(0, 6).map((platform) => (
            <span key={platform.id} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium">
              {platform.name}
            </span>
          ))}
        </p>
      </div>
    </a>
  );
}
