"use client";

import ServerImage from "@/components/serveur/card/server-image";
import { BlockButton } from "@/components/ui/block-button";
import { ImageCropDialog } from "@/components/ui/image-crop-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useServerAction } from "@/components/server-manage/use-server-action";
import { resetServerImage, uploadServerImage } from "@/http/server";
import type { Server } from "@/types/server";
import { useTranslations } from "next-intl";
import { ChangeEvent, useRef, useState } from "react";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function ImageField({ server, canEdit, onChange }: Readonly<{ server: Server; canEdit: boolean; onChange: () => void }>) {
  const t = useTranslations("Servers.edit.image");
  const { toast } = useToast();
  const { isBusy, run } = useServerAction();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      toast({ title: t("tooLargeTitle"), description: t("tooLargeDescription"), variant: "error" });
      return;
    }
    setPendingFile(file);
  };

  const save = async (action: (token: string) => Promise<unknown>, done: string, failed: string) => {
    if (!(await run(action, done, failed))) return;
    setPendingFile(null);
    onChange();
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <ServerImage key={server.imageUrl} imageUrl={server.imageUrl} name={server.name} className="size-10" />
      {canEdit ? (
        <>
          <BlockButton variant="stone" size="sm" disabled={isBusy} onClick={() => inputRef.current?.click()}>
            {t("change")}
          </BlockButton>
          {server.hasCustomImage && (
            <BlockButton
              variant="stone"
              size="sm"
              disabled={isBusy}
              onClick={() => void save((token) => resetServerImage(server.id, token), t("resetDone"), t("resetFailed"))}
            >
              {t("reset")}
            </BlockButton>
          )}
        </>
      ) : (
        <p className="min-w-0 flex-1 text-sm text-ink-muted">{t("requiresVerification")}</p>
      )}

      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={handleFile} />
      <ImageCropDialog
        file={pendingFile}
        title={t("cropTitle")}
        description={t("cropDescription")}
        onCancel={() => setPendingFile(null)}
        onConfirm={(cropped) => save((token) => uploadServerImage(server.id, cropped, token), t("updated"), t("uploadFailed"))}
      />
    </div>
  );
}
