"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

const KEY = "taskpulse:reminders";
const LAST_NOTIFIED_KEY = "taskpulse:lastReminder";
const INTERVAL_MS = 60 * 60 * 1000; // at most one nudge per hour

export function RemindersWatcher() {
  const { status } = useSession();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (status !== "authenticated") return;
    if (!("Notification" in window)) return;
    if (localStorage.getItem(KEY) !== "on") return;
    if (Notification.permission !== "granted") return;

    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    async function check() {
      try {
        const res = await fetch("/api/tasks?scope=today");
        if (!res.ok) return;
        const data = (await res.json()) as { tasks?: { completed: boolean; title: string; priority: string }[] };
        const pending = (data.tasks ?? []).filter((t) => !t.completed);
        if (pending.length === 0) return;

        const last = Number(localStorage.getItem(LAST_NOTIFIED_KEY) ?? 0);
        if (Date.now() - last < INTERVAL_MS) return;

        const top = pending.find((t) => t.priority === "HIGH") ?? pending[0];
        const remaining = pending.length;
        const n = new Notification("TaskPulse — keep your streak", {
          body: `${remaining} ${remaining === 1 ? "task" : "tasks"} pending today. Next up: ${top.title}`,
          tag: "taskpulse-reminder",
          icon: "/favicon.svg",
        });
        n.onclick = () => {
          window.focus();
          window.location.href = "/dashboard/tasks";
        };
        localStorage.setItem(LAST_NOTIFIED_KEY, String(Date.now()));
      } catch {
        // silent
      }
    }

    // First check ~25s after mount so we don't pester during page transitions
    const initial = setTimeout(() => { if (!cancelled) check(); }, 25_000);
    timer = setInterval(check, 30 * 60 * 1000); // re-check every 30 min

    return () => {
      cancelled = true;
      clearTimeout(initial);
      if (timer) clearInterval(timer);
    };
  }, [status]);

  return null;
}
