import { localDateKey, shiftCalendarDay, type TaskDraft } from "./tasks.ts";

export const sampleMembers = [
  { name: "Maya Chen", avatar_color: "#4969CE" },
  { name: "Leo Santos", avatar_color: "#23847D" },
  { name: "Priya Shah", avatar_color: "#B94A66" },
];

export const sampleLabels = [
  { name: "Feature", color: "#4969CE" },
  { name: "Bug", color: "#B94A66" },
  { name: "Design", color: "#8157BE" },
];

export type SampleTask = TaskDraft & { assignees: string[]; labels: string[]; comment?: string };

export function sampleTasks(today: Date): SampleTask[] {
  const due = (days: number) => localDateKey(shiftCalendarDay(today, days));
  return [
    { title: "Plan the onboarding checklist", description: "List the first five steps a new teammate should complete.", status: "todo", priority: "normal", due_date: due(6), assignees: ["Priya Shah"], labels: ["Design"] },
    { title: "Add CSV export", description: "Export the current board with status, priority and due date.", status: "todo", priority: "low", due_date: null, assignees: [], labels: ["Feature"] },
    { title: "Fix duplicate email notifications", description: "Some people receive the same reminder twice.", status: "in_progress", priority: "high", due_date: due(-1), assignees: ["Leo Santos"], labels: ["Bug"], comment: "It happens when a reminder is retried after a timeout." },
    { title: "Build the settings page", description: "Start with profile and notification preferences.", status: "in_progress", priority: "normal", due_date: due(2), assignees: ["Maya Chen", "Priya Shah"], labels: ["Feature", "Design"] },
    { title: "Review mobile navigation", description: "Check the menu on small screens and with a keyboard.", status: "in_review", priority: "normal", due_date: due(1), assignees: ["Maya Chen"], labels: ["Design"] },
    { title: "Set up the project", description: "Create the repository and connect the database.", status: "done", priority: "normal", due_date: due(-4), assignees: ["Leo Santos"], labels: [] },
  ];
}
