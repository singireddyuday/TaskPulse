"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCheck, ChevronLeft, ChevronRight, Pencil, Plus, Repeat, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge, categoryStyles, priorityStyles } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Priority = "LOW" | "MEDIUM" | "HIGH";
type Category = "STUDY" | "WORK" | "PERSONAL" | "HEALTH" | "OTHER";
type Recurrence = "NONE" | "DAILY" | "WEEKLY";

export interface TaskDTO {
  id: string;
  title: string;
  description: string | null;
  priority: Priority;
  category: Category;
  recurrence: Recurrence;
  completed: boolean;
  dueDate: string;
  order: number;
}

const CATEGORIES: Category[] = ["STUDY", "WORK", "PERSONAL", "HEALTH", "OTHER"];
const PRIORITIES: Priority[] = ["HIGH", "MEDIUM", "LOW"];
const RECURRENCES: Recurrence[] = ["NONE", "DAILY", "WEEKLY"];

function addDays(iso: string, days: number) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function TaskBoard({ initial, dueDateIso }: { initial: TaskDTO[]; dueDateIso: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tasks, setTasks] = useState<TaskDTO[]>(initial);
  useEffect(() => { setTasks(initial); }, [initial]);

  const [query, setQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<Category | "ALL">("ALL");
  const [filterPriority, setFilterPriority] = useState<Priority | "ALL">("ALL");
  const [editing, setEditing] = useState<TaskDTO | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [cursor, setCursor] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filterCategory !== "ALL" && t.category !== filterCategory) return false;
      if (filterPriority !== "ALL" && t.priority !== filterPriority) return false;
      if (query && !t.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [tasks, query, filterCategory, filterPriority]);

  const pending = filtered.filter((t) => !t.completed);
  const done = filtered.filter((t) => t.completed);
  const flatOrder = useMemo(() => [...pending, ...done].map((t) => t.id), [pending, done]);

  useEffect(() => {
    if (cursor && !flatOrder.includes(cursor)) setCursor(flatOrder[0] ?? null);
  }, [flatOrder, cursor]);

  function navigateToDate(nextIso: string) {
    const p = new URLSearchParams(searchParams.toString());
    if (nextIso === new Date().toISOString().slice(0, 10)) p.delete("date");
    else p.set("date", nextIso);
    router.push(`/dashboard/tasks${p.toString() ? `?${p}` : ""}`);
  }

  async function toggle(t: TaskDTO) {
    const optimistic = { ...t, completed: !t.completed };
    setTasks((xs) => xs.map((x) => (x.id === t.id ? optimistic : x)));
    const res = await fetch(`/api/tasks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: optimistic.completed }),
    });
    if (!res.ok) {
      toast.error("Couldn't update task");
      setTasks((xs) => xs.map((x) => (x.id === t.id ? t : x)));
    } else if (optimistic.completed && t.recurrence !== "NONE") {
      router.refresh();
    }
  }

  async function remove(t: TaskDTO) {
    if (!confirm(`Delete "${t.title}"?`)) return;
    const prev = tasks;
    setTasks((xs) => xs.filter((x) => x.id !== t.id));
    const res = await fetch(`/api/tasks/${t.id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Couldn't delete");
      setTasks(prev);
    } else {
      toast.success("Task deleted");
    }
  }

  async function save(payload: Partial<TaskDTO> & { title: string }) {
    if (editing) {
      const res = await fetch(`/api/tasks/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return toast.error("Couldn't save");
      const data = await res.json();
      setTasks((xs) => xs.map((x) => (x.id === editing.id ? { ...x, ...data.task } : x)));
      toast.success("Task updated");
    } else {
      const res = await fetch(`/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, dueDate: new Date(dueDateIso + "T12:00:00").toISOString() }),
      });
      if (!res.ok) return toast.error("Couldn't add task");
      const data = await res.json();
      setTasks((xs) => [...xs, data.task]);
      toast.success("Task added");
    }
    setEditing(null);
    setShowForm(false);
  }

  function toggleSelect(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function bulkComplete(makeDone: boolean) {
    const ids = Array.from(selected);
    setTasks((xs) => xs.map((t) => (selected.has(t.id) ? { ...t, completed: makeDone } : t)));
    await Promise.all(
      ids.map((id) =>
        fetch(`/api/tasks/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed: makeDone }),
        }),
      ),
    );
    setSelected(new Set());
    toast.success(`${ids.length} ${ids.length === 1 ? "task" : "tasks"} ${makeDone ? "completed" : "reopened"}`);
    router.refresh();
  }

  async function bulkDelete() {
    const ids = Array.from(selected);
    if (!confirm(`Delete ${ids.length} ${ids.length === 1 ? "task" : "tasks"}?`)) return;
    const prev = tasks;
    setTasks((xs) => xs.filter((t) => !selected.has(t.id)));
    setSelected(new Set());
    const results = await Promise.all(ids.map((id) => fetch(`/api/tasks/${id}`, { method: "DELETE" })));
    if (results.some((r) => !r.ok)) {
      toast.error("Some tasks failed to delete");
      setTasks(prev);
    } else {
      toast.success(`${ids.length} ${ids.length === 1 ? "task" : "tasks"} deleted`);
    }
  }

  // keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inForm = target && /INPUT|TEXTAREA|SELECT/.test(target.tagName);
      if (e.key === "Escape") {
        if (showForm || editing) { setEditing(null); setShowForm(false); }
        else if (selected.size) setSelected(new Set());
        return;
      }
      if (inForm) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setEditing(null); setShowForm(true);
      } else if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "j" || e.key === "J" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = cursor ? flatOrder.indexOf(cursor) : -1;
        const next = flatOrder[Math.min(flatOrder.length - 1, idx + 1)] ?? flatOrder[0] ?? null;
        setCursor(next);
      } else if (e.key === "k" || e.key === "K" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = cursor ? flatOrder.indexOf(cursor) : -1;
        const next = flatOrder[Math.max(0, idx - 1)] ?? flatOrder[0] ?? null;
        setCursor(next);
      } else if (e.key === "x" || e.key === "X" || e.key === " ") {
        if (!cursor) return;
        const t = tasks.find((x) => x.id === cursor);
        if (t) { e.preventDefault(); toggle(t); }
      } else if (e.key === "e" || e.key === "E") {
        if (!cursor) return;
        const t = tasks.find((x) => x.id === cursor);
        if (t) { e.preventDefault(); setEditing(t); setShowForm(false); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, flatOrder, tasks, selected.size, showForm, editing]);

  function onDragStart(id: string) { setDragId(id); }
  async function onDropOn(target: TaskDTO) {
    if (!dragId || dragId === target.id) return;
    const src = tasks.find((t) => t.id === dragId);
    if (!src || src.completed !== target.completed) { setDragId(null); return; }
    const list = tasks.filter((t) => t.completed === target.completed);
    const others = tasks.filter((t) => t.completed !== target.completed);
    const reordered = list.filter((t) => t.id !== src.id);
    const idx = reordered.findIndex((t) => t.id === target.id);
    reordered.splice(idx, 0, src);
    const updated = reordered.map((t, i) => ({ ...t, order: i }));
    setTasks([...others, ...updated]);
    setDragId(null);
    await Promise.all(updated.map((t) => fetch(`/api/tasks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: t.order }),
    })));
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg border border-ink-200 p-1 dark:border-ink-800">
              <Button variant="ghost" size="icon" aria-label="Previous day" onClick={() => navigateToDate(addDays(dueDateIso, -1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <input
                type="date"
                value={dueDateIso}
                onChange={(e) => navigateToDate(e.target.value)}
                className="h-9 rounded-md border-0 bg-transparent px-2 text-sm text-ink-900 focus:outline-none dark:text-ink-100"
              />
              <Button variant="ghost" size="icon" aria-label="Next day" onClick={() => navigateToDate(addDays(dueDateIso, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              {dueDateIso !== todayIso ? (
                <Button variant="ghost" size="sm" onClick={() => navigateToDate(todayIso)}>Today</Button>
              ) : null}
            </div>
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <Input ref={searchRef} className="pl-9" placeholder="Search tasks…  ( / )" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value as Category | "ALL")} className="w-auto">
              <option value="ALL">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value as Priority | "ALL")} className="w-auto">
              <option value="ALL">All priorities</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
            <Button onClick={() => { setEditing(null); setShowForm(true); }}>
              <Plus className="h-4 w-4" /> Add task
            </Button>
          </div>
        </CardContent>
      </Card>

      {showForm || editing ? (
        <TaskForm
          initial={editing ?? undefined}
          onCancel={() => { setEditing(null); setShowForm(false); }}
          onSave={save}
        />
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Pending <span className="text-ink-400">({pending.length})</span></h2>
        </div>
        {pending.length === 0 ? (
          <Card><CardContent className="text-center text-sm text-ink-500">
            {tasks.length === 0 ? "No tasks for this day yet. Press N to add your first." : "No pending tasks — beautiful."}
          </CardContent></Card>
        ) : (
          <ul className="space-y-2">
            {pending.map((t) => (
              <TaskRow key={t.id} t={t}
                selected={selected.has(t.id)} onSelect={() => toggleSelect(t.id)}
                focused={cursor === t.id} onFocus={() => setCursor(t.id)}
                onToggle={toggle} onEdit={(x) => { setEditing(x); setShowForm(false); }} onRemove={remove}
                onDragStart={() => onDragStart(t.id)} onDropOn={() => onDropOn(t)} />
            ))}
          </ul>
        )}
      </section>

      {done.length > 0 ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Completed <span className="text-ink-400">({done.length})</span></h2>
          <ul className="space-y-2">
            {done.map((t) => (
              <TaskRow key={t.id} t={t}
                selected={selected.has(t.id)} onSelect={() => toggleSelect(t.id)}
                focused={cursor === t.id} onFocus={() => setCursor(t.id)}
                onToggle={toggle} onEdit={(x) => { setEditing(x); setShowForm(false); }} onRemove={remove}
                onDragStart={() => onDragStart(t.id)} onDropOn={() => onDropOn(t)} />
            ))}
          </ul>
        </section>
      ) : null}

      {selected.size > 0 ? (
        <div className="fixed inset-x-0 bottom-16 z-40 flex justify-center px-4 md:bottom-6">
          <div className="flex items-center gap-3 rounded-full border border-ink-200 bg-white px-4 py-2 shadow-pop dark:border-ink-700 dark:bg-ink-900">
            <span className="text-sm font-medium">{selected.size} selected</span>
            <Button size="sm" onClick={() => bulkComplete(true)}>
              <CheckCheck className="h-4 w-4" /> Complete
            </Button>
            <Button size="sm" variant="outline" onClick={() => bulkComplete(false)}>Reopen</Button>
            <Button size="sm" variant="danger" onClick={bulkDelete}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TaskRow({ t, selected, focused, onSelect, onFocus, onToggle, onEdit, onRemove, onDragStart, onDropOn }: {
  t: TaskDTO;
  selected: boolean;
  focused: boolean;
  onSelect: () => void;
  onFocus: () => void;
  onToggle: (t: TaskDTO) => void;
  onEdit: (t: TaskDTO) => void;
  onRemove: (t: TaskDTO) => void;
  onDragStart: () => void;
  onDropOn: () => void;
}) {
  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDropOn}
      onClick={onFocus}
      className={cn(
        "group flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 transition-all hover:shadow-card dark:bg-ink-900",
        t.completed && "opacity-70",
        focused
          ? "border-brand-500 ring-2 ring-brand-500/30"
          : "border-ink-200 dark:border-ink-800",
        selected && "bg-brand-50 dark:bg-brand-500/10",
      )}
    >
      <div className="flex flex-1 items-center gap-3">
        <input
          type="checkbox"
          checked={selected}
          onChange={onSelect}
          onClick={(e) => e.stopPropagation()}
          className="h-4 w-4 cursor-pointer accent-brand-600"
          aria-label="Select task"
        />
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(t); }}
          aria-label={t.completed ? "Mark pending" : "Mark complete"}
          className={cn(
            "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
            t.completed
              ? "border-brand-600 bg-brand-600 text-white"
              : "border-ink-300 hover:border-brand-500 dark:border-ink-600",
          )}
        >
          {t.completed ? (
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12l4 4 10-10" />
            </svg>
          ) : null}
        </button>
        <div className="min-w-0 flex-1">
          <div className={cn("truncate text-sm font-medium", t.completed && "line-through text-ink-400")}>{t.title}</div>
          {t.description ? <div className="truncate text-xs text-ink-500">{t.description}</div> : null}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge className={priorityStyles[t.priority]}>{t.priority}</Badge>
            <Badge className={categoryStyles[t.category]}>{t.category}</Badge>
            {t.recurrence !== "NONE" ? (
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <Repeat className="h-3 w-3" /> {t.recurrence}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onEdit(t); }} aria-label="Edit"><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); onRemove(t); }} aria-label="Delete"><Trash2 className="h-4 w-4 text-red-500" /></Button>
      </div>
    </li>
  );
}

function TaskForm({ initial, onCancel, onSave }: {
  initial?: TaskDTO;
  onCancel: () => void;
  onSave: (p: Partial<TaskDTO> & { title: string }) => void | Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "MEDIUM");
  const [category, setCategory] = useState<Category>(initial?.category ?? "PERSONAL");
  const [recurrence, setRecurrence] = useState<Recurrence>(initial?.recurrence ?? "NONE");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTitle(initial?.title ?? "");
    setDescription(initial?.description ?? "");
    setPriority(initial?.priority ?? "MEDIUM");
    setCategory(initial?.category ?? "PERSONAL");
    setRecurrence(initial?.recurrence ?? "NONE");
  }, [initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    await onSave({ title: title.trim(), description: description.trim() || null, priority, category, recurrence });
    setSubmitting(false);
  }

  return (
    <Card className="animate-fade-in">
      <CardContent>
        <h3 className="text-base font-semibold">{initial ? "Edit task" : "Add a task"}</h3>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="desc">Description (optional)</Label>
            <Textarea id="desc" rows={2} value={description ?? ""} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Priority</Label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </Select>
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <Label>Repeats</Label>
              <Select value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}>
                {RECURRENCES.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? "Saving…" : initial ? "Save changes" : "Add task"}</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
