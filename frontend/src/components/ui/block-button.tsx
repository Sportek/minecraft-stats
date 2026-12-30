import "./block-button.css";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cloneElement, isValidElement, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

const blockButtonVariants = cva("block-btn", {
  variants: {
    variant: {
      blue: "block-btn-blue",
      gold: "block-btn-gold",
      green: "block-btn-green",
      red: "block-btn-red",
      stone: "block-btn-stone",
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

const layers = (content: ReactNode) => (
  <>
    <span aria-hidden="true" className="block-btn-outline" />
    <span aria-hidden="true" className="block-btn-side" />
    <span className="block-btn-face">{content}</span>
  </>
);

type BlockButtonProps = ComponentProps<"button"> &
  VariantProps<typeof blockButtonVariants> & {
    asChild?: boolean;
  };

export function BlockButton({ className, variant, size, iconOnly, glint, asChild = false, children, ...props }: BlockButtonProps) {
  const classes = cn(blockButtonVariants({ variant, size, iconOnly, glint }), className);

  if (asChild && isValidElement<{ children?: ReactNode }>(children)) {
    return (
      <Slot className={classes} {...props}>
        {cloneElement(children, undefined, layers(children.props.children))}
      </Slot>
    );
  }

  return (
    <button type="button" className={classes} {...props}>
      {layers(children)}
    </button>
  );
}

export function BlockButtonGroup({ className, ...props }: ComponentProps<"div">) {
  return <div role="group" className={cn("block-btn-group flex flex-wrap gap-2", className)} {...props} />;
}
