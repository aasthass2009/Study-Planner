import { PrismaClient, Priority, Status } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// helper: a date N days from now at a fixed hour
function daysFromNow(n: number, hour = 18): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  const email = "demo@studyplanner.app";

  // wipe previous demo user (cascade clears their data)
  await prisma.user.deleteMany({ where: { email } });

  const password = await bcrypt.hash("password123", 10);
  const user = await prisma.user.create({
    data: { email, name: "Demo Student", password },
  });

  const subjectsData = [
    { name: "Calculus II", color: "#6366f1", weeklyTargetHrs: 6 },
    { name: "Organic Chemistry", color: "#10b981", weeklyTargetHrs: 8 },
    { name: "World History", color: "#f59e0b", weeklyTargetHrs: 4 },
    { name: "Spanish", color: "#ec4899", weeklyTargetHrs: 5 },
  ];

  const subjects = [];
  for (const s of subjectsData) {
    subjects.push(
      await prisma.subject.create({ data: { ...s, userId: user.id } })
    );
  }
  const [calc, chem, history, spanish] = subjects;

  const tasks = [
    { title: "Problem set 7 — integration by parts", description: "Sections 7.1–7.3, odd problems.", dueDate: daysFromNow(0), priority: Priority.high, status: Status.in_progress, subjectId: calc.id },
    { title: "Review limits & continuity", description: "Re-watch lecture 4.", dueDate: daysFromNow(2), priority: Priority.medium, status: Status.todo, subjectId: calc.id },
    { title: "Lab report: esterification", description: "Write up results and mechanism.", dueDate: daysFromNow(1), priority: Priority.high, status: Status.todo, subjectId: chem.id },
    { title: "Memorize functional groups", description: "Flashcards, 20 min/day.", dueDate: daysFromNow(0), priority: Priority.medium, status: Status.done, subjectId: chem.id },
    { title: "Essay: causes of WWI", description: "1500 words, draft outline first.", dueDate: daysFromNow(4), priority: Priority.medium, status: Status.todo, subjectId: history.id },
    { title: "Read chapter 12", description: "The interwar period.", dueDate: daysFromNow(3), priority: Priority.low, status: Status.todo, subjectId: history.id },
    { title: "Vocab quiz prep — unit 5", description: "Travel & directions.", dueDate: daysFromNow(1), priority: Priority.medium, status: Status.in_progress, subjectId: spanish.id },
    { title: "Conversation practice", description: "30 min with language partner.", dueDate: daysFromNow(0), priority: Priority.low, status: Status.done, subjectId: spanish.id },
    { title: "Past exam: 2022 paper", description: "Timed, 2 hours.", dueDate: daysFromNow(6), priority: Priority.high, status: Status.todo, subjectId: calc.id },
  ];

  for (const t of tasks) {
    await prisma.task.create({ data: { ...t, userId: user.id } });
  }

  // Weekly schedule blocks (dayOfWeek 0=Sun..6=Sat, minutes from midnight)
  const blocks = [
    { dayOfWeek: 1, startMin: 9 * 60, endMin: 11 * 60, subjectId: calc.id },
    { dayOfWeek: 1, startMin: 14 * 60, endMin: 16 * 60, subjectId: chem.id },
    { dayOfWeek: 2, startMin: 10 * 60, endMin: 12 * 60, subjectId: history.id },
    { dayOfWeek: 3, startMin: 9 * 60, endMin: 11 * 60, subjectId: calc.id },
    { dayOfWeek: 3, startMin: 16 * 60, endMin: 17 * 60, subjectId: spanish.id },
    { dayOfWeek: 4, startMin: 13 * 60, endMin: 15 * 60, subjectId: chem.id },
    { dayOfWeek: 5, startMin: 11 * 60, endMin: 12 * 60, subjectId: spanish.id },
    // today, so the dashboard "today's schedule" is populated
    { dayOfWeek: new Date().getDay(), startMin: 19 * 60, endMin: 20 * 60 + 30, subjectId: chem.id },
  ];

  for (const b of blocks) {
    await prisma.scheduleBlock.create({ data: { ...b, userId: user.id } });
  }

  console.log(`Seeded user ${email} with ${subjects.length} subjects, ${tasks.length} tasks, ${blocks.length} schedule blocks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
