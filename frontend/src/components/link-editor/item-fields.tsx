"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="flex flex-col gap-2 rounded-lg border border-border p-2.5 sm:flex-row sm:items-center">
      <select
        aria-label={t("linkType", { number })}
        value={item.platformId ?? ""}
        onChange={(event) =>
          onChange({ ...item, platformId: event.target.value ? Number(event.target.value) : null })
        }
        className="h-10 shrink-0 rounded-md border border-input bg-background px-2 text-sm sm:w-32"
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
        <Input
          aria-label={t("buttonText", { number })}
          placeholder={t("buttonTextPlaceholder")}
          value={item.label}
          maxLength={60}
          onChange={(event) => onChange({ ...item, label: event.target.value })}
          className="sm:w-40"
        />
      )}
      <Input
        aria-label={t("linkAddress", { number })}
        placeholder={platform?.urlExample ?? "https://"}
        value={item.url}
        inputMode="url"
        onChange={(event) => {
          const url = event.target.value;
          const detected = detectPlatform(url, platforms);
          onChange({ ...item, url, platformId: detected?.id ?? item.platformId });
        }}
        className="min-w-0 flex-1"
      />
      {onRemove && (
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label={t("removeLink", { number })}>
          <Trash2 className="size-4" />
        </Button>
      )}
    </div>
  );
}
