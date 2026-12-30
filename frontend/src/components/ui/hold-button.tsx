"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useTranslations } from "next-intl";
import { ComponentProps, KeyboardEvent, useState } from "react";

const CRACKS = [
  "M50 20 43 17 38 19 30 12 22 13 15 6 6 0",
  "M50 20 56 15 63 16 68 8 77 7 82 0",
  "M50 20 58 23 64 21 72 28 83 27 90 34 100 33",
  "M50 20 46 26 39 27 35 34 25 33 19 40",
  "M50 20 44 21 33 19 24 23 12 21 0 25",
  "M50 20 53 28 60 31 62 40",
];

type HoldButtonProps = Pick<ComponentProps<"button">, "className" | "children" | "aria-label"> & {
  size?: "sm" | "default";
  disabled?: boolean;
  onConfirm: () => void;
};

/** A destructive button that acts only once held: the block cracks, then breaks. */
export function HoldButton({ onConfirm, children, ...props }: Readonly<HoldButtonProps>) {
  const t = useTranslations("Common");
  const [isHolding, setHolding] = useState(false);
  const release = () => setHolding(false);
  const isActivationKey = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";

  return (
    <BlockButton
      {...props}
      variant="red"
      title={t("holdToConfirm")}
      aria-description={t("holdToConfirm")}
      data-holding={isHolding || undefined}
      onPointerDown={(event) => event.button === 0 && setHolding(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onBlur={release}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isActivationKey(event)) return;
        event.preventDefault();
        if (!event.repeat) setHolding(true);
      }}
      onKeyUp={(event) => {
        if (!isActivationKey(event)) return;
        event.preventDefault();
        release();
      }}
      // Assistive technologies send a click with no pointer and no key, and cannot hold.
      onClick={(event) => event.detail === 0 && window.confirm(t("confirmAction")) && onConfirm()}
    >
      <svg
        className="hold-cracks"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        onAnimationEnd={() => {
          release();
          onConfirm();
        }}
      >
        {CRACKS.map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
      {children}
    </BlockButton>
  );
}
