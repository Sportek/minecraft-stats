import { useId } from "react";
import { cn } from "@/lib/utils";

const WIDTH = 150;
const HEIGHT = 40;

/** Player curve of the last 24 hours. Draws nothing rather than faking a line. */
export function Sparkline({ series, label, className }: Readonly<{ series: number[]; label: string; className?: string }>) {
  const gradientId = useId();
  if (series.length < 2) return <span className={className} />;

  const max = Math.max(1, ...series);
  const line = series
    .map((value, i) => `${((i / (series.length - 1)) * WIDTH).toFixed(1)} ${(HEIGHT - 2 - (value / max) * (HEIGHT - 4)).toFixed(1)}`)
    .join("L");

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={cn("pointer-events-none h-10 w-full text-data", className)}
    >
      <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity="0.38" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
      </linearGradient>
      <path d={`M${line}L${WIDTH} ${HEIGHT}L0 ${HEIGHT}z`} fill={`url(#${gradientId})`} />
      <path d={`M${line}`} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
