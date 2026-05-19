"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function SettingsClient() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setRemindersEnabled(localStorage.getItem("taskpulse:reminders") === "on");
    }
  }, []);

  function toggleReminders() {
    const next = !remindersEnabled;
    setRemindersEnabled(next);
    localStorage.setItem("taskpulse:reminders", next ? "on" : "off");
    if (next && "Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission();
    }
    toast.success(next ? "Reminders enabled" : "Reminders disabled");
  }

  async function deleteAccount() {
    if (!confirm("Delete your account and all data? This cannot be undone.")) return;
    const ok = confirm("Are you absolutely sure?");
    if (!ok) return;
    const res = await fetch("/api/user", { method: "DELETE" });
    if (res.ok) {
      toast.success("Account deleted");
      signOut({ callbackUrl: "/" });
    } else {
      toast.error("Couldn't delete account");
    }
  }

  const activeTheme = mounted ? (theme === "system" ? resolvedTheme : theme) : undefined;

  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-base font-semibold">Appearance</h3>
        <p className="mt-1 text-sm text-ink-500">Choose your preferred theme.</p>
        <div className="mt-3 inline-flex rounded-lg border border-ink-200 p-1 dark:border-ink-800">
          {["light", "dark", "system"].map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
                (theme ?? "system") === t
                  ? "bg-brand-600 text-white"
                  : "text-ink-600 hover:bg-ink-100 dark:text-ink-300 dark:hover:bg-ink-800"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {mounted ? <p className="mt-2 text-xs text-ink-500">Active: {activeTheme}</p> : null}
      </section>

      <section className="border-t border-ink-200 pt-6 dark:border-ink-800">
        <h3 className="text-base font-semibold">Reminders</h3>
        <p className="mt-1 text-sm text-ink-500">
          Get a gentle browser notification for pending tasks. Permission is requested when enabled.
        </p>
        <div className="mt-3">
          <Button variant={remindersEnabled ? "secondary" : "primary"} onClick={toggleReminders}>
            {remindersEnabled ? "Disable reminders" : "Enable reminders"}
          </Button>
        </div>
      </section>

      <section className="border-t border-ink-200 pt-6 dark:border-ink-800">
        <h3 className="text-base font-semibold text-red-600">Danger zone</h3>
        <p className="mt-1 text-sm text-ink-500">Permanently delete your account and all data.</p>
        <div className="mt-3">
          <Button variant="danger" onClick={deleteAccount}>Delete account</Button>
        </div>
      </section>
    </div>
  );
}
