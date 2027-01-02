"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useTranslations } from "next-intl";
import { ComponentProps, KeyboardEvent, useEffect, useRef, useState } from "react";

const CRACKS = [
  "M50 20 43 17 38 19 30 12 22 13 15 6 6 0",
  "M50 20 56 15 63 16 68 8 77 7 82 0",
  "M50 20 58 23 64 21 72 28 83 27 90 34 100 33",
  "M50 20 46 26 39 27 35 34 25 33 19 40",
  "M50 20 44 21 33 19 24 23 12 21 0 25",
  "M50 20 53 28 60 31 62 40",
];

const HOLD_MS = 1200;
// Shorter than this is a tap, not an abandoned hold.
const TAP_MS = 200;

type HoldButtonProps = Pick<ComponentProps<"button">, "className" | "children" | "aria-label"> & {
  size?: "sm" | "default";
  iconOnly?: boolean;
  disabled?: boolean;
  /** Asked instead when the button is only tapped, or by assistive technologies that cannot hold. */
  confirmMessage: string;
  onConfirm: () => void;
};

export function HoldButton({ onConfirm, confirmMessage, children, ...props }: Readonly<HoldButtonProps>) {
  const t = useTranslations("Common");
  const [isHolding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pressedAt = useRef<number>(undefined);
  const wasHeld = useRef(false);
  const isActivationKey = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";

  useEffect(() => () => clearTimeout(timer.current), []);

  const release = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };

  const hold = () => {
    release();
    pressedAt.current = Date.now();
    wasHeld.current = false;
    setHolding(true);
    timer.current = setTimeout(() => {
      wasHeld.current = true;
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };

  const askOnTap = () => {
    const heldFor = pressedAt.current === undefined ? 0 : Date.now() - pressedAt.current;
    pressedAt.current = undefined;
    if (!wasHeld.current && heldFor < TAP_MS && window.confirm(confirmMessage)) onConfirm();
  };

  return (
    <BlockButton
      {...props}
      variant="red"
      title={t("holdToConfirm")}
      aria-description={t("holdToConfirm")}
      data-holding={isHolding || undefined}
      onPointerDown={(event) => event.button === 0 && hold()}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isActivationKey(event)) return;
        event.preventDefault();
        if (!event.repeat) hold();
      }}
      onKeyUp={(event) => {
        if (!isActivationKey(event)) return;
        event.preventDefault();
        release();
        askOnTap();
      }}
      onClick={askOnTap}
    >
      <svg className="hold-cracks" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        {CRACKS.map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
      {children}
    </BlockButton>
  );
}
