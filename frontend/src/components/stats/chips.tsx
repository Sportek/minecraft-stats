"use client";

import { LockIcon, useUnlock } from "@/components/upsell/unlock";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { Availability } from "./period";

/** Out of reach for this tier only, as opposed to for everyone. */
export const isLocked = (availability: Availability) =>
  !availability.available && availability.reason === "needsAccount";

export const Chip = ({
  active,
  disabled,
  locked,
  title,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  locked?: boolean;
  title?: string;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    aria-pressed={active}
    className={cn(
      "inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-xs transition-colors",
      "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:cursor-not-allowed disabled:opacity-40",
      active
        ? "border-accent bg-accent text-accent-foreground"
        : "border-border bg-background text-muted-foreground hover:border-input hover:text-foreground",
      locked && "border-dashed hover:border-accent hover:text-accent"
    )}
  >
    {locked && <LockIcon />}
    {children}
  </button>
);

/**
 * Pastille dont l'état découle de la disponibilité : proposable, hors de portée
 * (grisée et inerte), ou réservée aux membres — auquel cas elle reste cliquable
 * et emmène vers l'inscription. Un choix qu'on ne peut pas faire doit dire
 * pourquoi ; une pastille grise muette, elle, ne dit rien à personne.
 */
export const GuardedChip = ({
  active,
  availability,
  feature,
  onSelect,
  children,
}: {
  active: boolean;
  availability: Availability;
  feature: string;
  onSelect: () => void;
  children: React.ReactNode;
}) => {
  const t = useTranslations("Stats");
  const unlock = useUnlock();
  const locked = isLocked(availability);

  return (
    <Chip
      active={active}
      disabled={!availability.available && !locked}
      locked={locked}
      title={availability.available ? undefined : t(`period.unavailable.${availability.reason}`)}
      onClick={locked ? () => unlock(feature) : onSelect}
    >
      {children}
    </Chip>
  );
};

