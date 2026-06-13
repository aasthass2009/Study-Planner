import { useMemo, useState, FormEvent, ReactNode } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "../api/client";
import { useSubjects } from "../hooks/useData";
import { useTasks } from "../hooks/useData";
import type { Task, Priority, TaskStatus } from "../types";
import { PageHeader, Card, EmptyState } from "../components/PageHeader";
import {
  Button,
  Modal,
  Field,
  inputClass,
  SelectInput,
  CheckboxInput,
  PriorityBadge,
  StatusBadge,
} from "../components/ui";
import { dueLabel } from "../lib/format";

export function Tasks() {
  const { subjects } = useSubjects();
  const [filterSubject, setFilterSubject] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sort, setSort] = useState("createdAt");

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (filterSubject !== "all") p.set("subjectId", filterSubject);
    if (filterPriority !== "all") p.set("priority", filterPriority);
    if (filterStatus !== "all") p.set("status", filterStatus);
    if (sort) {
      p.set("sort", sort);
      p.set("order", sort === "priority" ? "desc" : "asc");
    }
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [filterSubject, filterPriority, filterStatus, sort]);

  const { tasks, loading, refresh } = useTasks(query);
  const [editing, setEditing] = useState<Task | null>(null);
  const [open, setOpen] = useState(false);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(t: Task) {
    setEditing(t);
    setOpen(true);
  }

  async function toggleDone(t: Task) {
    const status: TaskStatus = t.status === "done" ? "todo" : "done";
    await api.put(`/tasks/${t.id}`, { status });
    refresh();
  }

  async function remove(t: Task) {
    if (!confirm(`Delete "${t.title}"?`)) return;
    await api.del(`/tasks/${t.id}`);
    refresh();
  }

  const subjectOptions = [
    { value: "all", label: "All subjects" },
    ...subjects.map((s) => ({ value: s.id, label: s.name })),
  ];

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Everything on your plate, across subjects"
        action={
          <Button onClick={openNew}>
            <Plus size={16} /> New task
          </Button>
        }
      />

      <Card className="mb-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField label="Subject">
            <SelectInput
              value={filterSubject}
              onChange={setFilterSubject}
              options={subjectOptions}
            />
          </FilterField>
          <FilterField label="Priority">
            <SelectInput
              value={filterPriority}
              onChange={setFilterPriority}
              options={[
                { value: "all", label: "All priorities" },
                { value: "high", label: "High" },
                { value: "medium", label: "Medium" },
                { value: "low", label: "Low" },
              ]}
            />
          </FilterField>
          <FilterField label="Status">
            <SelectInput
              value={filterStatus}
              onChange={setFilterStatus}
              options={[
                { value: "all", label: "All statuses" },
                { value: "todo", label: "To do" },
                { value: "in_progress", label: "In progress" },
                { value: "done", label: "Done" },
              ]}
            />
          </FilterField>
          <FilterField label="Sort by">
            <SelectInput
              value={sort}
              onChange={setSort}
              options={[
                { value: "createdAt", label: "Newest" },
                { value: "dueDate", label: "Due date" },
                { value: "priority", label: "Priority" },
              ]}
            />
          </FilterField>
        </div>
      </Card>

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks match" hint="Try adjusting filters or add a task." />
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => {
            const due = dueLabel(t.dueDate);
            return (
              <Card key={t.id} className="flex items-center gap-4 !p-4">
                <CheckboxInput
                  checked={t.status === "done"}
                  onChange={() => toggleDone(t)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-medium ${
                        t.status === "done"
                          ? "text-slate-400 line-through"
                          : ""
                      }`}
                    >
                      {t.title}
                    </span>
                    {t.subject && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                        style={{
                          backgroundColor: `${t.subject.color}22`,
                          color: t.subject.color,
                        }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.subject.color }}
                        />
                        {t.subject.name}
                      </span>
                    )}
                  </div>
                  {t.description && (
                    <p className="truncate text-sm text-slate-500">
                      {t.description}
                    </p>
                  )}
                  <p
                    className={`mt-0.5 text-xs ${
                      due.tone === "overdue"
                        ? "text-red-500"
                        : due.tone === "today"
                        ? "text-amber-500"
                        : "text-slate-400"
                    }`}
                  >
                    {due.text}
                  </p>
                </div>
                <div className="hidden items-center gap-2 sm:flex">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(t)}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => remove(t)}
                    className="rounded-md p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TaskModal
        open={open}
        onOpenChange={setOpen}
        task={editing}
        subjects={subjectOptions.slice(1)}
        onSaved={refresh}
      />
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      {children}
    </div>
  );
}

function TaskModal({
  open,
  onOpenChange,
  task,
  subjects,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  task: Task | null;
  subjects: { value: string; label: string }[];
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [subjectId, setSubjectId] = useState("none");
  const [busy, setBusy] = useState(false);

  function onOpenChangeWrapped(o: boolean) {
    if (o) {
      setTitle(task?.title ?? "");
      setDescription(task?.description ?? "");
      setDueDate(task?.dueDate ? task.dueDate.slice(0, 10) : "");
      setPriority(task?.priority ?? "medium");
      setStatus(task?.status ?? "todo");
      setSubjectId(task?.subjectId ?? "none");
    }
    onOpenChange(o);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body = {
      title,
      description: description || null,
      dueDate: dueDate ? new Date(dueDate + "T12:00:00").toISOString() : null,
      priority,
      status,
      subjectId: subjectId === "none" ? null : subjectId,
    };
    try {
      if (task) await api.put(`/tasks/${task.id}`, body);
      else await api.post("/tasks", body);
      onSaved();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChangeWrapped}
      title={task ? "Edit task" : "New task"}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Description">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
            rows={2}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Due date">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Subject
            </span>
            <div className="mt-1">
              <SelectInput
                value={subjectId}
                onChange={setSubjectId}
                options={[{ value: "none", label: "No subject" }, ...subjects]}
              />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Priority
            </span>
            <div className="mt-1">
              <SelectInput
                value={priority}
                onChange={setPriority}
                options={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                ]}
              />
            </div>
          </div>
          <div>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Status
            </span>
            <div className="mt-1">
              <SelectInput
                value={status}
                onChange={setStatus}
                options={[
                  { value: "todo", label: "To do" },
                  { value: "in_progress", label: "In progress" },
                  { value: "done", label: "Done" },
                ]}
              />
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
