import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StickyBoard, type StickyColor, type StickyDTO } from "@/components/sticky-board";

export const dynamic = "force-dynamic";

export default async function StickyPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const notes = await prisma.stickyNote.findMany({
    where: { userId: session.user.id },
    orderBy: [{ pinned: "desc" }, { order: "asc" }, { createdAt: "desc" }],
  });

  const initial: StickyDTO[] = notes.map((n) => ({
    id: n.id,
    content: n.content,
    color: n.color as StickyColor,
    pinned: n.pinned,
    order: n.order,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Sticky Notes</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">
          Quick captures that live on your corkboard. Pin the important ones, recolor at will, edit in place.
        </p>
      </header>
      <StickyBoard initial={initial} />
    </div>
  );
}
