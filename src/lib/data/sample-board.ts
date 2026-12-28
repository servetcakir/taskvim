import { sampleLabels, sampleMembers, sampleTasks } from "@/lib/domain/sample-board";
import { getSupabaseClient } from "@/lib/supabase/client";
import type { Label, TeamMember } from "@/types/database";

function matchByName<T extends { name: string }>(rows: readonly T[], name: string) {
  return rows.find((row) => row.name.trim().toLowerCase() === name.toLowerCase());
}

export async function createSampleBoard(userId: string, members: readonly TeamMember[], labels: readonly Label[]) {
  const client = getSupabaseClient();
  const memberIds = new Map(sampleMembers.map(({ name }) => [name, matchByName(members, name)?.id ?? crypto.randomUUID()]));
  const labelIds = new Map(sampleLabels.map(({ name }) => [name, matchByName(labels, name)?.id ?? crypto.randomUUID()]));
  const newMembers = sampleMembers.filter(({ name }) => !matchByName(members, name)).map((member) => ({ ...member, id: memberIds.get(member.name)! }));
  const newLabels = sampleLabels.filter(({ name }) => !matchByName(labels, name)).map((label) => ({ ...label, id: labelIds.get(label.name)! }));
  const tasks = sampleTasks(new Date()).map((task) => ({ ...task, id: crypto.randomUUID() }));

  async function insertAll() {
    const catalog = await Promise.all([
      newMembers.length ? client.from("team_members").insert(newMembers) : { error: null },
      newLabels.length ? client.from("labels").insert(newLabels) : { error: null },
      client.from("tasks").insert(tasks.map(({ id, title, description, status, priority, due_date }) => ({ id, title, description, status, priority, due_date }))),
    ]);
    const links = catalog.some(({ error }) => error) ? catalog : await Promise.all([
      client.from("task_assignees").insert(tasks.flatMap((task) => task.assignees.map((name) => ({ task_id: task.id, member_id: memberIds.get(name)! })))),
      client.from("task_labels").insert(tasks.flatMap((task) => task.labels.map((name) => ({ task_id: task.id, label_id: labelIds.get(name)! })))),
      client.from("comments").insert(tasks.flatMap((task) => task.comment ? [{ task_id: task.id, body: task.comment }] : [])),
    ]);
    const failure = links.find(({ error }) => error)?.error;
    if (failure) throw failure;
  }

  try {
    await insertAll();
  } catch (cause) {
    await Promise.allSettled([
      client.from("tasks").delete().eq("user_id", userId).in("id", tasks.map(({ id }) => id)),
      client.from("team_members").delete().eq("user_id", userId).in("id", newMembers.map(({ id }) => id)),
      client.from("labels").delete().eq("user_id", userId).in("id", newLabels.map(({ id }) => id)),
    ]);
    throw cause;
  }
}
