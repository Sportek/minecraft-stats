"use client";

import { ChannelPicker } from "@/components/link-editor/channel-picker";
import { ImageField } from "@/components/link-editor/image-field";
import { ItemFields } from "@/components/link-editor/item-fields";
import { ServerPicker } from "@/components/link-editor/server-picker";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { HoldButton } from "@/components/ui/hold-button";
import { Switch } from "@/components/ui/switch";
import { inputClass } from "@/lib/form-classes";
import { COMPACTABLE_TYPES, ITEM_LIMITS, newItem, type DraftBlock, type DraftItem } from "@/lib/link-editor";
import type { LinkPlatformType } from "@/types/link-page";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const isBlank = (item: DraftItem) => !item.url.trim() || item.url.trim() === "mailto:";

const isChannelBlock = (draft: DraftBlock) => draft.type === "youtube" || draft.type === "twitch";

const missingField = (draft: DraftBlock) => {
  if ((draft.type === "section" || draft.type === "card") && !draft.title.trim()) return "title";
  if (draft.type === "server" && !draft.serverId) return "server";
  if ((draft.type === "link" || draft.type === "icons") && draft.items.every(isBlank)) return "url";
  // A saved block stays editable while YouTube is down: the server checks its address anyway.
  const unknownChannel = !draft.youtube && !draft.twitch && (draft.id === undefined || draft.items.every(isBlank));
  if (isChannelBlock(draft) && unknownChannel) return "channel";
  return null;
};

function Choice({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string;
  options: { value: boolean; label: string }[];
  value: boolean;
  onChange: (value: boolean) => void;
}>) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-bold">{label}</span>
      <BlockButtonGroup aria-label={label}>
        {options.map((option) => (
          <BlockButton
            key={String(option.value)}
            size="sm"
            variant="stone"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </BlockButton>
        ))}
      </BlockButtonGroup>
    </div>
  );
}

export function BlockForm({
  initial,
  platforms,
  submitLabel,
  onSubmit,
  onCancel,
  onRemove,
}: Readonly<{
  initial: DraftBlock;
  platforms: LinkPlatformType[];
  submitLabel: string;
  onSubmit: (draft: DraftBlock) => void;
  onCancel: () => void;
  /** Absent for a block not added yet. */
  onRemove?: () => void;
}>) {
  const t = useTranslations("LinkEditor.form");
  const editor = useTranslations("LinkEditor");
  const [draft, setDraft] = useState(initial);
  const [missing, setMissing] = useState<ReturnType<typeof missingField>>(null);
  const set = (fields: Partial<DraftBlock>) => setDraft((current) => ({ ...current, ...fields }));

  const limit = ITEM_LIMITS[draft.type];
  const hasText = draft.type !== "icons" && draft.type !== "section";
  const hasDescription = hasText && !isChannelBlock(draft) && !(draft.type === "server" && draft.compact);
  const hasImage = draft.type === "card" || draft.type === "link";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = missingField(draft);
    setMissing(problem);
    if (!problem) onSubmit({ ...draft, items: draft.items.filter((item) => !isBlank(item)) });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {draft.type === "server" && (
        <ServerPicker selected={draft.server} onSelect={(server) => set({ server, serverId: server.id })} />
      )}

      {hasImage && (
        <ImageField
          label={t("image")}
          value={draft.imageUrl}
          aspect={draft.type === "card" ? 2 : 1}
          onChange={(imageUrl) => set({ imageUrl })}
        />
      )}

      {draft.type !== "icons" && (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-bold" htmlFor="block-title">{t(`title.${draft.type}`)}</label>
          <input className={inputClass} id="block-title" value={draft.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} />
        </div>
      )}

      {hasDescription && (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-bold" htmlFor="block-description">{t("description")}</label>
          <input
            className={inputClass}
            id="block-description"
            value={draft.description}
            maxLength={200}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>
      )}

      {draft.type === "youtube" && (
        <ChannelPicker
          source="youtube"
          item={draft.items[0]}
          channel={draft.youtube}
          onChange={(item, youtube) => set({ items: [item], youtube })}
        />
      )}

      {draft.type === "youtube" && !draft.compact && (
        <Choice
          label={t("videosShown")}
          options={[
            { value: false, label: t("latestSeveral") },
            { value: true, label: t("latestOne") },
          ]}
          value={draft.latestOnly}
          onChange={(latestOnly) => set({ latestOnly })}
        />
      )}

      {draft.type === "twitch" && (
        <ChannelPicker
          source="twitch"
          item={draft.items[0]}
          channel={draft.twitch}
          onChange={(item, twitch) => set({ items: [item], twitch })}
        />
      )}

      {limit > 0 && !isChannelBlock(draft) && (
        <div className="flex flex-col gap-2">
          {limit > 1 && <span className="text-sm font-medium">{t("links", { max: limit })}</span>}
          {draft.items.map((item, index) => (
            <ItemFields
              key={item.key}
              item={item}
              index={index}
              platforms={platforms}
              withLabel={draft.type === "card"}
              onChange={(next) => set({ items: draft.items.map((other) => (other.key === next.key ? next : other)) })}
              onRemove={limit > 1 ? () => set({ items: draft.items.filter((other) => other.key !== item.key) }) : undefined}
            />
          ))}
          {draft.items.length < limit && limit > 1 && (
            <BlockButton size="sm" variant="stone" className="self-start" onClick={() => set({ items: [...draft.items, newItem()] })}>
              <Plus aria-hidden="true" />
              {t("addLink")}
            </BlockButton>
          )}
        </div>
      )}

      {COMPACTABLE_TYPES.includes(draft.type) && (
        <div className="flex flex-col gap-1.5">
          <Choice
            label={t("display")}
            options={[
              { value: false, label: t("displayLarge") },
              { value: true, label: t("displayCompact") },
            ]}
            value={draft.compact}
            onChange={(compact) => set({ compact })}
          />
          {draft.compact && <p className="text-xs text-ink-muted">{t("compactHint")}</p>}
        </div>
      )}

      {hasText && (
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex min-w-40 flex-1 flex-col gap-1.5">
            <label className="text-sm font-bold" htmlFor="block-badge">{t("badge")}</label>
            <input
              className={inputClass}
              id="block-badge"
              value={draft.badge}
              maxLength={20}
              placeholder={t("badgePlaceholder")}
              onChange={(e) => set({ badge: e.target.value })}
            />
          </div>
          <div className="flex h-10 items-center gap-2">
            <Switch id="block-highlight" checked={draft.highlighted} onCheckedChange={(highlighted) => set({ highlighted })} />
            <label className="text-sm font-bold" htmlFor="block-highlight">{t("highlight")}</label>
          </div>
        </div>
      )}

      {missing && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {t(`missing.${missing}`)}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {onRemove && (
          <HoldButton size="sm" className="max-sm:order-last max-sm:w-full sm:mr-auto" confirmMessage={editor("list.removeConfirm")} onConfirm={onRemove}>
            {editor("list.holdToRemove")}
          </HoldButton>
        )}
        <BlockButton size="sm" variant="stone" onClick={onCancel}>
          {t("cancel")}
        </BlockButton>
        <BlockButton size="sm" type="submit">
          {submitLabel}
        </BlockButton>
      </div>
    </form>
  );
}
