import type { Task, TaskPriority, TaskStatus } from "@/types/database";
import type { RelationshipIndex } from "./workspace";

export const taskStatuses = ["todo", "in_progress", "in_review", "done"] as const satisfies readonly TaskStatus[];
export const taskPriorities = ["low", "normal", "high"] as const satisfies readonly TaskPriority[];

export const statusDetails = {
  todo: { label: "To Do", color: "#8A94A6" },
  in_progress: { label: "In Progress", color: "#4969CE" },
  in_review: { label: "In Review", color: "#C48B38" },
  done: { label: "Done", color: "#278361" },
} satisfies Record<TaskStatus, { label: string; color: string }>;

export const priorityLabels = { low: "Low", normal: "Normal", high: "High" } satisfies Record<TaskPriority, string>;

export type TaskDraft = Pick<Task, "title" | "description" | "status" | "priority" | "due_date">;
export type TaskFilters = { search: string; priority: TaskPriority | "all"; assignee?: string; label?: string };
export type DueState = "none" | "upcoming" | "soon" | "overdue" | "completed";

export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === "string" && taskStatuses.some((status) => status === value);
}

export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === "string" && taskPriorities.some((priority) => priority === value);
}

export function emptyTaskDraft(status: TaskStatus = "todo"): TaskDraft {
  return { title: "", description: "", status, priority: "normal", due_date: null };
}

export function toTaskDraft(task: Task): TaskDraft {
  return { title: task.title, description: task.description, status: task.status, priority: task.priority, due_date: task.due_date };
}

export function parseCalendarDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00`);
  return Number.isFinite(date.getTime()) && localDateKey(date) === value && date.getFullYear() >= 1 ? date : null;
}

export function shiftCalendarDay(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function shiftCalendarMonth(date: Date, months: number) {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const end = new Date(next);
  end.setMonth(end.getMonth() + 1, 0);
  next.setDate(Math.min(day, end.getDate()));
  return next;
}

export function calendarDays(date: Date) {
  const first = new Date(date);
  first.setDate(1);
  const start = shiftCalendarDay(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => shiftCalendarDay(start, index));
}

export function isSupportedCalendarDate(date: Date) {
  return Number.isFinite(date.getTime()) && date.getFullYear() >= 1 && date.getFullYear() <= 9999;
}

export function hasDraftChanges(initial: TaskDraft, draft: TaskDraft) {
  return initial.title !== draft.title || initial.description !== draft.description || initial.status !== draft.status || initial.priority !== draft.priority || initial.due_date !== draft.due_date;
}

export function normalizeTaskDraft(draft: TaskDraft): TaskDraft {
  const title = draft.title.trim();
  if (!title || title.length > 160) throw new Error("Enter a title between 1 and 160 characters.");
  if (draft.description.length > 5000) throw new Error("Description must be 5,000 characters or fewer.");
  if (!isTaskStatus(draft.status)) throw new Error("Select a valid status.");
  if (!isTaskPriority(draft.priority)) throw new Error("Select a valid priority.");
  if (draft.due_date !== null && !parseCalendarDate(draft.due_date)) throw new Error("Select a valid due date.");
  return { ...draft, title, description: draft.description.trim() };
}

export function localDateKey(date: Date) {
  return `${date.getFullYear().toString().padStart(4, "0")}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;
}

export function dueState(task: Pick<Task, "due_date" | "status">, today = new Date()): DueState {
  if (!task.due_date) return "none";
  if (task.status === "done") return "completed";
  if (task.due_date < localDateKey(today)) return "overdue";
  const soon = new Date(today);
  soon.setDate(soon.getDate() + 3);
  return task.due_date <= localDateKey(soon) ? "soon" : "upcoming";
}

export function formatDueDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

export function filterTasks(tasks: readonly Task[], filters: TaskFilters, relationships?: RelationshipIndex) {
  const search = filters.search.trim().toLowerCase();
  return tasks.filter((task) => {
    const links = relationships?.get(task.id);
    const matchesAssignee = !filters.assignee || filters.assignee === "all" || (filters.assignee === "unassigned" ? !links?.assignees.length : links?.assignees.some((member) => member.id === filters.assignee));
    const matchesLabel = !filters.label || filters.label === "all" || (filters.label === "unlabeled" ? !links?.labels.length : links?.labels.some((label) => label.id === filters.label));
    return (!search || task.title.toLowerCase().includes(search)) && (filters.priority === "all" || filters.priority === task.priority) && matchesAssignee && matchesLabel;
  });
}

export function groupTasks(tasks: readonly Task[]) {
  const groups: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], in_review: [], done: [] };
  for (const task of tasks) groups[task.status].push(task);
  for (const group of Object.values(groups)) {
    group.sort((a, b) => Date.parse(a.status_changed_at) - Date.parse(b.status_changed_at) || a.id.localeCompare(b.id));
  }
  return groups;
}

export function summarizeTasks(tasks: readonly Task[], today = new Date()) {
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === "done").length,
    overdue: tasks.filter((task) => dueState(task, today) === "overdue").length,
  };
}

export function projectTaskMove(task: Task, status: TaskStatus, now = new Date()): Task {
  if (task.status === status) return task;
  return { ...task, status, status_changed_at: now.toISOString() };
}

export function replaceTask(tasks: readonly Task[], replacement: Task): Task[] {
  return tasks.map((task) => task.id === replacement.id ? replacement : task);
}

export function adjacentTaskStatus(status: TaskStatus, direction: "ArrowLeft" | "ArrowRight"): TaskStatus | undefined {
  return taskStatuses[taskStatuses.indexOf(status) + (direction === "ArrowRight" ? 1 : -1)];
}

export async function persistOptimisticMove(task: Task, status: TaskStatus, replace: (task: Task) => void, persist: () => Promise<Task>): Promise<boolean> {
  if (task.status === status) return true;
  replace(projectTaskMove(task, status));
  try {
    replace(await persist());
    return true;
  } catch {
    replace(task);
    return false;
  }
}
