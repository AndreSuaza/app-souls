"use client";

import { forwardRef } from "react";
import clsx from "clsx";

type Props = React.ComponentPropsWithoutRef<"textarea"> & {
  hasError?: boolean;
};

export const FormTextarea = forwardRef<HTMLTextAreaElement, Props>(
  ({ className, hasError, ...props }, ref) => (
    <textarea
      ref={ref}
      className={clsx(
        "w-full rounded-lg border border-slate-200 bg-six-surface p-2 text-six-ink placeholder:text-six-mut/70 focus:border-six-vio focus:outline-none focus:ring-1 focus:ring-six-vio/30 dark:border-tournament-dark-border",
        hasError && "border-red-500 focus:border-red-500 focus:ring-red-500/30",
        className,
      )}
      {...props}
    />
  ),
);

FormTextarea.displayName = "FormTextarea";
