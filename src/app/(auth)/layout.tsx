import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-aurora">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/"><Logo /></Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto flex max-w-md flex-col px-6 py-10">{children}</main>
    </div>
  );
}
