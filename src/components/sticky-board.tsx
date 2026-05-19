"use client";

import { useState } from "react";
import { Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type StickyColor = "yellow" | "pink" | "blue" | "green" | "violet" | "orange";

export interface StickyDTO {
  id: string;
  content: string;
  color: StickyColor;
  pinned: boolean;
  order: number;
}

const COLORS: { value: StickyColor; bg: string; tilt: string }[] = [
  { value: "yellow", bg: "bg-amber-200 dark:bg-amber-300/90 text-amber-950",  tilt: "-rotate-1" },
  { value: "pink",   bg: "bg-pink-200 dark:bg-pink-300/90 text-pink-950",       tilt: "rotate-1"  },
  { value: "blue",   bg: "bg-sky-200 dark:bg-sky-300/90 text-sky-950",          tilt: "-rotate-2" },
  { value: "green",  bg: "bg-emerald-200 dark:bg-emerald-300/90 text-emerald-950", tilt: "rotate-2"  },
  { value: "violet", bg: "bg-violet-200 dark:bg-violet-300/90 text-violet-950", tilt: "-rotate-1" },
  { value: "orange", bg: "bg-orange-200 dark:bg-orange-300/90 text-orange-950", tilt: "rotate-1"  },
];

const styleFor = (c: StickyColor) => COLORS.find((x) => x.value === c) ?? COLORS[0];

export function StickyBoard({ initial }: { initial: StickyDTO[] }) {
  const [notes, setNotes] = useState<StickyDTO[]>(initial);
  const [draft, setDraft] = useState("");
  const [color, setColor] = useState<StickyColor>("yellow");
  const [submitting, setSubmitting] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);

  async function onDropOn(target: StickyDTO) {
    if (!dragId || dragId === target.id) return;
    const src = notes.find((n) => n.id === dragId);
    if (!src) { setDragId(null); return; }
    const filtered = notes.filter((n) => n.id !== src.id);
    const idx = filtered.findIndex((n) => n.id === target.id);
    filtered.splice(idx, 0, src);
    const updated = filtered.map((n, i) => ({ ...n, order: i }));
    setNotes(updated);
    setDragId(null);
    await Promise.all(updated.map((n) => fetch(`/api/sticky-notes/${n.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: n.order }),
    })));
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setSubmitting(true);
    const res = await fetch("/api/sticky-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: draft.trim(), color }),
    });
    setSubmitting(false);
    if (!res.ok) return toast.error("Couldn't save note");
    const { note } = await res.json();
    setNotes((xs) => [note, ...xs]);
    setDraft("");
    toast.success("Sticky pinned");
  }

  async function update(id: string, patch: Partial<StickyDTO>) {
    setNotes((xs) => xs.map((n) => (n.id === id ? { ...n, ...patch } : n)));
    const res = await fetch(`/api/sticky-notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) toast.error("Couldn't update");
  }

  async function remove(id: string) {
    if (!confirm("Delete this sticky?")) return;
    const prev = notes;
    setNotes((xs) => xs.filter((n) => n.id !== id));
    const res = await fetch(`/api/sticky-notes/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Couldn't delete");
      setNotes(prev);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={addNote} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-card dark:border-ink-800 dark:bg-ink-900">
        <Textarea
          rows={2}
          maxLength={500}
          placeholder="Jot a sticky… an idea, a reminder, a one-liner"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-ink-500">Color</span>
            {COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-label={c.value}
                onClick={() => setColor(c.value)}
                className={cn(
                  "h-6 w-6 rounded-full ring-offset-2 transition-all",
                  c.bg.split(" ")[0],
                  color === c.value ? "ring-2 ring-brand-500 ring-offset-white dark:ring-offset-ink-900" : "hover:scale-110",
                )}
              />
            ))}
          </div>
          <Button type="submit" disabled={submitting || !draft.trim()}>
            <Plus className="h-4 w-4" /> {submitting ? "Pinning…" : "Pin sticky"}
          </Button>
        </div>
      </form>

      {notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink-300 bg-white/40 p-10 text-center text-sm text-ink-500 dark:border-ink-700 dark:bg-ink-900/40">
          Nothing pinned yet. Drop your first sticky above.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {notes.map((n) => {
            const s = styleFor(n.color);
            return (
              <div
                key={n.id}
                draggable
                onDragStart={() => setDragId(n.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => onDropOn(n)}
                className={cn(
                  "group relative flex min-h-[180px] cursor-grab flex-col rounded-md p-4 shadow-[0_10px_25px_-10px_rgba(0,0,0,0.25)] transition-transform hover:-translate-y-1 hover:rotate-0 active:cursor-grabbing",
                  s.bg,
                  n.pinned ? "rotate-0 ring-2 ring-brand-500" : s.tilt,
                  dragId === n.id ? "opacity-50" : "",
                )}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    aria-label={n.pinned ? "Unpin" : "Pin"}
                    onClick={() => update(n.id, { pinned: !n.pinned })}
                    className="rounded-full bg-black/10 p-1 hover:bg-black/20"
                  >
                    {n.pinned ? <Pin className="h-3.5 w-3.5" /> : <PinOff className="h-3.5 w-3.5" />}
                  </button>
                  <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    {COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        aria-label={`Recolor ${c.value}`}
                        onClick={() => update(n.id, { color: c.value })}
                        className={cn("h-4 w-4 rounded-full ring-1 ring-black/10", c.bg.split(" ")[0])}
                      />
                    ))}
                    <button
                      type="button"
                      aria-label="Delete sticky"
                      onClick={() => remove(n.id)}
                      className="ml-1 rounded-full bg-black/10 p-1 hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  value={n.content}
                  onChange={(e) => setNotes((xs) => xs.map((x) => (x.id === n.id ? { ...x, content: e.target.value } : x)))}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v && v !== n.content) update(n.id, { content: v });
                  }}
                  rows={6}
                  className="mt-2 flex-1 resize-none border-0 bg-transparent text-sm font-medium leading-relaxed text-inherit placeholder-black/40 focus:outline-none"
                />
                <div className="mt-2 text-[10px] uppercase tracking-wider opacity-60">Sticky</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
