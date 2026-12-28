"use client";

import { useDraggable } from "@dnd-kit/core";
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, GripVertical, LoaderCircle } from "lucide-react";
import { dueState, formatDueDate, priorityLabels } from "@/lib/domain/tasks";
import { AvatarStack } from "@/components/ui/member-avatar";
import { LabelChip } from "@/components/ui/label-chip";
import type { TaskRelationships } from "@/lib/domain/workspace";
import type { Task } from "@/types/database";
import { TaskActions } from "./task-actions";

const priorityStyle = {
  low: { icon: ArrowDown, className: "text-slate-500 bg-slate-100" },
  normal: { icon: ArrowRight, className: "text-slate-600 bg-slate-100" },
  high: { icon: ArrowUp, className: "text-red-700 bg-red-50" },
};

export function TaskCardContent({ task, today, relationships }: { task: Task; today: Date; relationships: TaskRelationships }) {
  const priority = priorityStyle[task.priority];
  const PriorityIcon = priority.icon;
  const due = dueState(task, today);
  const dueStyle = due === "overdue" ? "text-danger" : due === "soon" ? "text-warning" : "text-muted";

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 text-left">
      <div className="min-w-0">
        <p className="break-words text-[14px] font-semibold leading-5 text-ink">{task.title}</p>
        {task.description && <p className="mt-1 line-clamp-2 break-words text-xs leading-5 text-muted">{task.description}</p>}
      </div>
      {relationships.labels.length > 0 && <div className="flex flex-wrap items-center gap-1.5">{relationships.labels.slice(0, 2).map((label) => <LabelChip key={label.id} label={label} />)}{relationships.labels.length > 2 && <span title={relationships.labels.slice(2).map((label) => label.name).join(", ")} className="text-[11px] font-medium text-muted">+{relationships.labels.length - 2}</span>}</div>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium leading-none ${priority.className}`}><PriorityIcon size={12} aria-hidden="true" />{priorityLabels[task.priority]}</span>
        {task.due_date && (
          <span title={due === "overdue" ? "Overdue" : due === "soon" ? "Due soon" : undefined} className={`flex items-center gap-1 text-[11px] font-medium ${dueStyle}`}>
            <CalendarDays size={13} aria-hidden="true" />{formatDueDate(task.due_date)}{due === "overdue" ? " · Overdue" : due === "soon" ? " · Due soon" : ""}
          </span>
        )}
      </div>
      {relationships.assignees.length > 0 && <AvatarStack members={relationships.assignees} />}
    </div>
  );
}

export function TaskCard({ task, today, pending, onOpen, onDelete, relationships }: { task: Task; today: Date; pending: boolean; relationships: TaskRelationships; onOpen: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id, data: { status: task.status, title: task.title }, disabled: pending });

  return (
    <article ref={setNodeRef} className={`group relative flex min-w-0 items-start gap-1 rounded-xl border border-line bg-surface shadow-[0_2px_4px_rgba(32,38,49,0.025)] transition-[border-color,box-shadow,opacity] ${isDragging ? "opacity-30" : "hover:border-accent/35 hover:shadow-[0_4px_14px_rgba(32,38,49,0.07)]"}`}>
      <button type="button" onClick={onOpen} disabled={pending} aria-label={`Open task: ${task.title}`} className="min-w-0 flex-1 rounded-l-xl p-3.5 text-left focus-visible:!outline-offset-[-2px] disabled:cursor-wait"><TaskCardContent task={task} today={today} relationships={relationships} /></button>
      {pending ? (
        <div aria-label="Saving task" className="mr-2 mt-3.5 p-1 text-muted"><LoaderCircle size={15} className="animate-spin" /></div>
      ) : (
        <div className="mr-2 mt-2.5 flex flex-col items-center gap-0.5">
          <TaskActions title={task.title} onDelete={onDelete} />
          <button {...attributes} {...listeners} type="button" aria-label={`Move task: ${task.title}`} title="Drag to move task" className="touch-none cursor-grab rounded-md p-1.5 text-slate-400 transition-colors hover:bg-accent/10 hover:text-accent active:cursor-grabbing"><GripVertical size={15} /></button>
        </div>
      )}
    </article>
  );
}
