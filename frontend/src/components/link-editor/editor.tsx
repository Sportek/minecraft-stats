"use client";

import { AppearanceTab } from "@/components/link-editor/appearance-tab";
import { BlockForm } from "@/components/link-editor/block-form";
import { BlockList } from "@/components/link-editor/block-list";
import { BlockPicker } from "@/components/link-editor/block-picker";
import { Preview, type Appearance } from "@/components/link-editor/preview";
import { ShareTab } from "@/components/link-editor/share-tab";
import { BlockButton, BlockButtonGroup } from "@/components/ui/block-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { Link } from "@/i18n/navigation";
import {
  deleteMyLinkPage,
  saveMyLinkBlocks,
  updateMyLinkPage,
  type PageSettings,
} from "@/http/link-editor";
import { ApiError } from "@/http/client";
import {
  errorBlockIndex,
  MAX_BLOCKS,
  newBlock,
  toDraft,
  toPayload,
  type DraftBlock,
} from "@/lib/link-editor";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkPlatformType, OwnedLinkPage } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const TABS = ["content", "appearance", "share"] as const;

const appearanceOf = ({ avatarUrl, displayName, bio, locale, theme, accentColor }: OwnedLinkPage): Appearance => ({
  avatarUrl,
  displayName,
  bio,
  locale,
  theme,
  accentColor,
});

const fieldOf = (error: unknown) =>
  error instanceof ApiError
    ? (error.body as { errors?: { field?: string }[] } | undefined)?.errors?.[0]?.field
    : undefined;

export function Editor({
  page,
  platforms,
  onChange,
}: Readonly<{
  page: OwnedLinkPage;
  platforms: LinkPlatformType[];
  onChange: (page: OwnedLinkPage | null) => void;
}>) {
  const t = useTranslations("LinkEditor");
  const { getToken } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]>("content");
  const [blocks, setBlocks] = useState(() => page.blocks.map(toDraft));
  const [appearance, setAppearance] = useState(() => appearanceOf(page));
  const [editing, setEditing] = useState<DraftBlock | null>(null);
  const [picking, setPicking] = useState(false);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewShown, setPreviewShown] = useState(false);

  const blocksChanged = JSON.stringify(toPayload(blocks)) !== JSON.stringify(toPayload(page.blocks.map(toDraft)));
  const appearanceChanged = JSON.stringify(appearance) !== JSON.stringify(appearanceOf(page));
  const dirty = blocksChanged || appearanceChanged;
  const isNew = editing !== null && !blocks.some((block) => block.key === editing.key);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const fail = (error: unknown) =>
    toast({ title: error instanceof Error ? error.message : t("failed"), variant: "error" });

  const save = async () => {
    setIsSaving(true);
    setErrorIndex(null);
    try {
      const token = getToken() ?? "";
      let saved = page;
      if (appearanceChanged) {
        saved = await updateMyLinkPage({ ...appearance, bio: appearance.bio?.trim() || null }, token);
        setAppearance(appearanceOf(saved));
        onChange(saved);
      }
      if (blocksChanged) {
        saved = await saveMyLinkBlocks(toPayload(blocks), token);
        setBlocks(saved.blocks.map(toDraft));
        onChange(saved);
      }
      toast({ title: t("saved"), variant: "success" });
    } catch (error) {
      setErrorIndex(errorBlockIndex(fieldOf(error)));
      fail(error);
    }
    setIsSaving(false);
  };

  const update = async (settings: PageSettings) => {
    try {
      onChange(await updateMyLinkPage(settings, getToken() ?? ""));
      return true;
    } catch (error) {
      fail(error);
      return false;
    }
  };

  const remove = async () => {
    try {
      await deleteMyLinkPage(getToken() ?? "");
      onChange(null);
    } catch (error) {
      fail(error);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(linkPageShareUrl(page));
    toast({ title: t("copied"), variant: "success" });
  };

  const submitBlock = (draft: DraftBlock) => {
    setBlocks(isNew ? [...blocks, draft] : blocks.map((block) => (block.key === draft.key ? draft : block)));
    setEditing(null);
    setErrorIndex(null);
  };

  const removeBlock = (key: string) => {
    setBlocks(blocks.filter((block) => block.key !== key));
    setEditing(null);
    setErrorIndex(null);
  };

  const form = editing && (
    <BlockForm
      key={editing.key}
      initial={editing}
      platforms={platforms}
      submitLabel={isNew ? t("add") : t("apply")}
      onSubmit={submitBlock}
      onCancel={() => setEditing(null)}
      onRemove={isNew ? undefined : () => removeBlock(editing.key)}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <div className="flex flex-wrap gap-2">
          <BlockButton asChild size="sm" variant="stone">
            <Link href={`/@${page.handle}`} target="_blank">
              {t("view")}
            </Link>
          </BlockButton>
          <BlockButton size="sm" variant="stone" onClick={copy}>
            {t("copy")}
          </BlockButton>
        </div>
      </div>

      {page.suspendedAt && (
        <p role="alert" className="rounded-lg border border-red-600/40 bg-red-600/10 px-3 py-2 text-sm">
          {t("suspended")}
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <BlockButtonGroup aria-label={t("title")} className="max-sm:[&_.block-btn-face]:px-3">
              {TABS.map((name) => (
                <BlockButton key={name} size="sm" variant="stone" aria-pressed={tab === name} onClick={() => setTab(name)}>
                  {t(`tabs.${name}`)}
                </BlockButton>
              ))}
            </BlockButtonGroup>
            <BlockButton
              size="sm"
              variant="white"
              className="w-full sm:ml-auto sm:w-auto xl:hidden"
              aria-expanded={isPreviewShown}
              onClick={() => setPreviewShown(!isPreviewShown)}
            >
              {t("preview")}
            </BlockButton>
          </div>

          <div className={cn("flex flex-col gap-3", isPreviewShown && "max-xl:hidden")}>
            {tab === "content" && (
              <>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <BlockButton className="sm:flex-1" onClick={() => setPicking(true)} disabled={blocks.length >= MAX_BLOCKS}>
                    {t("addBlock")}
                  </BlockButton>
                  <BlockButton variant="stone" onClick={() => setEditing(newBlock("section"))} disabled={blocks.length >= MAX_BLOCKS}>
                    {t("addSection")}
                  </BlockButton>
                </div>
                {isNew && <div className="rounded-lg border border-data bg-tile p-3">{form}</div>}
                {blocks.length === 0 && !isNew && <p className="py-6 text-center text-sm text-ink-muted">{t("empty")}</p>}
                <BlockList
                  blocks={blocks}
                  platforms={platforms}
                  errorIndex={errorIndex}
                  openKey={editing?.key ?? null}
                  form={form}
                  onChange={(next) => {
                    setBlocks(next);
                    setErrorIndex(null);
                  }}
                  onToggle={(block) => setEditing(editing?.key === block.key ? null : block)}
                />
              </>
            )}
            {tab === "appearance" && <AppearanceTab value={appearance} onChange={setAppearance} />}
            {tab === "share" && <ShareTab key={page.handle} page={page} onUpdate={update} onDelete={remove} />}
          </div>
        </div>

        <div className={cn("mx-auto w-full max-w-[420px] xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto", !isPreviewShown && "max-xl:hidden")}>
          <Preview appearance={appearance} blocks={blocks} platforms={platforms} />
        </div>
      </div>

      {dirty && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-tile p-3 shadow-lg">
          <p role="status" className="text-sm font-bold">
            {t("unsaved")}
          </p>
          <BlockButton size="sm" onClick={save} disabled={isSaving}>
            {isSaving ? t("saving") : t("save")}
          </BlockButton>
        </div>
      )}

      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("addBlock")}</DialogTitle>
          </DialogHeader>
          <BlockPicker
            platforms={platforms}
            onPick={(draft) => {
              setPicking(false);
              setEditing(draft);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
