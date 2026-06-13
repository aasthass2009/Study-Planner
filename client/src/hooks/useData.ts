import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client";
import type { Subject, Task, ScheduleBlock } from "../types";

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setSubjects(await api.get<Subject[]>("/subjects"));
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  return { subjects, loading, refresh };
}

export function useTasks(query = "") {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setTasks(await api.get<Task[]>(`/tasks${query}`));
  }, [query]);

  useEffect(() => {
    setLoading(true);
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  return { tasks, loading, refresh };
}

export function useSchedule() {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setBlocks(await api.get<ScheduleBlock[]>("/schedule"));
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  return { blocks, loading, refresh };
}
