"use client";

import { AppearanceTab } from "@/components/link-editor/appearance-tab";
import { BlockForm } from "@/components/link-editor/block-form";
import { BlockList } from "@/components/link-editor/block-list";
import { BlockPicker } from "@/components/link-editor/block-picker";
import { Preview, type Appearance } from "@/components/link-editor/preview";
import { ShareTab } from "@/components/link-editor/share-tab";
import { linkClass } from "@/components/serveur/page/panel";
import { BlockButton } from "@/components/ui/block-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { underlineTabClass } from "@/components/ui/underline-tab";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { useOnScreen } from "@/hooks/use-on-screen";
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
  isBlankItem,
  newBlock,
  toDraft,
  toPayload,
  type DraftBlock,
} from "@/lib/link-editor";
import { linkPageShareUrl } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkPlatformType, OwnedLinkPage } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { Copy, Plus } from "lucide-react";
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
  const [newDraft, setNewDraft] = useState<DraftBlock | null>(null);
  // The saved state of the block open in the list, which "Cancel" brings back.
  const [opened, setOpened] = useState<DraftBlock | null>(null);
  const [picking, setPicking] = useState(false);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewShown, setPreviewShown] = useState(false);
  const [openedActionsRef, openedActionsShown] = useOnScreen();
  const [newActionsRef, newActionsShown] = useOnScreen();

  const blocksChanged = JSON.stringify(toPayload(blocks)) !== JSON.stringify(toPayload(page.blocks.map(toDraft)));
  const appearanceChanged = JSON.stringify(appearance) !== JSON.stringify(appearanceOf(page));
  const dirty = blocksChanged || appearanceChanged;
  const openedBlock = blocks.find((block) => block.key === opened?.key);
  const hasPendingWork = dirty || newDraft !== null;

  useEffect(() => {
    if (!hasPendingWork) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasPendingWork]);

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
        setOpened(null);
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

  const changeBlocks = (next: (current: DraftBlock[]) => DraftBlock[]) => {
    setBlocks(next);
    setErrorIndex(null);
  };

  const updateBlock = (key: string, update: (current: DraftBlock) => DraftBlock) =>
    changeBlocks((current) => current.map((block) => (block.key === key ? update(block) : block)));

  const addBlock = () => {
    changeBlocks((current) => [...current, { ...newDraft!, items: newDraft!.items.filter((item) => !isBlankItem(item)) }]);
    setNewDraft(null);
  };

  const openedForm = openedBlock && (
    <BlockForm
      key={openedBlock.key}
      draft={openedBlock}
      platforms={platforms}
      submitLabel={t("apply")}
      actionsRef={openedActionsRef}
      onChange={(update) => updateBlock(openedBlock.key, update)}
      onSubmit={() => setOpened(null)}
      onCancel={() => {
        updateBlock(openedBlock.key, (current) => ({ ...opened!, visible: current.visible }));
        setOpened(null);
      }}
      onRemove={() => changeBlocks((current) => current.filter((block) => block.key !== openedBlock.key))}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">{t("title")}</h1>
        <div className="flex items-center text-[15px] text-ink-muted">
          <span className="min-w-0 truncate">{linkPageShareUrl(page).replace("https://", "")}</span>
          <button type="button" aria-label={t("copy")} title={t("copy")} onClick={copy} className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-ink hover:text-data focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-(--block-focus)">
            <Copy aria-hidden="true" className="size-4.5" />
          </button>
          <Link href={`/@${page.handle}`} target="_blank" className={cn(linkClass, "ml-auto shrink-0 pl-2 focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-(--block-focus)")}>
            {t("view")}
          </Link>
        </div>
      </div>

      {page.suspendedAt && (
        <p role="alert" className="rounded-lg border border-red-600/40 bg-red-600/10 px-3 py-2 text-sm">
          {t("suspended")}
        </p>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <div role="group" aria-label={t("title")} className="flex gap-1 border-b border-line">
            {TABS.map((name) => (
              <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)} className={underlineTabClass(tab === name)}>
                {t(`tabs.${name}`)}
              </button>
            ))}
          </div>

          <div className={cn("flex flex-col gap-3", isPreviewShown && "max-xl:hidden")}>
            {tab === "content" && (
              <>
                <div className="mb-2 flex gap-2">
                  <BlockButton className="flex-1" aria-label={t("addBlock")} onClick={() => setPicking(true)} disabled={blocks.length >= MAX_BLOCKS}>
                    <Plus aria-hidden="true" className="sm:hidden" />
                    <span className="sm:hidden">{t("addBlockShort")}</span>
                    <span className="max-sm:hidden">{t("addBlock")}</span>
                  </BlockButton>
                  <BlockButton variant="stone" aria-label={t("addSection")} onClick={() => setNewDraft(newBlock("section"))} disabled={blocks.length >= MAX_BLOCKS}>
                    <Plus aria-hidden="true" className="sm:hidden" />
                    <span className="sm:hidden">{t("addSectionShort")}</span>
                    <span className="max-sm:hidden">{t("addSection")}</span>
                  </BlockButton>
                </div>
                {newDraft && (
                  <div className="rounded-lg border border-data bg-tile p-3">
                    <BlockForm
                      key={newDraft.key}
                      draft={newDraft}
                      platforms={platforms}
                      submitLabel={t("add")}
                      actionsRef={newActionsRef}
                      onChange={(update) => setNewDraft((current) => current && update(current))}
                      onSubmit={addBlock}
                      onCancel={() => setNewDraft(null)}
                    />
                  </div>
                )}
                {blocks.length === 0 && !newDraft && <p className="py-6 text-center text-sm text-ink-muted">{t("empty")}</p>}
                <BlockList
                  blocks={blocks}
                  platforms={platforms}
                  errorIndex={errorIndex}
                  openKey={openedBlock?.key ?? null}
                  form={openedForm}
                  onChange={(next) => changeBlocks(() => next)}
                  onToggle={(block) => setOpened(openedBlock?.key === block.key ? null : block)}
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

      <div className={cn("pointer-events-none sticky bottom-3 z-20 flex flex-col gap-2", !dirty && "xl:hidden")}>
        <BlockButton
          size="sm"
          variant="white"
          className={cn("pointer-events-auto self-end xl:hidden", (openedActionsShown || newActionsShown) && "invisible")}
          aria-expanded={isPreviewShown}
          onClick={() => setPreviewShown(!isPreviewShown)}
        >
          {t("preview")}
        </BlockButton>
        {dirty && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-lg border border-line bg-tile p-3 shadow-lg">
            <p role="status" className="min-w-0 text-sm font-bold">
              {t("unsaved")}
            </p>
            <BlockButton size="sm" className="shrink-0" onClick={save} disabled={isSaving}>
              {isSaving ? t("saving") : t("save")}
            </BlockButton>
          </div>
        )}
      </div>

      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t("addBlock")}</DialogTitle>
          </DialogHeader>
          <BlockPicker
            platforms={platforms}
            onPick={(draft) => {
              setPicking(false);
              setNewDraft(draft);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
