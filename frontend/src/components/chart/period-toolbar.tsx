"use client";

import { Chip, GuardedChip } from "@/components/stats/chips";
import {
  Allowance,
  effectiveResolution,
  Period,
  presetAvailability,
  PresetId,
  rangePeriod,
  RESOLUTIONS,
  resolutionAvailability,
} from "@/components/stats/period";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UpsellNote, useUnlock } from "@/components/upsell/unlock";
import { ChevronDown, Lock } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { Calendar } from "./calendar";

const DAY = 86_400_000;
const QUICK_PRESETS: PresetId[] = ["24h", "7d", "30d", "3mo", "1y"];
const LONG_PRESETS: PresetId[] = ["6mo", "2y", "all"];

interface PeriodToolbarProps {
  period: Period;
  from: number;
  to: number;
  earliest: number;
  now: number;
  allowance: Allowance;
  onChange: (period: Period) => void;
}

export function PeriodToolbar({ period, from, to, earliest, now, allowance, onChange }: PeriodToolbarProps) {
  const t = useTranslations("Stats");
  const tUpsell = useTranslations("Upsell");
  const format = useFormatter();
  const unlock = useUnlock();
  const [open, setOpen] = useState(false);

  const resolution = effectiveResolution(period);
  const spansYears = new Date(from).getFullYear() !== new Date(to).getFullYear();
  const label = (time: number) =>
    format.dateTime(new Date(time), { day: "numeric", month: "short", year: spansYears ? "numeric" : undefined });
  const endsNow = now - to < DAY / 24;
  const isPreset = (preset: PresetId) => period.kind === "preset" && period.preset === preset;
  const selectPreset = (preset: PresetId) => onChange({ kind: "preset", preset, resolution: period.resolution });

  const upgrade = allowance.upgrade;
  const hasLockedOption =
    LONG_PRESETS.some((preset) => !presetAvailability(preset, allowance).available) ||
    RESOLUTIONS.some((option) => !resolutionAvailability(period, option, allowance).available);

  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="group -mx-2 -my-1 self-start rounded-md px-2 py-1 text-left hover:bg-panel focus-visible:outline-2 focus-visible:outline-ring">
          <span className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight md:text-xl">
            {label(from)} – {endsNow ? t("chart.now") : label(to)}
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
          </span>
          <span className="hidden text-sm text-ink-muted md:block">
            {t("chart.days", { count: Math.max(1, Math.round((to - from) / DAY)) })}
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="max-h-(--radix-popover-content-available-height) w-[min(20rem,calc(100vw-2rem))] space-y-3 overflow-y-auto p-3">
          <Calendar
            from={from}
            to={to}
            earliest={earliest}
            now={now}
            onPick={(start, end) => {
              setOpen(false);
              onChange(rangePeriod(start, end, earliest, now, period.resolution));
            }}
          />
          <div className="border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium">{t("chart.moreRanges")}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {LONG_PRESETS.map((preset) => (
                <GuardedChip
                  key={preset}
                  active={isPreset(preset)}
                  availability={presetAvailability(preset, allowance)}
                  feature="statsHistory"
                  onSelect={() => selectPreset(preset)}
                >
                  {t(`period.presets.${preset}`)}
                </GuardedChip>
              ))}
            </div>
          </div>
          <div className="border-t border-border pt-3">
            <p className="mb-2 text-xs font-medium">{t("period.resolution")}</p>
            <div className="grid grid-cols-3 gap-1.5">
              <Chip active={period.resolution === "auto"} onClick={() => onChange({ ...period, resolution: "auto" })}>
                {t("period.auto", { resolution: t(`period.resolutions.${resolution}`) })}
              </Chip>
              {RESOLUTIONS.map((option) => (
                <GuardedChip
                  key={option}
                  active={period.resolution === option}
                  availability={resolutionAvailability(period, option, allowance)}
                  feature="statsResolution"
                  onSelect={() => onChange({ ...period, resolution: option })}
                >
                  {t(`period.resolutions.${option}`)}
                </GuardedChip>
              ))}
            </div>
          </div>
          {upgrade && hasLockedOption && (
            <div className="border-t border-border pt-3">
              <UpsellNote feature="statsPeriod">
                {tUpsell("note.statsPeriod", { points: format.number(upgrade.maxStatBuckets) })}
              </UpsellNote>
            </div>
          )}
        </PopoverContent>
      </Popover>

      <BlockButtonGroup aria-label={t("period.ariaLabel")} className="block-btn-group-quiet justify-between gap-0 sm:justify-start sm:gap-2">
        {QUICK_PRESETS.map((preset) => {
          const availability = presetAvailability(preset, allowance);
          const locked = !availability.available && availability.reason === "needsAccount";
          return (
            <BlockButton
              key={preset}
              variant="stone"
              size="sm"
              aria-pressed={isPreset(preset)}
              disabled={!availability.available && !locked}
              onClick={() => (locked ? unlock("statsHistory") : selectPreset(preset))}
            >
              {locked && <Lock aria-hidden="true" />}
              {t(`period.presets.${preset}`)}
            </BlockButton>
          );
        })}
      </BlockButtonGroup>
    </div>
  );
}
