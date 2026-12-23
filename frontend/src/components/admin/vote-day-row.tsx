"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  type AdminVote,
  type AdminVoteDay,
  getVotesOfDay,
  moderateVotes,
  type VoteSelection,
} from "@/http/vote";
import { Link } from "@/i18n/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import useSWR from "swr";

interface VoteDayRowProps {
  day: AdminVoteDay;
  token: string;
  onModerated: () => void;
}

const groupByNetwork = (votes: AdminVote[]) =>
  [...Map.groupBy(votes, (vote) => vote.network)].sort(
    ([, a], [, b]) => b.length - a.length,
  );

const VoteDayRow = ({ day, token, onModerated }: VoteDayRowProps) => {
  const t = useTranslations("Admin.voteReports");
  const format = useFormatter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data: votes, mutate } = useSWR(
    open ? ["admin-votes", day.serverId, day.day, token] : null,
    () => getVotesOfDay(day.serverId, day.day, token),
  );

  const moderate = async (
    target: Pick<VoteSelection, "network" | "voteIds">,
    invalidated: boolean,
  ) => {
    setBusy(true);
    try {
      const { changed } = await moderateVotes(
        { serverId: day.serverId, day: day.day, ...target },
        invalidated,
        token,
      );
      toast({
        variant: "success",
        description: t("changed", { count: changed }),
      });
      await mutate();
      onModerated();
    } catch (error) {
      toast({
        variant: "error",
        description: error instanceof Error ? error.message : t("failed"),
      });
    }
    setBusy(false);
  };

  return (
    <li className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/servers/${day.serverId}`}
            className="font-medium hover:text-accent"
          >
            {day.serverName}
          </Link>
          <Badge variant="secondary">{day.day}</Badge>
          {day.isSpike && <Badge variant="destructive">{t("spike")}</Badge>}
          {day.invalidated > 0 && (
            <Badge variant="outline">
              {t("invalidatedCount", { count: day.invalidated })}
            </Badge>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {t(open ? "hide" : "details")}
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("summary", {
          votes: day.votes,
          networks: day.networks,
          top: day.topNetworkVotes,
          average: format.number(day.average),
        })}
      </p>

      {open && votes && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="destructive"
              size="sm"
              disabled={busy || day.invalidated === day.votes}
              onClick={() => moderate({}, true)}
            >
              {t("invalidateDay")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy || day.invalidated === 0}
              onClick={() => moderate({}, false)}
            >
              {t("restoreDay")}
            </Button>
          </div>

          {day.votes > votes.length && (
            <p className="text-xs text-muted-foreground">
              {t("truncated", { count: votes.length })}
            </p>
          )}

          {groupByNetwork(votes).map(([network, networkVotes]) => (
            <div
              key={network}
              className="rounded-md border border-border bg-secondary/30 p-3"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {network
                    ? t("network", { id: network.slice(0, 8) })
                    : t("noNetwork")}{" "}
                  ({networkVotes.length})
                </span>
                {network && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() => moderate({ network }, true)}
                  >
                    {t("invalidateNetwork")}
                  </Button>
                )}
              </div>
              <ul className="flex flex-col gap-1">
                {networkVotes.map((vote) => (
                  <li
                    key={vote.id}
                    className="flex flex-wrap items-center gap-2 text-sm"
                  >
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {format.dateTime(new Date(vote.createdAt), {
                        timeStyle: "medium",
                      })}
                    </span>
                    <span className="font-medium">{vote.username}</span>
                    <span className="text-muted-foreground">
                      {vote.country}
                    </span>
                    {vote.invalidatedAt && (
                      <Badge variant="outline">{t("invalidated")}</Badge>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      disabled={busy}
                      onClick={() =>
                        moderate({ voteIds: [vote.id] }, !vote.invalidatedAt)
                      }
                    >
                      {t(vote.invalidatedAt ? "restore" : "invalidate")}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </li>
  );
};

export default VoteDayRow;
