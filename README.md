# TaskPulse

A modern, full-stack productivity platform. Plan your day, track progress, build streaks, journal, and feel your momentum.

Built with **Next.js 15 (App Router) · Postgres · Prisma · NextAuth · Tailwind**.

---

## Features (Phase 1 MVP)

- Email + password auth (NextAuth credentials provider)
- Personal dashboard with today's stats, progress ring, productivity status badge
- **Today Tasks** page: full CRUD, priority (High/Medium/Low), categories (Study/Work/Personal/Health/Other), drag-and-drop reorder, optimistic toggling
- **Calendar/Analytics** page: month grid showing productive days, streak + best streak, year-to-date completion
- **Journal** page: per-day notes with autosave + recent entries
- **Profile** page: change name, change password, lifetime stats
- **Settings** page: theme (light/dark/system), browser reminder toggle, danger-zone account delete
- Dark mode + light mode (persisted)
- Mobile-friendly (sidebar collapses to bottom nav)
- Productivity insights on the dashboard (rule-based today; LLM coming in Phase 3)

---

## Run locally

### Prerequisites
- **Node.js 20+**
- **A Postgres database.** Easiest options:
  - Local Postgres (Windows: <https://www.postgresql.org/download/windows/>)
  - **Or** a free hosted one in 60 seconds at <https://neon.tech> or <https://supabase.com>

### Steps

1. **Install dependencies**
   ```powershell
   npm install
   ```

2. **Create your `.env` file** in the project root:
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/taskpulse"
   NEXTAUTH_SECRET="paste-a-random-string-here"
   NEXTAUTH_URL="http://localhost:3000"
   ```
   Generate a secret (any random 32+ char string is fine):
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

3. **Create database tables**
   ```powershell
   npx prisma db push
   ```
   This reads `prisma/schema.prisma` and creates the tables in your Postgres instance.

4. **Start the dev server**
   ```powershell
   npm run dev
   ```

5. Open <http://localhost:3000>. Click **Sign up**, create an account, and start adding tasks.

> Tip: `npm run db:studio` opens Prisma Studio to inspect your data visually.

---

## Deploy to Render

The repo includes `render.yaml` for one-click deployment.

1. Push this repo to GitHub.
2. Go to <https://dashboard.render.com> → **New** → **Blueprint** → connect the repo.
3. Render will provision:
   - A Postgres database (`taskpulse-db`)
   - The web service (`taskpulse`) wired to `DATABASE_URL` automatically
4. After the first deploy, set the `NEXTAUTH_URL` environment variable on the web service to the live URL Render gives you (e.g. `https://taskpulse.onrender.com`). Redeploy.
5. Done. Sign up and start tracking.

The `build` command runs `prisma migrate deploy` and `next build`. On the very first deploy you can either:
- Run `npx prisma db push` once via the Render shell, or
- Generate migrations locally first with `npx prisma migrate dev --name init` and commit the `prisma/migrations` folder.

---

## Project structure

```
src/
  app/
    page.tsx                  # marketing/landing
    (auth)/                   # login + signup
    api/                      # NextAuth, signup, tasks, notes, user, analytics
    dashboard/                # protected app
      page.tsx                # dashboard home (stats, streak heatmap, insights)
      tasks/page.tsx          # today's tasks
      calendar/page.tsx       # month grid + analytics
      notes/page.tsx          # journal
      profile/page.tsx        # account info + password
      settings/page.tsx       # theme + reminders + delete
  components/
    ui/                       # Button, Input, Card, Badge, ProgressRing
    sidebar.tsx               # desktop sidebar + mobile bottom nav
    task-board.tsx            # the main interactive board
    note-editor.tsx           # autosaving journal editor
    profile-form.tsx          # profile + password forms
    settings-client.tsx       # theme + reminders + delete account
  lib/
    prisma.ts                 # Prisma singleton
    auth.ts                   # NextAuth options
    utils.ts                  # cn + date helpers + productivity label
prisma/
  schema.prisma               # User, Task, Note
render.yaml                   # Render blueprint
```

---

## 🔎 Global Search

Press <kbd>Ctrl/⌘ + K</kbd> anywhere on the dashboard (or click the floating
search button in the bottom-right) to instantly search across tasks, sticky
notes, and journal entries. Results show priority/category badges, sticky
colors, and a snippet from the matching journal entry.

## What's next

- Email digests (Resend integration)
- iCal / Google Calendar export
- PWA / offline support
- Projects/tags layer

---

Built with care. PRs and ideas welcome.
