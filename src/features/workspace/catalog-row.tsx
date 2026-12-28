"use client";

import { AlertCircle, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { ColorPicker } from "@/components/ui/color-picker";
import { normalizeCatalogName, normalizeColor } from "@/lib/domain/workspace";

export function CatalogRow({ name, color, colorLegend, maxLength, taskCount, busy, children, onBusyChange, onUpdate, onDelete }: {
  name: string;
  color: string;
  colorLegend: string;
  maxLength: number;
  taskCount: number;
  busy: boolean;
  children: ReactNode;
  onBusyChange: (busy: boolean) => void;
  onUpdate: (name: string, color: string) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [draftName, setDraftName] = useState(name);
  const [draftColor, setDraftColor] = useState(color);
  const [error, setError] = useState<string | null>(null);

  function show(next: "view" | "edit" | "delete") {
    setDraftName(name);
    setDraftColor(color);
    setError(null);
    setMode(next);
  }

  async function run(action: () => Promise<unknown>) {
    if (busy) return;
    setError(null);
    onBusyChange(true);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
    } finally {
      onBusyChange(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await onUpdate(normalizeCatalogName(draftName, maxLength), normalizeColor(draftColor));
      setMode("view");
    });
  }

  const message = error && <p role="alert" className="flex items-start gap-2 text-xs leading-5 text-danger"><AlertCircle className="mt-0.5 shrink-0" size={15} />{error}</p>;

  if (mode === "edit") {
    return (
      <li className="px-3 py-3">
        <form onSubmit={save} className="space-y-3">
          <input autoFocus required aria-label={`New name for ${name}`} maxLength={maxLength} value={draftName} disabled={busy} onChange={(event) => setDraftName(event.target.value)} className="field-control" />
          <ColorPicker legend={colorLegend} color={draftColor} disabled={busy} onChange={setDraftColor} />
          {message}
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => show("view")} className="secondary-button !py-2 !text-xs">Cancel</button>
            <button type="submit" disabled={busy} className="primary-button !px-3 !py-2 !text-xs">{busy && <LoaderCircle size={14} className="animate-spin" />}Save</button>
          </div>
        </form>
      </li>
    );
  }

  if (mode === "delete") {
    return (
      <li className="space-y-3 px-3 py-3">
        <p className="break-words text-sm leading-5">Delete <span className="font-semibold">{name}</span>? {taskCount > 0 ? `This removes it from ${taskCount} ${taskCount === 1 ? "task" : "tasks"}. The tasks stay.` : "It is not used on any task."}</p>
        {message}
        <div className="flex justify-end gap-2">
          <button type="button" autoFocus disabled={busy} onClick={() => show("view")} className="secondary-button !py-2 !text-xs">Cancel</button>
          <button type="button" disabled={busy} onClick={() => void run(onDelete)} className="primary-button !bg-danger-fill !px-3 !py-2 !text-xs hover:!bg-danger-hover">{busy && <LoaderCircle size={14} className="animate-spin" />}Delete</button>
        </div>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2.5 px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">{children}</div>
      <button type="button" disabled={busy} aria-label={`Edit ${name}`} title="Edit" onClick={() => show("edit")} className="icon-button"><Pencil size={15} /></button>
      <button type="button" disabled={busy} aria-label={`Delete ${name}`} title="Delete" onClick={() => show("delete")} className="icon-button hover:!text-danger"><Trash2 size={15} /></button>
    </li>
  );
}
