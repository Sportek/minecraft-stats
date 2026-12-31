import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const PATHS = {
  "arrow-left": "M3 0h1v1h-1zM2 1h2v1h-2zM1 2h3v1h-3zM0 3h8v2h-8zM1 5h3v1h-3zM2 6h2v1h-2zM3 7h1v1h-1z",
  "arrow-right": "M4 0h1v1h-1zM4 1h2v1h-2zM4 2h3v1h-3zM0 3h8v2h-8zM4 5h3v1h-3zM4 6h2v1h-2zM4 7h1v1h-1z",
  "arrow-up": "M3 0h2v1h-2zM2 1h4v1h-4zM1 2h6v1h-6zM0 3h8v1h-8zM3 4h2v4h-2z",
  "arrow-down": "M3 0h2v4h-2zM0 4h8v1h-8zM1 5h6v1h-6zM2 6h4v1h-4zM3 7h2v1h-2z",
  "chevron-left": "M4 0h2v1h-2zM3 1h3v1h-3zM2 2h3v1h-3zM1 3h3v2h-3zM2 5h3v1h-3zM3 6h3v1h-3zM4 7h2v1h-2z",
  "chevron-right": "M2 0h2v1h-2zM2 1h3v1h-3zM3 2h3v1h-3zM4 3h3v2h-3zM3 5h3v1h-3zM2 6h3v1h-3zM2 7h2v1h-2z",
  "chevron-up": "M3 1h2v1h-2zM2 2h4v1h-4zM1 3h6v1h-6zM0 4h3v1h-3zM5 4h3v1h-3zM0 5h2v1h-2zM6 5h2v1h-2z",
  "chevron-down": "M0 2h2v1h-2zM6 2h2v1h-2zM0 3h3v1h-3zM5 3h3v1h-3zM1 4h6v1h-6zM2 5h4v1h-4zM3 6h2v1h-2z",
  "arrow-first": "M0 0h2v8h-2zM6 0h2v1h-2zM5 1h3v1h-3zM4 2h4v1h-4zM3 3h5v2h-5zM4 5h4v1h-4zM5 6h3v1h-3zM6 7h2v1h-2z",
  "arrow-last": "M0 0h2v1h-2zM6 0h2v8h-2zM0 1h3v1h-3zM0 2h4v1h-4zM0 3h5v2h-5zM0 5h4v1h-4zM0 6h3v1h-3zM0 7h2v1h-2z",
  "trend-up": "M3 1h2v2h-2zM2 3h4v2h-4zM1 5h6v2h-6z",
  "trend-down": "M1 1h6v2h-6zM2 3h4v2h-4zM3 5h2v2h-2z",
};

type PixelArrowProps = Omit<ComponentProps<"svg">, "children"> & { name: keyof typeof PATHS };

export function PixelArrow({ name, className, ...props }: PixelArrowProps) {
  return (
    <svg
      viewBox="0 0 8 8"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={cn("pixel-arrow size-4 shrink-0", className)}
      {...props}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
