"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Award, CalendarDays, LayoutDashboard, ListChecks, LogOut, NotebookPen, Settings, StickyNote, User } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/tasks", label: "Today Tasks", icon: ListChecks },
  { href: "/dashboard/sticky", label: "Stickies", icon: StickyNote },
  { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/dashboard/review", label: "Weekly Review", icon: Award },
  { href: "/dashboard/notes", label: "Journal", icon: NotebookPen },
  { href: "/dashboard/profile", label: "Profile", icon: User },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ userName, userImage }: { userName?: string | null; userImage?: string | null }) {
  const pathname = usePathname();
  return (
    <aside className="hidden border-r border-ink-200 bg-white/60 px-4 py-6 backdrop-blur md:sticky md:top-0 md:flex md:h-screen md:w-64 md:flex-col md:self-start md:overflow-y-auto dark:border-ink-800 dark:bg-ink-900/60">
      <Link href="/" className="px-2"><Logo /></Link>
      <nav className="mt-8 flex-1 space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300"
                  : "text-ink-600 hover:bg-ink-100 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-2 border-t border-ink-200 pt-4 dark:border-ink-800">
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {userImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={userImage} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
            ) : (
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-xs font-bold text-white">
                {(userName ?? "?").slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 truncate text-xs">
              <div className="text-ink-500">Signed in as</div>
              <div className="truncate font-medium text-ink-900 dark:text-ink-100">{userName ?? "you"}</div>
            </div>
          </div>
          <ThemeToggle />
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </aside>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <div className="sticky bottom-0 z-30 grid grid-cols-8 border-t border-ink-200 bg-white/90 px-1 py-2 backdrop-blur md:hidden dark:border-ink-800 dark:bg-ink-950/90">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-md px-1 py-1 text-[10px] font-medium",
              active ? "text-brand-600 dark:text-brand-400" : "text-ink-500 dark:text-ink-400",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="truncate">{label.split(" ")[0]}</span>
          </Link>
        );
      })}
    </div>
  );
}
