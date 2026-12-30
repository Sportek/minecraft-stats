import { resolveAssetUrl } from "@/lib/domain";
import type { LinkPage } from "@/types/link-page";
import Image from "next/image";

export function PageHeader({ page }: Readonly<{ page: Pick<LinkPage, "avatarUrl" | "displayName" | "bio"> }>) {
  return (
    <header className="flex flex-col items-center gap-2 pb-1 text-center">
      {page.avatarUrl ? (
        <Image
          src={resolveAssetUrl(page.avatarUrl)}
          alt=""
          width={96}
          height={96}
          priority
          className="size-24 rounded-lg object-cover"
        />
      ) : (
        <span className="flex size-24 items-center justify-center rounded-lg bg-accent text-4xl font-extrabold text-accent-foreground">
          {page.displayName.charAt(0).toUpperCase()}
        </span>
      )}
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight break-words">{page.displayName}</h1>
      {page.bio && <p className="whitespace-pre-line text-sm text-ink-muted">{page.bio}</p>}
    </header>
  );
}
