"use client";

import { useEffect, useRef, useState } from "react";
import { createTask, deleteTask, moveTask, updateTask } from "@/lib/data/tasks";
import { addAssignee, addTaskLabel, createLabel, createMember, deleteLabel, deleteMember, loadWorkspace, removeAssignee, removeTaskLabel, updateLabel, updateMember } from "@/lib/data/workspace";
import { createSampleBoard } from "@/lib/data/sample-board";
import { persistOptimisticMove, replaceTask, type TaskDraft } from "@/lib/domain/tasks";
import { removeLabelFromWorkspace, removeMemberFromWorkspace, removeTaskFromWorkspace, replaceInCatalog, type WorkspaceData } from "@/lib/domain/workspace";
import type { Task, TaskStatus } from "@/types/database";

type BoardState = { status: "loading" } | { status: "error" } | ({ status: "ready" } & WorkspaceData);
function friendlyError(cause: unknown, message: string) {
  return cause instanceof Error && !("code" in cause) ? cause : new Error(message);
}

type MoveFailure = { taskId: string; status: TaskStatus };

export function useTaskBoard(userId: string) {
  const [state, setState] = useState<BoardState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [moveFailure, setMoveFailure] = useState<MoveFailure | null>(null);
  const locks = useRef(new Set<string>());
  const creating = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    void loadWorkspace(userId).then((data) => {
      if (active) setState({ status: "ready", ...data });
    }).catch(() => {
      if (active) setState({ status: "error" });
    });
    return () => { active = false; };
  }, [userId, attempt]);

  function changeWorkspace(change: (data: WorkspaceData) => WorkspaceData) {
    if (!mounted.current) return;
    setState((current) => current.status === "ready" ? { status: "ready", ...change(current) } : current);
  }

  function changeTasks(change: (tasks: Task[]) => Task[]) {
    changeWorkspace((data) => ({ ...data, tasks: change(data.tasks) }));
  }

  function lock(id: string) {
    if (locks.current.has(id)) return false;
    locks.current.add(id);
    setPendingIds(new Set(locks.current));
    return true;
  }

  function unlock(id: string) {
    locks.current.delete(id);
    if (mounted.current) setPendingIds(new Set(locks.current));
  }

  async function create(draft: TaskDraft) {
    if (creating.current) throw new Error("A task is already being created.");
    creating.current = true;
    try {
      const task = await createTask(draft);
      changeTasks((tasks) => [...tasks, task]);
      return task;
    } catch {
      throw new Error("Couldn't create the task. Please try again.");
    } finally {
      creating.current = false;
    }
  }

  async function edit(task: Task, draft: TaskDraft) {
    if (!lock(task.id)) throw new Error("This task is already being updated.");
    try {
      const updated = await updateTask(userId, task.id, draft);
      changeTasks((tasks) => replaceTask(tasks, updated));
      return updated;
    } catch {
      throw new Error("Couldn't save the task. Your changes have not been saved.");
    } finally {
      unlock(task.id);
    }
  }

  async function move(task: Task, status: TaskStatus) {
    if (task.status === status || !lock(task.id)) return;
    setMoveFailure(null);
    try {
      const saved = await persistOptimisticMove(task, status, (replacement) => {
        changeTasks((tasks) => replaceTask(tasks, replacement));
      }, () => moveTask(userId, task.id, status));
      if (!saved && mounted.current) setMoveFailure({ taskId: task.id, status });
    } finally {
      unlock(task.id);
    }
  }

  async function remove(taskId: string) {
    if (!lock(taskId)) throw new Error("This task is already being updated.");
    try {
      await deleteTask(userId, taskId);
      changeWorkspace((data) => removeTaskFromWorkspace(data, taskId));
      setMoveFailure((failure) => failure?.taskId === taskId ? null : failure);
    } catch {
      throw new Error("Could not delete the task. Try again or refresh your board.");
    } finally {
      unlock(taskId);
    }
  }

  async function addMember(name: string, color: string) {
    const member = await createMember(name, color);
    changeWorkspace((data) => ({ ...data, members: [...data.members, member].sort((a, b) => a.name.localeCompare(b.name)) }));
    return member;
  }

  async function addLabel(name: string, color: string) {
    const label = await createLabel(name, color);
    changeWorkspace((data) => ({ ...data, labels: [...data.labels, label].sort((a, b) => a.name.localeCompare(b.name)) }));
    return label;
  }

  async function editMember(memberId: string, name: string, color: string) {
    const member = await updateMember(userId, memberId, name, color).catch((cause: unknown) => { throw friendlyError(cause, "Could not update the team member. Please try again."); });
    changeWorkspace((data) => ({ ...data, members: replaceInCatalog(data.members, member) }));
  }

  async function editLabel(labelId: string, name: string, color: string) {
    const label = await updateLabel(userId, labelId, name, color).catch((cause: unknown) => { throw friendlyError(cause, "Could not update the label. Please try again."); });
    changeWorkspace((data) => ({ ...data, labels: replaceInCatalog(data.labels, label) }));
  }

  async function removeMember(memberId: string) {
    await deleteMember(userId, memberId).catch((cause: unknown) => { throw friendlyError(cause, "Could not delete the team member. Please try again."); });
    changeWorkspace((data) => removeMemberFromWorkspace(data, memberId));
  }

  async function removeLabel(labelId: string) {
    await deleteLabel(userId, labelId).catch((cause: unknown) => { throw friendlyError(cause, "Could not delete the label. Please try again."); });
    changeWorkspace((data) => removeLabelFromWorkspace(data, labelId));
  }

  async function loadSample() {
    if (state.status !== "ready" || state.tasks.length || creating.current) return;
    creating.current = true;
    try {
      await createSampleBoard(userId, state.members, state.labels);
      const data = await loadWorkspace(userId);
      changeWorkspace(() => data);
    } catch {
      throw new Error("Could not load the sample board. Please try again.");
    } finally {
      creating.current = false;
    }
  }

  async function toggleAssignee(taskId: string, memberId: string, selected: boolean) {
    if (!lock(taskId)) throw new Error("This task is already being updated.");
    try {
      if (selected) {
        const link = await addAssignee(userId, taskId, memberId);
        changeWorkspace((data) => ({ ...data, assigneeLinks: [...data.assigneeLinks.filter((entry) => entry.task_id !== taskId || entry.member_id !== memberId), link] }));
      } else {
        await removeAssignee(userId, taskId, memberId);
        changeWorkspace((data) => ({ ...data, assigneeLinks: data.assigneeLinks.filter((entry) => entry.task_id !== taskId || entry.member_id !== memberId) }));
      }
    } catch {
      throw new Error("Couldn't update the assignees. Please try again.");
    } finally {
      unlock(taskId);
    }
  }

  async function toggleLabel(taskId: string, labelId: string, selected: boolean) {
    if (!lock(taskId)) throw new Error("This task is already being updated.");
    try {
      if (selected) {
        const link = await addTaskLabel(userId, taskId, labelId);
        changeWorkspace((data) => ({ ...data, labelLinks: [...data.labelLinks.filter((entry) => entry.task_id !== taskId || entry.label_id !== labelId), link] }));
      } else {
        await removeTaskLabel(userId, taskId, labelId);
        changeWorkspace((data) => ({ ...data, labelLinks: data.labelLinks.filter((entry) => entry.task_id !== taskId || entry.label_id !== labelId) }));
      }
    } catch {
      throw new Error("Couldn't update the labels. Please try again.");
    } finally {
      unlock(taskId);
    }
  }

  return {
    state,
    pendingIds,
    moveFailure,
    dismissMoveFailure: () => setMoveFailure(null),
    retry: () => setAttempt((value) => value + 1),
    create,
    edit,
    move,
    remove,
    addMember,
    addLabel,
    editMember,
    editLabel,
    removeMember,
    removeLabel,
    loadSample,
    toggleAssignee,
    toggleLabel,
  };
}
