import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, startOfDay } from "@/lib/utils";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;

  const today = new Date();
  const start = startOfDay(new Date(today));
  start.setDate(start.getDate() - 29);

  const tasks = await prisma.task.findMany({
    where: { userId, dueDate: { gte: start, lte: endOfDay(today) } },
    select: { dueDate: true, completed: true, completedAt: true },
  });

  const byDay = new Map<string, { total: number; done: number }>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    byDay.set(d.toISOString().slice(0, 10), { total: 0, done: 0 });
  }
  for (const t of tasks) {
    const key = startOfDay(t.dueDate).toISOString().slice(0, 10);
    const entry = byDay.get(key);
    if (!entry) continue;
    entry.total += 1;
    if (t.completed) entry.done += 1;
  }

  const days = Array.from(byDay.entries()).map(([date, v]) => ({
    date,
    total: v.total,
    done: v.done,
    productive: v.total > 0 && v.done === v.total,
  }));

  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].productive) streak += 1;
    else if (days[i].total === 0) continue;
    else break;
  }

  let bestStreak = 0;
  let current = 0;
  for (const d of days) {
    if (d.productive) {
      current += 1;
      bestStreak = Math.max(bestStreak, current);
    } else if (d.total > 0) {
      current = 0;
    }
  }

  return NextResponse.json({ days, streak, bestStreak });
}
