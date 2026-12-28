import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

assert.ok(url && key, "Supabase project URL and public key are required.");

const client = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

async function signIn() {
  const supabase = client();
  const { data, error } = await supabase.auth.signInAnonymously();
  assert.ifError(error);
  assert.ok(data.user?.id, "Guest sign-in must return a user.");
  return { supabase, userId: data.user.id };
}

async function insert(supabase, table, values) {
  const { data, error } = await supabase.from(table).insert(values).select().single();
  assert.ifError(error);
  assert.ok(data, `Expected inserted row from ${table}.`);
  return data;
}

async function expectDenied(operation, name, code = "42501") {
  const { error } = await operation;
  assert.equal(error?.code, code, `${name}: expected database error ${code}, received ${error?.code ?? "success"}.`);
}

async function expectNoMutation(operation, name) {
  const { data, error } = await operation.select();
  if (error) {
    assert.equal(error.code, "42501", `${name}: unexpected database error.`);
  } else {
    assert.deepEqual(data, [], `${name}: mutated protected rows.`);
  }
}

async function selectOwned(supabase, table, userId) {
  const { data, error } = await supabase.from(table).select("*").eq("user_id", userId);
  assert.ifError(error);
  return data;
}

async function makeFixture(guest, name) {
  const { supabase } = guest;
  const task = await insert(supabase, "tasks", { title: `RLS check ${name}` });
  const member = await insert(supabase, "team_members", { name: `Member ${name}` });
  const label = await insert(supabase, "labels", { name: `Label ${name}` });

  await insert(supabase, "task_assignees", { task_id: task.id, member_id: member.id });
  await insert(supabase, "task_labels", { task_id: task.id, label_id: label.id });
  const comment = await insert(supabase, "comments", { task_id: task.id, body: "RLS check" });

  return { task, member, label, comment };
}

const tables = [
  "tasks", "team_members", "labels", "task_assignees",
  "task_labels", "comments", "task_activity",
];

const guests = [];

try {
  const a = await signIn();
  guests.push(a);
  const b = await signIn();
  guests.push(b);
  assert.notEqual(a.userId, b.userId, "Guest sessions must be independent.");

  const fixtureId = randomUUID().slice(0, 8);
  const aFixture = await makeFixture(a, `A-${fixtureId}`);
  const bFixture = await makeFixture(b, `B-${fixtureId}`);

  const bSnapshot = new Map();
  const anonymous = client();

  for (const table of tables) {
    const ownA = await selectOwned(a.supabase, table, a.userId);
    const ownB = await selectOwned(b.supabase, table, b.userId);
    assert.ok(ownA.length > 0 && ownB.length > 0, `${table}: own rows missing.`);
    bSnapshot.set(table, ownB);
    assert.deepEqual(await selectOwned(a.supabase, table, b.userId), []);
    assert.deepEqual(await selectOwned(b.supabase, table, a.userId), []);
    await expectDenied(anonymous.from(table).select("*"), `Unauthenticated ${table} read`);
  }

  const validInserts = {
    tasks: { title: "Ownership verification" },
    team_members: { name: "Ownership verification" },
    labels: { name: "Ownership verification" },
    task_assignees: { task_id: aFixture.task.id, member_id: aFixture.member.id },
    task_labels: { task_id: aFixture.task.id, label_id: aFixture.label.id },
    comments: { task_id: aFixture.task.id, body: "Ownership verification" },
    task_activity: { task_id: aFixture.task.id, event_type: "created" },
  };
  for (const table of tables) {
    await expectDenied(a.supabase.from(table).insert({ ...validInserts[table], user_id: b.userId }), `Forged owner in ${table}`);
    await expectDenied(anonymous.from(table).insert(validInserts[table]), `Unauthenticated ${table} insert`);
  }

  for (const [table, values] of [
    ["task_assignees", { task_id: aFixture.task.id, member_id: bFixture.member.id }],
    ["task_assignees", { task_id: bFixture.task.id, member_id: aFixture.member.id }],
    ["task_labels", { task_id: aFixture.task.id, label_id: bFixture.label.id }],
    ["task_labels", { task_id: bFixture.task.id, label_id: aFixture.label.id }],
    ["comments", { task_id: bFixture.task.id, body: "Unauthorized" }],
  ]) {
    await expectDenied(a.supabase.from(table).insert(values), `Cross-owner ${table} relationship`, "23503");
  }

  for (const [table, changes] of [
    ["tasks", { title: "Unauthorized update" }],
    ["team_members", { name: "Unauthorized update" }],
    ["labels", { name: "Unauthorized update" }],
  ]) {
    await expectNoMutation(a.supabase.from(table).update(changes).eq("user_id", b.userId), `Cross-owner ${table} update`);
    await expectDenied(a.supabase.from(table).update({ user_id: b.userId }).eq("user_id", a.userId), `Reassign ${table} owner`);
    await expectDenied(anonymous.from(table).update(changes).eq("user_id", b.userId), `Unauthenticated ${table} update`);
  }

  for (const table of tables) {
    await expectNoMutation(a.supabase.from(table).delete().eq("user_id", b.userId), `Cross-owner ${table} deletion`);
    await expectDenied(anonymous.from(table).delete().eq("user_id", b.userId), `Unauthenticated ${table} deletion`);
    const sortRows = (rows) => rows.map((row) => JSON.stringify(row)).sort();
    assert.deepEqual(sortRows(await selectOwned(b.supabase, table, b.userId)), sortRows(bSnapshot.get(table)), `${table}: protected rows changed.`);
  }

  for (const [table, values, code] of [
    ["tasks", { title: "   " }, "23514"],
    ["tasks", { title: "Invalid status", status: "unknown" }, "23514"],
    ["tasks", { title: "Invalid priority", priority: "urgent" }, "23514"],
    ["team_members", { name: "   " }, "23514"],
    ["labels", { name: "Invalid color", color: "invalid" }, "23514"],
    ["labels", { name: aFixture.label.name.toUpperCase() }, "23505"],
    ["comments", { task_id: aFixture.task.id, body: "   " }, "23514"],
    ["task_assignees", validInserts.task_assignees, "23505"],
    ["task_labels", validInserts.task_labels, "23505"],
  ]) {
    await expectDenied(a.supabase.from(table).insert(values), `Invalid or duplicate ${table} insert`, code);
  }

  const { error: updateError } = await a.supabase
    .from("tasks").update({ status: "in_progress", title: "RLS check updated" }).eq("id", aFixture.task.id);
  assert.ifError(updateError);

  for (const [table, values] of [
    ["task_assignees", validInserts.task_assignees],
    ["task_labels", validInserts.task_labels],
  ]) {
    const { data, error } = await a.supabase.from(table).delete().match(values).select();
    assert.ifError(error);
    assert.equal(data.length, 1);
    await insert(a.supabase, table, values);
  }

  const { data: activity, error: activityError } = await a.supabase
    .from("task_activity").select("event_type, change_data").eq("task_id", aFixture.task.id);
  assert.ifError(activityError);
  assert.deepEqual(activity.filter((entry) => entry.event_type === "status_changed").map((entry) => entry.change_data), [{ from: "todo", to: "in_progress" }]);
  for (const type of ["created", "task_updated", "assignee_added", "assignee_removed", "label_added", "label_removed"]) {
    assert.ok(activity.some((entry) => entry.event_type === type), `Missing ${type} event.`);
  }

  await expectDenied(a.supabase.from("tasks").update({ status_changed_at: "2000-01-01" }).eq("id", aFixture.task.id), "Client timestamp forgery");
  await expectDenied(a.supabase.from("task_activity").insert({ user_id: a.userId, ...validInserts.task_activity }), "Direct activity insertion");
  await expectDenied(a.supabase.from("task_activity").update({ event_type: "created" }).eq("task_id", aFixture.task.id), "Direct activity update");
  await expectDenied(a.supabase.from("task_activity").delete().eq("task_id", aFixture.task.id), "Direct activity deletion");

  const survivingTask = await insert(a.supabase, "tasks", { title: "Surviving task" });
  await insert(a.supabase, "task_assignees", { task_id: survivingTask.id, member_id: aFixture.member.id });
  await insert(a.supabase, "task_labels", { task_id: survivingTask.id, label_id: aFixture.label.id });
  await insert(a.supabase, "comments", { task_id: survivingTask.id, body: "Surviving comment" });

  const { data: deletedTask, error: deleteError } = await a.supabase
    .from("tasks").delete().eq("id", aFixture.task.id).eq("user_id", a.userId).select("id").single();
  assert.ifError(deleteError);
  assert.equal(deletedTask.id, aFixture.task.id);

  for (const table of ["tasks", "task_assignees", "task_labels", "comments", "task_activity"]) {
    const taskColumn = table === "tasks" ? "id" : "task_id";
    const { data: deletedRows, error: deletedRowsError } = await a.supabase.from(table).select("*").eq(taskColumn, aFixture.task.id);
    assert.ifError(deletedRowsError);
    assert.deepEqual(deletedRows, [], `${table}: deleted task rows remain.`);
    const { data: survivingRows, error: survivingRowsError } = await a.supabase.from(table).select("*").eq(taskColumn, survivingTask.id);
    assert.ifError(survivingRowsError);
    assert.ok(survivingRows.length > 0, `${table}: unrelated task rows were removed.`);
  }

  assert.deepEqual(await selectOwned(a.supabase, "team_members", a.userId), [aFixture.member]);
  assert.deepEqual(await selectOwned(a.supabase, "labels", a.userId), [aFixture.label]);

  console.log("Guest isolation, owner constraints, unauthenticated access, activity integrity and task deletion cascade checks passed.");
} finally {
  for (const guest of guests) {
    for (const table of ["tasks", "team_members", "labels"]) {
      const { error } = await guest.supabase.from(table).delete().eq("user_id", guest.userId);
      if (error) {
        console.warn(`Cleanup failed for ${table}: ${error.message}`);
        process.exitCode = 1;
      }
    }
    await guest.supabase.auth.signOut();
  }
}
