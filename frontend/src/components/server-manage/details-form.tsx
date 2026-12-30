"use client";

import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import { CategoryChoices, LanguageChoices } from "@/components/form/choices";
import { EDITION_LABELS } from "@/components/rankings/filters";
import { BlockButton } from "@/components/ui/block-button";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/auth";
import { editServer } from "@/http/server";
import { inputClass, labelClass } from "@/lib/form-classes";
import { Category, Language, Server } from "@/types/server";
import { cleanWebsiteHost } from "@/utils/server-website";
import { useTranslations } from "next-intl";
import { FormEvent, useState } from "react";
import useSWRImmutable from "swr/immutable";

interface DetailsFormProps {
  server: Server;
  serverCategories: Category[];
  onSaved: () => void;
}

export function DetailsForm({ server, serverCategories, onSaved }: Readonly<DetailsFormProps>) {
  const t = useTranslations("Auth");
  const { getToken } = useAuth();
  const { toast } = useToast();
  const { data: categories } = useSWRImmutable<Category[]>(`${getBaseUrl()}/categories`, fetcher);
  const { data: languages } = useSWRImmutable<Language[]>(`${getBaseUrl()}/languages`, fetcher);
  const [isSaving, setSaving] = useState(false);
  const [fields, setFields] = useState(() => ({
    name: server.name,
    website: server.website ?? "",
    address: server.address,
    port: String(server.port),
    type: server.type,
    categories: serverCategories.map((category) => category.name),
    languages: server.languages.map((language) => language.code),
  }));
  const update = (next: Partial<typeof fields>) => setFields((current) => ({ ...current, ...next }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await editServer(
        server.id,
        {
          ...fields,
          name: fields.name.trim(),
          address: fields.address.trim(),
          port: Number(fields.port),
          website: cleanWebsiteHost(fields.website),
        },
        getToken() ?? ""
      );
      onSaved();
      toast({ title: t("editServer.successTitle"), description: t("editServer.successDescription"), variant: "success" });
    } catch (error) {
      toast({
        title: t("editServer.errorTitle"),
        description: error instanceof Error ? error.message : undefined,
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const textField = (key: "name" | "website" | "address", placeholder?: string) => (
    <label className="block">
      <span className={labelClass}>{t(`serverForm.${key}`)}</span>
      <input
        value={fields[key]}
        required={key !== "website"}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(event) => update({ [key]: event.target.value })}
        className={inputClass}
      />
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {textField("name")}
        {textField("website", "example.net")}
        {textField("address")}
        <div className="flex flex-wrap items-end gap-3">
          <fieldset>
            <legend className={labelClass}>{t("serverForm.edition")}</legend>
            <div className="flex gap-1">
              {(["java", "bedrock"] as const).map((type) => (
                <BlockButton key={type} size="sm" variant="stone" aria-pressed={fields.type === type} onClick={() => update({ type })}>
                  {EDITION_LABELS[type]}
                </BlockButton>
              ))}
            </div>
          </fieldset>
          <label className="w-28">
            <span className={labelClass}>{t("serverForm.port")}</span>
            <input
              type="number"
              required
              min={1}
              max={65535}
              value={fields.port}
              onChange={(event) => update({ port: event.target.value })}
              className={inputClass}
            />
          </label>
        </div>
      </div>

      <div>
        <p className={labelClass}>{t("serverForm.categories")}</p>
        {categories ? (
          <CategoryChoices categories={categories} selected={fields.categories} onChange={(selected) => update({ categories: selected })} />
        ) : (
          <Spinner />
        )}
      </div>
      <div>
        <p className={labelClass}>{t("serverForm.languages")}</p>
        {languages ? (
          <LanguageChoices languages={languages} selected={fields.languages} onChange={(selected) => update({ languages: selected })} />
        ) : (
          <Spinner />
        )}
      </div>

      <BlockButton type="submit" disabled={isSaving}>
        {t("editServer.save")}
      </BlockButton>
    </form>
  );
}
