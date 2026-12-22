"use client";

import { forwardRef } from "react";
import clsx from "clsx";

type Props = React.ComponentPropsWithoutRef<"input"> & {
  hasError?: boolean;
};

export const FormInput = forwardRef<HTMLInputElement, Props>(
  ({ className, hasError, ...props }, ref) => (
    <input
      ref={ref}
      className={clsx(
        "h-10 w-full rounded-lg border border-slate-200 bg-six-surface px-3 text-sm text-six-ink placeholder:text-six-mut/70 focus:border-six-vio focus:outline-none focus:ring-1 focus:ring-six-vio/30 dark:border-tournament-dark-border",
        hasError && "border-red-500 focus:border-red-500 focus:ring-red-500/30",
        className,
      )}
      {...props}
    />
  ),
);

FormInput.displayName = "FormInput";
