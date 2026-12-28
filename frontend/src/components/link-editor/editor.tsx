"use client";

import { AppearanceTab } from "@/components/link-editor/appearance-tab";
import { BlockForm } from "@/components/link-editor/block-form";
import { BlockList } from "@/components/link-editor/block-list";
import { BlockPicker } from "@/components/link-editor/block-picker";
import { Preview, type Appearance } from "@/components/link-editor/preview";
import { ShareTab } from "@/components/link-editor/share-tab";
import { Button } from "@/components/ui/button";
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
import { Copy, ExternalLink, Plus } from "lucide-react";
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
    if (!window.confirm(t("share.deleteConfirm"))) return;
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

  const closeDialog = () => {
    setPicking(false);
    setEditing(null);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
            <p className="text-sm text-muted-foreground">{dirty ? t("unsaved") : t("subtitle")}</p>
          </div>
          <Button variant="accent" onClick={save} disabled={!dirty || isSaving}>
            {isSaving ? t("saving") : t("save")}
          </Button>
        </div>

        {page.suspendedAt && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
            {t("suspended")}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
          <span className="w-full min-w-0 truncate text-sm text-muted-foreground sm:w-auto sm:flex-1">
            {linkPageShareUrl({ ...page, handle: "" }).replace("https://", "")}
            <span className="font-bold text-foreground">{page.handle}</span>
          </span>
          <Button variant="outline" size="sm" onClick={copy}>
            <Copy className="mr-2 size-4" />
            {t("copy")}
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/@${page.handle}`} target="_blank">
              <ExternalLink className="mr-2 size-4" />
              {t("view")}
            </Link>
          </Button>
        </div>

        <div role="tablist" className="flex gap-1 border-b border-border">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === name}
              onClick={() => setTab(name)}
              className={cn(
                "border-b-2 px-3.5 py-2 text-sm font-semibold",
                tab === name ? "border-accent text-foreground" : "border-transparent text-muted-foreground",
              )}
            >
              {t(`tabs.${name}`)}
            </button>
          ))}
        </div>

        {tab === "content" && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button variant="accent" onClick={() => setPicking(true)} disabled={blocks.length >= MAX_BLOCKS}>
                <Plus className="mr-2 size-4" />
                {t("addBlock")}
              </Button>
              <Button variant="outline" onClick={() => setEditing(newBlock("section"))} disabled={blocks.length >= MAX_BLOCKS}>
                <Plus className="mr-2 size-4" />
                {t("addSection")}
              </Button>
            </div>
            {blocks.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">{t("empty")}</p>}
            <BlockList
              blocks={blocks}
              platforms={platforms}
              errorIndex={errorIndex}
              onChange={(next) => {
                setBlocks(next);
                setErrorIndex(null);
              }}
              onEdit={setEditing}
            />
          </>
        )}
        {tab === "appearance" && <AppearanceTab value={appearance} onChange={setAppearance} />}
        {tab === "share" && <ShareTab key={page.handle} page={page} onUpdate={update} onDelete={remove} />}
      </div>

      <div className="xl:sticky xl:top-20">
        <Preview appearance={appearance} blocks={blocks} platforms={platforms} />
      </div>

      <Dialog open={picking || editing !== null} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editing ? t(`kinds.${editing.type}`) : t("addBlock")}</DialogTitle>
          </DialogHeader>
          {editing ? (
            <BlockForm
              key={editing.key}
              initial={editing}
              platforms={platforms}
              submitLabel={isNew ? t("add") : t("apply")}
              onSubmit={submitBlock}
              onCancel={closeDialog}
            />
          ) : (
            <BlockPicker
              platforms={platforms}
              onPick={(draft) => {
                setPicking(false);
                setEditing(draft);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
