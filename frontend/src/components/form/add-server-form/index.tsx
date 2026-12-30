"use client";

import { fetcher, getBaseUrl } from "@/app/_cheatcode";
import { BlockButton } from "@/components/ui/block-button";
import { useAuth } from "@/contexts/auth";
import { useServers } from "@/contexts/servers";
import { DuplicateServerError, previewServer, ServerPreview } from "@/http/server";
import type { Category, Language, Server } from "@/types/server";
import { cleanWebsiteHost } from "@/utils/server-website";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import useSWRImmutable from "swr/immutable";
import { AddressStep, Target } from "./address-step";
import { CategoryChoices, LanguageChoices } from "./choice-steps";
import { inputClass, labelClass } from "./field";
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

  const [target, setTarget] = useState<Target>({ address: searchParams.get("address") ?? "", port: "25565", type: "java" });
  const [fields, setFields] = useState(EMPTY);
  const [preview, setPreview] = useState<ServerPreview>();
  const [step, setStep] = useState(0);
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<Server>();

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
    } catch {
      setError(t("address.error"));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      setSent(
        await addServer({ ...fields, ...request(), website: cleanWebsiteHost(fields.website) || undefined })
      );
    } catch (failure) {
      if (failure instanceof DuplicateServerError) {
        // Listed by someone else since the check: the first step says so.
        setStep(0);
        await check();
      } else {
        setError(failure instanceof Error ? failure.message : t("submitError"));
      }
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    retarget({ address: "", port: "25565", type: "java" });
    setFields(EMPTY);
    setStep(0);
    setSent(undefined);
  };

  const isFound = preview?.status === "found";
  const filled = sent
    ? 12
    : Number(isFound) * 3 + Number(fields.name.trim() !== "") + Number(fields.categories.length > 0) * 4 + Number(fields.languages.length > 0) * 3;

  return (
    <div className="space-y-4">
      <ProgressBar filled={filled} step={sent ? 2 : step} />
      <div className="space-y-4 rounded-lg border border-line bg-tile p-4 sm:p-6">
        {sent && <Sent server={sent} onAgain={restart} />}
        {!sent && step === 0 && (
          <AddressStep
            target={target}
            onChange={retarget}
            preview={preview}
            isChecking={isBusy}
            hasFailed={error !== undefined}
            onCheck={() => void check()}
            name={fields.name}
            onNameChange={(name) => update({ name })}
            onContinue={() => fields.name.trim() && setStep(1)}
          />
        )}
        {!sent && step === 1 && (
          <CategoryChoices categories={categories ?? []} selected={fields.categories} onChange={(selected) => update({ categories: selected })} />
        )}
        {!sent && step === 2 && (
          <>
            <LanguageChoices languages={languages ?? []} selected={fields.languages} onChange={(selected) => update({ languages: selected })} />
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
          </>
        )}
        {!sent && step > 0 && (
          <div className="flex justify-between gap-2 max-sm:flex-col-reverse">
            <BlockButton variant="stone" onClick={() => setStep(step - 1)}>
              {t("back")}
            </BlockButton>
            {step === 1 ? (
              <BlockButton onClick={() => setStep(2)}>{t("next")}</BlockButton>
            ) : (
              <BlockButton disabled={isBusy} onClick={() => void submit()}>
                {t("submit")}
              </BlockButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
