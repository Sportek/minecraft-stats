"use client";

import { BlockButton } from "@/components/ui/block-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { createLinkPlatform, updateLinkPlatform, uploadLinkPlatformIcon } from "@/http/link-editor";
import type { LinkPlatformType } from "@/types/link-page";
import { useTranslations } from "next-intl";
import { useState } from "react";

const GROUPS = ["video", "social", "other"] as const;

const parseDomains = (value: string) => [
  ...new Set(
    value
      .split(/[\s,]+/)
      .map((domain) => domain.toLowerCase().replace(/^https?:\/\/|^www\.|\/.*$/g, ""))
      .filter(Boolean),
  ),
];

export function PlatformForm({
  platform,
  nextPosition,
  onSaved,
}: Readonly<{ platform: LinkPlatformType | null; nextPosition: number; onSaved: () => void }>) {
  const t = useTranslations("Admin.linkPlatforms");
  const editor = useTranslations("LinkEditor");
  const { getToken } = useAuth();
  const [name, setName] = useState(platform?.name ?? "");
  const [color, setColor] = useState(platform?.color ?? "#1aa3ff");
  const [group, setGroup] = useState<LinkPlatformType["group"]>(platform?.group ?? "social");
  const [domains, setDomains] = useState(platform?.domains.join(", ") ?? "");
  const [urlExample, setUrlExample] = useState(platform?.urlExample ?? "");
  const [position, setPosition] = useState(String(platform?.position ?? nextPosition));
  const [icon, setIcon] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedId, setSavedId] = useState(platform?.id);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    const token = getToken() ?? "";
    const fields = {
      name,
      color,
      group,
      domains: parseDomains(domains),
      urlExample: urlExample.trim() || null,
      position: Number(position),
      enabled: platform?.enabled ?? true,
    };
    try {
      const saved = savedId
        ? await updateLinkPlatform(savedId, fields, token)
        : await createLinkPlatform(fields, token);
      // Kept so that retrying after a refused icon edits the type instead of creating it twice.
      setSavedId(saved.id);
      if (icon) await uploadLinkPlatformIcon(saved.id, icon, token);
      onSaved();
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : t("failed"), variant: "error" });
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="platform-name">{t("name")}</Label>
        <Input id="platform-name" value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="platform-icon">{t("icon")}</Label>
        <Input
          id="platform-icon"
          type="file"
          accept=".svg,.png,.webp"
          onChange={(e) => setIcon(e.target.files?.[0] ?? null)}
        />
        <p className="text-xs text-muted-foreground">{t("iconHint")}</p>
      </div>
      <div className="grid grid-cols-[auto_1fr_90px] items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="platform-color">{t("color")}</Label>
          <input
            id="platform-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded-md border border-input bg-background"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="platform-group">{t("group")}</Label>
          <select
            id="platform-group"
            value={group}
            onChange={(e) => setGroup(e.target.value as LinkPlatformType["group"])}
            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          >
            {GROUPS.map((option) => (
              <option key={option} value={option}>
                {editor(`groups.${option}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="platform-position">{t("position")}</Label>
          <Input
            id="platform-position"
            type="number"
            min={0}
            max={1000}
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="platform-domains">{t("domains")}</Label>
        <Input
          id="platform-domains"
          value={domains}
          placeholder="bsky.app, bsky.social"
          onChange={(e) => setDomains(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">{t("domainsHint")}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="platform-example">{t("urlExample")}</Label>
        <Input
          id="platform-example"
          value={urlExample}
          maxLength={255}
          placeholder="https://bsky.app/profile/name"
          onChange={(e) => setUrlExample(e.target.value)}
        />
      </div>
      <BlockButton size="sm" type="submit" className="self-end" disabled={isSaving || !name.trim()}>
        {t("save")}
      </BlockButton>
    </form>
  );
}
