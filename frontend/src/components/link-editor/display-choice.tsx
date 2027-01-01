"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

const Mark = ({ className }: Readonly<{ className: string }>) => <i className={`block rounded-[3px] ${className}`} />;

const LargePreview = () => (
  <span className="grid h-15.5 content-between rounded bg-panel p-2">
    <span className="flex items-center gap-1.5">
      <Mark className="size-4.5 bg-data" />
      <Mark className="h-1.5 w-3/5 bg-line" />
    </span>
    <Mark className="h-3.5 bg-line" />
  </span>
);

const CompactPreview = () => (
  <span className="grid h-15.5 grid-cols-2 content-center gap-1.5">
    {[0, 1].map((block) => (
      <span key={block} className="grid gap-1.5 rounded bg-panel p-2">
        <Mark className="size-4 bg-data" />
        <Mark className="h-1.5 bg-line" />
      </span>
    ))}
  </span>
);

const OPTIONS = [
  { compact: false, label: "displayLarge", Preview: LargePreview },
  { compact: true, label: "displayCompact", Preview: CompactPreview },
] as const;

export function DisplayChoice({ compact, onChange }: Readonly<{ compact: boolean; onChange: (compact: boolean) => void }>) {
  const t = useTranslations("LinkEditor.form");
  const name = useId();

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold">{t("display")}</legend>
      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((option) => (
          <label
            key={option.label}
            className="flex cursor-pointer flex-col gap-2.5 rounded-lg border-2 border-line bg-tile p-2.5 text-sm font-bold has-checked:border-data has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--block-focus)"
          >
            <span aria-hidden="true">
              <option.Preview />
            </span>
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name={name}
                checked={compact === option.compact}
                onChange={() => onChange(option.compact)}
                className="size-4 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-ink-muted outline-none checked:border-5 checked:border-data"
              />
              {t(option.label)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
