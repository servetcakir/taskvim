"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, Plus, Tags, UsersRound, X } from "lucide-react";
import { identityColors, normalizeCatalogName, normalizeColor } from "@/lib/domain/workspace";
import { ColorPicker } from "@/components/ui/color-picker";
import { LabelChip } from "@/components/ui/label-chip";
import { MemberAvatar } from "@/components/ui/member-avatar";
import type { Label, TeamMember } from "@/types/database";
import { CatalogRow } from "./catalog-row";

export type CatalogKind = "team" | "labels";

export function CatalogDialog({ kind, members, labels, taskCounts, onCreate, onUpdate, onDelete, onClose }: {
  kind: CatalogKind;
  members: TeamMember[];
  labels: Label[];
  onCreate: (name: string, color: string) => Promise<unknown>;
  taskCounts: ReadonlyMap<string, number>;
  onUpdate: (id: string, name: string, color: string) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const listHeading = useRef<HTMLHeadingElement>(null);
  const savingRef = useRef(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(identityColors[0].value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isTeam = kind === "team";
  const maxLength = isTeam ? 80 : 40;
  const colorLegend = isTeam ? "Avatar color" : "Label color";
  const items: readonly (TeamMember | Label)[] = isTeam ? members : labels;
  const Icon = isTeam ? UsersRound : Tags;

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => { current?.close(); };
  }, []);

  function changeSaving(value: boolean) {
    savingRef.current = value;
    setSaving(value);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current) return;
    setError(null);
    changeSaving(true);
    try {
      await onCreate(normalizeCatalogName(name, maxLength), normalizeColor(color));
      setName("");
      setColor(identityColors[(identityColors.findIndex((entry) => entry.value === color) + 1) % identityColors.length].value);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `Could not create the ${isTeam ? "member" : "label"}. Please try again.`);
    } finally {
      changeSaving(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby={titleId} className="task-editor panel-dialog"
      onCancel={(event) => { event.preventDefault(); if (!savingRef.current) onClose(); }}
      onClick={(event) => { if (event.target === dialog.current && !savingRef.current) onClose(); }}>
      <div className="flex max-h-[min(760px,calc(100dvh-32px))] flex-col">
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon size={20} aria-hidden="true" /></span>
            <div><h2 id={titleId} className="text-lg font-semibold tracking-tight">{isTeam ? "Team members" : "Labels"}</h2><p className="mt-0.5 text-xs leading-5 text-muted">{isTeam ? "People you can assign to tasks." : "Organize tasks with custom colors."}</p></div>
          </div>
          <button type="button" aria-label={`Close ${isTeam ? "team members" : "labels"}`} onClick={onClose} disabled={saving} className="icon-button"><X size={19} /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-canvas/60 p-4">
            <div className="space-y-2">
              <label htmlFor={nameId} className="block text-sm font-medium">{isTeam ? "Member name" : "Label name"}</label>
              <input id={nameId} autoFocus required maxLength={maxLength} value={name} onChange={(event) => setName(event.target.value)} placeholder={isTeam ? "e.g. Alex Morgan" : "e.g. Design"} disabled={saving} className="field-control" />
            </div>
            <ColorPicker legend={colorLegend} color={color} disabled={saving} onChange={setColor} />
            {error && <p role="alert" className="flex items-start gap-2 text-xs leading-5 text-danger"><AlertCircle className="mt-0.5 shrink-0" size={15} />{error}</p>}
            <button type="submit" disabled={saving} className="primary-button w-full">{saving ? <LoaderCircle className="animate-spin" size={16} /> : <Plus size={16} />}{saving ? "Adding…" : isTeam ? "Add member" : "Create label"}</button>
          </form>
          <div className="mt-6 flex items-center justify-between gap-2"><h3 ref={listHeading} tabIndex={-1} className="text-sm font-semibold outline-none">{isTeam ? "Your team" : "Your labels"}</h3><span className="text-xs tabular-nums text-muted">{items.length}</span></div>
          {items.length === 0 ? <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-center text-xs leading-5 text-muted">{isTeam ? "No team members yet. Add your first member above." : "No labels yet. Create your first label above."}</p> : (
            <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-raised">
              {items.map((item) => {
                const itemColor = "avatar_color" in item ? item.avatar_color : item.color;
                return <CatalogRow key={item.id} name={item.name} color={itemColor} colorLegend={colorLegend} maxLength={maxLength} taskCount={taskCounts.get(item.id) ?? 0} busy={saving} onBusyChange={changeSaving} onUpdate={(nextName, nextColor) => onUpdate(item.id, nextName, nextColor)} onDelete={async () => { await onDelete(item.id); listHeading.current?.focus(); }}>
                  {"avatar_color" in item ? <><MemberAvatar member={item} /><span className="min-w-0 break-words text-sm font-medium">{item.name}</span></> : <LabelChip label={item} />}
                </CatalogRow>;
              })}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
