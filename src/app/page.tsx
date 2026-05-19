import Link from "next/link";
import { ArrowRight, CalendarDays, Flame, LineChart, Sparkles, Target, Zap } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-aurora">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-600 dark:text-ink-300 md:flex">
          <a href="#features" className="hover:text-ink-900 dark:hover:text-white">Features</a>
          <a href="#how" className="hover:text-ink-900 dark:hover:text-white">How it works</a>
          <a href="#cta" className="hover:text-ink-900 dark:hover:text-white">Get started</a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
          <Link href="/signup"><Button size="sm">Sign up</Button></Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 md:pt-20">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div className="animate-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white/70 px-3 py-1 text-xs font-medium text-ink-700 backdrop-blur dark:border-ink-800 dark:bg-ink-900/60 dark:text-ink-200">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              Your day, with a pulse
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              Plan your day.
              <br />
              <span className="bg-gradient-to-r from-brand-500 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                Feel your progress.
              </span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-600 dark:text-ink-300">
              TaskPulse turns scattered to-dos into a focused daily rhythm. Track tasks, build streaks,
              and watch productivity insights bring your goals to life.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/signup">
                <Button size="lg">
                  Get started free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline">I already have an account</Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-500">No credit card. Free during beta.</p>
          </div>

          <div className="relative animate-scale-in">
            <div className="absolute -inset-6 rounded-3xl bg-gradient-to-br from-brand-500/30 via-violet-500/20 to-emerald-500/20 blur-2xl" />
            <div className="relative rounded-2xl border border-ink-200 bg-white/80 p-5 shadow-pop backdrop-blur dark:border-ink-800 dark:bg-ink-900/80">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-ink-500">Tuesday</p>
                  <p className="text-lg font-semibold">Today&apos;s pulse</p>
                </div>
                <div className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Crushing it
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <Stat n="8" l="Total" />
                <Stat n="6" l="Done" tone="text-emerald-600 dark:text-emerald-400" />
                <Stat n="2" l="Pending" tone="text-amber-600 dark:text-amber-400" />
              </div>
              <div className="mt-5 space-y-2">
                {[
                  { t: "Finish project proposal", c: "WORK", done: true },
                  { t: "30 min cardio", c: "HEALTH", done: true },
                  { t: "Read 20 pages", c: "STUDY", done: false },
                ].map((x, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm dark:border-ink-800 dark:bg-ink-900">
                    <div className="flex items-center gap-3">
                      <div className={`h-4 w-4 rounded-md border ${x.done ? "border-brand-600 bg-brand-600" : "border-ink-300 dark:border-ink-600"}`} />
                      <span className={x.done ? "text-ink-400 line-through" : ""}>{x.t}</span>
                    </div>
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-600 dark:bg-ink-800 dark:text-ink-300">{x.c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Built for momentum.</h2>
        <p className="mt-3 max-w-2xl text-ink-600 dark:text-ink-300">
          A focused workspace that helps you start, finish, and reflect — every single day.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          <Feature icon={Target} title="Plan your day"
            body="Add tasks with priority and category. Drag to reorder. Edit or delete in a click." />
          <Feature icon={LineChart} title="See your progress"
            body="Live dashboards with completion %, productivity status, and trend insights." />
          <Feature icon={Flame} title="Build streaks"
            body="Consecutive productive days turn into momentum you can feel." />
          <Feature icon={CalendarDays} title="Calendar view"
            body="A glance at your last 30 days shows the days you showed up." />
          <Feature icon={Sparkles} title="Daily journal"
            body="Capture reflections, wins, and tomorrow&apos;s intentions in one place." />
          <Feature icon={Zap} title="Smart suggestions"
            body="Personalized prompts help you break big goals into achievable steps." />
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { n: "01", t: "Capture", d: "Brain dump your tasks. Pick a category and priority." },
            { n: "02", t: "Focus", d: "TaskPulse highlights what matters today. Check off as you go." },
            { n: "03", t: "Reflect", d: "Review your streak, journal a note, plan tomorrow." },
          ].map((s) => (
            <div key={s.n} className="rounded-2xl border border-ink-200 bg-white p-6 dark:border-ink-800 dark:bg-ink-900">
              <div className="text-xs font-semibold tracking-widest text-brand-500">{s.n}</div>
              <h3 className="mt-2 text-xl font-semibold">{s.t}</h3>
              <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="cta" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="overflow-hidden rounded-3xl border border-ink-200 bg-gradient-to-br from-brand-600 to-violet-700 p-10 text-white shadow-pop dark:border-ink-800">
          <h3 className="text-3xl font-bold md:text-4xl">Start your TaskPulse today.</h3>
          <p className="mt-3 max-w-xl text-white/80">
            Free during beta. Sign up in seconds and build the day-by-day habit that changes everything.
          </p>
          <div className="mt-6">
            <Link href="/signup">
              <Button size="lg" className="bg-white text-brand-700 hover:bg-white/90">
                Create your account <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 pb-10 text-sm text-ink-500">
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink-200 pt-6 dark:border-ink-800">
          <Logo />
          <p>© {new Date().getFullYear()} TaskPulse. Built for makers.</p>
        </div>
      </footer>
    </div>
  );
}

function Stat({ n, l, tone }: { n: string; l: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-ink-50 px-3 py-3 dark:bg-ink-800/60">
      <div className={`text-xl font-bold ${tone ?? ""}`}>{n}</div>
      <div className="text-[10px] uppercase tracking-wider text-ink-500">{l}</div>
    </div>
  );
}

function Feature({ icon: Icon, title, body }: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }) {
  return (
    <div className="group rounded-2xl border border-ink-200 bg-white p-6 transition-shadow hover:shadow-pop dark:border-ink-800 dark:bg-ink-900">
      <div className="grid h-10 w-10 place-items-center rounded-lg bg-brand-100 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">{body}</p>
    </div>
  );
}
