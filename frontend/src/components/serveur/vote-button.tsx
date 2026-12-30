"use client";

import { Turnstile, isTurnstileEnabled } from "@/components/form/turnstile";
import { BlockButton } from "@/components/ui/block-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { Loader2, ThumbsUp } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { useVote } from "./use-vote";

interface VoteButtonProps {
  serverId: number;
  serverName: string;
  initialVoteCount: number;
  onVoted: () => void;
  className?: string;
  /** A small bare button, where the votes are already listed beside it. */
  compact?: boolean;
}

const VoteButton = ({ serverId, serverName, initialVoteCount, onVoted, className, compact }: VoteButtonProps) => {
  const t = useTranslations("Vote");
  const format = useFormatter();
  const vote = useVote(serverId, initialVoteCount, onVoted);
  const monthly = typeof vote.monthly === "number" ? format.number(vote.monthly) : null;
  const title = [t("totalVotes", { count: format.number(vote.total) }), vote.countdown && t("nextVoteIn", { time: vote.countdown })]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={cn("w-full sm:w-52", className)} title={title}>
      {vote.canVote ? (
        <BlockButton variant="gold" size={compact ? "sm" : "lg"} onClick={() => vote.setOpen(true)} className="w-full">
          {!compact && <Image src="/images/icons/votes.webp" alt="" width={22} height={22} className="[image-rendering:pixelated]" />}
          {t("button")}
          {monthly && !compact && (
            <span className="absolute right-3 rounded-sm bg-black/15 px-2 py-1 text-sm tabular-nums" title={t("votesThisMonth")}>
              {monthly}
            </span>
          )}
        </BlockButton>
      ) : (
        <div className={cn("relative overflow-hidden rounded-md border-2 border-navy bg-(--stone) px-3 py-3 text-center font-bold text-(--stone-ink)", compact && "px-1 py-1.5 text-[13px]")}>
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-(--gold-face) transition-[width] duration-700"
            style={{ width: `max(10px, ${vote.cooldownProgress * 100}%)` }}
          />
          <span className="relative">
            {t("alreadyVoted")}
            {vote.countdown && <span className="font-semibold tabular-nums"> · {vote.countdown}</span>}
          </span>
        </div>
      )}

      <Dialog
        open={vote.open}
        onOpenChange={(next) => {
          vote.setOpen(next);
          // Le widget est démonté à la fermeture : on jette le token avec lui,
          // sinon une réouverture pourrait soumettre un token périmé.
          if (!next) vote.resetDialog();
        }}
      >
        <DialogContent className="sm:max-w-md">
          {vote.result ? (
            <div className="flex flex-col items-center gap-4 py-2 text-center">
              {vote.headSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={vote.headSrc}
                  alt={vote.result.player.username}
                  onError={vote.onHeadError}
                  className="h-20 w-20 rounded-lg border border-border [image-rendering:pixelated]"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg border border-border bg-secondary text-2xl font-bold uppercase text-muted-foreground">
                  {vote.result.player.username.charAt(0)}
                </div>
              )}
              <div className="flex flex-col gap-1">
                <DialogTitle>{t("success.title")}</DialogTitle>
                <DialogDescription>
                  {t("success.body", { username: vote.result.player.username })}
                </DialogDescription>
              </div>
              {vote.result.nextVoteAt && (
                <span className="text-xs text-muted-foreground">
                  {t("nextVoteIn", { time: vote.countdownFor(vote.result.nextVoteAt) })}
                </span>
              )}
              <BlockButton variant="stone" size="sm" onClick={() => vote.setOpen(false)} className="w-full">
                {t("success.close")}
              </BlockButton>
            </div>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>{t("dialogTitle", { name: serverName })}</DialogTitle>
                <DialogDescription>
                  {t("dialogDescription")} {t("totalVotes", { count: format.number(vote.total) })}.
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="vote-username">{t("usernameLabel")}</Label>
                  <Input
                    id="vote-username"
                    value={vote.username}
                    onChange={(event) => vote.setUsername(event.target.value)}
                    placeholder={t("usernamePlaceholder")}
                    maxLength={17}
                    autoComplete="off"
                  />
                </div>

                {isTurnstileEnabled && <Turnstile key={vote.captchaKey} onToken={vote.setToken} />}

                {vote.needsTerms && (
                  <label className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Checkbox
                      checked={vote.termsChecked}
                      onCheckedChange={(value) => vote.setTermsChecked(value === true)}
                      className="mt-0.5"
                    />
                    <span>
                      {t.rich("termsLabel", {
                        link: (chunks) => (
                          <Link href="/cgu" className="text-primary underline-offset-4 hover:underline">
                            {chunks}
                          </Link>
                        ),
                      })}
                    </span>
                  </label>
                )}

                <Button
                  variant="accent"
                  onClick={vote.submit}
                  disabled={vote.submitting || vote.username.length < 3}
                  className="w-full gap-2"
                >
                  {vote.submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ThumbsUp className="h-4 w-4" />
                  )}
                  {t("button")}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VoteButton;
