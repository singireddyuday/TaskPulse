import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

async function main() {
  const email = "demo@taskpulse.app";
  const password = "password123";
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "Demo User", passwordHash },
    create: { email, name: "Demo User", passwordHash },
  });

  await prisma.task.deleteMany({ where: { userId: user.id } });
  await prisma.stickyNote.deleteMany({ where: { userId: user.id } });

  const today = startOfDay();
  const tasks = [
    { title: "Plan the week & review priorities", category: "WORK",     priority: "HIGH",   recurrence: "WEEKLY", completed: true,  order: 0 },
    { title: "30 min cardio",                     category: "HEALTH",   priority: "MEDIUM", recurrence: "DAILY",  completed: true,  order: 1 },
    { title: "Read 20 pages of design book",      category: "STUDY",    priority: "MEDIUM", recurrence: "DAILY",  completed: false, order: 2 },
    { title: "Reply to mom's text",               category: "PERSONAL", priority: "LOW",    recurrence: "NONE",   completed: false, order: 3 },
    { title: "Ship TaskPulse demo to portfolio",  category: "WORK",     priority: "HIGH",   recurrence: "NONE",   completed: false, order: 4 },
    { title: "Drink 2L water",                    category: "HEALTH",   priority: "LOW",    recurrence: "DAILY",  completed: false, order: 5 },
  ];
  for (const t of tasks) {
    await prisma.task.create({
      data: {
        ...t,
        dueDate: today,
        userId: user.id,
        completedAt: t.completed ? new Date() : null,
      },
    });
  }

  const stickies = [
    { content: "Big idea: weekly newsletter recap of TaskPulse stats.", color: "yellow", pinned: true,  order: 0 },
    { content: "Call dentist about Thursday appointment ☎️",            color: "pink",   pinned: false, order: 1 },
    { content: "Pricing: Free / Pro $5 / Team $12 per seat?",            color: "blue",   pinned: false, order: 2 },
    { content: "Don't forget: dark mode color contrast review.",         color: "green",  pinned: false, order: 3 },
    { content: "Inspiration: Linear's keyboard shortcuts everywhere.",   color: "violet", pinned: false, order: 4 },
  ];
  for (const s of stickies) {
    await prisma.stickyNote.create({ data: { ...s, userId: user.id } });
  }

  // a few past days to seed a tiny streak heatmap
  for (let i = 1; i <= 6; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dayTasks = [
      { title: `Day -${i} task A`, completed: true  },
      { title: `Day -${i} task B`, completed: i % 3 !== 0 },
    ];
    for (let j = 0; j < dayTasks.length; j++) {
      await prisma.task.create({
        data: {
          title: dayTasks[j].title,
          category: "PERSONAL",
          priority: "MEDIUM",
          completed: dayTasks[j].completed,
          dueDate: d,
          order: j,
          userId: user.id,
          completedAt: dayTasks[j].completed ? d : null,
        },
      });
    }
  }

  await prisma.note.upsert({
    where: { userId_date: { userId: user.id, date: today } },
    update: {},
    create: {
      userId: user.id,
      date: today,
      content:
        "Big day. Got the workout in early and starting design work feels lighter. Tomorrow: ship one thing before lunch.",
    },
  });

  console.log("\n✅ Seed complete");
  console.log("   Email:    " + email);
  console.log("   Password: " + password);
  console.log("");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
