import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const StickyInput = z.object({
  content: z.string().min(1).max(500),
  color: z.enum(["yellow", "pink", "blue", "green", "violet", "orange"]).default("yellow"),
  pinned: z.boolean().optional(),
});

async function uid() {
  const s = await getServerSession(authOptions);
  return s?.user?.id ?? null;
}

export async function GET() {
  const userId = await uid();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const notes = await prisma.stickyNote.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { order: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ notes });
}

export async function POST(req: Request) {
  const userId = await uid();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = StickyInput.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const last = await prisma.stickyNote.findFirst({
    where: { userId },
    orderBy: { order: "desc" },
    select: { order: true },
  });
  const note = await prisma.stickyNote.create({
    data: {
      userId,
      content: parsed.data.content.trim(),
      color: parsed.data.color,
      pinned: parsed.data.pinned ?? false,
      order: (last?.order ?? -1) + 1,
    },
  });
  return NextResponse.json({ note });
}
