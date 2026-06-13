import { useState, FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "../api/client";
import { useSchedule, useSubjects } from "../hooks/useData";
import type { ScheduleBlock } from "../types";
import { PageHeader, Card } from "../components/PageHeader";
import { Button, Modal, Field, inputClass, SelectInput } from "../components/ui";
import { DAYS, DAYS_LONG, minutesToLabel } from "../lib/format";

// hours displayed in the grid
const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_PX = 48;

export function Schedule() {
  const { blocks, loading, refresh } = useSchedule();
  const { subjects } = useSubjects();
  const [open, setOpen] = useState(false);
  const [defaultDay, setDefaultDay] = useState(new Date().getDay());

  const hours = Array.from(
    { length: END_HOUR - START_HOUR + 1 },
    (_, i) => START_HOUR + i
  );

  async function remove(b: ScheduleBlock) {
    await api.del(`/schedule/${b.id}`);
    refresh();
  }

  function addForDay(day: number) {
    setDefaultDay(day);
    setOpen(true);
  }

  return (
    <div>
      <PageHeader
        title="Study Schedule"
        subtitle="Block weekly time per subject"
        action={
          <Button onClick={() => addForDay(new Date().getDay())}>
            <Plus size={16} /> Add block
          </Button>
        }
      />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <Card className="overflow-x-auto !p-0">
          <div className="min-w-[720px]">
            {/* header row */}
            <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-slate-200 dark:border-slate-800">
              <div />
              {DAYS.map((d, i) => (
                <button
                  key={d}
                  onClick={() => addForDay(i)}
                  className={`border-l border-slate-200 py-2 text-center text-sm font-medium hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 ${
                    i === new Date().getDay()
                      ? "text-brand-600"
                      : "text-slate-500"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {/* grid body */}
            <div className="grid grid-cols-[56px_repeat(7,1fr)]">
              {/* hour labels */}
              <div>
                {hours.map((h) => (
                  <div
                    key={h}
                    style={{ height: HOUR_PX }}
                    className="relative border-b border-slate-100 pr-2 text-right text-xs text-slate-400 dark:border-slate-800"
                  >
                    <span className="absolute -top-1.5 right-2">
                      {minutesToLabel(h * 60)}
                    </span>
                  </div>
                ))}
              </div>

              {/* day columns */}
              {DAYS.map((_, day) => (
                <div
                  key={day}
                  className="relative border-l border-slate-200 dark:border-slate-800"
                  style={{ height: hours.length * HOUR_PX }}
                >
                  {hours.map((h) => (
                    <div
                      key={h}
                      style={{ height: HOUR_PX }}
                      className="border-b border-slate-100 dark:border-slate-800"
                    />
                  ))}
                  {blocks
                    .filter((b) => b.dayOfWeek === day)
                    .map((b) => {
                      const top =
                        ((b.startMin - START_HOUR * 60) / 60) * HOUR_PX;
                      const height = ((b.endMin - b.startMin) / 60) * HOUR_PX;
                      const color = b.subject?.color ?? "#64748b";
                      return (
                        <div
                          key={b.id}
                          className="group absolute left-1 right-1 overflow-hidden rounded-md px-2 py-1 text-xs text-white shadow"
                          style={{
                            top,
                            height: Math.max(height, 20),
                            backgroundColor: color,
                          }}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-medium leading-tight">
                              {b.subject?.name ?? "Study"}
                            </span>
                            <button
                              onClick={() => remove(b)}
                              className="opacity-0 transition group-hover:opacity-100"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          <span className="opacity-80">
                            {minutesToLabel(b.startMin)}
                          </span>
                        </div>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <BlockModal
        open={open}
        onOpenChange={setOpen}
        defaultDay={defaultDay}
        subjects={subjects.map((s) => ({ value: s.id, label: s.name }))}
        onSaved={refresh}
      />
    </div>
  );
}

function BlockModal({
  open,
  onOpenChange,
  defaultDay,
  subjects,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultDay: number;
  subjects: { value: string; label: string }[];
  onSaved: () => void;
}) {
  const [day, setDay] = useState(String(defaultDay));
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [subjectId, setSubjectId] = useState("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function onOpenChangeWrapped(o: boolean) {
    if (o) {
      setDay(String(defaultDay));
      setStart("09:00");
      setEnd("10:00");
      setSubjectId(subjects[0]?.value ?? "none");
      setError("");
    }
    onOpenChange(o);
  }

  function toMin(t: string) {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (toMin(end) <= toMin(start)) {
      setError("End time must be after start time");
      return;
    }
    setBusy(true);
    try {
      await api.post("/schedule", {
        dayOfWeek: Number(day),
        startMin: toMin(start),
        endMin: toMin(end),
        subjectId: subjectId === "none" ? null : subjectId,
      });
      onSaved();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onOpenChange={onOpenChangeWrapped} title="Add study block">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Day
          </span>
          <div className="mt-1">
            <SelectInput
              value={day}
              onChange={setDay}
              options={DAYS_LONG.map((d, i) => ({
                value: String(i),
                label: d,
              }))}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start">
            <input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="End">
            <input
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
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
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Add block"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
