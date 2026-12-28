import { PlatformIcon } from "@/components/link-page/platform-icon";
import { resolveAssetUrl } from "@/lib/domain";
import { linkPageShareUrl } from "@/lib/link-page";
import type { Creator } from "@/types/link-page";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

export function CreatorCard({ creator }: Readonly<{ creator: Creator }>) {
  return (
    <a
      href={linkPageShareUrl(creator)}
      className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs transition-colors hover:border-accent"
    >
      <span className="flex items-center gap-3">
        <Image
          src={resolveAssetUrl(creator.avatarUrl)}
          alt=""
          width={56}
          height={56}
          className="size-14 shrink-0 rounded-[14px] object-cover"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold tracking-tight">{creator.displayName}</span>
          <span className="block truncate text-xs text-muted-foreground">@{creator.handle}</span>
        </span>
        <ArrowUpRight
          className="size-4 shrink-0 self-start text-muted-foreground transition-colors group-hover:text-accent"
          aria-hidden="true"
        />
      </span>
      <span className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{creator.bio}</span>
      <span className="mt-auto flex flex-wrap gap-1.5">
        {creator.platforms.slice(0, 7).map((platform) => (
          <span key={platform.id} title={platform.name}>
            <PlatformIcon item={{ id: platform.id, label: null, url: "", platform }} className="size-7 rounded-md" />
            <span className="sr-only">{platform.name}</span>
          </span>
        ))}
      </span>
    </a>
  );
}
