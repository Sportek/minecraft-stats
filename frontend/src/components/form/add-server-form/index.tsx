"use client";

import { cn } from "@/lib/utils";
import { groupClass } from "@/components/serveur/page/panel";
import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import { BlockButton } from "@/components/ui/block-button";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/contexts/auth";
import { useServers } from "@/contexts/servers";
import { DuplicateServerError, previewServer, ServerPreview } from "@/http/server";
import { Category, DEFAULT_PORTS, Language, Server } from "@/types/server";
import { cleanWebsiteHost } from "@/utils/server-website";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { ReactNode, useRef, useState } from "react";
import useSWRImmutable from "swr/immutable";
import { AddressStep, Target } from "./address-step";
import { CategoryChoices, LanguageChoices } from "@/components/form/choices";
import { inputClass, labelClass } from "@/lib/form-classes";
import { ProgressBar } from "./progress-bar";
import { Sent } from "./sent";

const EMPTY = { name: "", website: "", categories: [] as string[], languages: [] as string[] };

export default function AddServerForm() {
  const t = useTranslations("AddServer");
  const { getToken } = useAuth();
  const { addServer } = useServers();
  const searchParams = useSearchParams();
  const { data: categories } = useSWRImmutable<Category[]>(`${getBaseUrl()}/categories`, fetcher);
  const { data: languages } = useSWRImmutable<Language[]>(`${getBaseUrl()}/languages`, fetcher);

  const [target, setTarget] = useState<Target>({ address: searchParams.get("address") ?? "", port: String(DEFAULT_PORTS.java), type: "java" });
  const [fields, setFields] = useState(EMPTY);
  const [preview, setPreview] = useState<ServerPreview>();
  const [step, setStep] = useState(0);
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<Server>();
  const panelRef = useRef<HTMLDivElement>(null);

  // The pressed button leaves with its step: keep keyboard and screen reader users in the form.
  const goTo = (next: number) => {
    setStep(next);
    panelRef.current?.focus();
  };

  const request = () => ({ address: target.address.trim(), port: Number(target.port), type: target.type });
  const update = (next: Partial<typeof EMPTY>) => setFields((current) => ({ ...current, ...next }));

  const retarget = (next: Target) => {
    setTarget(next);
    setPreview(undefined);
    setError(undefined);
  };

  const check = async () => {
    setBusy(true);
    setError(undefined);
    try {
      setPreview(await previewServer(request(), getToken() ?? ""));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("address.error"));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      panelRef.current?.focus();
      setSent(
        await addServer({ ...fields, name: fields.name.trim(), ...request(), website: cleanWebsiteHost(fields.website) || undefined })
      );
    } catch (failure) {
      if (failure instanceof DuplicateServerError) {
        // Listed by someone else since the check: the first step says so.
        goTo(0);
        await check();
      } else {
        setError(failure instanceof Error ? failure.message : t("submitError"));
      }
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    retarget({ address: "", port: String(DEFAULT_PORTS.java), type: "java" });
    setFields(EMPTY);
    goTo(0);
    setSent(undefined);
  };

  const isFound = preview?.status === "found";
  const filled = sent
    ? 12
    : Number(isFound) * 3 + Number(fields.name.trim() !== "") + Number(fields.categories.length > 0) * 4 + Number(fields.languages.length > 0) * 3;

  return (
    <div className="space-y-4">
      <ProgressBar filled={filled} step={sent ? 2 : step} />
      <div ref={panelRef} tabIndex={-1} className={cn(groupClass, "space-y-4 outline-none sm:p-6")}>
        {sent && <Sent server={sent} onAgain={restart} />}
        {!sent && step === 0 && (
          <AddressStep
            target={target}
            onChange={retarget}
            preview={preview}
            isChecking={isBusy}
            error={error}
            onCheck={() => void check()}
            name={fields.name}
            onNameChange={(name) => update({ name })}
            onContinue={() => fields.name.trim() && goTo(1)}
          />
        )}
        {!sent && step === 1 && (
          (categories ? (
            <CategoryChoices categories={categories} selected={fields.categories} onChange={(selected) => update({ categories: selected })} />
          ) : (
            <Spinner />
          ))
        )}
        {!sent && step === 2 && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            {languages ? (
              <LanguageChoices languages={languages} selected={fields.languages} onChange={(selected) => update({ languages: selected })} />
            ) : (
              <Spinner />
            )}
            <label className="block">
              <span className={labelClass}>
                {t("website")} <span className="font-medium text-ink-muted">{t("optional")}</span>
              </span>
              <input value={fields.website} onChange={(event) => update({ website: event.target.value })} placeholder="example.net" className={inputClass} />
            </label>
            {error && (
              <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-400">
                {error}
              </p>
            )}
            <Actions onBack={() => goTo(1)}>
              <BlockButton type="submit" disabled={isBusy}>
                {t("submit")}
              </BlockButton>
            </Actions>
          </form>
        )}
        {!sent && step === 1 && (
          <Actions onBack={() => goTo(0)}>
            <BlockButton onClick={() => goTo(2)}>{t("next")}</BlockButton>
          </Actions>
        )}
      </div>
    </div>
  );
}

function Actions({ onBack, children }: Readonly<{ onBack: () => void; children: ReactNode }>) {
  const t = useTranslations("AddServer");

  return (
    <div className="flex justify-between gap-2 max-sm:flex-col-reverse">
      <BlockButton variant="stone" onClick={onBack}>
        {t("back")}
      </BlockButton>
      {children}
    </div>
  );
}
