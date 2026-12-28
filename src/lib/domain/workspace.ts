import type { Label, Task, TaskAssignee, TaskLabel, TeamMember } from "@/types/database";

export const identityColors = [
  { name: "Indigo", value: "#4969CE" },
  { name: "Teal", value: "#23847D" },
  { name: "Green", value: "#278361" },
  { name: "Amber", value: "#B57824" },
  { name: "Rose", value: "#B94A66" },
  { name: "Violet", value: "#8157BE" },
  { name: "Blue", value: "#337AB0" },
  { name: "Slate", value: "#64748B" },
] as const;

export type TaskRelationships = { assignees: TeamMember[]; labels: Label[] };
export type RelationshipIndex = ReadonlyMap<string, TaskRelationships>;
export const emptyRelationships: TaskRelationships = { assignees: [], labels: [] };

export type WorkspaceData = {
  tasks: Task[];
  members: TeamMember[];
  labels: Label[];
  assigneeLinks: TaskAssignee[];
  labelLinks: TaskLabel[];
};

export function removeTaskFromWorkspace(workspace: WorkspaceData, taskId: string): WorkspaceData {
  return {
    ...workspace,
    tasks: workspace.tasks.filter((task) => task.id !== taskId),
    assigneeLinks: workspace.assigneeLinks.filter((link) => link.task_id !== taskId),
    labelLinks: workspace.labelLinks.filter((link) => link.task_id !== taskId),
  };
}

export function removeMemberFromWorkspace(workspace: WorkspaceData, memberId: string): WorkspaceData {
  return {
    ...workspace,
    members: workspace.members.filter((member) => member.id !== memberId),
    assigneeLinks: workspace.assigneeLinks.filter((link) => link.member_id !== memberId),
  };
}

export function removeLabelFromWorkspace(workspace: WorkspaceData, labelId: string): WorkspaceData {
  return {
    ...workspace,
    labels: workspace.labels.filter((label) => label.id !== labelId),
    labelLinks: workspace.labelLinks.filter((link) => link.label_id !== labelId),
  };
}

export function countTasksByCatalogItem(assigneeLinks: readonly TaskAssignee[], labelLinks: readonly TaskLabel[]): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const id of [...assigneeLinks.map((link) => link.member_id), ...labelLinks.map((link) => link.label_id)]) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

export function replaceInCatalog<T extends { id: string; name: string }>(items: readonly T[], replacement: T): T[] {
  return items.map((item) => item.id === replacement.id ? replacement : item).sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeCatalogName(name: string, maxLength: number) {
  const normalized = name.trim();
  if (!normalized || normalized.length > maxLength) throw new Error(`Enter a name between 1 and ${maxLength} characters.`);
  return normalized;
}

export function normalizeColor(color: string) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("Select a valid color.");
  return color.toUpperCase();
}

export function memberInitials(name: string) {
  const cleaned = name.trim().replace(/\s*\([^)]*\)\s*$/u, "").trim() || name.trim();
  const words = cleaned.split(/\s+/u).filter(Boolean);
  if (!words.length) return "?";
  const first = Array.from(words[0])[0];
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] : Array.from(words[0])[1] ?? "";
  return `${first}${last}`.toUpperCase();
}

export function colorText(color: string) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return "#FFFFFF";
  const channels = [1, 3, 5].map((index) => parseInt(color.slice(index, index + 2), 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  return luminance > 0.179 ? "#111827" : "#FFFFFF";
}

export function buildRelationshipIndex(members: readonly TeamMember[], labels: readonly Label[], assigneeLinks: readonly TaskAssignee[], labelLinks: readonly TaskLabel[]): RelationshipIndex {
  const memberById = new Map(members.map((member) => [member.id, member]));
  const labelById = new Map(labels.map((label) => [label.id, label]));
  const index = new Map<string, TaskRelationships>();

  function relationships(taskId: string) {
    let links = index.get(taskId);
    if (!links) {
      links = { assignees: [], labels: [] };
      index.set(taskId, links);
    }
    return links;
  }

  for (const link of assigneeLinks) {
    const member = memberById.get(link.member_id);
    if (member && member.user_id === link.user_id) relationships(link.task_id).assignees.push(member);
  }
  for (const link of labelLinks) {
    const label = labelById.get(link.label_id);
    if (label && label.user_id === link.user_id) relationships(link.task_id).labels.push(label);
  }
  for (const links of index.values()) {
    links.assignees.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    links.labels.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  }
  return index;
}

export function normalizeComment(body: string) {
  const normalized = body.trim();
  if (!normalized || normalized.length > 2000) throw new Error("Enter a comment between 1 and 2,000 characters.");
  return normalized;
}
