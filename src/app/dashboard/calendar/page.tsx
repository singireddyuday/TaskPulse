import { getServerSession } from "next-auth";
import { Flame } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, startOfDay } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const now = new Date();

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const tasks = await prisma.task.findMany({
    where: { userId, dueDate: { gte: startOfDay(monthStart), lte: endOfDay(monthEnd) } },
    select: { dueDate: true, completed: true },
  });

  const byDay = new Map<string, { total: number; done: number }>();
  for (const t of tasks) {
    const k = startOfDay(t.dueDate).toISOString().slice(0, 10);
    const e = byDay.get(k) ?? { total: 0, done: 0 };
    e.total += 1;
    if (t.completed) e.done += 1;
    byDay.set(k, e);
  }

  // build calendar grid starting Sunday
  const firstWeekday = monthStart.getDay();
  const totalCells = Math.ceil((firstWeekday + monthEnd.getDate()) / 7) * 7;
  const cells: { date: Date | null; key: string }[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - firstWeekday + 1;
    if (dayNum < 1 || dayNum > monthEnd.getDate()) {
      cells.push({ date: null, key: `e-${i}` });
    } else {
      const d = new Date(now.getFullYear(), now.getMonth(), dayNum);
      cells.push({ date: d, key: d.toISOString().slice(0, 10) });
    }
  }

  // year-to-date stats
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearTasks = await prisma.task.findMany({
    where: { userId, dueDate: { gte: yearStart, lte: endOfDay(now) } },
    select: { completed: true },
  });
  const ytdTotal = yearTasks.length;
  const ytdDone = yearTasks.filter((t) => t.completed).length;
  const ytdPct = ytdTotal === 0 ? 0 : Math.round((ytdDone / ytdTotal) * 100);

  // streak (over last 90 days)
  const since = new Date(now); since.setDate(since.getDate() - 89);
  const recent = await prisma.task.findMany({
    where: { userId, dueDate: { gte: startOfDay(since), lte: endOfDay(now) } },
    select: { dueDate: true, completed: true },
  });
  const days = new Map<string, { total: number; done: number }>();
  for (let i = 0; i < 90; i++) {
    const d = new Date(since); d.setDate(since.getDate() + i);
    days.set(startOfDay(d).toISOString().slice(0, 10), { total: 0, done: 0 });
  }
  for (const t of recent) {
    const k = startOfDay(t.dueDate).toISOString().slice(0, 10);
    const e = days.get(k); if (!e) continue;
    e.total += 1; if (t.completed) e.done += 1;
  }
  const keys = Array.from(days.keys());
  let streak = 0;
  for (let i = keys.length - 1; i >= 0; i--) {
    const e = days.get(keys[i])!;
    if (e.total > 0 && e.done === e.total) streak += 1;
    else if (e.total === 0) continue;
    else break;
  }
  let best = 0, cur = 0;
  for (const k of keys) {
    const e = days.get(k)!;
    if (e.total > 0 && e.done === e.total) { cur += 1; best = Math.max(best, cur); }
    else if (e.total > 0) cur = 0;
  }

  const monthLabel = now.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Calendar & Analytics</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">A bird&apos;s-eye view of your productive days.</p>
      </header>

      <div className="grid gap-5 md:grid-cols-3">
        <Card><CardContent>
          <p className="text-xs uppercase tracking-wider text-ink-500">Current streak</p>
          <p className="mt-1 flex items-center gap-2 text-3xl font-bold"><Flame className="h-7 w-7 text-amber-500" />{streak}</p>
        </CardContent></Card>
        <Card><CardContent>
          <p className="text-xs uppercase tracking-wider text-ink-500">Best streak (90d)</p>
          <p className="mt-1 text-3xl font-bold">{best}</p>
        </CardContent></Card>
        <Card><CardContent>
          <p className="text-xs uppercase tracking-wider text-ink-500">Year-to-date completion</p>
          <p className="mt-1 text-3xl font-bold">{ytdPct}%<span className="ml-2 text-sm font-normal text-ink-500">{ytdDone}/{ytdTotal}</span></p>
        </CardContent></Card>
      </div>

      <Card>
        <CardContent>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{monthLabel}</h2>
            <div className="flex items-center gap-3 text-xs text-ink-500">
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-brand-600" />All done</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-brand-300" />Partial</span>
              <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-ink-200 dark:bg-ink-800" />No tasks</span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-ink-500">
            {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {cells.map(({ date, key }) => {
              if (!date) return <div key={key} />;
              const stats = byDay.get(date.toISOString().slice(0, 10));
              const isToday = date.toDateString() === now.toDateString();
              const cls = !stats || stats.total === 0
                ? "bg-ink-100 dark:bg-ink-800 text-ink-400"
                : stats.done === stats.total
                ? "bg-brand-600 text-white"
                : stats.done >= stats.total * 0.5
                ? "bg-brand-300 text-brand-900 dark:bg-brand-500/40 dark:text-brand-100"
                : "bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200";
              return (
                <div key={key} className={`aspect-square rounded-lg p-1.5 text-xs ${cls} ${isToday ? "ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-ink-900" : ""}`}>
                  <div className="font-semibold">{date.getDate()}</div>
                  {stats && stats.total > 0 ? (
                    <div className="mt-0.5 text-[10px]">{stats.done}/{stats.total}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
