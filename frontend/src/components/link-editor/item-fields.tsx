"use client";

import { inputClass } from "@/lib/form-classes";
import { cn } from "@/lib/utils";
import { BlockButton } from "@/components/ui/block-button";
import { detectPlatform, type DraftItem } from "@/lib/link-editor";
import type { LinkPlatformType } from "@/types/link-page";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";

export function ItemFields({
  item,
  index,
  platforms,
  withLabel,
  onChange,
  onRemove,
}: Readonly<{
  item: DraftItem;
  index: number;
  platforms: LinkPlatformType[];
  withLabel: boolean;
  onChange: (item: DraftItem) => void;
  onRemove?: () => void;
}>) {
  const t = useTranslations("LinkEditor.form");
  const platform = platforms.find((candidate) => candidate.id === item.platformId);
  const number = index + 1;

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-2.5 sm:flex-row sm:items-center">
      <select
        aria-label={t("linkType", { number })}
        value={item.platformId ?? ""}
        onChange={(event) =>
          onChange({ ...item, platformId: event.target.value ? Number(event.target.value) : null })
        }
        className={cn(inputClass, "shrink-0 px-2 sm:w-32")}
      >
        <option value="">{t("anyType")}</option>
        {platforms
          .filter((option) => option.enabled || option.id === item.platformId)
          .map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      {withLabel && (
        <input
          className={cn(inputClass, "sm:w-40")}
          aria-label={t("buttonText", { number })}
          placeholder={t("buttonTextPlaceholder")}
          value={item.label}
          maxLength={60}
          onChange={(event) => onChange({ ...item, label: event.target.value })}
        />
      )}
      <input
        className={cn(inputClass, "min-w-0 sm:flex-1")}
        aria-label={t("linkAddress", { number })}
        placeholder={platform?.urlExample ?? "https://"}
        value={item.url}
        inputMode="url"
        onChange={(event) => {
          const url = event.target.value;
          const detected = detectPlatform(url, platforms);
          onChange({ ...item, url, platformId: detected?.id ?? item.platformId });
        }}
      />
      {onRemove && (
        <BlockButton variant="stone" size="sm" iconOnly className="self-end sm:self-auto" onClick={onRemove} aria-label={t("removeLink", { number })}>
          <Trash2 className="size-4" />
        </BlockButton>
      )}
    </div>
  );
}
