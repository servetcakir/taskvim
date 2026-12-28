"use client";

import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { AlertCircle, ArrowDown, ArrowRight, ArrowUp, CalendarClock, CheckCircle2, CircleHelp, Layers3, ListFilter, LoaderCircle, Plus, Search, Tag, Tags, UserRound, UsersRound, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTaskBoard } from "@/hooks/use-task-board";
import { emptyTaskDraft, filterTasks, groupTasks, isTaskPriority, isTaskStatus, priorityLabels, statusDetails, summarizeTasks, taskPriorities, taskStatuses, toTaskDraft } from "@/lib/domain/tasks";
import { CatalogDialog, type CatalogKind } from "@/features/workspace/catalog-dialog";
import { buildRelationshipIndex, countTasksByCatalogItem, emptyRelationships } from "@/lib/domain/workspace";
import { StyledSelect } from "@/components/ui/styled-select";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { TaskEditor } from "@/features/tasks/task-editor";
import { DeleteTaskDialog } from "@/features/tasks/delete-task-dialog";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import type { Task, TaskPriority, TaskStatus } from "@/types/database";
import { columnCollision } from "./column-collision";
import { KanbanColumn } from "./kanban-column";
import { SampleBoardPrompt } from "./sample-board-prompt";
import { TaskCardContent } from "./task-card";
import { TeamFilter } from "./team-filter";
import { boardDragAnnouncements, boardDragInstructions, boardKeyboardCoordinates } from "./keyboard-drag";

type EditorState = { mode: "create"; status: TaskStatus } | { mode: "edit"; task: Task };

const primaryButton = "primary-button";
const priorityIcons = { low: ArrowDown, normal: ArrowRight, high: ArrowUp };
const priorityColors = { low: "text-muted", normal: "text-accent", high: "text-danger" };

export function Board({ userId, profile }: { userId: string; profile: GuestProfile }) {
  const boardScroller = useRef<HTMLDivElement>(null);
  const newTaskButton = useRef<HTMLButtonElement>(null);
  const board = useTaskBoard(userId);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deletionNotice, setDeletionNotice] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState<TaskPriority | "all">("all");
  const [catalog, setCatalog] = useState<CatalogKind | null>(null);
  const [assignee, setAssignee] = useState("all");
  const [label, setLabel] = useState("all");
  const [today, setToday] = useState(() => new Date());
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 160, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: boardKeyboardCoordinates, scrollBehavior: "auto" }),
  );

  useEffect(() => {
    const timer = window.setInterval(() => setToday(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const tasks = useMemo(() => board.state.status === "ready" ? board.state.tasks : [], [board.state]);
  const relationships = useMemo(() => board.state.status === "ready" ? buildRelationshipIndex(board.state.members, board.state.labels, board.state.assigneeLinks, board.state.labelLinks) : new Map(), [board.state]);
  const taskCounts = useMemo(() => board.state.status === "ready" ? countTasksByCatalogItem(board.state.assigneeLinks, board.state.labelLinks) : new Map<string, number>(), [board.state]);
  const groups = useMemo(() => groupTasks(tasks), [tasks]);
  const filteredGroups = useMemo(() => groupTasks(filterTasks(tasks, { search, priority, assignee, label }, relationships)), [tasks, search, priority, assignee, label, relationships]);
  const stats = useMemo(() => summarizeTasks(tasks, today), [tasks, today]);
  const filtered = search.trim() !== "" || priority !== "all" || assignee !== "all" || label !== "all";
  const activeTask = tasks.find((task) => task.id === activeId);

  function openNew(status: TaskStatus = "todo") {
    setEditor({ mode: "create", status });
  }

  async function deleteCatalogItem(kind: CatalogKind, id: string) {
    await (kind === "team" ? board.removeMember : board.removeLabel)(id);
    if (kind === "team") setAssignee((current) => current === id ? "all" : current);
    else setLabel((current) => current === id ? "all" : current);
  }

  function jumpToColumn(status: TaskStatus) {
    const scroller = boardScroller.current;
    const column = scroller?.querySelector<HTMLElement>(`[data-column="${status}"]`);
    if (!scroller || !column) return;
    const offset = column.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    scroller.scrollTo({ left: scroller.scrollLeft + offset, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function dragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function dragEnd(event: DragEndEvent) {
    setActiveId(null);
    const task = tasks.find((item) => item.id === event.active.id);
    if (task && isTaskStatus(event.over?.id) && task.status !== event.over.id) void board.move(task, event.over.id);
  }

  if (board.state.status === "loading") {
    return <main className="flex flex-1 items-center justify-center px-5 py-12" aria-live="polite"><div className="flex items-center gap-3 text-sm font-medium text-muted"><LoaderCircle className="animate-spin text-accent" size={20} />Loading your board…</div></main>;
  }

  if (board.state.status === "error") {
    return <main className="flex flex-1 items-center justify-center p-5"><section role="alert" className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 shadow-panel"><AlertCircle className="mb-4 text-danger" size={22} /><h1 className="text-lg font-semibold">Could not load your board</h1><p className="mb-5 mt-2 text-sm leading-6 text-muted">Check your connection and try again. Your tasks are stored in your workspace.</p><button type="button" onClick={board.retry} className={primaryButton}>Try again</button></section></main>;
  }

  return (
    <main className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col px-5 pb-7 pt-7 sm:px-8 sm:pt-9">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted"><Layers3 size={14} />Workspace</div>
          <h1 className="text-[28px] font-semibold tracking-[-0.035em] sm:text-[32px]">Task board</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TeamFilter members={board.state.members} selected={assignee} onSelect={setAssignee} onShowAll={() => setCatalog("team")} />
          <button type="button" onClick={() => setCatalog("team")} className="secondary-button"><UsersRound size={16} />Team</button>
          <button type="button" onClick={() => setCatalog("labels")} className="secondary-button"><Tags size={16} />Labels</button>
          <button ref={newTaskButton} type="button" onClick={() => openNew()} className={primaryButton}><Plus size={18} />New task</button>
        </div>
      </section>
      <section aria-label="Board statistics" className="mt-6 grid w-full grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_3px_rgba(32,38,49,0.025)] sm:max-w-xl">
        {[
          { label: "Total tasks", value: stats.total, icon: Layers3, color: "text-muted" },
          { label: "Completed", value: stats.completed, icon: CheckCircle2, color: "text-success" },
          { label: "Overdue", value: stats.overdue, icon: CalendarClock, color: stats.overdue > 0 ? "text-danger" : "text-muted" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="min-w-0 px-3 py-3.5 sm:px-5"><div className="flex items-center gap-1.5 text-[11px] font-medium text-muted sm:text-xs"><Icon size={15} aria-hidden="true" className={color} />{label}</div><p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p></div>
        ))}
      </section>
      <div className="mb-4 mt-6 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-2 sm:gap-2.5">
        <div className="relative w-full sm:min-w-[170px] sm:max-w-xs sm:flex-1">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" aria-label="Search tasks" placeholder="Search tasks…" value={search} onChange={(event) => setSearch(event.target.value)} className="field-control !pl-9 placeholder:text-muted" />
        </div>
        <StyledSelect id="priority-filter" label="Filter by priority" value={priority} onChange={(next) => { if (next === "all" || isTaskPriority(next)) setPriority(next); }} className="!w-auto min-w-[140px] flex-1 sm:min-w-0 sm:flex-none"
          options={[{ value: "all", label: "All priorities", decoration: <ListFilter size={15} className="text-muted" /> }, ...taskPriorities.map((value) => { const Icon = priorityIcons[value]; return { value, label: `${priorityLabels[value]} priority`, decoration: <Icon size={15} className={priorityColors[value]} /> }; })]} />
        <StyledSelect label="Filter by assignee" value={assignee} onChange={setAssignee} className="!w-auto min-w-[140px] flex-1 sm:min-w-0 sm:max-w-48 sm:flex-none"
          options={[{ value: "all", label: "All assignees", decoration: <UsersRound size={15} className="text-muted" /> }, { value: "unassigned", label: "Unassigned", decoration: <UserRound size={15} className="text-muted" /> }, ...board.state.members.map((member) => ({ value: member.id, label: member.name, decoration: <MemberAvatar member={member} compact /> }))]} />
        <StyledSelect label="Filter by label" value={label} onChange={setLabel} className="!w-auto min-w-[140px] flex-1 sm:min-w-0 sm:max-w-48 sm:flex-none"
          options={[{ value: "all", label: "All labels", decoration: <Tags size={15} className="text-muted" /> }, { value: "unlabeled", label: "No labels", decoration: <Tag size={15} className="text-muted" /> }, ...board.state.labels.map((entry) => ({ value: entry.id, label: entry.name, decoration: <span className="flex size-4 items-center justify-center rounded-md" style={{ backgroundColor: `${entry.color}20` }}><span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} /></span> }))]} />
        {filtered && <button type="button" onClick={() => { setSearch(""); setPriority("all"); setAssignee("all"); setLabel("all"); }} className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/5"><X size={14} />Clear filters</button>}
        <div className="ml-auto hidden items-center gap-1.5 pr-2 text-xs text-muted xl:flex"><CircleHelp size={14} />Drag tasks to update their status</div>
      </div>
      {tasks.length === 0 && <SampleBoardPrompt onLoad={board.loadSample} />}
      {board.moveFailure && <div role="alert" className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger"><AlertCircle size={17} className="shrink-0" /><span className="flex-1">Could not move the task. The change was rolled back.</span><button type="button" className="font-semibold underline" onClick={() => { if (!board.moveFailure) return; const task = tasks.find((item) => item.id === board.moveFailure?.taskId); if (task && task.status !== board.moveFailure.status) void board.move(task, board.moveFailure.status); else board.dismissMoveFailure(); }}>Retry move</button><button type="button" aria-label="Dismiss move error" className="rounded p-1 hover:bg-danger/10" onClick={board.dismissMoveFailure}><X size={15} /></button></div>}
      {filtered && tasks.length > 0 && Object.values(filteredGroups).every((group) => !group.length) && <div role="status" className="mb-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm text-muted">No tasks match these filters. Clear or adjust the filters to see your tasks.</div>}
      <nav aria-label="Jump to a board column" className="mb-3 flex gap-1 overflow-x-auto rounded-lg sm:gap-2 xl:hidden">
        {taskStatuses.map((status) => <button key={status} type="button" aria-label={`Jump to ${statusDetails[status].label}`} onClick={() => jumpToColumn(status)} className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-muted transition-colors hover:bg-raised hover:text-ink"><span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: statusDetails[status].color }} />{statusDetails[status].label}</button>)}
      </nav>
      <DndContext sensors={sensors} accessibility={{ announcements: boardDragAnnouncements, screenReaderInstructions: boardDragInstructions }} collisionDetection={columnCollision} autoScroll={{ interval: 16, canScroll: (element) => element === boardScroller.current }} onDragStart={dragStart} onDragCancel={() => setActiveId(null)} onDragEnd={dragEnd}>
        <div ref={boardScroller} data-dragging={activeId !== null} className="board-scroller min-w-0 overflow-x-auto pb-3">
          <div className="board-grid grid min-h-[420px] items-stretch gap-3.5">
            {taskStatuses.map((status) => <KanbanColumn key={status} status={status} tasks={filteredGroups[status]} totalCount={groups[status].length} today={today} pendingIds={board.pendingIds} relationships={relationships} filtered={filtered} onAdd={openNew} onOpen={(task) => setEditor({ mode: "edit", task })} />)}
          </div>
        </div>
        <DragOverlay dropAnimation={null}>{activeTask && <div className="cursor-grabbing rounded-xl border border-accent/40 bg-surface p-3.5 shadow-lg"><TaskCardContent task={activeTask} today={today} relationships={relationships.get(activeTask.id) ?? emptyRelationships} /></div>}</DragOverlay>
      </DndContext>
      <div className="mt-3 text-[11px] leading-5 text-muted">Guest access is tied to this browser. Clearing site data may remove access to your workspace.</div>
      <span role="status" className="sr-only">{deletionNotice}</span>
      {deleteTarget && <DeleteTaskDialog key={`delete-${deleteTarget.id}`} task={deleteTarget} onCancel={() => setDeleteTarget(null)} onDelete={async () => {
        await board.remove(deleteTarget.id);
        setDeleteTarget(null);
        setEditor(null);
        setDeletionNotice(`Task deleted: ${deleteTarget.title}`);
        window.requestAnimationFrame(() => newTaskButton.current?.focus({ preventScroll: true }));
      }} />}
      {editor && <TaskEditor key={editor.mode === "create" ? `new-${editor.status}` : `edit-${editor.task.id}`} mode={editor.mode} initial={editor.mode === "create" ? emptyTaskDraft(editor.status) : toTaskDraft(editor.task)} onClose={() => setEditor(null)} onSave={editor.mode === "create" ? board.create : (draft) => board.edit(editor.task, draft)} details={editor.mode === "edit" ? {
        userId,
        profile,
        taskId: editor.task.id,
        members: board.state.members,
        labels: board.state.labels,
        relationships: relationships.get(editor.task.id) ?? emptyRelationships,
        pending: board.pendingIds.has(editor.task.id),
        onToggleAssignee: (id, selected) => board.toggleAssignee(editor.task.id, id, selected),
        onToggleLabel: (id, selected) => board.toggleLabel(editor.task.id, id, selected),
        onManage: setCatalog,
        onDelete: () => { setDeletionNotice(""); setDeleteTarget(tasks.find((task) => task.id === editor.task.id) ?? editor.task); },
      } : undefined} />}
      {catalog && <CatalogDialog key={`catalog-${catalog}`} kind={catalog} members={board.state.members} labels={board.state.labels} taskCounts={taskCounts} onUpdate={catalog === "team" ? board.editMember : board.editLabel} onDelete={(id) => deleteCatalogItem(catalog, id)} onCreate={catalog === "team" ? board.addMember : board.addLabel} onClose={() => setCatalog(null)} />}
    </main>
  );
}
