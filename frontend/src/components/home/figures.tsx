import type { WebsiteStats } from "@/http/server";
import { cn } from "@/lib/utils";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";

export async function Figures({ stats }: Readonly<{ stats: WebsiteStats }>) {
  const [t, format] = await Promise.all([getTranslations("Home.figures"), getFormatter()]);
  const figures = [
    { icon: "online-players", value: format.number(stats.playersOnline), label: t("players"), tone: "bg-(--block-blue) text-white" },
    { icon: "tracked-servers", value: format.number(stats.totalServers), label: t("servers"), tone: "bg-(--green-face) text-white" },
    { icon: "votes", value: format.number(stats.totalVotes), label: t("votes"), tone: "bg-(--gold-face) text-(--gold-ink)" },
    { icon: "update", value: t("intervalValue"), label: t("interval"), tone: "bg-(--stone) text-(--stone-ink)" },
  ];

  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {figures.map((figure) => (
        <li key={figure.icon} className={cn("flex items-center gap-2.5 sm:gap-3 rounded-md border-2 border-navy px-3 py-2.5 max-[389px]:px-2 shadow-[inset_0_3px_rgb(255_255_255/0.3),inset_0_-5px_rgb(0_0_0/0.2)]", figure.tone)}>
          <Image src={`/images/icons/${figure.icon}.webp`} alt="" width={40} height={40} className="size-8 shrink-0 max-[389px]:size-7 sm:size-10" />
          <div className="flex min-w-0 flex-col-reverse">
            <span className="text-xs font-semibold opacity-90 max-[389px]:text-[11px] max-[389px]:tracking-tight sm:text-sm">{figure.label}</span>
            <span className="text-lg font-extrabold tracking-tight tabular-nums sm:text-2xl">{figure.value}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
