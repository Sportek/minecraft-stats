import { CopyAddressButton } from "@/components/link-page/copy-address-button";
import { Sparkline } from "@/components/link-page/sparkline";
import { buttonVariants } from "@/components/ui/button";
import { getDayOfPlayerCounts } from "@/http/link-page";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/domain";
import { isOnline } from "@/lib/link-page";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkServer } from "@/types/link-page";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";

const DEFAULT_PORTS = { java: 25565, bedrock: 19132 };

export async function ServerBlock({ block, server }: Readonly<{ block: LinkBlock; server: LinkServer }>) {
  const t = await getTranslations("Links");
  const locale = await getLocale();
  const history = await getDayOfPlayerCounts(server.id);
  const online = isOnline(server);
  const address =
    server.port === DEFAULT_PORTS[server.type] ? server.address : `${server.address}:${server.port}`;
  const path = serverPath(server.id, server.name);

  return (
    <div
      className={cn(
        "flex flex-col gap-2.5 rounded-xl border bg-card p-3.5",
        block.highlighted ? "border-accent" : "border-border",
      )}
    >
      <div className="flex items-center gap-3">
        {server.imageUrl && (
          <Image
            src={resolveAssetUrl(`${server.imageUrl}.webp`)}
            alt=""
            width={44}
            height={44}
            className="size-11 rounded-lg"
          />
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <Link href={path} className="truncate font-bold hover:underline">
            {block.title ?? server.name}
          </Link>
          <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn("size-2 rounded-full", online ? "bg-success" : "bg-muted-foreground")} />
            {online ? t("online") : t("offline")}
            {block.badge && (
              <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-accent-foreground">
                {block.badge}
              </span>
            )}
          </span>
        </span>
        {online && server.lastPlayerCount !== null && (
          <span className="text-right">
            <span className="block text-2xl font-extrabold text-accent">
              {server.lastPlayerCount.toLocaleString(locale)}
            </span>
            <span className="text-xs text-muted-foreground">{t("playersOnline")}</span>
          </span>
        )}
      </div>
      {block.description && <p className="text-sm text-muted-foreground">{block.description}</p>}
      <Sparkline values={history} label={t("chartLabel")} />
      <div className="flex gap-2">
        <CopyAddressButton address={address} />
        <Link href={path} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "flex-1")}>
          {t("vote")}
        </Link>
      </div>
    </div>
  );
}
