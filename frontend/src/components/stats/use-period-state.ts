import { clampPeriod, DEFAULT_PERIOD, Period, toAllowance } from "@/components/stats/period";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useNow } from "@/hooks/use-now";
import { useState } from "react";

/** The period picked on a chart, narrowed to what the visitor's tier can read. */
export function usePeriodState() {
  const [selectedPeriod, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const entitlements = useEntitlements();
  const allowance = toAllowance(entitlements);

  // Derived rather than stored: signing out narrows the tier, and the chosen period
  // has to fall back with it or the chart answers 400.
  const now = useNow();
  const period = clampPeriod(selectedPeriod, allowance, now);

  return { period, setPeriod, allowance, entitlements, now };
}
