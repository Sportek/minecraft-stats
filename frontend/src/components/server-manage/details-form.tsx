"use client";

import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import { CategoryChoices, LanguageChoices } from "@/components/form/choices";
import { EditionToggle } from "@/components/form/edition-toggle";
import { useServerAction } from "@/components/server-manage/use-server-action";
import { BlockButton } from "@/components/ui/block-button";
import { Spinner } from "@/components/ui/spinner";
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

// The clicks tab links to `#website`, which the browser cannot reach while the server loads.
const focusIfTargeted = (input: HTMLInputElement | null) => {
  if (input && window.location.hash === `#${input.id}`) input.focus();
};

export function DetailsForm({ server, serverCategories, onSaved }: Readonly<DetailsFormProps>) {
  const t = useTranslations("Auth");
  const { isBusy, run } = useServerAction();
  const { data: categories } = useSWRImmutable<Category[]>(`${getBaseUrl()}/categories`, fetcher);
  const { data: languages } = useSWRImmutable<Language[]>(`${getBaseUrl()}/languages`, fetcher);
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
    const saved = await run(
      (token) =>
        editServer(
          server.id,
          {
            ...fields,
            name: fields.name.trim(),
            address: fields.address.trim(),
            port: Number(fields.port),
            website: cleanWebsiteHost(fields.website),
          },
          token
        ),
      t("editServer.successTitle"),
      t("editServer.errorTitle")
    );
    if (saved) onSaved();
  };

  const textField = (key: "name" | "website" | "address", placeholder?: string) => (
    <label className="block">
      <span className={labelClass}>{t(`serverForm.${key}`)}</span>
      <input
        id={key === "website" ? key : undefined}
        ref={key === "website" ? focusIfTargeted : undefined}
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
          <EditionToggle legend={t("serverForm.edition")} value={fields.type} onChange={(type) => update({ type })} />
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

      <BlockButton type="submit" disabled={isBusy}>
        {t("editServer.save")}
      </BlockButton>
    </form>
  );
}
