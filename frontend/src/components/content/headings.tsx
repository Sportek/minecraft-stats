import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const PageTitle = ({ className, ...props }: ComponentProps<"h1">) => (
  <h1 className={cn("text-3xl font-extrabold tracking-[-0.035em] text-balance text-ink md:text-4xl", className)} {...props} />
);

export const SectionTitle = ({ className, ...props }: ComponentProps<"h2">) => (
  <h2 className={cn("mb-3.5 text-2xl max-sm:mb-5 font-extrabold tracking-[-0.03em] text-ink", className)} {...props} />
);
