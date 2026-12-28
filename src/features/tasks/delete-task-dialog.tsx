"use client";

import { AlertCircle, LoaderCircle, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Task } from "@/types/database";

export function DeleteTaskDialog({ task, onDelete, onCancel }: {
  task: Task;
  onDelete: () => Promise<void>;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const deletingRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => { current?.close(); };
  }, []);

  async function confirm() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setError(null);
    try {
      await onDelete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the task. Please try again.");
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId} className="task-editor panel-dialog"
      onCancel={(event) => { event.preventDefault(); if (!deletingRef.current) onCancel(); }}>
      <div className="max-h-[calc(100dvh-32px)] overflow-y-auto p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger"><Trash2 size={20} aria-hidden="true" /></div>
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight">Delete task?</h2>
            <div id={descriptionId} className="mt-1.5 space-y-2 text-sm leading-6 text-muted">
              <p className="break-words">Delete <span className="font-semibold text-ink">“{task.title}”</span> and its comments, assignments, label links and activity history?</p>
              <p>This cannot be undone.</p>
            </div>
          </div>
        </div>
        {error && <p role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus disabled={deleting} onClick={onCancel} className="secondary-button">Cancel</button>
          <button type="button" disabled={deleting} onClick={() => void confirm()} className="primary-button !bg-danger-fill hover:!bg-danger-hover">
            {deleting ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : <Trash2 size={16} aria-hidden="true" />}{deleting ? "Deleting…" : "Delete task"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
