import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfDay } from "@/lib/utils";
import { NoteEditor } from "@/components/note-editor";

export const dynamic = "force-dynamic";

export default async function NotesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  const today = startOfDay(new Date());

  const todayNote = await prisma.note.findUnique({
    where: { userId_date: { userId, date: today } },
  });
  const recent = await prisma.note.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 12,
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Journal</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">A quiet space for reflections, wins, and tomorrow&apos;s intentions.</p>
      </header>
      <NoteEditor
        date={today.toISOString()}
        initialContent={todayNote?.content ?? ""}
        recent={recent.map((n) => ({ id: n.id, date: n.date.toISOString(), content: n.content }))}
      />
    </div>
  );
}
