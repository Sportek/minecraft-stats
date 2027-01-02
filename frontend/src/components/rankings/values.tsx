import { PixelArrow } from "@/components/ui/pixel-arrow";
import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export const positiveClass = "text-green-700 dark:text-green-400";
export const negativeClass = "text-red-700 dark:text-red-400";

export function Offline({ className }: Readonly<{ className?: string }>) {
  const t = useTranslations("Rankings.row");

  return <span className={cn("text-base font-bold whitespace-nowrap text-ink-muted", className)}>{t("offline")}</span>;
}

export function Growth({ value, title }: Readonly<{ value: number | null; title?: string }>) {
  const t = useTranslations("Rankings.row");
  const format = useFormatter();
  if (value === null) return null;

  const percent = Math.round(value * 100);
  if (percent === 0) return <span className="text-[13px] text-ink-muted">{t("stable")}</span>;

  return (
    <span className={cn("text-[13px] font-bold whitespace-nowrap", percent > 0 ? positiveClass : negativeClass)} title={title ?? t("overMonth")}>
      <PixelArrow name={percent > 0 ? "trend-up" : "trend-down"} className="mr-1 inline size-2" />
      <span className="sr-only">{percent > 0 ? "+" : "−"}</span>
      {format.number(Math.abs(percent) / 100, { style: "percent" })}
    </span>
  );
}
