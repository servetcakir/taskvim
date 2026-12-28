import assert from "node:assert/strict";
import { test } from "node:test";
import { buildRelationshipIndex, colorText, countTasksByCatalogItem, memberInitials, normalizeCatalogName, normalizeColor, normalizeComment, removeLabelFromWorkspace, removeMemberFromWorkspace, removeTaskFromWorkspace, replaceInCatalog } from "../../src/lib/domain/workspace.ts";
import { filterTasks, summarizeTasks } from "../../src/lib/domain/tasks.ts";
import { describeActivity, formatActivityTime, formatRelativeTime } from "../../src/lib/domain/activity.ts";

const member = (id, name, user_id = "guest-a") => ({ id, name, user_id, avatar_color: "#4969CE" });
const label = (id, name, user_id = "guest-a") => ({ id, name, user_id, color: "#23847D" });
const task = (id, title, priority = "normal") => ({ id, title, priority });
const members = [member("m2", "Jamie Park"), member("m1", "Alex Morgan"), member("foreign", "Other guest", "guest-b")];
const labels = [label("l1", "Design"), label("l2", "Review"), label("foreign", "Private", "guest-b")];
const assignments = [
  { task_id: "a", member_id: "m2", user_id: "guest-a" },
  { task_id: "a", member_id: "m1", user_id: "guest-a" },
  { task_id: "a", member_id: "foreign", user_id: "guest-a" },
  { task_id: "b", member_id: "m2", user_id: "guest-a" },
  { task_id: "c", member_id: "missing", user_id: "guest-a" },
];
const taskLabels = [
  { task_id: "a", label_id: "l1", user_id: "guest-a" },
  { task_id: "a", label_id: "l2", user_id: "guest-a" },
  { task_id: "b", label_id: "l2", user_id: "guest-a" },
  { task_id: "c", label_id: "foreign", user_id: "guest-a" },
];

test("catalog names and colors are normalized and validated", () => {
  assert.equal(normalizeCatalogName("  Design ", 40), "Design");
  assert.equal(normalizeColor("#aabbcc"), "#AABBCC");
  for (const invalid of ["", "   ", "x".repeat(41)]) assert.throws(() => normalizeCatalogName(invalid, 40));
  for (const invalid of ["red", "#fff", "#xyzxyz", "#00000000"]) assert.throws(() => normalizeColor(invalid));
});

test("avatar initials and contrast work for single and multiple words", () => {
  assert.equal(memberInitials("Alex Morgan"), "AM");
  assert.equal(memberInitials("Alex Morgan (test)"), "AM");
  assert.equal(memberInitials("  Jamie  "), "JA");
  assert.equal(memberInitials(""), "?");
  assert.equal(colorText("#FFFFFF"), "#111827");
  assert.equal(colorText("#000000"), "#FFFFFF");
});

test("relationship index groups, sorts and ignores missing or mismatched owner rows", () => {
  const index = buildRelationshipIndex(members, labels, assignments, taskLabels);
  assert.deepEqual(index.get("a").assignees.map((row) => row.id), ["m1", "m2"]);
  assert.deepEqual(index.get("a").labels.map((row) => row.id), ["l1", "l2"]);
  assert.equal(index.get("b").assignees.length, 1);
  assert.equal(index.has("c"), false);
});

test("title, priority, assignee and label filters use AND semantics", () => {
  const index = buildRelationshipIndex(members, labels, assignments, taskLabels);
  const tasks = [task("a", "Design onboarding", "high"), task("b", "Design review"), task("c", "Research")];
  assert.deepEqual(filterTasks(tasks, { search: "DESIGN", priority: "high", assignee: "m2", label: "l1" }, index).map((row) => row.id), ["a"]);
  assert.deepEqual(filterTasks(tasks, { search: "", priority: "all", assignee: "m1", label: "l2" }, index).map((row) => row.id), ["a"]);
  assert.deepEqual(filterTasks(tasks, { search: "", priority: "normal", assignee: "m1", label: "l2" }, index), []);
  assert.deepEqual(filterTasks(tasks, { search: "", priority: "all", assignee: "unassigned", label: "unlabeled" }, index).map((row) => row.id), ["c"]);
});

test("removing a task clears only its links and updates derived board counts", () => {
  const workspace = {
    tasks: [
      { ...task("a", "Completed task"), status: "done", due_date: null },
      { ...task("b", "Other task"), status: "todo", due_date: "2026-12-01" },
    ],
    members,
    labels,
    assigneeLinks: assignments.filter((link) => link.task_id !== "c"),
    labelLinks: taskLabels.filter((link) => link.task_id !== "c"),
  };
  const updated = removeTaskFromWorkspace(workspace, "a");
  assert.deepEqual(updated.tasks.map((row) => row.id), ["b"]);
  assert.deepEqual(updated.assigneeLinks, workspace.assigneeLinks.filter((link) => link.task_id === "b"));
  assert.deepEqual(updated.labelLinks, workspace.labelLinks.filter((link) => link.task_id === "b"));
  assert.equal(updated.members, members);
  assert.equal(updated.labels, labels);
  assert.equal(workspace.tasks.length, 2);
  assert.equal(workspace.assigneeLinks.length, 4);
  assert.equal(workspace.labelLinks.length, 3);
  assert.deepEqual(summarizeTasks(updated.tasks, new Date(2026, 11, 28)), { total: 1, completed: 0, overdue: 1 });
  assert.deepEqual(removeTaskFromWorkspace(updated, "a"), updated);
});

test("comments trim whitespace and reject empty or too-long inputs", () => {
  assert.equal(normalizeComment("  Ready for review.  "), "Ready for review.");
  assert.equal(normalizeComment("a".repeat(2000)).length, 2000);
  assert.throws(() => normalizeComment(" "));
  assert.throws(() => normalizeComment("a".repeat(2001)));
});

test("activity descriptions match the server trigger payloads", () => {
  assert.deepEqual(describeActivity({ event_type: "created", change_data: { title: "Task" } }), { title: "Task created", detail: "Task" });
  assert.deepEqual(describeActivity({ event_type: "status_changed", change_data: { from: "todo", to: "in_review" } }), { title: "Changed status", detail: "To Do → In Review" });
  assert.deepEqual(describeActivity({ event_type: "task_updated", change_data: { title: { from: "Old", to: "New" }, priority: { from: "normal", to: "high" } } }), { title: "Updated task details", detail: "Changed title, priority" });
  assert.deepEqual(describeActivity({ event_type: "assignee_added", change_data: { name: "Alex" } }), { title: "Assigned team member", detail: "Alex" });
  assert.deepEqual(describeActivity({ event_type: "assignee_removed", change_data: { name: null } }), { title: "Removed assignee", detail: "Team member" });
  assert.deepEqual(describeActivity({ event_type: "label_added", change_data: { name: "Design" } }), { title: "Added label", detail: "Design" });
  assert.deepEqual(describeActivity({ event_type: "label_removed", change_data: { name: "Design" } }), { title: "Removed label", detail: "Design" });
  assert.equal(formatActivityTime("invalid"), "Unknown time");
});

test("deleting a member or label keeps tasks and clears only its own links", () => {
  const workspace = { tasks: [task("a", "One"), task("b", "Two")], members, labels, assigneeLinks: assignments, labelLinks: taskLabels };
  const withoutMember = removeMemberFromWorkspace(workspace, "m2");
  assert.equal(withoutMember.tasks, workspace.tasks);
  assert.deepEqual(withoutMember.members.map((row) => row.id), ["m1", "foreign"]);
  assert.ok(withoutMember.assigneeLinks.every((link) => link.member_id !== "m2"));
  assert.equal(withoutMember.assigneeLinks.length, 3);
  assert.equal(withoutMember.labelLinks, taskLabels);
  const withoutLabel = removeLabelFromWorkspace(workspace, "l2");
  assert.deepEqual(withoutLabel.labelLinks.map((link) => link.label_id), ["l1", "foreign"]);
  assert.equal(withoutLabel.assigneeLinks, assignments);
});

test("renamed catalog items are replaced and sorted", () => {
  assert.deepEqual(replaceInCatalog([label("l1", "Bug"), label("l2", "Design")], label("l1", "Research")).map((row) => row.name), ["Design", "Research"]);
  assert.equal(countTasksByCatalogItem(assignments, taskLabels).get("m2"), 2);
  assert.equal(countTasksByCatalogItem(assignments, taskLabels).get("l1"), 1);
});

test("recent times are relative and older times show the date", () => {
  const now = new Date("2026-12-28T12:00:00Z");
  const ago = (seconds) => formatRelativeTime(new Date(now.getTime() - seconds * 1000).toISOString(), now);
  assert.equal(ago(-5), "Just now");
  assert.equal(ago(59), "Just now");
  assert.equal(ago(60), "1 minute ago");
  assert.equal(ago(2 * 3600 + 1800), "2 hours ago");
  assert.equal(ago(3 * 86400), "3 days ago");
  assert.equal(ago(8 * 86400), formatActivityTime("2026-12-20T12:00:00Z"));
  assert.equal(formatRelativeTime("invalid", now), "Unknown time");
});
