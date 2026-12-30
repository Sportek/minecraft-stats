import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const SEGMENTS = 12;
const STEPS = ["address", "categories", "languages"] as const;

/** An experience bar filling with the form, with the three steps below. */
export function ProgressBar({ filled, step }: Readonly<{ filled: number; step: number }>) {
  const t = useTranslations("AddServer");

  return (
    <div>
      <div
        role="progressbar"
        aria-label={t("progress")}
        aria-valuenow={filled}
        aria-valuemin={0}
        aria-valuemax={SEGMENTS}
        className="flex gap-[3px] rounded-[5px] bg-navy p-[3px]"
      >
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={cn("h-2.5 flex-1 rounded-[1px]", index < filled ? "bg-(--green-face) shadow-[inset_0_3px_rgb(255_255_255/0.4)]" : "bg-white/30")}
          />
        ))}
      </div>
      <ol className="mt-2 grid grid-cols-3 text-sm font-semibold text-ink-muted">
        {STEPS.map((name, index) => (
          <li key={name} aria-current={index === step ? "step" : undefined} className={cn(index === 1 && "text-center", index === 2 && "text-right", index <= step && "text-ink")}>
            {t(`steps.${name}`)}
          </li>
        ))}
      </ol>
    </div>
  );
}
