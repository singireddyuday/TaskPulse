import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const PatchSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  category: z.enum(["STUDY", "WORK", "PERSONAL", "HEALTH", "OTHER"]).optional(),
  recurrence: z.enum(["NONE", "DAILY", "WEEKLY"]).optional(),
  completed: z.boolean().optional(),
  dueDate: z.string().optional(),
  order: z.number().int().optional(),
});

function nextDueDate(prev: Date, recurrence: string): Date | null {
  const d = new Date(prev);
  if (recurrence === "DAILY") d.setDate(d.getDate() + 1);
  else if (recurrence === "WEEKLY") d.setDate(d.getDate() + 7);
  else return null;
  return d;
}

async function requireUserId() {
  const s = await getServerSession(authOptions);
  return s?.user?.id ?? null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const existing = await prisma.task.findFirst({ where: { id, userId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const json = await req.json();
  const parsed = PatchSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.dueDate) data.dueDate = new Date(parsed.data.dueDate);
  if (parsed.data.completed !== undefined) {
    data.completedAt = parsed.data.completed ? new Date() : null;
  }
  const task = await prisma.task.update({ where: { id }, data });

  // If this completion turns a recurring task done, materialize the next occurrence.
  if (
    parsed.data.completed === true &&
    existing.recurrence !== "NONE" &&
    !existing.completed
  ) {
    const next = nextDueDate(existing.dueDate, existing.recurrence);
    if (next) {
      const dup = await prisma.task.findFirst({
        where: {
          userId,
          title: existing.title,
          recurrence: existing.recurrence,
          dueDate: next,
        },
      });
      if (!dup) {
        await prisma.task.create({
          data: {
            userId,
            title: existing.title,
            description: existing.description,
            priority: existing.priority,
            category: existing.category,
            recurrence: existing.recurrence,
            dueDate: next,
            order: 0,
          },
        });
      }
    }
  }
  return NextResponse.json({ task });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.task.findFirst({ where: { id, userId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
