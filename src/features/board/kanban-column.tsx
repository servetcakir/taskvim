"use client";

import { useDroppable } from "@dnd-kit/core";
import { Plus } from "lucide-react";
import { statusDetails } from "@/lib/domain/tasks";
import { emptyRelationships, type RelationshipIndex } from "@/lib/domain/workspace";
import type { Task, TaskStatus } from "@/types/database";
import { TaskCard } from "./task-card";

export function KanbanColumn({ status, tasks, totalCount, today, pendingIds, filtered, relationships, onAdd, onOpen, onDelete }: {
  status: TaskStatus;
  tasks: Task[];
  totalCount: number;
  today: Date;
  pendingIds: ReadonlySet<string>;
  filtered: boolean;
  relationships: RelationshipIndex;
  onAdd: (status: TaskStatus) => void;
  onOpen: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const detail = statusDetails[status];

  return (
    <section ref={setNodeRef} data-column={status} aria-labelledby={`column-${status}`} className={`board-column flex min-h-[420px] min-w-0 flex-col rounded-2xl border px-3 pb-3 pt-3.5 transition-[border-color,background-color,box-shadow] ${isOver ? "border-accent bg-blue-50/80 ring-1 ring-accent/15" : "border-line/80 bg-[#eef1f5]/80"}`}>
      <header className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: detail.color }} />
          <h2 id={`column-${status}`} className="truncate text-sm font-semibold text-ink">{detail.label}</h2>
          <span aria-label={`${tasks.length} visible tasks`} className="rounded-md bg-white/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted">{filtered ? `${tasks.length}/${totalCount}` : totalCount}</span>
        </div>
        <button type="button" onClick={() => onAdd(status)} title={`Add task to ${detail.label}`} aria-label={`Add task to ${detail.label}`} className="icon-button !p-1.5 hover:!bg-white"><Plus size={17} /></button>
      </header>
      <div className="flex flex-1 flex-col gap-2.5">
        {tasks.map((task) => <TaskCard key={task.id} task={task} today={today} relationships={relationships.get(task.id) ?? emptyRelationships} pending={pendingIds.has(task.id)} onOpen={() => onOpen(task)} onDelete={() => onDelete(task)} />)}
        {tasks.length === 0 && filtered && totalCount > 0 && <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">No matching tasks</div>}
        {tasks.length === 0 && (!filtered || totalCount === 0) && <button type="button" onClick={() => onAdd(status)} className={`flex min-h-24 w-full items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-xs font-medium text-muted transition hover:border-accent/50 hover:bg-white/80 hover:text-accent hover:shadow-sm ${isOver ? "border-accent bg-white/80" : "border-slate-300/80"}`}><Plus size={15} />Add a task</button>}
        {tasks.length > 0 && <button type="button" className="flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-xs font-medium text-muted hover:bg-white/70 hover:text-ink" onClick={() => onAdd(status)}><Plus size={15} />Add task</button>}
      </div>
    </section>
  );
}
