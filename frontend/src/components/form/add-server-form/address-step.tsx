"use client";

import ServerImage from "@/components/serveur/card/server-image";
import { BlockButton } from "@/components/ui/block-button";
import { LetterTile } from "@/components/ui/letter-tile";
import type { ServerPreview } from "@/http/server";
import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { DEFAULT_PORTS, ServerType } from "@/types/server";
import { useFormatter, useTranslations } from "next-intl";
import { FormEvent, ReactNode, useState } from "react";
import { EDITION_LABELS } from "@/components/rankings/filters";
import { inputClass, labelClass } from "@/lib/form-classes";

const boxClass = "space-y-3 rounded-md border border-line bg-panel p-4";

export interface Target {
  address: string;
  port: string;
  type: ServerType;
}

interface AddressStepProps {
  target: Target;
  onChange: (target: Target) => void;
  /** `undefined` until the address is checked. */
  preview: ServerPreview | undefined;
  isChecking: boolean;
  error: string | undefined;
  onCheck: () => void;
  name: string;
  onNameChange: (name: string) => void;
  onContinue: () => void;
}

export function AddressStep(props: Readonly<AddressStepProps>) {
  const { target, onChange, preview, isChecking, error, onCheck, name, onNameChange, onContinue } = props;
  const t = useTranslations("AddServer");
  const [isAdvanced, setAdvanced] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isChecking) return;
    if (preview?.status === "found") onContinue();
    else onCheck();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="server-address" className={labelClass}>
          {t("address.label")}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="server-address"
            value={target.address}
            onChange={(event) => onChange({ ...target, address: event.target.value })}
            placeholder="play.example.net"
            autoComplete="off"
            spellCheck={false}
            readOnly={isChecking}
            required
            className={inputClass}
          />
          <BlockButton
            type={preview?.status === "found" ? "button" : "submit"}
            variant={preview?.status === "found" ? "stone" : "blue"}
            disabled={isChecking}
            onClick={preview?.status === "found" ? onCheck : undefined}
            className="shrink-0"
          >
            {isChecking ? t("address.checking") : t("address.check")}
          </BlockButton>
        </div>
      </div>

      <div aria-live="polite" className={preview || error ? "space-y-4" : "sr-only"}>
        {error && <p className="text-sm font-semibold">{error}</p>}
        {preview?.status === "found" && (
          <div className={boxClass}>
            <p className="font-bold text-green-700 dark:text-green-400">{t("address.found")}</p>
            <Found image={<LetterTile name={target.address} className="size-10 rounded-md" />} title={target.address} detail={[EDITION_LABELS[target.type], preview.version].filter(Boolean).join(" ")} players={preview.players} />
          </div>
        )}
        {preview?.status === "unreachable" && (
          <div className={boxClass}>
            <p className="font-bold">{t("address.silent")}</p>
            <p className="text-sm text-ink-muted">{t("address.silentHint")}</p>
          </div>
        )}
        {preview?.status === "tracked" && <Tracked server={preview.server} />}
      </div>

      {preview?.status !== "found" &&
        (isAdvanced ? (
          <div className="flex flex-wrap items-end gap-4">
            <fieldset disabled={isChecking}>
              <legend className={labelClass}>{t("address.edition")}</legend>
              <div className="flex gap-1">
                {(["java", "bedrock"] as const).map((type) => (
                  <BlockButton
                    key={type}
                    type="button"
                    size="sm"
                    variant={target.type === type ? "blue" : "stone"}
                    aria-pressed={target.type === type}
                    onClick={() => onChange({ ...target, type, port: String(DEFAULT_PORTS[type]) })}
                  >
                    {EDITION_LABELS[type]}
                  </BlockButton>
                ))}
              </div>
            </fieldset>
            <label className="w-32">
              <span className={labelClass}>{t("address.port")}</span>
              <input type="number" required readOnly={isChecking} min={1} max={65535} value={target.port} onChange={(event) => onChange({ ...target, port: event.target.value })} className={inputClass} />
            </label>
          </div>
        ) : (
          <button type="button" onClick={() => setAdvanced(true)} className="cursor-pointer text-sm font-semibold underline underline-offset-4">
            {t("address.advanced")}
          </button>
        ))}

      {preview?.status === "found" && (
        <>
          <div>
            <label htmlFor="server-name" className={labelClass}>
              {t("address.name")}
            </label>
            <input id="server-name" value={name} onChange={(event) => onNameChange(event.target.value)} maxLength={60} autoComplete="off" required className={inputClass} />
          </div>
          <div className="flex justify-end">
            <BlockButton type="submit" className="max-sm:w-full">
              {t("next")}
            </BlockButton>
          </div>
        </>
      )}
    </form>
  );
}

function Found({ image, title, detail, players }: Readonly<{ image: ReactNode; title: string; detail: string; players: number | null }>) {
  const t = useTranslations("AddServer.address");
  const format = useFormatter();

  return (
    <div className="flex items-center gap-3">
      {image}
      <div className="min-w-0 flex-1">
        <p className="font-bold break-words">{title}</p>
        <p className="text-sm break-words text-ink-muted">{detail}</p>
        {players !== null && <p className="text-sm font-bold">{t("players", { count: format.number(players) })}</p>}
      </div>
    </div>
  );
}

function Tracked({ server }: Readonly<{ server: Extract<ServerPreview, { status: "tracked" }>["server"] }>) {
  const t = useTranslations("AddServer.address");

  return (
    <div className={boxClass}>
      <p className="font-bold">{t("tracked")}</p>
      {server ? (
        <>
          <Found image={<ServerImage imageUrl={server.imageUrl} name={server.name} className="size-10 rounded-md" />} title={server.name} detail={server.address} players={server.lastPlayerCount} />
          <div className="flex flex-wrap gap-2 max-sm:flex-col">
            <BlockButton asChild variant="stone" size="sm">
              <Link href={serverPath(server.id, server.name)}>{t("view")}</Link>
            </BlockButton>
            {/* Claiming starts from the server page, where ownership is shown. */}
            <BlockButton asChild size="sm">
              <Link href={serverPath(server.id, server.name)}>{t("claim")}</Link>
            </BlockButton>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-muted">{t("trackedHint")}</p>
      )}
    </div>
  );
}
