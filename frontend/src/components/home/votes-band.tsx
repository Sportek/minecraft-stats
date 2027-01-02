import { Podium } from "@/components/rankings/podium";
import type { ServerRow } from "@/components/rankings/server-row";
import { BlockButton } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { getFormatter, getTranslations } from "next-intl/server";
import { fullBandClass } from "./section";

export async function VotesBand({ rows }: Readonly<{ rows: ServerRow[] }>) {
  const [t, format] = await Promise.all([getTranslations("Home.votes"), getFormatter()]);
  const now = new Date();
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));

  return (
    <section className={cn(fullBandClass, "grid items-end gap-4 pb-0 sm:pb-0 md:grid-cols-2")}>
      <div className="self-center pb-2 md:pb-6">
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{t("title", { month: format.dateTime(now, { month: "long", timeZone: "UTC" }) })}</h2>
        <p className="mt-2 mb-5 text-sm sm:mb-4 text-ink-muted">{t("text", { date: format.dateTime(monthEnd, { day: "numeric", month: "long", timeZone: "UTC" }) })}</p>
        <BlockButton asChild variant="gold" className="max-sm:w-full">
          <Link href="/rankings/votes">{t("button")}</Link>
        </BlockButton>
      </div>
      <Podium rows={rows} sort="votes" captions={false} />
    </section>
  );
}
