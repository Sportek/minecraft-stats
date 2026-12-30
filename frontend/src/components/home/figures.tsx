import type { WebsiteStats } from "@/http/server";
import { cn } from "@/lib/utils";
import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";

export async function Figures({ stats }: Readonly<{ stats: WebsiteStats }>) {
  const [t, format] = await Promise.all([getTranslations("Home.figures"), getFormatter()]);
  const figures = [
    { icon: "online-players", value: format.number(stats.playersOnline), label: t("players"), tone: "bg-[#0086e0] text-white" },
    { icon: "tracked-servers", value: format.number(stats.totalServers), label: t("servers"), tone: "bg-[#2f8f2c] text-white" },
    { icon: "votes", value: format.number(stats.totalVotes), label: t("votes"), tone: "bg-[#ffc52b] text-[#3b2300]" },
    { icon: "update", value: t("intervalValue"), label: t("interval"), tone: "bg-[#c6cbd3] text-[#10141c]" },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {figures.map((figure) => (
        <div key={figure.icon} className={cn("flex items-center gap-3 rounded-md border-2 border-navy px-3 py-2.5 shadow-[inset_0_3px_rgb(255_255_255/0.3),inset_0_-5px_rgb(0_0_0/0.2)]", figure.tone)}>
          <Image src={`/images/icons/${figure.icon}.webp`} alt="" width={40} height={40} className="size-8 shrink-0 sm:size-10" />
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-xs font-semibold opacity-90 sm:text-sm">{figure.label}</dt>
            <dd className="text-lg font-extrabold tracking-tight tabular-nums sm:text-2xl">{figure.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
