import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { endOfDay, startOfDay } from "@/lib/utils";

const TaskInput = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  category: z.enum(["STUDY", "WORK", "PERSONAL", "HEALTH", "OTHER"]).default("PERSONAL"),
  recurrence: z.enum(["NONE", "DAILY", "WEEKLY"]).default("NONE"),
  dueDate: z.string().optional(),
});

async function requireUserId() {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const scope = url.searchParams.get("scope");
  const dateParam = url.searchParams.get("date");

  let where: { userId: string; dueDate?: { gte: Date; lte: Date } } = { userId };
  if (scope === "today" || dateParam) {
    const d = dateParam ? new Date(dateParam) : new Date();
    where = { userId, dueDate: { gte: startOfDay(d), lte: endOfDay(d) } };
  }
  const tasks = await prisma.task.findMany({
    where,
    orderBy: [{ completed: "asc" }, { order: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json({ tasks });
}

export async function POST(req: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await req.json();
  const parsed = TaskInput.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { title, description, priority, category, recurrence, dueDate } = parsed.data;

  const due = dueDate ? new Date(dueDate) : new Date();
  const last = await prisma.task.findFirst({
    where: { userId, dueDate: { gte: startOfDay(due), lte: endOfDay(due) } },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  const task = await prisma.task.create({
    data: {
      userId,
      title: title.trim(),
      description: description?.trim() || null,
      priority,
      category,
      recurrence,
      dueDate: due,
      order: (last?.order ?? -1) + 1,
    },
  });
  return NextResponse.json({ task });
}
