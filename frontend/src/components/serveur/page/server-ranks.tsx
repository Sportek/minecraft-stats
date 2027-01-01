import { MEDALS } from "@/components/rankings/medals";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Server, ServerRanks } from "@/types/server";
import { useFormatter, useTranslations } from "next-intl";
import { groupClass, linkClass, ruleClass } from "./panel";

export function ServerRankings({ server, players, ranks }: Readonly<{ server: Server; players: number | null; ranks: ServerRanks }>) {
  const t = useTranslations("Servers.ranks");
  const format = useFormatter();
  const tDetail = useTranslations("Servers.detail");
  const count = (value: number) => format.number(value);

  const rows = [
    { sort: "players", rank: ranks.players, note: players === null ? tDetail("offline") : t("online", { count: count(players) }) },
    { sort: "peak", rank: ranks.peak, note: t("record", { count: count(server.peakPlayerCount ?? 0) }) },
    { sort: "votes", rank: ranks.votes.rank, note: t("votes", { count: count(ranks.votes.count) }) },
  ] as const;

  return (
    <section className={cn(groupClass, ruleClass, "flex flex-col gap-5 sm:gap-3 sm:p-5")}>
      <h2 className="text-xl font-extrabold tracking-tight">{t("title")}</h2>
      <ul className="space-y-2 max-sm:[&>li+li]:border-t max-sm:[&>li+li]:border-line max-sm:[&>li+li]:pt-2 md:[section:only-child>&]:grid md:[section:only-child>&]:grid-cols-3 md:[section:only-child>&]:gap-3 md:[section:only-child>&]:space-y-0">
        {rows.flatMap(({ sort, rank, note }) =>
          rank === null ? [] : [
            <li key={sort}>
              <Link href={`/rankings/${sort}`} className="flex items-center gap-3 rounded-md py-1 hover:bg-panel">
                <span
                  className={cn(
                    "flex h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded px-0.5 text-sm font-extrabold tabular-nums",
                    MEDALS[rank - 1] ? cn(MEDALS[rank - 1].face, "border-2 border-navy text-navy") : "bg-panel"
                  )}
                  style={MEDALS[rank - 1] && { boxShadow: `inset 0 3px 0 ${MEDALS[rank - 1].light}, inset 0 -3px 0 ${MEDALS[rank - 1].shade}` }}
                >
                  {rank}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{t(`names.${sort}`)}</span>
                  <span className="block text-sm text-ink-muted">{note}</span>
                </span>
              </Link>
            </li>,
          ]
        )}
      </ul>
      <Link href="/rankings/players" className={cn(linkClass, "mt-auto self-start")}>
        {t("all")}
      </Link>
    </section>
  );
}
