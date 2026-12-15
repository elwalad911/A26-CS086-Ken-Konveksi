import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@dashboard/lib/cn";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-none text-[11px] font-semibold uppercase tracking-[0.08em] transition focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ink disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-ink text-surface hover:bg-black",
        light: "border border-ink bg-surface text-ink hover:bg-white",
        outline:
          "border border-ink bg-transparent text-ink hover:bg-ink hover:text-surface",
        ghost: "bg-transparent text-ink hover:bg-paper",
        link: "text-ink underline-offset-4 hover:underline",
        destructive: "bg-red-800 text-surface hover:bg-red-900",
      },
      size: {
        default: "px-5 py-3",
        sm: "px-4 py-2 text-[10px]",
        lg: "px-6 py-3.5 text-[12px]",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const Button = React.forwardRef(function Button(
  { className, variant, size, asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
});

export { Button, buttonVariants };
