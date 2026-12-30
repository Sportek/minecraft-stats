import "./block-button.css";

import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const blockButtonVariants = cva("block-btn", {
  variants: {
    variant: {
      blue: "block-btn-blue",
      gold: "block-btn-gold",
      green: "block-btn-green",
      red: "block-btn-red",
      stone: "block-btn-stone",
      white: "block-btn-white",
      discord: "block-btn-discord",
    },
    size: {
      sm: "block-btn-sm",
      default: "",
      lg: "block-btn-lg",
    },
    iconOnly: { true: "block-btn-icon" },
    glint: { true: "block-btn-glint" },
  },
  defaultVariants: {
    variant: "blue",
    size: "default",
  },
});

type BlockButtonProps = Omit<ComponentProps<"button">, "disabled"> &
  VariantProps<typeof blockButtonVariants> &
  // A link cannot be disabled: render a plain button when there is nowhere to go.
  ({ asChild: true; disabled?: never } | { asChild?: false; disabled?: boolean });

export function BlockButton({ className, variant, size, iconOnly, glint, asChild = false, children, ...props }: BlockButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : "button"}
      className={cn(blockButtonVariants({ variant, size, iconOnly, glint }), className)}
      {...props}
    >
      <span aria-hidden="true" className="block-btn-outline" />
      <span aria-hidden="true" className="block-btn-side" />
      <Slottable child={children}>{(content) => <span className="block-btn-face">{content}</span>}</Slottable>
    </Comp>
  );
}

export function BlockButtonGroup({ className, ...props }: ComponentProps<"div">) {
  return <div role="group" className={cn("block-btn-group flex flex-wrap gap-2", className)} {...props} />;
}
