"use client";

import { BlockButton } from "@/components/ui/block-button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { KeyboardEvent, PointerEvent, useState } from "react";
import { tickFormat, timeTicks } from "./math";

const DAY = 86_400_000;
const KEY_DAYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, PageDown: -30, PageUp: 30 };

type Range = { from: number; to: number };
type Grip = "from" | "to" | "window";

interface RangeBarProps extends Range {
  min: number;
  max: number;
  onCommit: (from: number, to: number) => void;
  onStep: (direction: -1 | 1) => void;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** The whole history at a glance, with the displayed range between two handles. */
export function RangeBar({ from, to, min, max, onCommit, onStep }: RangeBarProps) {
  const t = useTranslations("Stats.chart");
  const format = useFormatter();
  // While dragging, only the bar moves: the data is requested once, on release.
  const [draft, setDraft] = useState<(Range & { grip: Grip; offset: number }) | null>(null);
  const shown = draft ?? { from, to };

  const share = (time: number) => clamp((time - min) / Math.max(1, max - min), 0, 1) * 100;

  const moved = (range: Range, grip: Grip, time: number): Range => {
    if (grip === "from") return { from: clamp(time, min, range.to - DAY), to: range.to };
    if (grip === "to") return { from: range.from, to: clamp(time, range.from + DAY, max) };
    const span = range.to - range.from;
    const start = clamp(time, min, max - span);
    return { from: start, to: start + span };
  };

  const timeAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return min + ((event.clientX - box.left) / box.width) * (max - min);
  };

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const time = timeAt(event);
    const grip = ((event.target as HTMLElement).dataset.grip as Grip | undefined) ?? "window";
    const inside = time >= from && time <= to;
    let offset = 0;
    if (grip === "window") offset = inside ? time - from : (to - from) / 2;
    else offset = time - (grip === "from" ? from : to);
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft({ ...moved({ from, to }, grip, time - offset), grip, offset });
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    setDraft({ ...draft, ...moved(draft, draft.grip, timeAt(event) - draft.offset) });
  };

  const drop = () => {
    if (!draft) return;
    onCommit(draft.from, draft.to);
    setDraft(null);
  };

  const nudge = (grip: "from" | "to") => (event: KeyboardEvent) => {
    const days = KEY_DAYS[event.key];
    if (!days) return;
    event.preventDefault();
    const next = moved({ from, to }, grip, (grip === "from" ? from : to) + days * DAY);
    onCommit(next.from, next.to);
  };

  const label = (time: number) => format.dateTime(new Date(time), { day: "numeric", month: "short", year: "2-digit" });

  const handle = (grip: "from" | "to") => (
    <span
      data-grip={grip}
      role="slider"
      tabIndex={0}
      aria-label={t(grip === "from" ? "startDate" : "endDate")}
      aria-valuemin={0}
      aria-valuemax={Math.round((max - min) / DAY)}
      aria-valuenow={Math.round((shown[grip] - min) / DAY)}
      aria-valuetext={label(shown[grip])}
      onKeyDown={nudge(grip)}
      className="absolute top-1/2 h-7 w-4 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-[5px] border-[3px] border-navy bg-white shadow-[inset_0_-5px_0_#c6cbd3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      style={{ left: `${share(shown[grip])}%` }}
    />
  );

  return (
    <div className="hidden items-start gap-3 md:flex">
      <BlockButton variant="stone" size="sm" iconOnly aria-label={t("previousPeriod")} disabled={from <= min} onClick={() => onStep(-1)}>
        <ChevronLeft />
      </BlockButton>
      <div className="min-w-0 flex-1 px-2">
        <div
          className="relative h-9 cursor-pointer touch-none select-none"
          onPointerDown={startDrag}
          onPointerMove={drag}
          onPointerUp={drop}
          onPointerCancel={() => setDraft(null)}
        >
          <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 overflow-hidden rounded-[3px] bg-panel ring-2 ring-inset ring-navy dark:ring-line">
            <div
              className="absolute inset-y-0 bg-data"
              style={{ left: `${share(shown.from)}%`, right: `${100 - share(shown.to)}%` }}
            />
          </div>
          {handle("from")}
          {handle("to")}
        </div>
        <div aria-hidden="true" className="relative h-5 overflow-hidden text-xs text-ink-muted">
          {timeTicks(min, max, 640).filter((tick) => share(tick.time) > 3 && share(tick.time) < 97).map((tick) => (
            <span key={tick.time} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${share(tick.time)}%` }}>
              {format.dateTime(new Date(tick.time), tickFormat(tick.unit))}
            </span>
          ))}
        </div>
      </div>
      <BlockButton variant="stone" size="sm" iconOnly aria-label={t("nextPeriod")} disabled={to >= max - DAY / 24} onClick={() => onStep(1)}>
        <ChevronRight />
      </BlockButton>
    </div>
  );
}
