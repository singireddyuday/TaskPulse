"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";

export function NoteEditor({
  date,
  initialContent,
  recent,
}: {
  date: string;
  initialContent: string;
  recent: { id: string; date: string; content: string }[];
}) {
  const [content, setContent] = useState(initialContent);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef(initialContent);

  useEffect(() => {
    if (content === lastSavedRef.current) return;
    setStatus("saving");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/notes", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date, content }),
        });
        if (!res.ok) throw new Error();
        lastSavedRef.current = content;
        setStatus("saved");
        setTimeout(() => setStatus("idle"), 1200);
      } catch {
        toast.error("Couldn't autosave");
        setStatus("idle");
      }
    }, 700);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [content, date]);

  const today = new Date(date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardContent>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{today}</h2>
            <span className="text-xs text-ink-500">
              {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : "Autosaves as you type"}
            </span>
          </div>
          <Textarea
            rows={14}
            placeholder="What went well today? What did you learn? What will you do tomorrow?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h3 className="text-lg font-semibold">Recent entries</h3>
          {recent.length === 0 ? (
            <p className="mt-2 text-sm text-ink-500">No entries yet. Start by jotting one line.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {recent.map((n) => (
                <li key={n.id} className="rounded-lg border border-ink-200 p-3 dark:border-ink-800">
                  <div className="text-xs font-medium text-ink-500">
                    {new Date(n.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                  </div>
                  <p className="mt-1 line-clamp-3 text-sm text-ink-700 dark:text-ink-200">{n.content}</p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
