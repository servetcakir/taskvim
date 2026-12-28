import { normalizeComment } from "@/lib/domain/workspace";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Comment, TaskActivity } from "@/types/database";
import { readAllPages } from "./pagination";

export function listComments(userId: string, taskId: string) {
  return readAllPages<Comment>((from, to) => getSupabaseClient().from("comments").select("*").eq("user_id", userId).eq("task_id", taskId).order("created_at").order("id").range(from, to));
}

export function listActivity(userId: string, taskId: string) {
  return readAllPages<TaskActivity>((from, to) => getSupabaseClient().from("task_activity").select("*").eq("user_id", userId).eq("task_id", taskId).order("created_at", { ascending: false }).order("id", { ascending: false }).range(from, to));
}

export async function createComment(taskId: string, body: string) {
  const { data, error } = await getSupabaseClient().from("comments").insert({ task_id: taskId, body: normalizeComment(body) }).select("*").single();
  if (error) throw error;
  return data;
}
