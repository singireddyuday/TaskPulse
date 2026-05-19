"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, Facebook, Github, Globe, Instagram, Linkedin, MapPin, Phone, Twitter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export interface ProfileFields {
  name: string;
  bio: string;
  phone: string;
  location: string;
  website: string;
  facebook: string;
  instagram: string;
  linkedin: string;
  twitter: string;
  github: string;
}

export function ProfileForm({
  email,
  initial,
}: {
  email: string;
  initial: ProfileFields;
}) {
  const router = useRouter();
  const [fields, setFields] = useState<ProfileFields>(initial);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof ProfileFields>(k: K, v: ProfileFields[K]) {
    setFields((f) => ({ ...f, [k]: v }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/user", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return toast.error(data.error || "Couldn't save profile");
    toast.success("Profile updated");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="mt-6 space-y-8">
      <section>
        <h4 className="text-base font-semibold">Personal info</h4>
        <p className="mt-1 text-sm text-ink-500">How you show up on TaskPulse.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={email} disabled />
            <p className="mt-1 text-xs text-ink-500">Your sign-in identifier. Locked for now.</p>
          </div>
          <div>
            <Label htmlFor="name">Display name</Label>
            <Input id="name" value={fields.name} onChange={(e) => update("name", e.target.value)} placeholder="Jane Doe" />
          </div>
          <div>
            <Label htmlFor="phone"><Phone className="mr-1 inline h-3.5 w-3.5" /> Phone</Label>
            <Input id="phone" inputMode="tel" value={fields.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+1 555 123 4567" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" rows={3} maxLength={280} value={fields.bio} onChange={(e) => update("bio", e.target.value)} placeholder="A line or two about you." />
            <p className="mt-1 text-xs text-ink-500">{fields.bio.length}/280</p>
          </div>
          <div>
            <Label htmlFor="location"><MapPin className="mr-1 inline h-3.5 w-3.5" /> Location</Label>
            <Input id="location" value={fields.location} onChange={(e) => update("location", e.target.value)} placeholder="Hyderabad, India" />
          </div>
          <div>
            <Label htmlFor="website"><Globe className="mr-1 inline h-3.5 w-3.5" /> Website</Label>
            <Input id="website" type="url" value={fields.website} onChange={(e) => update("website", e.target.value)} placeholder="https://yourdomain.com" />
          </div>
        </div>
      </section>

      <section className="border-t border-ink-200 pt-6 dark:border-ink-800">
        <h4 className="text-base font-semibold">Social links</h4>
        <p className="mt-1 text-sm text-ink-500">Add the profiles you want people to find you on. Paste the full URL for each.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SocialInput id="facebook"  label="Facebook"  icon={Facebook}  value={fields.facebook}  onChange={(v) => update("facebook", v)}  placeholder="https://facebook.com/yourname" />
          <SocialInput id="instagram" label="Instagram" icon={Instagram} value={fields.instagram} onChange={(v) => update("instagram", v)} placeholder="https://instagram.com/yourname" />
          <SocialInput id="linkedin"  label="LinkedIn"  icon={Linkedin}  value={fields.linkedin}  onChange={(v) => update("linkedin", v)}  placeholder="https://linkedin.com/in/yourname" />
          <SocialInput id="twitter"   label="X / Twitter" icon={Twitter} value={fields.twitter}   onChange={(v) => update("twitter", v)}   placeholder="https://x.com/yourname" />
          <SocialInput id="github"    label="GitHub"    icon={Github}    value={fields.github}    onChange={(v) => update("github", v)}    placeholder="https://github.com/yourname" />
        </div>
      </section>

      <div className="flex items-center justify-between border-t border-ink-200 pt-6 dark:border-ink-800">
        <p className="text-xs text-ink-500">
          <AtSign className="-mt-0.5 mr-1 inline h-3.5 w-3.5" /> To change your password, head to{" "}
          <a href="/dashboard/settings" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Settings</a>.
        </p>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button>
      </div>
    </form>
  );
}

function SocialInput({
  id, label, icon: Icon, value, onChange, placeholder,
}: {
  id: string; label: string; icon: React.ComponentType<{ className?: string }>;
  value: string; onChange: (v: string) => void; placeholder: string;
}) {
  return (
    <div>
      <Label htmlFor={id}><Icon className="mr-1 inline h-3.5 w-3.5" /> {label}</Label>
      <Input id={id} type="url" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
