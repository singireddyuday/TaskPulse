import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, startOfDay } from "@/lib/utils";
import { TaskBoard, type TaskDTO } from "@/components/task-board";

export const dynamic = "force-dynamic";

function parseDate(s?: string) {
  if (!s) return new Date();
  const d = new Date(s);
  return isNaN(d.getTime()) ? new Date() : d;
}

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const sp = await searchParams;
  const target = parseDate(sp?.date);
  const isToday = startOfDay(target).getTime() === startOfDay(new Date()).getTime();

  const tasks = await prisma.task.findMany({
    where: { userId, dueDate: { gte: startOfDay(target), lte: endOfDay(target) } },
    orderBy: [{ completed: "asc" }, { order: "asc" }, { createdAt: "asc" }],
  });

  const initial: TaskDTO[] = tasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    priority: t.priority as TaskDTO["priority"],
    category: t.category as TaskDTO["category"],
    recurrence: t.recurrence as TaskDTO["recurrence"],
    completed: t.completed,
    dueDate: t.dueDate.toISOString(),
    order: t.order,
  }));

  const isoDate = startOfDay(target).toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-ink-500">
          {target.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          {isToday ? <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">Today</span> : null}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{isToday ? "Today's Tasks" : "Tasks"}</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">
          Drag to reorder. Press <kbd className="rounded border border-ink-300 px-1 text-[10px] font-semibold">N</kbd> to add,
          <kbd className="ml-1 rounded border border-ink-300 px-1 text-[10px] font-semibold">/</kbd> to search,
          <kbd className="ml-1 rounded border border-ink-300 px-1 text-[10px] font-semibold">J/K</kbd> to move,
          <kbd className="ml-1 rounded border border-ink-300 px-1 text-[10px] font-semibold">X</kbd> to toggle.
        </p>
      </header>
      <TaskBoard initial={initial} dueDateIso={isoDate} />
    </div>
  );
}
