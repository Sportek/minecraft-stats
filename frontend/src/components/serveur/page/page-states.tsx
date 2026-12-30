import { HttpError } from "@/app/_cheatcode";
import { BlockButton } from "@/components/ui/block-button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { panelClass } from "./panel";

function StateCard({ title, description, action }: Readonly<{ title: string; description: string; action: ReactNode }>) {
  return (
    <main className="flex min-h-[60vh] flex-1 items-center justify-center py-6">
      <div className={cn(panelClass, "w-full max-w-md space-y-4 p-6 text-center")}>
        <h1 className="text-xl font-extrabold">{title}</h1>
        <p className="text-sm text-ink-muted">{description}</p>
        {action}
      </div>
    </main>
  );
}

/** A server that does not exist (404) or was hidden by its owner (410). */
export function ServerUnavailable({ reason }: Readonly<{ reason: "notFound" | "hidden" }>) {
  const t = useTranslations("Servers.detail");

  return (
    <StateCard
      title={t(`${reason}.title`)}
      description={t(`${reason}.description`)}
      action={
        <BlockButton asChild size="sm">
          <Link href="/">{t("notFound.backHome")}</Link>
        </BlockButton>
      }
    />
  );
}

/** Rate limit, server or network failure: never announced as a missing server. */
export function ServerLoadError({ error, onRetry }: Readonly<{ error: Error; onRetry: () => void }>) {
  const t = useTranslations("Servers.detail.error");
  const isRateLimited = error instanceof HttpError && error.status === 429;

  return (
    <StateCard
      title={t(isRateLimited ? "rateLimitTitle" : "genericTitle")}
      description={t(isRateLimited ? "rateLimitDescription" : "genericDescription")}
      action={
        <BlockButton size="sm" onClick={onRetry}>
          {t("retry")}
        </BlockButton>
      }
    />
  );
}
