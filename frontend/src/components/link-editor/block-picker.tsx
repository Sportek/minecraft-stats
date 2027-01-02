"use client";

import { inputClass } from "@/lib/form-classes";
import { BLOCK_KINDS, KindIcon, type BlockKind } from "@/components/link-editor/block-kind";
import { PlatformIcon } from "@/components/link-page/platform-icon";
import { detectPlatform, newBlock, newItem, normalizeUrl, type DraftBlock } from "@/lib/link-editor";
import type { LinkPlatformType } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";

const GROUPS = ["video", "social", "other"] as const;

const OPTION =
  "flex min-h-14 items-center gap-2.5 rounded-lg border border-line bg-tile px-2.5 py-2 text-left text-[13px] font-semibold hover:border-data";

const draftFor = (kind: BlockKind, platforms: LinkPlatformType[]): DraftBlock => {
  if (kind === "youtube" || kind === "twitch") {
    const platform = detectPlatform(`https://www.${kind === "youtube" ? "youtube.com" : "twitch.tv"}`, platforms);
    return newBlock(kind, [newItem(platform?.id ?? null)]);
  }
  if (kind === "contact") return newBlock("link", [newItem(null, "mailto:")]);
  if (kind === "link" || kind === "icons") return newBlock(kind, [newItem()]);
  return newBlock(kind);
};

export function BlockPicker({
  platforms,
  onPick,
}: Readonly<{ platforms: LinkPlatformType[]; onPick: (draft: DraftBlock) => void }>) {
  const t = useTranslations("LinkEditor");
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const pastedUrl = search.includes(".") ? normalizeUrl(query) : null;
  const detected = pastedUrl ? detectPlatform(pastedUrl, platforms) : null;

  const matching = platforms.filter((platform) => platform.enabled && platform.name.toLowerCase().includes(search));

  const pickUrl = (url: string) => onPick(newBlock("link", [newItem(detected?.id ?? null, url)]));
  const pickPlatform = (platformId: number) => onPick(newBlock("link", [newItem(platformId)]));

  const pickOnEnter = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (pastedUrl) pickUrl(pastedUrl);
    else if (search && matching.length === 1) pickPlatform(matching[0].id);
  };

  return (
    <div className="flex flex-col gap-3">
      <input
        className={inputClass}
        aria-label={t("picker.search")}
        placeholder={t("picker.search")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={pickOnEnter}
      />

      {pastedUrl ? (
        <button
          type="button"
          className={OPTION}
          onClick={() => pickUrl(pastedUrl)}
        >
          <PlatformIcon item={{ id: 0, label: null, url: pastedUrl, platform: detected }} className="size-[34px]" />
          <span className="min-w-0 truncate">
            {t("picker.addLink", { type: detected?.name ?? t("kinds.link") })}
          </span>
        </button>
      ) : (
        <>
          {!search && (
            <section className="flex flex-col gap-2">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                {t("picker.blocks")}
              </h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {BLOCK_KINDS.map((kind) => (
                  <button key={kind} type="button" className={OPTION} onClick={() => onPick(draftFor(kind, platforms))}>
                    <KindIcon kind={kind} />
                    {t(`kinds.${kind}`)}
                  </button>
                ))}
              </div>
            </section>
          )}
          {GROUPS.map((group) => {
            const options = matching.filter((platform) => platform.group === group);
            if (options.length === 0) return null;
            return (
              <section key={group} className="flex flex-col gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {t(`groups.${group}`)}
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {options.map((platform) => (
                    <button
                      key={platform.id}
                      type="button"
                      className={OPTION}
                      onClick={() => pickPlatform(platform.id)}
                    >
                      <PlatformIcon item={{ id: 0, label: null, url: "", platform }} className="size-[34px]" />
                      {platform.name}
                    </button>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}
      <p className="text-[13px] text-ink-muted">{t("picker.hint")}</p>
    </div>
  );
}
