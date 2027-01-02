"use client";

import { PixelArrow } from "@/components/ui/pixel-arrow";
import { Chip, GuardedChip, isLocked } from "@/components/stats/chips";
import {
  Allowance,
  DAY,
  effectiveResolution,
  Period,
  presetAvailability,
  PresetId,
  rangePeriod,
  RESOLUTIONS,
  resolutionAvailability,
} from "@/components/stats/period";
import { useMediaQuery } from "@/hooks/use-media-query";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UpsellNote, useUnlock } from "@/components/upsell/unlock";
import * as Dialog from "@radix-ui/react-dialog";
import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Calendar } from "./calendar";
import { useLocalFormatter } from "./use-local-formatter";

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
  const format = useLocalFormatter();
  const unlock = useUnlock();
  const [open, setOpen] = useState(false);
  const isPhone = useMediaQuery("(max-width: 767px)");

  const resolution = effectiveResolution(period);
  const spansYears = new Date(from).getFullYear() !== new Date(to).getFullYear();
  const label = (time: number) =>
    format.date(time, { day: "numeric", month: "short", year: spansYears ? "numeric" : undefined });
  const endsNow = now - to < DAY / 24;
  const isPreset = (preset: PresetId) => period.kind === "preset" && period.preset === preset;
  const selectPreset = (preset: PresetId) => onChange({ kind: "preset", preset, resolution: period.resolution });

  const upgrade = allowance.upgrade;
  const hasLockedOption =
    LONG_PRESETS.some((preset) => isLocked(presetAvailability(preset, allowance))) ||
    RESOLUTIONS.some((option) => isLocked(resolutionAvailability(period, option, allowance)));

  const triggerClass = "-mx-2 -my-1 self-start rounded-md px-2 py-1 text-left hover:bg-panel focus-visible:outline-2 focus-visible:outline-ring";
  const title = (
    <>
      <span className="flex items-center gap-1.5 text-lg font-extrabold tracking-tight md:text-xl">
        {label(from)} – {endsNow ? t("chart.now") : label(to - 1)}
        <PixelArrow name="chevron-down" className="text-ink-muted" />
      </span>
      <span className="hidden text-sm text-ink-muted md:block">
        {t("chart.days", { count: Math.max(1, Math.round((to - from) / DAY)) })}
      </span>
    </>
  );
  const choices = (
    <>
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
    </>
  );

  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between">
      {isPhone ? (
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger className={triggerClass}>{title}</Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(0_0_0/0.55)] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[calc(100dvh-3rem)] space-y-3 overflow-y-auto overscroll-contain rounded-t-[14px] bg-page p-3.5 shadow-[0_-14px_40px_rgb(0_0_0/0.35)] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom motion-reduce:animate-none"
            >
              <Dialog.Title className="sr-only">{t("period.ariaLabel")}</Dialog.Title>
              <div aria-hidden="true" className="mx-auto h-[5px] w-11 rounded-full bg-line" />
              {choices}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger className={triggerClass}>{title}</PopoverTrigger>
          {/* Always below the date: the page scrolls rather than the card being cut. */}
          <PopoverContent side="bottom" align="start" avoidCollisions={false} className="w-80 space-y-3 p-3">
            {choices}
          </PopoverContent>
        </Popover>
      )}

      <BlockButtonGroup aria-label={t("period.ariaLabel")} className="block-btn-group-quiet justify-between gap-0 sm:justify-start sm:gap-2">
        {QUICK_PRESETS.map((preset) => {
          const availability = presetAvailability(preset, allowance);
          const locked = isLocked(availability);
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
