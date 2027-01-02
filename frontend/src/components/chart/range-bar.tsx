"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { DAY, MIN_RANGE_MS } from "@/components/stats/period";
import { BlockButton } from "@/components/ui/block-button";
import { useTranslations } from "next-intl";
import { KeyboardEvent, PointerEvent, useState } from "react";
import { tickFormat, timeTicks } from "./math";
import { useLocalFormatter } from "./use-local-formatter";
import { useWidth } from "./use-width";

const HANDLE_REACH = 14;
const HANDLE_GAP = 22;
const LABEL_WIDTH = 80;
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
  const format = useLocalFormatter();
  // While dragging, only the bar moves: the data is requested once, on release.
  const [draft, setDraft] = useState<(Range & { grip: Grip; offset: number }) | null>(null);
  const shown = draft ?? { from, to };
  const [width, measure] = useWidth();

  const share = (time: number) => clamp((time - min) / Math.max(1, max - min), 0, 1) * 100;

  /** Positions on screen: two things too close are pushed apart around their middle. */
  const spread = (first: number, second: number, gap: number, low: number, high: number) => {
    const missing = Math.max(0, gap - (second - first));
    const start = clamp(first - missing / 2, low, Math.max(low, high - (second - first + missing)));
    return [start, start + second - first + missing] as const;
  };
  const pixel = (time: number) => (share(time) / 100) * width;
  const [fromX, toX] = spread(pixel(shown.from), pixel(shown.to), HANDLE_GAP, 0, width);
  const [fromLabel, toLabel] = spread(fromX - LABEL_WIDTH / 2, toX - LABEL_WIDTH / 2, LABEL_WIDTH + 4, 0, width - LABEL_WIDTH);

  const moved = (range: Range, grip: Grip, time: number): Range => {
    if (grip === "from") return { from: clamp(time, min, range.to - MIN_RANGE_MS), to: range.to };
    if (grip === "to") return { from: range.from, to: clamp(time, range.from + MIN_RANGE_MS, max) };
    const span = range.to - range.from;
    const start = clamp(time, min, max - span);
    return { from: start, to: start + span };
  };

  const commit = (range: Range) => {
    if (range.from !== from || range.to !== to) onCommit(range.from, range.to);
  };

  const timeAt = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return min + ((event.clientX - box.left) / box.width) * (max - min);
  };

  // Close handles share their reach: the side of the middle decides which one is grabbed.
  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const time = timeAt(event);
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    let grip: Grip = "window";
    if (Math.abs(at - fromX) <= HANDLE_REACH || Math.abs(at - toX) <= HANDLE_REACH) {
      grip = at <= (fromX + toX) / 2 ? "from" : "to";
    }
    let offset = time - (grip === "to" ? to : from);
    if (grip === "window" && (time < from || time > to)) offset = (to - from) / 2;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft({ ...moved({ from, to }, grip, time - offset), grip, offset });
  };

  const drag = (event: PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    setDraft({ ...draft, ...moved(draft, draft.grip, timeAt(event) - draft.offset) });
  };

  const drop = () => {
    if (!draft) return;
    commit(draft);
    setDraft(null);
  };

  // Held keys only move the handle; the data is requested when the key is let go.
  const nudge = (grip: "from" | "to") => (event: KeyboardEvent) => {
    const days = KEY_DAYS[event.key];
    const edge = { Home: min, End: max }[event.key];
    if (!days && edge === undefined) return;
    event.preventDefault();
    const target = edge ?? shown[grip] + days * DAY;
    setDraft({ ...moved(shown, grip, target), grip, offset: 0 });
  };

  const label = (time: number) => format.date(time, { day: "numeric", month: "short", year: "2-digit" });

  const handle = (grip: "from" | "to") => (
    <span
      role="slider"
      tabIndex={0}
      aria-label={t(grip === "from" ? "startDate" : "endDate")}
      aria-valuemin={0}
      aria-valuemax={Math.round((max - min) / DAY)}
      aria-valuenow={Math.round((shown[grip] - min) / DAY)}
      aria-valuetext={label(shown[grip])}
      onKeyDown={nudge(grip)}
      onKeyUp={drop}
      onBlur={drop}
      className="absolute top-1/2 h-7 w-6 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-[5px] before:absolute before:inset-y-0 before:inset-x-1 before:rounded-[5px] before:border-[3px] before:border-navy before:bg-white before:shadow-[inset_0_-5px_0_var(--stone)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      style={{ left: grip === "from" ? fromX : toX }}
    />
  );

  return (
    <div className="hidden items-start gap-3 md:flex">
      <BlockButton className="mt-7" variant="stone" size="sm" iconOnly aria-label={t("previousPeriod")} disabled={from <= min} onClick={() => onStep(-1)}>
        <PixelArrow name="arrow-left" />
      </BlockButton>
      <div className="min-w-0 flex-1 px-2">
        <div ref={measure}>
          <div aria-hidden="true" className="relative h-7">
            {([["from", fromLabel], ["to", toLabel]] as const).map(([grip, position]) => (
              <span
                key={grip}
                className="absolute top-0 rounded bg-ink py-1 text-center text-xs font-bold whitespace-nowrap text-page"
                style={{ left: position, width: LABEL_WIDTH }}
              >
                {label(shown[grip])}
              </span>
            ))}
          </div>
          <div
            className="relative h-9 cursor-pointer touch-none select-none"
            onPointerDown={startDrag}
            onPointerMove={drag}
            onPointerUp={drop}
            onPointerCancel={() => setDraft(null)}
          >
            <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 overflow-hidden rounded-[3px] bg-[#d5dbe6] dark:bg-[#343a48]">
              <div className="absolute inset-y-0 bg-data" style={{ left: fromX, width: toX - fromX }} />
              <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_calc(100%/52_-_2px),var(--page)_calc(100%/52_-_2px)_calc(100%/52))] opacity-75" />
              <div className="absolute inset-0 rounded-[3px] ring-2 ring-navy ring-inset dark:ring-[color-mix(in_srgb,var(--navy),white_40%)]" />
            </div>
            {handle("from")}
            {handle("to")}
          </div>
        </div>
        <div aria-hidden="true" className="relative h-5 overflow-hidden text-xs text-ink-muted">
          {timeTicks(min, max, 640).filter((tick) => share(tick.time) > 3 && share(tick.time) < 97).map((tick) => (
            <span key={tick.time} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${share(tick.time)}%` }}>
              {format.date(tick.time, tickFormat(tick.unit))}
            </span>
          ))}
        </div>
      </div>
      <BlockButton className="mt-7" variant="stone" size="sm" iconOnly aria-label={t("nextPeriod")} disabled={to >= max - DAY / 24} onClick={() => onStep(1)}>
        <PixelArrow name="arrow-right" />
      </BlockButton>
    </div>
  );
}
