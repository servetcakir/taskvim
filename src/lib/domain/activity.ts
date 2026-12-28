import type { Json, TaskActivity, TaskStatus } from "@/types/database";

const statusLabels: Record<TaskStatus, string> = { todo: "To Do", in_progress: "In Progress", in_review: "In Review", done: "Done" };
const fieldLabels = { title: "title", description: "description", priority: "priority", due_date: "due date" };

function record(value: Json | undefined): Record<string, Json | undefined> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function stringValue(value: Json | undefined, fallback = "") {
  return typeof value === "string" && value.trim() ? value : fallback;
}

function statusName(value: Json | undefined) {
  return typeof value === "string" && Object.hasOwn(statusLabels, value) ? statusLabels[value as TaskStatus] : "Unknown status";
}

export function describeActivity(activity: Pick<TaskActivity, "event_type" | "change_data">): { title: string; detail?: string } {
  const change = record(activity.change_data);
  switch (activity.event_type) {
    case "created": return { title: "Task created", detail: stringValue(change.title) || undefined };
    case "status_changed": return { title: "Changed status", detail: `${statusName(change.from)} → ${statusName(change.to)}` };
    case "task_updated": {
      const fields = Object.entries(fieldLabels).filter(([key]) => Object.hasOwn(change, key)).map(([, label]) => label);
      return { title: "Updated task details", detail: fields.length ? `Changed ${fields.join(", ")}` : undefined };
    }
    case "assignee_added": return { title: "Assigned team member", detail: stringValue(change.name, "Team member") };
    case "assignee_removed": return { title: "Removed assignee", detail: stringValue(change.name, "Team member") };
    case "label_added": return { title: "Added label", detail: stringValue(change.name, "Label") };
    case "label_removed": return { title: "Removed label", detail: stringValue(change.name, "Label") };
  }
}

export function formatRelativeTime(timestamp: string, now = new Date()) {
  const seconds = Math.floor((now.getTime() - new Date(timestamp).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "Unknown time";
  if (seconds < 60) return "Just now";
  const format = new Intl.RelativeTimeFormat("en-US", { numeric: "always" });
  if (seconds < 3600) return format.format(-Math.floor(seconds / 60), "minute");
  if (seconds < 86_400) return format.format(-Math.floor(seconds / 3600), "hour");
  if (seconds < 604_800) return format.format(-Math.floor(seconds / 86_400), "day");
  return formatActivityTime(timestamp);
}

export function formatActivityTime(timestamp: string) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "Unknown time";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
}
