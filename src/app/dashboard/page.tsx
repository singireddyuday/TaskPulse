import Link from "next/link";
import { getServerSession } from "next-auth";
import { ArrowRight, CheckCircle2, Flame, ListTodo, Sparkles, StickyNote, Timer } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, productivityLabel, startOfDay } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Badge, categoryStyles, priorityStyles } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const now = new Date();
  const tasks = await prisma.task.findMany({
    where: { userId, dueDate: { gte: startOfDay(now), lte: endOfDay(now) } },
    orderBy: [{ completed: "asc" }, { order: "asc" }],
  });

  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const status = productivityLabel(pct);

  // 30-day streak
  const since = startOfDay(new Date(now));
  since.setDate(since.getDate() - 29);
  const recent = await prisma.task.findMany({
    where: { userId, dueDate: { gte: since, lte: endOfDay(now) } },
    select: { dueDate: true, completed: true },
  });
  const days = new Map<string, { total: number; done: number }>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    days.set(d.toISOString().slice(0, 10), { total: 0, done: 0 });
  }
  for (const t of recent) {
    const k = startOfDay(t.dueDate).toISOString().slice(0, 10);
    const e = days.get(k);
    if (!e) continue;
    e.total += 1;
    if (t.completed) e.done += 1;
  }
  const keys = Array.from(days.keys());
  let streak = 0;
  for (let i = keys.length - 1; i >= 0; i--) {
    const e = days.get(keys[i])!;
    if (e.total > 0 && e.done === e.total) streak += 1;
    else if (e.total === 0) continue;
    else break;
  }

  const greeting = (() => {
    const h = now.getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  })();

  const firstName = (session.user.name ?? "").split(" ")[0] || "friend";

  const stickies = await prisma.stickyNote.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 4,
  });
  const stickyTones: Record<string, string> = {
    yellow: "bg-amber-200 text-amber-950",
    pink: "bg-pink-200 text-pink-950",
    blue: "bg-sky-200 text-sky-950",
    green: "bg-emerald-200 text-emerald-950",
    violet: "bg-violet-200 text-violet-950",
    orange: "bg-orange-200 text-orange-950",
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-500">
            {now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-1 text-ink-600 dark:text-ink-300">Here&apos;s your pulse for today.</p>
        </div>
        <Link href="/dashboard/tasks">
          <Button>
            Open today&apos;s tasks <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent>
            <div className="flex items-center justify-between gap-6">
              <div>
                <p className="text-xs uppercase tracking-wider text-ink-500">Today&apos;s progress</p>
                <h2 className="mt-2 text-2xl font-bold">
                  {completed} of {total || 0} tasks done
                </h2>
                <Badge className={`${status.tone} mt-3`}>{status.label}</Badge>
                <p className="mt-4 max-w-sm text-sm text-ink-500">
                  {total === 0
                    ? "Add your first task for today to start your streak."
                    : pending === 0
                    ? "Inbox zero unlocked. Take a victory lap or queue up tomorrow."
                    : `${pending} ${pending === 1 ? "task" : "tasks"} left — keep the pulse going.`}
                </p>
              </div>
              <ProgressRing value={pct} size={140} stroke={14} label="Today" />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5">
          <StatCard icon={ListTodo} label="Total tasks" value={total} />
          <StatCard icon={CheckCircle2} label="Completed" value={completed} accent="text-emerald-500" />
          <StatCard icon={Timer} label="Pending" value={pending} accent="text-amber-500" />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Up next</h3>
                <p className="text-sm text-ink-500">Pending tasks for today, sorted by priority.</p>
              </div>
              <Link href="/dashboard/tasks">
                <Button variant="ghost" size="sm">View all <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
            {pending === 0 ? (
              <EmptyState />
            ) : (
              <ul className="space-y-2">
                {tasks.filter((t) => !t.completed).slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center justify-between rounded-lg border border-ink-200 px-3 py-2.5 dark:border-ink-800">
                    <div className="flex items-center gap-3">
                      <div className="h-4 w-4 rounded-md border border-ink-300 dark:border-ink-600" />
                      <div>
                        <div className="text-sm font-medium">{t.title}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <Badge className={priorityStyles[t.priority]}>{t.priority}</Badge>
                          <Badge className={categoryStyles[t.category]}>{t.category}</Badge>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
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
            <div className="mt-4">
              <div className="text-5xl font-bold tracking-tight">{streak}</div>
              <div className="mt-1 text-sm text-ink-500">consecutive productive days</div>
            </div>
            <div className="mt-5 grid grid-cols-10 gap-1">
              {Array.from(days.entries()).map(([key, v]) => {
                const intensity =
                  v.total === 0 ? 0 : v.done === v.total ? 4 : v.done >= v.total * 0.7 ? 3 : v.done >= v.total * 0.4 ? 2 : 1;
                const cls =
                  intensity === 0 ? "bg-ink-100 dark:bg-ink-800"
                  : intensity === 1 ? "bg-brand-100 dark:bg-brand-500/20"
                  : intensity === 2 ? "bg-brand-300 dark:bg-brand-500/40"
                  : intensity === 3 ? "bg-brand-500 dark:bg-brand-500/70"
                  : "bg-brand-600 dark:bg-brand-400";
                return <div key={key} title={key} className={`aspect-square rounded ${cls}`} />;
              })}
            </div>
            <p className="mt-3 text-xs text-ink-500">Last 30 days. Each square is a day.</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StickyNote className="h-5 w-5 text-amber-500" />
              <h3 className="text-lg font-semibold">Recent stickies</h3>
            </div>
            <Link href="/dashboard/sticky">
              <Button variant="ghost" size="sm">Open corkboard <ArrowRight className="h-4 w-4" /></Button>
            </Link>
          </div>
          {stickies.length === 0 ? (
            <p className="mt-3 text-sm text-ink-500">Nothing pinned yet. Drop a sticky to capture a quick thought.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {stickies.map((s, i) => (
                <div
                  key={s.id}
                  className={`${stickyTones[s.color] ?? stickyTones.yellow} relative min-h-[110px] rounded-md p-3 text-sm font-medium shadow-[0_8px_18px_-8px_rgba(0,0,0,0.25)] ${
                    i % 2 === 0 ? "-rotate-1" : "rotate-1"
                  }`}
                >
                  {s.pinned ? (
                    <span className="absolute right-2 top-2 rounded-full bg-black/15 px-1.5 py-0.5 text-[10px]">Pinned</span>
                  ) : null}
                  <p className="line-clamp-4 pr-10">{s.content}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-500" />
            <h3 className="text-lg font-semibold">Productivity insights</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-ink-600 dark:text-ink-300">
            <li>
              {pct >= 70
                ? "🔥 You're on pace for a top-quartile day. Capture momentum with a quick journal note."
                : pct >= 40
                ? "📈 You're past the halfway mark. Knock out one more before a break."
                : total === 0
                ? "🌱 Start small. Add 3 tasks for today — wins compound quickly."
                : "🚀 Try the 2-minute rule: pick the smallest pending task and finish it now."}
            </li>
            <li>
              {streak >= 3
                ? `🏆 ${streak}-day streak — protect it with at least one easy task scheduled tomorrow.`
                : "🧠 Schedule 1 high-priority task before noon — early wins predict productive days."}
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; accent?: string }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-ink-500">{label}</p>
          <p className={`mt-1 text-3xl font-bold ${accent ?? ""}`}>{value}</p>
        </div>
        <Icon className={`h-8 w-8 ${accent ?? "text-brand-500"}`} />
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-ink-200 p-8 text-center dark:border-ink-700">
      <p className="text-sm text-ink-500">All caught up. Add a task to keep the pulse going.</p>
      <Link href="/dashboard/tasks" className="mt-3 inline-block">
        <Button size="sm">Add a task</Button>
      </Link>
    </div>
  );
}
