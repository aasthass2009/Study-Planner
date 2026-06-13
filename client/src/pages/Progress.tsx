import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  CartesianGrid,
} from "recharts";
import { useSchedule, useSubjects } from "../hooks/useData";
import { PageHeader, Card, EmptyState } from "../components/PageHeader";
import { useTheme } from "../context/ThemeContext";

export function Progress() {
  const { subjects, loading } = useSubjects();
  const { blocks } = useSchedule();
  const { theme } = useTheme();

  // scheduled hours per subject this week (from schedule blocks)
  const scheduledBySubject = new Map<string, number>();
  for (const b of blocks) {
    if (!b.subjectId) continue;
    const hrs = (b.endMin - b.startMin) / 60;
    scheduledBySubject.set(
      b.subjectId,
      (scheduledBySubject.get(b.subjectId) ?? 0) + hrs
    );
  }

  const chartData = subjects.map((s) => ({
    name: s.name,
    Scheduled: Number((scheduledBySubject.get(s.id) ?? 0).toFixed(1)),
    Target: s.weeklyTargetHrs,
    color: s.color,
  }));

  const axisColor = theme === "dark" ? "#94a3b8" : "#64748b";
  const gridColor = theme === "dark" ? "#1e293b" : "#e2e8f0";

  return (
    <div>
      <PageHeader
        title="Progress Tracker"
        subtitle="Task completion and weekly study hours"
      />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : subjects.length === 0 ? (
        <EmptyState title="No data yet" hint="Add subjects and tasks to see progress." />
      ) : (
        <div className="space-y-6">
          <Card>
            <h2 className="mb-1 font-semibold">Weekly study hours</h2>
            <p className="mb-4 text-sm text-slate-500">
              Scheduled hours vs. your weekly target per subject
            </p>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: axisColor, fontSize: 12 }} />
                  <YAxis tick={{ fill: axisColor, fontSize: 12 }} unit="h" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#0f172a" : "#fff",
                      border: `1px solid ${gridColor}`,
                      borderRadius: 8,
                      color: axisColor,
                    }}
                  />
                  <Bar dataKey="Target" fill={gridColor} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Scheduled" radius={[4, 4, 0, 0]}>
                    {chartData.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold">Task completion by subject</h2>
            <div className="space-y-4">
              {subjects.map((s) => {
                const pct = s.totalTasks
                  ? Math.round((s.doneTasks / s.totalTasks) * 100)
                  : 0;
                return (
                  <div key={s.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.name}
                      </span>
                      <span className="text-slate-500">
                        {s.doneTasks}/{s.totalTasks} · {pct}%
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: s.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
