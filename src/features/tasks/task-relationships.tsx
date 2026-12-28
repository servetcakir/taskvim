"use client";

import { AlertCircle, Check, LoaderCircle, Plus } from "lucide-react";
import { MemberAvatar } from "@/components/ui/member-avatar";
import { LabelChip } from "@/components/ui/label-chip";
import type { Label, TeamMember } from "@/types/database";
import type { TaskRelationships } from "@/lib/domain/workspace";
import type { CatalogKind } from "@/features/workspace/catalog-dialog";

export function TaskRelationshipsEditor({ members, labels, selected, pending, error, onToggleAssignee, onToggleLabel, onManage }: {
  members: TeamMember[];
  labels: Label[];
  selected: TaskRelationships;
  pending: boolean;
  error: string | null;
  onToggleAssignee: (id: string, selected: boolean) => void;
  onToggleLabel: (id: string, selected: boolean) => void;
  onManage: (kind: CatalogKind) => void;
}) {
  const memberIds = new Set(selected.assignees.map((member) => member.id));
  const labelIds = new Set(selected.labels.map((label) => label.id));
  const controlClass = "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-canvas has-[:disabled]:cursor-wait has-[:disabled]:opacity-60";

  return (
    <div className="space-y-4 border-t border-line pt-5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>Assignments and labels save automatically.</span>
        {pending && <span role="status" className="flex shrink-0 items-center gap-1 text-accent"><LoaderCircle size={13} className="animate-spin" />Saving</span>}
      </div>
      <section aria-labelledby="assignees-heading" className="space-y-2">
        <div className="flex items-center justify-between gap-2"><h3 id="assignees-heading" className="text-sm font-medium">Assignees <span className="ml-1 text-xs font-normal text-muted">{selected.assignees.length}</span></h3><button type="button" onClick={() => onManage("team")} disabled={pending} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-accent hover:bg-accent/5"><Plus size={14} />New member</button></div>
        {members.length ? <div className="max-h-40 space-y-0.5 overflow-y-auto rounded-xl border border-line p-1.5">
          {members.map((member) => <label key={member.id} className={controlClass}>
            <span className="flex min-w-0 items-center gap-2"><MemberAvatar member={member} compact /><span className="truncate text-sm">{member.name}</span></span>
            <span className="relative shrink-0"><input type="checkbox" aria-label={`Assign ${member.name}`} checked={memberIds.has(member.id)} disabled={pending} onChange={(event) => onToggleAssignee(member.id, event.target.checked)} className="peer sr-only" /><span className="flex size-5 items-center justify-center rounded-md border border-line-strong bg-raised transition peer-checked:border-accent peer-checked:bg-accent-fill peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40">{memberIds.has(member.id) && <Check size={13} className="text-white" />}</span></span>
          </label>)}
        </div> : <p className="rounded-xl border border-dashed border-line px-3 py-3 text-xs text-muted">Add a team member to assign this task.</p>}
      </section>
      <section aria-labelledby="labels-heading" className="space-y-2">
        <div className="flex items-center justify-between gap-2"><h3 id="labels-heading" className="text-sm font-medium">Labels <span className="ml-1 text-xs font-normal text-muted">{selected.labels.length}</span></h3><button type="button" disabled={pending} onClick={() => onManage("labels")} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-accent hover:bg-accent/5"><Plus size={14} />New label</button></div>
        {labels.length ? <div className="max-h-40 space-y-0.5 overflow-y-auto rounded-xl border border-line p-1.5">
          {labels.map((label) => <label key={label.id} className={controlClass}>
            <span className="min-w-0"><LabelChip label={label} /></span>
            <span className="relative shrink-0"><input type="checkbox" aria-label={`Add label ${label.name}`} checked={labelIds.has(label.id)} disabled={pending} onChange={(event) => onToggleLabel(label.id, event.target.checked)} className="peer sr-only" /><span className="flex size-5 items-center justify-center rounded-md border border-line-strong bg-raised transition peer-checked:border-accent peer-checked:bg-accent-fill peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40">{labelIds.has(label.id) && <Check size={13} className="text-white" />}</span></span>
          </label>)}
        </div> : <p className="rounded-xl border border-dashed border-line px-3 py-3 text-xs text-muted">Create a label to categorize this task.</p>}
      </section>
      {error && <p role="alert" className="flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft p-3 text-xs leading-5 text-danger"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</p>}
    </div>
  );
}
