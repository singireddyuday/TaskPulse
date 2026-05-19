import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfDay } from "@/lib/utils";

const UpsertSchema = z.object({
  date: z.string(),
  content: z.string().max(20000),
});

async function requireUserId() {
  const s = await getServerSession(authOptions);
  return s?.user?.id ?? null;
}

export async function GET(req: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const dateParam = url.searchParams.get("date");
  if (dateParam) {
    const date = startOfDay(new Date(dateParam));
    const note = await prisma.note.findUnique({ where: { userId_date: { userId, date } } });
    return NextResponse.json({ note });
  }
  const notes = await prisma.note.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 30,
  });
  return NextResponse.json({ notes });
}

export async function PUT(req: Request) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const json = await req.json();
  const parsed = UpsertSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const date = startOfDay(new Date(parsed.data.date));
  const content = parsed.data.content;

  if (!content.trim()) {
    await prisma.note.deleteMany({ where: { userId, date } });
    return NextResponse.json({ note: null });
  }
  const note = await prisma.note.upsert({
    where: { userId_date: { userId, date } },
    update: { content },
    create: { userId, date, content },
  });
  return NextResponse.json({ note });
}
