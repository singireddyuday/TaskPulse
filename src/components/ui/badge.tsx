import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        className,
      )}
      {...props}
    />
  );
}

export const priorityStyles: Record<string, string> = {
  HIGH: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  MEDIUM: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  LOW: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
};

export const categoryStyles: Record<string, string> = {
  STUDY: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  WORK: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  PERSONAL: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  HEALTH: "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  OTHER: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200",
};
