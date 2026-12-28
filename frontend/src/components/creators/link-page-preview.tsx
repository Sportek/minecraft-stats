import { PlatformIcon } from "@/components/link-page/platform-icon";
import type { LinkItem } from "@/types/link-page";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

const sample = (id: number, name: string, color: string): LinkItem => ({
  id,
  label: null,
  url: "",
  platform: { id, name, color, iconUrl: null },
});

const YOUTUBE = sample(1, "YouTube", "#ff0033");
const TWITCH = sample(2, "Twitch", "#9146ff");
const DISCORD = sample(3, "Discord", "#5865f2");
const SOCIALS = [sample(4, "TikTok", "#010101"), sample(5, "Instagram", "#e1306c"), sample(6, "X", "#000000")];
const CHART = "M0 34 L20 31 L40 33 L60 27 L80 29 L100 20 L120 23 L140 14 L160 17 L180 10 L200 15 L220 8 L240 13 L260 6 L280 11 L300 4 L326 9";

function PreviewLink({ item, title, text }: Readonly<{ item: LinkItem; title: string; text: string }>) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
      <PlatformIcon item={item} className="size-9" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="truncate text-xs text-muted-foreground">{text}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </div>
  );
}

export function LinkPagePreview() {
  const t = useTranslations("Creators.preview");

  return (
    <div
      aria-hidden="true"
      className="mx-auto flex w-full max-w-[340px] select-none flex-col gap-2.5 rounded-[32px] border border-border bg-background p-5 shadow-xl"
    >
      <div className="flex flex-col items-center gap-1 pb-1 text-center">
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-accent text-2xl font-extrabold text-accent-foreground">
          N
        </span>
        <span className="mt-1 text-xl font-bold tracking-tight">NovaBuilds</span>
        <span className="text-xs text-muted-foreground">{t("bio")}</span>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-accent bg-card p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="flex flex-col">
            <span className="text-sm font-bold">SkyRealm</span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-success" />
              {t("online")}
            </span>
          </span>
          <span className="text-xl font-extrabold text-accent">4 210</span>
        </div>
        <svg viewBox="0 0 326 40" preserveAspectRatio="none" className="h-8 w-full text-accent">
          <path d={`${CHART} L326 40 L0 40Z`} fill="currentColor" fillOpacity={0.12} />
          <path d={CHART} fill="none" stroke="currentColor" strokeWidth={2} />
        </svg>
        <span className="rounded-md bg-accent py-2 text-center text-xs font-bold text-accent-foreground">{t("copy")}</span>
      </div>
      <PreviewLink item={YOUTUBE} title={t("youtube")} text={t("youtubeText")} />
      <PreviewLink item={TWITCH} title="Twitch" text={t("twitchText")} />
      <PreviewLink item={DISCORD} title="Discord" text={t("discordText")} />
      <div className="flex justify-center gap-2 pt-1">
        {SOCIALS.map((item) => (
          <PlatformIcon key={item.id} item={item} className="size-9" />
        ))}
      </div>
    </div>
  );
}
