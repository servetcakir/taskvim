import assert from "node:assert/strict";
import { test } from "node:test";
import { adjacentTaskStatus, persistOptimisticMove, dueState, emptyTaskDraft, filterTasks, groupTasks, isTaskPriority, isTaskStatus, normalizeTaskDraft, projectTaskMove, replaceTask, summarizeTasks, toTaskDraft } from "../../src/lib/domain/tasks.ts";

const timestamp = "2026-12-28T10:00:00.000Z";
const today = new Date(2026, 11, 28, 22, 30);

function task(overrides = {}) {
  return {
    id: "task-a", user_id: "guest-a", title: "Design onboarding", description: "", status: "todo",
    priority: "normal", due_date: null, created_at: timestamp, updated_at: timestamp,
    status_changed_at: timestamp, ...overrides,
  };
}

test("canonical statuses and priorities reject unknown inputs", () => {
  for (const value of ["todo", "in_progress", "in_review", "done"]) assert.equal(isTaskStatus(value), true);
  for (const value of [null, "", "completed", 0]) assert.equal(isTaskStatus(value), false);
  for (const value of ["low", "normal", "high"]) assert.equal(isTaskPriority(value), true);
  assert.equal(isTaskPriority("urgent"), false);
});

test("drafts preserve selected status and validated values", () => {
  const value = normalizeTaskDraft({ ...emptyTaskDraft("in_review"), title: " Ready for review ", description: " Context ", priority: "high", due_date: "2028-02-29" });
  assert.deepEqual(value, { title: "Ready for review", description: "Context", status: "in_review", priority: "high", due_date: "2028-02-29" });
});

test("draft validation rejects invalid titles, properties and calendar dates", () => {
  const draft = { ...emptyTaskDraft(), title: "Valid" };
  for (const changes of [{ title: " \t\n" }, { title: "a".repeat(161) }, { description: "a".repeat(5001) }, { status: "invalid" }, { priority: "urgent" }, { due_date: "2026-02-29" }, { due_date: "2026-13-01" }, { due_date: "2026-2-1" }]) {
    assert.throws(() => normalizeTaskDraft({ ...draft, ...changes }));
  }
});

test("editable draft does not include ownership or server-generated fields", () => {
  const draft = toTaskDraft(task());
  assert.deepEqual(Object.keys(draft), ["title", "description", "status", "priority", "due_date"]);
});

test("due states use local calendar dates, inclusive due-soon boundary and exclude done", () => {
  const due = (due_date, status = "todo") => dueState({ due_date, status }, today);
  assert.equal(due(null), "none");
  assert.equal(due("2026-12-27"), "overdue");
  assert.equal(due("2026-12-28"), "soon");
  assert.equal(due("2026-12-31"), "soon");
  assert.equal(due("2027-01-01"), "upcoming");
  assert.equal(due("2026-12-27", "done"), "completed");
});

test("search and priority filters combine without modifying original rows", () => {
  const tasks = [task({ id: "a", priority: "high" }), task({ id: "b" }), task({ id: "c", title: "Test build", priority: "high" })];
  assert.deepEqual(filterTasks(tasks, { search: "  DESIGN  ", priority: "high" }).map(({ id }) => id), ["a"]);
  assert.equal(filterTasks(tasks, { search: "missing", priority: "all" }).length, 0);
  assert.equal(tasks.length, 3);
});

test("grouping preserves the four canonical columns and stable ordering", () => {
  const first = task({ id: "a", status_changed_at: "2026-12-27T13:00:00Z" });
  const second = task({ id: "b" });
  const third = task({ id: "c", status: "done" });
  const groups = groupTasks([second, third, first]);
  assert.deepEqual(Object.keys(groups), ["todo", "in_progress", "in_review", "done"]);
  assert.deepEqual(groups.todo.map(({ id }) => id), ["a", "b"]);
  assert.deepEqual(groups.in_progress, []);
  assert.deepEqual(groups.done, [third]);
});

test("statistics update after status changes and exclude completed overdue items", () => {
  const tasks = [task({ due_date: "2026-12-27" }), task({ id: "b", status: "done", due_date: "2026-12-27" }), task({ id: "c", status: "in_progress" })];
  assert.deepEqual(summarizeTasks(tasks, today), { total: 3, completed: 1, overdue: 1 });
  const moved = projectTaskMove(tasks[0], "done", today);
  assert.deepEqual(summarizeTasks([moved, ...tasks.slice(1)], today), { total: 3, completed: 2, overdue: 0 });
  assert.equal(tasks[0].status, "todo");
  assert.equal(moved.status_changed_at, today.toISOString());
  assert.strictEqual(projectTaskMove(moved, "done", today), moved);
});

test("optimistic rollback restores only the affected task, preserving unrelated updates", () => {
  const first = task({ id: "a" });
  const second = task({ id: "b" });
  const projected = replaceTask([first, second], projectTaskMove(first, "in_progress", today));
  const updatedSecond = { ...second, title: "Updated independently" };
  const afterOtherMutation = replaceTask(projected, updatedSecond);
  const rolledBack = replaceTask(afterOtherMutation, first);
  assert.deepEqual(rolledBack, [first, updatedSecond]);
  assert.equal(projected[0].status, "in_progress");
});

test("keyboard column movement follows the board order without wrapping", () => {
  assert.equal(adjacentTaskStatus("todo", "ArrowLeft"), undefined);
  assert.equal(adjacentTaskStatus("todo", "ArrowRight"), "in_progress");
  assert.equal(adjacentTaskStatus("in_progress", "ArrowRight"), "in_review");
  assert.equal(adjacentTaskStatus("in_review", "ArrowRight"), "done");
  assert.equal(adjacentTaskStatus("done", "ArrowRight"), undefined);
  assert.equal(adjacentTaskStatus("done", "ArrowLeft"), "in_review");
});

test("optimistic move shows the new column before the request settles and uses the server response", async () => {
  const original = task();
  const server = task({ status: "done", status_changed_at: "2026-12-28T12:00:00.000Z" });
  let current = original;
  let resolve;
  const pending = new Promise((done) => { resolve = done; });
  const moved = persistOptimisticMove(original, "done", (replacement) => { current = replacement; }, () => pending);
  assert.equal(current.status, "done");
  resolve(server);
  assert.equal(await moved, true);
  assert.strictEqual(current, server);
});

test("a rejected move rolls back only the affected row and reports failure", async () => {
  const original = task({ id: "a" });
  const other = task({ id: "b" });
  let rows = [original, other];
  let reject;
  const pending = new Promise((_, fail) => { reject = fail; });
  const moved = persistOptimisticMove(original, "done", (replacement) => { rows = replaceTask(rows, replacement); }, () => pending);
  assert.equal(rows[0].status, "done");
  const changedOther = { ...other, title: "Independent update" };
  rows = replaceTask(rows, changedOther);
  reject(new Error("Connection interrupted"));
  assert.equal(await moved, false);
  assert.deepEqual(rows, [original, changedOther]);
});

test("dropping into the same column performs no unnecessary mutation", async () => {
  const original = task();
  assert.equal(await persistOptimisticMove(original, original.status, () => assert.fail("Unexpected optimistic update"), () => assert.fail("Unexpected write")), true);
});
