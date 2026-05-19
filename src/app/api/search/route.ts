import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ tasks: [], stickies: [], notes: [] });

  const [tasks, stickies, notes] = await Promise.all([
    prisma.task.findMany({
      where: {
        userId,
        OR: [
          { title:       { contains: q } },
          { description: { contains: q } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: { id: true, title: true, description: true, completed: true, dueDate: true, priority: true, category: true },
    }),
    prisma.stickyNote.findMany({
      where: { userId, content: { contains: q } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, content: true, color: true, pinned: true },
    }),
    prisma.note.findMany({
      where: { userId, content: { contains: q } },
      orderBy: { date: "desc" },
      take: 5,
      select: { id: true, date: true, content: true },
    }),
  ]);

  // Snippet extraction for notes
  const trimmed = notes.map((n) => {
    const text = n.content;
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    const start = Math.max(0, i - 30);
    const snippet = text.slice(start, start + 140);
    return { id: n.id, date: n.date, snippet: (start > 0 ? "…" : "") + snippet + (start + 140 < text.length ? "…" : "") };
  });

  return NextResponse.json({ tasks, stickies, notes: trimmed });
}
