import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const optionalString = (max: number) =>
  z.union([z.string().max(max), z.literal("")]).optional().nullable();

const optionalUrl = (max = 200) =>
  z
    .union([z.string().url().max(max), z.literal("")])
    .optional()
    .nullable();

const ProfileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  image: z.string().max(500_000).nullable().optional(),
  bio: optionalString(280),
  phone: optionalString(30),
  location: optionalString(80),
  website: optionalUrl(),
  facebook: optionalUrl(),
  instagram: optionalUrl(),
  linkedin: optionalUrl(),
  twitter: optionalUrl(),
  github: optionalUrl(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(200).optional(),
});

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = ProfileSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const data: Record<string, unknown> = {};
  const p = parsed.data;

  if (p.name) data.name = p.name;

  if (p.image !== undefined) {
    if (p.image && !p.image.startsWith("data:image/")) {
      return NextResponse.json({ error: "Invalid image format" }, { status: 400 });
    }
    data.image = p.image;
  }

  // Text/URL fields — empty string clears the value (stored as null)
  const optional: (keyof typeof p)[] = ["bio", "phone", "location", "website", "facebook", "instagram", "linkedin", "twitter", "github"];
  for (const k of optional) {
    if (p[k] !== undefined) {
      const v = p[k];
      data[k] = v === "" ? null : v;
    }
  }

  if (p.newPassword) {
    if (!p.currentPassword) {
      return NextResponse.json({ error: "Current password required" }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const ok = await bcrypt.compare(p.currentPassword, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    data.passwordHash = await bcrypt.hash(p.newPassword, 12);
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data,
    select: { id: true, email: true, name: true, image: true },
  });
  return NextResponse.json({ user });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.user.delete({ where: { id: session.user.id } });
  return NextResponse.json({ ok: true });
}
