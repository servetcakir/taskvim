import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleLabels, sampleMembers, sampleTasks } from "../../src/lib/domain/sample-board.ts";
import { dueState, emptyTaskDraft, hasDraftChanges, normalizeTaskDraft, taskStatuses } from "../../src/lib/domain/tasks.ts";

test("sample tasks are valid, fill every column and use known members and labels", () => {
  const today = new Date(2026, 11, 28, 12);
  const tasks = sampleTasks(today);
  const members = new Set(sampleMembers.map((member) => member.name));
  const labels = new Set(sampleLabels.map((label) => label.name));
  for (const task of tasks) {
    assert.doesNotThrow(() => normalizeTaskDraft(task));
    assert.ok(task.assignees.every((name) => members.has(name)));
    assert.ok(task.labels.every((name) => labels.has(name)));
  }
  assert.deepEqual(new Set(tasks.map((task) => task.status)), new Set(taskStatuses));
  assert.deepEqual(new Set(tasks.map((task) => dueState(task, today))), new Set(["none", "upcoming", "soon", "overdue", "completed"]));
});

test("a draft counts as changed only when a field differs", () => {
  const initial = emptyTaskDraft();
  assert.equal(hasDraftChanges(initial, { ...initial }), false);
  for (const change of [{ title: "A" }, { description: "B" }, { status: "done" }, { priority: "high" }, { due_date: "2026-12-28" }]) {
    assert.equal(hasDraftChanges(initial, { ...initial, ...change }), true);
  }
});
