"use client";

import { Button } from "@/components/ui/button";
import ImageCropDialog from "@/components/ui/image-crop-dialog";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { uploadLinkImage } from "@/http/link-editor";
import { resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { ImagePlus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

const MAX_SOURCE_BYTES = 5 * 1024 * 1024;

export function ImageField({
  label,
  value,
  onChange,
  aspect = 1,
}: Readonly<{ label: string; value: string | null; onChange: (url: string | null) => void; aspect?: number }>) {
  const t = useTranslations("LinkEditor.image");
  const { getToken } = useAuth();
  const [file, setFile] = useState<File | null>(null);

  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (picked && picked.size > MAX_SOURCE_BYTES) {
      toast({ title: t("tooLarge"), variant: "error" });
      return;
    }
    setFile(picked);
  };

  const upload = async (cropped: File) => {
    try {
      const { url } = await uploadLinkImage(cropped, getToken() ?? "");
      onChange(url);
      setFile(null);
    } catch (error) {
      toast({
        title: t("uploadFailed"),
        description: error instanceof Error ? error.message : undefined,
        variant: "error",
      });
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-3">
        <label
          className={cn(
            "relative flex h-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-input text-muted-foreground hover:border-accent",
            aspect > 1 ? "w-40" : "w-20",
          )}
        >
          {value ? (
            <Image src={resolveAssetUrl(value)} alt="" fill sizes="160px" className="object-cover" />
          ) : (
            <ImagePlus className="size-5" aria-hidden="true" />
          )}
          <span className="sr-only">{t("choose")}</span>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={pick} />
        </label>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            <Trash2 className="mr-2 size-4" />
            {t("remove")}
          </Button>
        )}
      </div>
      <ImageCropDialog
        file={file}
        aspect={aspect}
        title={t("cropTitle")}
        onCancel={() => setFile(null)}
        onConfirm={upload}
      />
    </div>
  );
}
