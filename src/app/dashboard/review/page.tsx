import Link from "next/link";
import { getServerSession } from "next-auth";
import { Award, CheckCircle2, Flame, ListTodo, Mail, NotebookPen, Sparkles, StickyNote, TrendingUp } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, startOfDay } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, categoryStyles } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function WeeklyReviewPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const firstName = (session.user.name ?? "").split(" ")[0] || "friend";

  const now = new Date();
  const weekStart = startOfDay(new Date(now));
  weekStart.setDate(weekStart.getDate() - 6);

  const [tasks, notesCount, stickies] = await Promise.all([
    prisma.task.findMany({
      where: { userId, dueDate: { gte: weekStart, lte: endOfDay(now) } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.note.count({ where: { userId, date: { gte: weekStart, lte: endOfDay(now) } } }),
    prisma.stickyNote.count({ where: { userId, createdAt: { gte: weekStart } } }),
  ]);

  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  const byCategory = new Map<string, { total: number; done: number }>();
  for (const t of tasks) {
    const e = byCategory.get(t.category) ?? { total: 0, done: 0 };
    e.total += 1; if (t.completed) e.done += 1;
    byCategory.set(t.category, e);
  }
  const topCategories = Array.from(byCategory.entries())
    .sort((a, b) => b[1].done - a[1].done)
    .slice(0, 3);

  // productive days
  const days = new Map<string, { total: number; done: number; date: Date }>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    days.set(startOfDay(d).toISOString().slice(0, 10), { total: 0, done: 0, date: d });
  }
  for (const t of tasks) {
    const k = startOfDay(t.dueDate).toISOString().slice(0, 10);
    const e = days.get(k); if (!e) continue;
    e.total += 1; if (t.completed) e.done += 1;
  }
  const productiveDays = Array.from(days.values()).filter((d) => d.total > 0 && d.done === d.total).length;
  let bestDay = Array.from(days.values()).sort((a, b) => b.done - a.done)[0];
  if (bestDay && bestDay.done === 0) bestDay = undefined as never;

  // streak
  const keys = Array.from(days.keys());
  let streak = 0;
  for (let i = keys.length - 1; i >= 0; i--) {
    const e = days.get(keys[i])!;
    if (e.total > 0 && e.done === e.total) streak += 1;
    else if (e.total === 0) continue;
    else break;
  }

  const weekLabel = `${weekStart.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${now.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;

  const insight = (() => {
    if (total === 0) return "A quiet week. Tomorrow is a fresh page — start with one small task.";
    if (pct >= 80) return `Outstanding. You shipped ${done} of ${total} tasks. This is championship pace — protect it.`;
    if (pct >= 60) return `Solid week. ${done}/${total} done. Locking in one high-priority before noon each day would push you over the 80% mark.`;
    if (pct >= 40) return `Mixed week. ${done}/${total}. Try fewer tasks but higher completion — quality beats quantity here.`;
    return `Tough week. ${done}/${total}. Reduce scope: pick 3 tasks tomorrow, finish all 3, and the snowball starts rolling.`;
  })();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-500">{weekLabel}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Your Weekly Review</h1>
          <p className="mt-1 text-ink-600 dark:text-ink-300">
            A Sunday-style digest of what you shipped, where you focused, and what to tweak next week.
          </p>
        </div>
        <Button variant="outline" disabled title="Email digest coming soon">
          <Mail className="h-4 w-4" /> Email me this digest
        </Button>
      </header>

      <Card>
        <CardContent>
          <h2 className="text-xl font-semibold">Hey {firstName} — here&apos;s your week.</h2>
          <p className="mt-2 text-ink-700 dark:text-ink-200">{insight}</p>
        </CardContent>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={ListTodo}      label="Tasks created"   value={total} />
        <Stat icon={CheckCircle2}  label="Completed"        value={done} accent="text-emerald-500" />
        <Stat icon={TrendingUp}    label="Completion rate" value={`${pct}%`} accent="text-brand-500" />
        <Stat icon={Award}         label="Productive days"  value={`${productiveDays}/7`} accent="text-amber-500" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent>
            <h3 className="text-lg font-semibold">Where you focused</h3>
            {topCategories.length === 0 ? (
              <p className="mt-3 text-sm text-ink-500">No completed tasks this week yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {topCategories.map(([cat, v]) => {
                  const ratio = v.total === 0 ? 0 : (v.done / v.total) * 100;
                  return (
                    <li key={cat}>
                      <div className="flex items-center justify-between text-sm">
                        <Badge className={categoryStyles[cat]}>{cat}</Badge>
                        <span className="font-medium text-ink-700 dark:text-ink-200">{v.done}/{v.total}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500" style={{ width: `${ratio}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-500" />
              <h3 className="text-lg font-semibold">Streak</h3>
            </div>
            <p className="mt-2 text-5xl font-bold tracking-tight">{streak}</p>
            <p className="mt-1 text-sm text-ink-500">consecutive productive days</p>
            {bestDay ? (
              <p className="mt-4 text-sm text-ink-600 dark:text-ink-300">
                Best day: <span className="font-medium">{bestDay.date.toLocaleDateString(undefined, { weekday: "long" })}</span> ({bestDay.done} done)
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card><CardContent>
          <div className="flex items-center gap-2"><NotebookPen className="h-5 w-5 text-emerald-500" /><h3 className="text-lg font-semibold">Journal entries</h3></div>
          <p className="mt-2 text-4xl font-bold">{notesCount}</p>
          <p className="mt-1 text-sm text-ink-500">days reflected on this week</p>
        </CardContent></Card>
        <Card><CardContent>
          <div className="flex items-center gap-2"><StickyNote className="h-5 w-5 text-amber-500" /><h3 className="text-lg font-semibold">Stickies captured</h3></div>
          <p className="mt-2 text-4xl font-bold">{stickies}</p>
          <p className="mt-1 text-sm text-ink-500">quick ideas pinned</p>
        </CardContent></Card>
        <Card><CardContent>
          <div className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-violet-500" /><h3 className="text-lg font-semibold">Next week</h3></div>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-600 dark:text-ink-300">
            <li>• Add 3 priority tasks for Monday before bed Sunday.</li>
            <li>• Block 30 minutes for a deep-work session every morning.</li>
            <li>• Journal one win on Wednesday — mid-week perspective matters.</li>
          </ul>
        </CardContent></Card>
      </div>

      <div className="flex justify-end">
        <Link href="/dashboard">
          <Button variant="ghost">Back to dashboard</Button>
        </Link>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string | number; accent?: string }) {
  return (
    <Card><CardContent className="flex items-center justify-between">
      <div>
        <p className="text-xs uppercase tracking-wider text-ink-500">{label}</p>
        <p className={`mt-1 text-3xl font-bold ${accent ?? ""}`}>{value}</p>
      </div>
      <Icon className={`h-8 w-8 ${accent ?? "text-brand-500"}`} />
    </CardContent></Card>
  );
}
