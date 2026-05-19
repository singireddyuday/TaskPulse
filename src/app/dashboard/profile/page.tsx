import { Facebook, Github, Globe, Instagram, Linkedin, MapPin, Phone, Twitter } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { AvatarUploader } from "@/components/avatar-uploader";
import { ProfileForm, type ProfileFields } from "@/components/profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true, email: true, image: true, createdAt: true,
      bio: true, phone: true, location: true, website: true,
      facebook: true, instagram: true, linkedin: true, twitter: true, github: true,
      _count: { select: { tasks: true, notes: true } },
    },
  });
  if (!user) return null;
  const completed = await prisma.task.count({ where: { userId: session.user.id, completed: true } });

  const initial: ProfileFields = {
    name: user.name ?? "",
    bio: user.bio ?? "",
    phone: user.phone ?? "",
    location: user.location ?? "",
    website: user.website ?? "",
    facebook: user.facebook ?? "",
    instagram: user.instagram ?? "",
    linkedin: user.linkedin ?? "",
    twitter: user.twitter ?? "",
    github: user.github ?? "",
  };

  const socials = [
    { href: user.website,   icon: Globe,     label: "Website" },
    { href: user.facebook,  icon: Facebook,  label: "Facebook" },
    { href: user.instagram, icon: Instagram, label: "Instagram" },
    { href: user.linkedin,  icon: Linkedin,  label: "LinkedIn" },
    { href: user.twitter,   icon: Twitter,   label: "X" },
    { href: user.github,    icon: Github,    label: "GitHub" },
  ].filter((s) => s.href);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-ink-600 dark:text-ink-300">Manage how TaskPulse knows you.</p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent>
            <AvatarUploader initialImage={user.image} fallback={user.name ?? user.email} />
            <h3 className="mt-4 text-lg font-semibold">{user.name ?? "Anonymous"}</h3>
            <p className="text-sm text-ink-500">{user.email}</p>

            {user.bio ? <p className="mt-3 text-sm text-ink-700 dark:text-ink-200">{user.bio}</p> : null}

            <div className="mt-4 space-y-1.5 text-sm">
              {user.phone ? (
                <a href={`tel:${user.phone}`} className="flex items-center gap-2 text-ink-700 hover:text-brand-600 dark:text-ink-200 dark:hover:text-brand-400">
                  <Phone className="h-4 w-4" /> {user.phone}
                </a>
              ) : null}
              {user.location ? (
                <p className="flex items-center gap-2 text-ink-700 dark:text-ink-200">
                  <MapPin className="h-4 w-4" /> {user.location}
                </p>
              ) : null}
            </div>

            {socials.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {socials.map(({ href, icon: Icon, label }) => (
                  <a
                    key={label}
                    href={href!}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid h-9 w-9 place-items-center rounded-full border border-ink-200 text-ink-600 transition-colors hover:border-brand-500 hover:text-brand-600 dark:border-ink-700 dark:text-ink-300"
                    title={label}
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            ) : null}

            <dl className="mt-6 space-y-2 border-t border-ink-200 pt-4 text-sm dark:border-ink-800">
              <div className="flex justify-between"><dt className="text-ink-500">Member since</dt><dd>{user.createdAt.toLocaleDateString()}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Total tasks</dt><dd>{user._count.tasks}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Completed</dt><dd>{completed}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-500">Journal entries</dt><dd>{user._count.notes}</dd></div>
            </dl>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardContent>
            <h3 className="text-lg font-semibold">Edit profile</h3>
            <p className="mt-1 text-sm text-ink-500">Personal info, contact, and social links.</p>
            <ProfileForm email={user.email} initial={initial} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
