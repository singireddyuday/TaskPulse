import { Card, CardContent } from "@/components/ui/card";
import { PasswordCard } from "@/components/password-card";
import { SettingsClient } from "@/components/settings-client";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">Personalize TaskPulse the way you like it.</p>
      </header>
      <Card>
        <CardContent>
          <PasswordCard />
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <SettingsClient />
        </CardContent>
      </Card>
    </div>
  );
}
