import { cn } from "@/lib/utils";

export const underlineTabClass = (isActive: boolean) =>
  cn(
    "-mb-px cursor-pointer border-b-4 px-3.5 py-2.5 text-center font-bold max-sm:flex-1 max-sm:px-1",
    "focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-(--block-focus)",
    isActive ? "border-data text-ink" : "border-transparent text-ink-muted hover:text-ink"
  );
