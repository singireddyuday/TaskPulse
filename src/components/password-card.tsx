"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) return toast.error("Password must be at least 8 characters");
    if (newPassword !== confirm) return toast.error("New passwords don't match");
    setSaving(true);
    const res = await fetch("/api/user", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return toast.error(data.error || "Couldn't change password");
    toast.success("Password changed");
    setCurrentPassword("");
    setNewPassword("");
    setConfirm("");
  }

  return (
    <section>
      <h3 className="text-base font-semibold">Password</h3>
      <p className="mt-1 text-sm text-ink-500">Change the password used to sign in to TaskPulse.</p>
      <form onSubmit={submit} className="mt-4 grid max-w-md gap-3">
        <div>
          <Label htmlFor="cur">Current password</Label>
          <Input id="cur" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="new">New password</Label>
          <Input id="new" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          <p className="mt-1 text-xs text-ink-500">At least 8 characters.</p>
        </div>
        <div>
          <Label htmlFor="confirm">Confirm new password</Label>
          <Input id="confirm" type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <div>
          <Button type="submit" disabled={saving || !currentPassword || newPassword.length < 8}>
            {saving ? "Updating…" : "Change password"}
          </Button>
        </div>
      </form>
    </section>
  );
}
