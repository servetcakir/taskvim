import { normalizeTaskDraft, type TaskDraft } from "@/lib/domain/tasks";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Task, TaskStatus } from "@/types/database";

export async function listTasks(userId: string): Promise<Task[]> {
  const supabase = getSupabaseClient();
  const tasks: Task[] = [];
  const pageSize = 500;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from("tasks").select("*")
      .eq("user_id", userId).order("id").range(from, from + pageSize - 1);
    if (error) throw error;
    tasks.push(...data);
    if (data.length < pageSize) return tasks;
  }
}

export async function createTask(draft: TaskDraft): Promise<Task> {
  const { data, error } = await getSupabaseClient().from("tasks")
    .insert(normalizeTaskDraft(draft)).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateTask(userId: string, taskId: string, draft: TaskDraft): Promise<Task> {
  const { data, error } = await getSupabaseClient().from("tasks")
    .update(normalizeTaskDraft(draft)).eq("id", taskId).eq("user_id", userId).select("*").single();
  if (error) throw error;
  return data;
}

export async function moveTask(userId: string, taskId: string, status: TaskStatus): Promise<Task> {
  const { data, error } = await getSupabaseClient().from("tasks")
    .update({ status }).eq("id", taskId).eq("user_id", userId).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const { error } = await getSupabaseClient().from("tasks")
    .delete().eq("id", taskId).eq("user_id", userId).select("id").single();
  if (error) throw error;
}
