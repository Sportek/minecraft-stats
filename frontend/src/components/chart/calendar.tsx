"use client";

import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { startOfDay } from "./math";
import { useLocalFormatter } from "./use-local-formatter";

interface CalendarProps {
  from: number;
  to: number;
  earliest: number;
  now: number;
  onPick: (from: number, to: number) => void;
}

const nextDay = (time: number) => new Date(time).setHours(24, 0, 0, 0);
const addMonths = (time: number, count: number) => {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth() + count, 1).getTime();
};

/** Two clicks pick a range: the first day, then the last one, in any order. */
export function Calendar({ from, to, earliest, now, onPick }: CalendarProps) {
  const t = useTranslations("Stats.chart");
  const format = useLocalFormatter();
  const [month, setMonth] = useState(() => addMonths(to, 0));
  const [firstDay, setFirstDay] = useState<number | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const first = new Date(month);
  const leading = (first.getDay() + 6) % 7;
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const days = Array.from({ length }, (_, index) => new Date(first.getFullYear(), first.getMonth(), index + 1).getTime());
  // 2024-01-01 is a Monday.
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    format.date(new Date(2024, 0, 1 + index).getTime(), { weekday: "narrow" })
  );

  const other = firstDay === null ? startOfDay(to - 1) : (hoveredDay ?? firstDay);
  const anchor = firstDay ?? startOfDay(from);
  const low = Math.min(anchor, other);
  const high = Math.max(anchor, other);

  const pick = (day: number) => {
    if (firstDay === null) return setFirstDay(day);
    setFirstDay(null);
    onPick(Math.min(firstDay, day), nextDay(Math.max(firstDay, day)));
  };

  const monthButton = (direction: -1 | 1) => (
    <button
      type="button"
      className="flex size-9 items-center justify-center rounded-md hover:bg-panel focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-30"
      aria-label={t(direction < 0 ? "previousMonth" : "nextMonth")}
      disabled={direction < 0 ? month <= earliest : addMonths(month, 1) > now}
      onClick={() => setMonth(addMonths(month, direction))}
    >
      {direction < 0 ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
    </button>
  );

  return (
    <div>
      <div className="flex items-center justify-between">
        {monthButton(-1)}
        <p className="font-bold first-letter:uppercase">{format.date(month, { month: "long", year: "numeric" })}</p>
        {monthButton(1)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-y-0.5 text-center text-sm">
        {weekdays.map((weekday, index) => (
          <span key={index} aria-hidden="true" className="py-1 text-xs text-ink-muted">
            {weekday}
          </span>
        ))}
        {Array.from({ length: leading }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {days.map((day) => (
          <button
            key={day}
            type="button"
            disabled={nextDay(day) <= earliest || day > now}
            aria-label={format.date(day, { dateStyle: "long" })}
            aria-pressed={day === low || day === high}
            onClick={() => pick(day)}
            onPointerEnter={() => setHoveredDay(day)}
            className={cn(
              "h-9 rounded-sm font-semibold hover:bg-panel focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-30",
              day > low && day < high && "rounded-none bg-data/15",
              (day === low || day === high) && "bg-data text-white hover:bg-data"
            )}
          >
            {new Date(day).getDate()}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 text-center text-xs text-ink-muted">
        {t(firstDay === null ? "chooseStart" : "chooseEnd")}
      </p>
    </div>
  );
}
