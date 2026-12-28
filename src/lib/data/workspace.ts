import { normalizeCatalogName, normalizeColor, type WorkspaceData } from "@/lib/domain/workspace";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Label, TaskAssignee, TaskLabel, TeamMember } from "@/types/database";
import { readAllPages } from "./pagination";
import { listTasks } from "./tasks";

export async function loadWorkspace(userId: string): Promise<WorkspaceData> {
  const client = getSupabaseClient();
  const [tasks, members, labels, assigneeLinks, labelLinks] = await Promise.all([
    listTasks(userId),
    readAllPages<TeamMember>((from, to) => client.from("team_members").select("*").eq("user_id", userId).order("id").range(from, to)),
    readAllPages<Label>((from, to) => client.from("labels").select("*").eq("user_id", userId).order("id").range(from, to)),
    readAllPages<TaskAssignee>((from, to) => client.from("task_assignees").select("*").eq("user_id", userId).order("task_id").order("member_id").range(from, to)),
    readAllPages<TaskLabel>((from, to) => client.from("task_labels").select("*").eq("user_id", userId).order("task_id").order("label_id").range(from, to)),
  ]);
  return { tasks, members: members.sort((a, b) => a.name.localeCompare(b.name)), labels: labels.sort((a, b) => a.name.localeCompare(b.name)), assigneeLinks, labelLinks };
}

export async function createMember(name: string, color: string): Promise<TeamMember> {
  const { data, error } = await getSupabaseClient().from("team_members")
    .insert({ name: normalizeCatalogName(name, 80), avatar_color: normalizeColor(color) }).select("*").single();
  if (error) throw error;
  return data;
}

export async function createLabel(name: string, color: string): Promise<Label> {
  const { data, error } = await getSupabaseClient().from("labels")
    .insert({ name: normalizeCatalogName(name, 40), color: normalizeColor(color) }).select("*").single();
  if (error) {
    if (error.code === "23505") throw new Error("A label with that name already exists.");
    throw error;
  }
  return data;
}

export async function updateMember(userId: string, memberId: string, name: string, color: string): Promise<TeamMember> {
  const { data, error } = await getSupabaseClient().from("team_members")
    .update({ name: normalizeCatalogName(name, 80), avatar_color: normalizeColor(color) }).eq("id", memberId).eq("user_id", userId).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteMember(userId: string, memberId: string): Promise<void> {
  const { error } = await getSupabaseClient().from("team_members").delete().eq("id", memberId).eq("user_id", userId).select("id").single();
  if (error) throw error;
}

export async function updateLabel(userId: string, labelId: string, name: string, color: string): Promise<Label> {
  const { data, error } = await getSupabaseClient().from("labels")
    .update({ name: normalizeCatalogName(name, 40), color: normalizeColor(color) }).eq("id", labelId).eq("user_id", userId).select("*").single();
  if (error) {
    if (error.code === "23505") throw new Error("A label with that name already exists.");
    throw error;
  }
  return data;
}

export async function deleteLabel(userId: string, labelId: string): Promise<void> {
  const { error } = await getSupabaseClient().from("labels").delete().eq("id", labelId).eq("user_id", userId).select("id").single();
  if (error) throw error;
}

export async function addAssignee(userId: string, taskId: string, memberId: string): Promise<TaskAssignee> {
  const client = getSupabaseClient();
  const { data, error } = await client.from("task_assignees").insert({ task_id: taskId, member_id: memberId }).select("*").single();
  if (!error) return data;
  if (error.code === "23505") {
    const existing = await client.from("task_assignees").select("*").eq("user_id", userId).eq("task_id", taskId).eq("member_id", memberId).single();
    if (!existing.error) return existing.data;
  }
  throw error;
}

export async function removeAssignee(userId: string, taskId: string, memberId: string) {
  const { error } = await getSupabaseClient().from("task_assignees").delete().eq("user_id", userId).eq("task_id", taskId).eq("member_id", memberId);
  if (error) throw error;
}

export async function addTaskLabel(userId: string, taskId: string, labelId: string): Promise<TaskLabel> {
  const client = getSupabaseClient();
  const { data, error } = await client.from("task_labels").insert({ task_id: taskId, label_id: labelId }).select("*").single();
  if (!error) return data;
  if (error.code === "23505") {
    const existing = await client.from("task_labels").select("*").eq("user_id", userId).eq("task_id", taskId).eq("label_id", labelId).single();
    if (!existing.error) return existing.data;
  }
  throw error;
}

export async function removeTaskLabel(userId: string, taskId: string, labelId: string) {
  const { error } = await getSupabaseClient().from("task_labels").delete().eq("user_id", userId).eq("task_id", taskId).eq("label_id", labelId);
  if (error) throw error;
}
