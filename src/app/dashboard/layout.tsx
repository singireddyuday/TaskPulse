import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MobileNav, Sidebar } from "@/components/sidebar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const me = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { image: true, name: true, email: true },
  });

  return (
    <div className="flex min-h-screen flex-col bg-ink-50 dark:bg-ink-950 md:flex-row">
      <Sidebar userName={me?.name ?? me?.email ?? session.user.email} userImage={me?.image ?? null} />
      <div className="flex flex-1 flex-col">
        <main className="flex-1 p-4 md:p-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
