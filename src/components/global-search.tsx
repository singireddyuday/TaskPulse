"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CalendarDays, ListChecks, NotebookPen, Search, StickyNote as StickyIcon, X } from "lucide-react";
import { Badge, categoryStyles, priorityStyles } from "@/components/ui/badge";

type SearchResult = {
  tasks: { id: string; title: string; description: string | null; completed: boolean; dueDate: string; priority: string; category: string }[];
  stickies: { id: string; content: string; color: string; pinned: boolean }[];
  notes: { id: string; date: string; snippet: string }[];
};

const stickyTones: Record<string, string> = {
  yellow: "bg-amber-200 text-amber-950",
  pink: "bg-pink-200 text-pink-950",
  blue: "bg-sky-200 text-sky-950",
  green: "bg-emerald-200 text-emerald-950",
  violet: "bg-violet-200 text-violet-950",
  orange: "bg-orange-200 text-orange-950",
};

export function GlobalSearch() {
  const router = useRouter();
  const { status } = useSession();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<SearchResult>({ tasks: [], stickies: [], notes: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (status !== "authenticated") return;
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (e.key === "Escape" && open) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, status]);

  useEffect(() => {
    if (open) {
      setQ("");
      setResult({ tasks: [], stickies: [], notes: [] });
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (q.trim().length < 2) {
      setResult({ tasks: [], stickies: [], notes: [] });
      return;
    }
    setLoading(true);
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, { signal: ac.signal });
        if (!res.ok) throw new Error();
        setResult(await res.json());
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") setResult({ tasks: [], stickies: [], notes: [] });
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [q, open]);

  if (status !== "authenticated") return null;

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  const totalResults = result.tasks.length + result.stickies.length + result.notes.length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-brand-600 text-white shadow-pop transition-colors hover:bg-brand-700 md:bottom-6 md:right-6"
        aria-label="Open global search"
        title="Search (Ctrl+K)"
      >
        <Search className="h-5 w-5" />
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-pop animate-scale-in dark:border-ink-800 dark:bg-ink-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-ink-200 p-4 dark:border-ink-800">
              <Search className="h-5 w-5 text-ink-400" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search tasks, stickies, journal entries…"
                className="flex-1 border-0 bg-transparent text-base text-ink-900 placeholder:text-ink-400 focus:outline-none dark:text-ink-100 dark:placeholder:text-ink-500"
              />
              <kbd className="hidden rounded border border-ink-300 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500 sm:inline-block dark:border-ink-700">Esc</kbd>
              <button onClick={() => setOpen(false)} className="rounded-full p-1 text-ink-400 hover:bg-ink-100 dark:hover:bg-ink-800" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {q.trim().length < 2 ? (
                <div className="px-3 py-8 text-center text-sm text-ink-500">
                  Type at least 2 characters. Press <kbd className="rounded border border-ink-300 px-1 text-[10px] font-semibold">Ctrl/⌘ + K</kbd> any time to open this.
                </div>
              ) : loading ? (
                <div className="px-3 py-8 text-center text-sm text-ink-500">Searching…</div>
              ) : totalResults === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-ink-500">No matches for &ldquo;{q}&rdquo;.</div>
              ) : (
                <>
                  {result.tasks.length > 0 ? (
                    <Section title="Tasks" icon={ListChecks}>
                      {result.tasks.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => go(`/dashboard/tasks?date=${new Date(t.dueDate).toISOString().slice(0, 10)}`)}
                          className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-ink-50 dark:hover:bg-ink-800"
                        >
                          <div className="min-w-0 flex-1">
                            <div className={`truncate text-sm font-medium ${t.completed ? "line-through text-ink-400" : ""}`}>{t.title}</div>
                            <div className="mt-1 flex items-center gap-1.5">
                              <Badge className={priorityStyles[t.priority] ?? ""}>{t.priority}</Badge>
                              <Badge className={categoryStyles[t.category] ?? ""}>{t.category}</Badge>
                              <span className="text-[10px] text-ink-500">{new Date(t.dueDate).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </Section>
                  ) : null}

                  {result.stickies.length > 0 ? (
                    <Section title="Stickies" icon={StickyIcon}>
                      {result.stickies.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => go("/dashboard/sticky")}
                          className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left hover:bg-ink-50 dark:hover:bg-ink-800"
                        >
                          <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${(stickyTones[s.color] ?? stickyTones.yellow).split(" ")[0]}`} />
                          <span className="line-clamp-2 text-sm">{s.content}</span>
                          {s.pinned ? <span className="ml-auto rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium text-brand-700">Pinned</span> : null}
                        </button>
                      ))}
                    </Section>
                  ) : null}

                  {result.notes.length > 0 ? (
                    <Section title="Journal" icon={NotebookPen}>
                      {result.notes.map((n) => (
                        <Link
                          key={n.id}
                          href="/dashboard/notes"
                          onClick={() => setOpen(false)}
                          className="block rounded-lg px-3 py-2 hover:bg-ink-50 dark:hover:bg-ink-800"
                        >
                          <div className="flex items-center gap-2 text-xs text-ink-500">
                            <CalendarDays className="h-3 w-3" />
                            {new Date(n.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm">{n.snippet}</p>
                        </Link>
                      ))}
                    </Section>
                  ) : null}
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Section({ title, icon: Icon, children }: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <div className="py-1">
      <div className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
        <Icon className="h-3 w-3" /> {title}
      </div>
      <div>{children}</div>
    </div>
  );
}
