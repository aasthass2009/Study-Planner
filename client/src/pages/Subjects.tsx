import { useState, FormEvent } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "../api/client";
import { useSubjects } from "../hooks/useData";
import type { Subject } from "../types";
import { PageHeader, Card, EmptyState } from "../components/PageHeader";
import { Button, Modal, Field, inputClass } from "../components/ui";

const PRESET_COLORS = [
  "#6366f1", "#10b981", "#f59e0b", "#ec4899",
  "#3b82f6", "#ef4444", "#8b5cf6", "#14b8a6",
];

export function Subjects() {
  const { subjects, loading, refresh } = useSubjects();
  const [editing, setEditing] = useState<Subject | null>(null);
  const [open, setOpen] = useState(false);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(s: Subject) {
    setEditing(s);
    setOpen(true);
  }

  async function remove(s: Subject) {
    if (!confirm(`Delete "${s.name}"? Its tasks will be unlinked.`)) return;
    await api.del(`/subjects/${s.id}`);
    refresh();
  }

  return (
    <div>
      <PageHeader
        title="Subjects"
        subtitle="Courses you're studying and your weekly hour targets"
        action={
          <Button onClick={openNew}>
            <Plus size={16} /> New subject
          </Button>
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : subjects.length === 0 ? (
        <EmptyState title="No subjects yet" hint="Add your first course to get started." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => {
            const pct = s.totalTasks
              ? Math.round((s.doneTasks / s.totalTasks) * 100)
              : 0;
            return (
              <Card key={s.id}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-9 w-9 rounded-lg"
                      style={{ backgroundColor: s.color }}
                    />
                    <div>
                      <h3 className="font-semibold">{s.name}</h3>
                      <p className="text-xs text-slate-500">
                        {s.weeklyTargetHrs}h / week target
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(s)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => remove(s)}
                      className="rounded-md p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>
                      {s.doneTasks}/{s.totalTasks} tasks done
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <SubjectModal
        open={open}
        onOpenChange={setOpen}
        subject={editing}
        onSaved={refresh}
      />
    </div>
  );
}

function SubjectModal({
  open,
  onOpenChange,
  subject,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  subject: Subject | null;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState(PRESET_COLORS[0]);
  const [hours, setHours] = useState(5);
  const [busy, setBusy] = useState(false);

  // sync form when modal opens
  function onOpenChangeWrapped(o: boolean) {
    if (o) {
      setName(subject?.name ?? "");
      setColor(subject?.color ?? PRESET_COLORS[0]);
      setHours(subject?.weeklyTargetHrs ?? 5);
    }
    onOpenChange(o);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const body = { name, color, weeklyTargetHrs: Number(hours) };
    try {
      if (subject) await api.put(`/subjects/${subject.id}`, body);
      else await api.post("/subjects", body);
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
      title={subject ? "Edit subject" : "New subject"}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            placeholder="e.g. Linear Algebra"
          />
        </Field>
        <Field label="Weekly target (hours)">
          <input
            type="number"
            min={0}
            step={0.5}
            value={hours}
            onChange={(e) => setHours(Number(e.target.value))}
            className={inputClass}
          />
        </Field>
        <div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Color
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-8 w-8 rounded-lg ring-2 ring-offset-2 ring-offset-white transition dark:ring-offset-slate-900 ${
                  color === c ? "ring-slate-900 dark:ring-white" : "ring-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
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
