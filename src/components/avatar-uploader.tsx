"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

async function fileToResizedDataUrl(file: File, max = 256, quality = 0.85): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = dataUrl;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unsupported");
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", quality);
}

export function AvatarUploader({
  initialImage,
  fallback,
}: {
  initialImage: string | null;
  fallback: string;
}) {
  const router = useRouter();
  const [image, setImage] = useState<string | null>(initialImage);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick an image file");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await fileToResizedDataUrl(file);
      if (dataUrl.length > 450_000) throw new Error("Image too large after resize");
      const res = await fetch("/api/user", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: dataUrl }),
      });
      if (!res.ok) throw new Error("Couldn't save avatar");
      setImage(dataUrl);
      toast.success("Avatar updated");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function clear() {
    if (!confirm("Remove your profile picture?")) return;
    const res = await fetch("/api/user", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: null }),
    });
    if (!res.ok) return toast.error("Couldn't clear");
    setImage(null);
    toast.success("Avatar removed");
    router.refresh();
  }

  return (
    <div>
      <div className="relative inline-block">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Avatar" className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-pop dark:ring-ink-900" />
        ) : (
          <div className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-3xl font-bold text-white ring-4 ring-white dark:ring-ink-900">
            {fallback.slice(0, 1).toUpperCase()}
          </div>
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          aria-label="Change avatar"
          className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-white shadow-md transition-colors hover:bg-brand-700 disabled:opacity-50"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPick} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? "Uploading…" : "Upload photo"}
        </Button>
        {image ? (
          <Button size="sm" variant="ghost" onClick={clear}>
            <Trash2 className="h-4 w-4" /> Remove
          </Button>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-ink-500">JPG/PNG. Auto-resized to 256px.</p>
    </div>
  );
}
