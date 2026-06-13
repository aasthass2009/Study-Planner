import { useMemo, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  Flame,
  ListTodo,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { useSubjects, useTasks, useSchedule } from "../hooks/useData";
import { useAuth } from "../context/AuthContext";
import { Card, EmptyState } from "../components/PageHeader";
import { PriorityBadge } from "../components/ui";
import { minutesToLabel, isSameDay, dueLabel } from "../lib/format";
import type { Task } from "../types";

export function Dashboard() {
  const { user } = useAuth();
  const { subjects } = useSubjects();
  const { tasks } = useTasks();
  const { blocks } = useSchedule();

  const today = new Date();
  const todayDow = today.getDay();

  const todaysTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status !== "done" &&
          t.dueDate &&
          isSameDay(new Date(t.dueDate), today)
      ),
    [tasks]
  );

  const upcoming = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.status !== "done" &&
            t.dueDate &&
            new Date(t.dueDate).getTime() >= today.getTime() - 86400000
        )
        .sort(
          (a, b) =>
            new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()
        )
        .slice(0, 5),
    [tasks]
  );

  const todaysSchedule = useMemo(
    () =>
      blocks
        .filter((b) => b.dayOfWeek === todayDow)
        .sort((a, b) => a.startMin - b.startMin),
    [blocks, todayDow]
  );

  const streak = useMemo(() => computeStreak(tasks), [tasks]);

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;
  const overallPct = totalTasks
    ? Math.round((doneTasks / totalTasks) * 100)
    : 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          Hi {user?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-slate-500">
          {today.toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* stat cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<ListTodo className="text-brand-600" />}
          label="Due today"
          value={String(todaysTasks.length)}
        />
        <StatCard
          icon={<Flame className="text-orange-500" />}
          label="Study streak"
          value={`${streak} day${streak === 1 ? "" : "s"}`}
        />
        <StatCard
          icon={<CheckCircle2 className="text-emerald-500" />}
          label="Tasks completed"
          value={`${doneTasks}/${totalTasks}`}
        />
        <StatCard
          icon={<CalendarClock className="text-blue-500" />}
          label="Overall progress"
          value={`${overallPct}%`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* today's schedule */}
        <Card className="lg:col-span-1">
          <SectionTitle title="Today's schedule" to="/schedule" />
          {todaysSchedule.length === 0 ? (
            <p className="text-sm text-slate-400">No blocks scheduled today.</p>
          ) : (
            <ul className="space-y-2">
              {todaysSchedule.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center gap-3 rounded-lg border border-slate-100 p-2 dark:border-slate-800"
                >
                  <span
                    className="h-10 w-1.5 rounded-full"
                    style={{ backgroundColor: b.subject?.color ?? "#64748b" }}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      {b.subject?.name ?? "Study"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {minutesToLabel(b.startMin)} – {minutesToLabel(b.endMin)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* today's tasks */}
        <Card className="lg:col-span-2">
          <SectionTitle title="Due today" to="/tasks" />
          {todaysTasks.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nothing due today. Nice work! 🎉
            </p>
          ) : (
            <ul className="space-y-2">
              {todaysTasks.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </ul>
          )}
        </Card>

        {/* upcoming deadlines */}
        <Card className="lg:col-span-2">
          <SectionTitle title="Upcoming deadlines" to="/tasks" />
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-400">No upcoming deadlines.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((t) => (
                <TaskRow key={t.id} task={t} showDue />
              ))}
            </ul>
          )}
        </Card>

        {/* subject progress */}
        <Card className="lg:col-span-1">
          <SectionTitle title="Subjects" to="/progress" />
          {subjects.length === 0 ? (
            <EmptyState title="No subjects" />
          ) : (
            <div className="space-y-3">
              {subjects.map((s) => {
                const pct = s.totalTasks
                  ? Math.round((s.doneTasks / s.totalTasks) * 100)
                  : 0;
                return (
                  <div key={s.id}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium">{s.name}</span>
                      <span className="text-slate-400">{pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: s.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <Card className="flex items-center gap-4">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
        {icon}
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-bold">{value}</p>
      </div>
    </Card>
  );
}

function SectionTitle({ title, to }: { title: string; to: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="font-semibold">{title}</h2>
      <Link
        to={to}
        className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline"
      >
        View all <ArrowRight size={12} />
      </Link>
    </div>
  );
}

function TaskRow({ task, showDue }: { task: Task; showDue?: boolean }) {
  const due = dueLabel(task.dueDate);
  return (
    <li className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 dark:border-slate-800">
      <span
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ backgroundColor: task.subject?.color ?? "#94a3b8" }}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{task.title}</p>
        <p className="text-xs text-slate-400">
          {task.subject?.name ?? "No subject"}
          {showDue && ` · ${due.text}`}
        </p>
      </div>
      <PriorityBadge priority={task.priority} />
    </li>
  );
}

// Streak: consecutive days (ending today or yesterday) on which at least one
// task was marked done, inferred from task updatedAt timestamps.
function computeStreak(tasks: Task[]): number {
  const doneDays = new Set<string>();
  for (const t of tasks) {
    if (t.status === "done") {
      const d = new Date(t.updatedAt);
      doneDays.add(d.toDateString());
    }
  }
  if (doneDays.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  // allow the streak to count from today or yesterday
  if (!doneDays.has(cursor.toDateString())) {
    cursor.setDate(cursor.getDate() - 1);
    if (!doneDays.has(cursor.toDateString())) return 0;
  }
  while (doneDays.has(cursor.toDateString())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
