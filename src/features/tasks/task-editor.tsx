"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AlertCircle, ArrowDown, ArrowRight, ArrowUp, LoaderCircle, Trash2, X } from "lucide-react";
import { hasDraftChanges, isTaskPriority, isTaskStatus, normalizeTaskDraft, priorityLabels, statusDetails, taskPriorities, taskStatuses, type TaskDraft } from "@/lib/domain/tasks";

import { StyledSelect } from "@/components/ui/styled-select";
import { DatePicker } from "@/components/ui/date-picker";
import { TaskRelationshipsEditor } from "./task-relationships";
import { TaskDiscussion } from "./task-discussion";
import type { Label, TeamMember } from "@/types/database";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import type { TaskRelationships } from "@/lib/domain/workspace";
import type { CatalogKind } from "@/features/workspace/catalog-dialog";

type EditorDetails = {
  userId: string;
  profile: GuestProfile;
  taskId: string;
  members: TeamMember[];
  labels: Label[];
  relationships: TaskRelationships;
  pending: boolean;
  onToggleAssignee: (id: string, selected: boolean) => Promise<unknown>;
  onToggleLabel: (id: string, selected: boolean) => Promise<unknown>;
  onManage: (kind: CatalogKind) => void;
  onDelete: () => void;
};

const fieldClass = "field-control";
const priorityIcons = { low: ArrowDown, normal: ArrowRight, high: ArrowUp };
const priorityColors = { low: "text-muted", normal: "text-accent", high: "text-danger" };

export function TaskEditor({ initial, mode, onClose, onSave, details }: {
  initial: TaskDraft;
  details?: EditorDetails;
  mode: "create" | "edit";
  onClose: () => void;
  onSave: (draft: TaskDraft) => Promise<unknown>;
}) {
  const formId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const relationshipBusy = useRef(false);
  const [relationshipPending, setRelationshipPending] = useState(false);
  const [relationshipError, setRelationshipError] = useState<string | null>(null);
  const [activityRevision, setActivityRevision] = useState(0);
  const [commentDraft, setCommentDraft] = useState(false);
  const [confirmingClose, setConfirmingClose] = useState(false);
  const unsaved = commentDraft || hasDraftChanges(initial, draft);
  const busy = saving || relationshipPending || Boolean(details?.pending);

  function canClose() {
    return !savingRef.current && !relationshipBusy.current && !details?.pending;
  }

  function requestClose() {
    if (!canClose()) return;
    if (unsaved) setConfirmingClose(true);
    else onClose();
  }

  function handleNativeClose() {
    const current = dialog.current;
    if (!current || current.open) return;
    if (canClose() && !unsaved) {
      onClose();
      return;
    }
    current.showModal();
    requestClose();
  }

  async function toggle(kind: "assignee" | "label", id: string, selected: boolean) {
    if (!details || relationshipBusy.current || savingRef.current) return;
    relationshipBusy.current = true;
    setRelationshipPending(true);
    setRelationshipError(null);
    try {
      await (kind === "assignee" ? details.onToggleAssignee : details.onToggleLabel)(id, selected);
      setActivityRevision((value) => value + 1);
    } catch (cause) {
      setRelationshipError(cause instanceof Error ? cause.message : "Could not update this task. Please try again.");
    } finally {
      relationshipBusy.current = false;
      setRelationshipPending(false);
    }
  }

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => { current?.close(); };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || relationshipBusy.current || details?.pending) return;
    setError(null);
    savingRef.current = true;
    setSaving(true);
    try {
      await onSave(normalizeTaskDraft(draft));
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="task-editor-title" className="task-editor fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-[480px] border-0 bg-surface p-0 text-ink shadow-2xl sm:rounded-l-2xl"
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      onClose={handleNativeClose}
      onClick={(event) => { if (event.target === dialog.current) requestClose(); }}>
      <div className="flex h-full flex-col">
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 id="task-editor-title" className="text-lg font-semibold tracking-tight">{mode === "create" ? "New task" : "Task details"}</h2>
          <button type="button" aria-label="Close task details" disabled={busy} onClick={requestClose} className="icon-button"><X size={19} /></button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          <form id={formId} onSubmit={submit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="task-title" className="block text-sm font-medium">Title <span className="text-danger">*</span></label>
            <input autoFocus required maxLength={160} id="task-title" placeholder="What needs to be done?" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} disabled={busy} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <label htmlFor="task-description" className="block text-sm font-medium">Description</label>
            <textarea id="task-description" rows={4} maxLength={5000} placeholder="Add context or instructions..." value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} disabled={busy} className={`${fieldClass} resize-y`} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="task-status" className="block text-sm font-medium">Status</label>
              <StyledSelect id="task-status" label="Status" value={draft.status} disabled={busy} onChange={(status) => { if (isTaskStatus(status)) setDraft({ ...draft, status }); }}
                options={taskStatuses.map((value) => ({ value, label: statusDetails[value].label, decoration: <span className="size-2.5 rounded-full" style={{ backgroundColor: statusDetails[value].color }} /> }))} />
            </div>
            <div className="space-y-2">
              <label htmlFor="task-priority" className="block text-sm font-medium">Priority</label>
              <StyledSelect id="task-priority" label="Priority" value={draft.priority} disabled={busy} onChange={(priority) => { if (isTaskPriority(priority)) setDraft({ ...draft, priority }); }}
                options={taskPriorities.map((value) => { const Icon = priorityIcons[value]; return { value, label: priorityLabels[value], decoration: <Icon size={15} className={priorityColors[value]} /> }; })} />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="task-due-date" className="block text-sm font-medium">Due date</label>
            <DatePicker id="task-due-date" label="Due date" value={draft.due_date} disabled={busy} onChange={(due_date) => setDraft({ ...draft, due_date })} />
          </div>
          {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</div>}
          </form>
          {details && <>
            <TaskRelationshipsEditor members={details.members} labels={details.labels} selected={details.relationships} pending={busy} error={relationshipError} onManage={details.onManage} onToggleAssignee={(id, selected) => void toggle("assignee", id, selected)} onToggleLabel={(id, selected) => void toggle("label", id, selected)} />
            <TaskDiscussion profile={details.profile} userId={details.userId} taskId={details.taskId} activityRevision={activityRevision} onCommentDraftChange={setCommentDraft} />
          </>}
        </div>
        {confirmingClose && unsaved ? <footer role="alertdialog" aria-labelledby="discard-title" className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas px-6 py-4">
          <p id="discard-title" className="text-sm font-medium">Discard unsaved changes?</p>
          <div className="flex gap-2">
            <button type="button" autoFocus onClick={() => setConfirmingClose(false)} className="secondary-button">Keep editing</button>
            <button type="button" onClick={onClose} className="primary-button !bg-danger-fill hover:!bg-danger-hover">Discard</button>
          </div>
        </footer> : <footer className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          {details && <button type="button" aria-label="Delete task" disabled={busy} onClick={details.onDelete} className="mr-auto inline-flex items-center gap-2 rounded-lg px-2.5 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-danger-soft disabled:pointer-events-none disabled:opacity-50"><Trash2 size={16} aria-hidden="true" /><span className="hidden sm:inline">Delete task</span></button>}
          <button type="button" disabled={busy} onClick={requestClose} className="secondary-button">{mode === "create" ? "Cancel" : "Close"}</button>
          <button type="submit" form={formId} disabled={busy} className="primary-button min-w-32">
            {saving && <LoaderCircle size={16} className="animate-spin" />}{saving ? "Saving…" : mode === "create" ? "Create task" : "Save changes"}
          </button>
        </footer>}
      </div>
    </dialog>
  );
}
