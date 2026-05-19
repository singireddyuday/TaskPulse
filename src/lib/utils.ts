import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function startOfDay(d: Date = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function productivityLabel(pct: number) {
  if (pct >= 90) return { label: "On fire", tone: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300" };
  if (pct >= 70) return { label: "Crushing it", tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-300" };
  if (pct >= 40) return { label: "Steady", tone: "bg-brand-100 text-brand-900 dark:bg-brand-500/15 dark:text-brand-300" };
  if (pct > 0) return { label: "Just starting", tone: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200" };
  return { label: "No tasks yet", tone: "bg-ink-100 text-ink-700 dark:bg-ink-800 dark:text-ink-200" };
}
