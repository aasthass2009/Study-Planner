export type Priority = "low" | "medium" | "high";
export type TaskStatus = "todo" | "in_progress" | "done";

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  weeklyTargetHrs: number;
  createdAt: string;
  totalTasks: number;
  doneTasks: number;
}

export interface SubjectRef {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  priority: Priority;
  status: TaskStatus;
  subjectId: string | null;
  subject: SubjectRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleBlock {
  id: string;
  dayOfWeek: number; // 0=Sun..6=Sat
  startMin: number;
  endMin: number;
  subjectId: string | null;
  subject: SubjectRef | null;
}
