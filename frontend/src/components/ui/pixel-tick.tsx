import { cn } from "@/lib/utils";

const ROWS = ["......#", ".....##", "#...###", "##.###.", "#####..", ".###...", "..#...."];
const PATH = ROWS.flatMap((row, y) => [...row].map((pixel, x) => (pixel === "#" ? `M${x} ${y}h1v1h-1z` : ""))).join("");

/** The verified mark, drawn on the same 7x7 grid as the favorite heart. */
export function PixelTick({ className }: Readonly<{ className?: string }>) {
  return (
    <svg aria-hidden="true" viewBox="0 0 7 7" shapeRendering="crispEdges" className={cn("size-5 shrink-0 fill-current", className)}>
      <path d={PATH} />
    </svg>
  );
}
