import { DEFAULT_PORTS } from "@/types/server";
import { AccentBadge } from "@/components/link-page/link-button";
import { CopyAddressButton } from "@/components/link-page/copy-address-button";
import { Sparkline } from "@/components/link-page/sparkline";
import ServerImage from "@/components/serveur/card/server-image";
import { BlockButton } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";
import { isOnline } from "@/lib/link-page";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkServer } from "@/types/link-page";
import { useLocale, useTranslations } from "next-intl";

export function ServerCard({
  block,
  server,
  history,
}: Readonly<{ block: LinkBlock; server: LinkServer; history: number[] }>) {
  const t = useTranslations("Links");
  const locale = useLocale();
  const online = isOnline(server);
  const address =
    server.port === DEFAULT_PORTS[server.type] ? server.address : `${server.address}:${server.port}`;
  const path = serverPath(server.id, server.name);

  return (
    <div className={cn("flex flex-col gap-2.5 rounded-lg border bg-tile p-3.5", block.highlighted ? "border-accent" : "border-line")}>
      <div className="flex items-center gap-3">
        <ServerImage key={server.id} imageUrl={server.imageUrl ?? ""} name={server.name} className="size-10 shrink-0 rounded-md" />
        <span className="flex min-w-0 flex-1 flex-col">
          <Link href={path} target="_blank" className="truncate font-bold hover:underline">
            {block.title ?? server.name}
          </Link>
          <span className="truncate text-sm text-ink-muted">{address}</span>
        </span>
        <span className="text-right">
          {online && server.lastPlayerCount !== null ? (
            <>
              <span className="block text-2xl font-extrabold tracking-tight">{server.lastPlayerCount.toLocaleString(locale)}</span>
              <span className="text-xs text-ink-muted">{t("playersOnline")}</span>
            </>
          ) : (
            <span className="text-sm font-bold text-ink-muted">{t("offline")}</span>
          )}
        </span>
      </div>
      {block.badge && <AccentBadge text={block.badge} className="self-start" />}
      {block.description && <p className="text-sm text-ink-muted">{block.description}</p>}
      <Sparkline values={history} label={t("chartLabel")} />
      <div className="flex flex-wrap gap-2 [&>*]:flex-1">
        <CopyAddressButton serverId={server.id} address={address} />
        <BlockButton asChild size="sm" variant="gold">
          <Link href={path} target="_blank">{t("vote")}</Link>
        </BlockButton>
      </div>
    </div>
  );
}
