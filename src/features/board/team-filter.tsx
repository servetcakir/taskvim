import { MemberAvatar } from "@/components/ui/member-avatar";
import type { TeamMember } from "@/types/database";

const visibleMembers = 5;

export function TeamFilter({ members, selected, onSelect, onShowAll }: { members: readonly TeamMember[]; selected: string; onSelect: (assignee: string) => void; onShowAll: () => void }) {
  if (!members.length) return null;
  const hidden = members.length - visibleMembers;
  return (
    <div role="group" aria-label="Filter by team member" className="flex w-full items-center -space-x-1.5 sm:mr-1 sm:w-auto">
      {members.slice(0, visibleMembers).map((member) => {
        const active = selected === member.id;
        return <button key={member.id} type="button" aria-pressed={active} aria-label={`Show tasks for ${member.name}`} onClick={() => onSelect(active ? "all" : member.id)} className={`relative rounded-full transition hover:z-10 focus-visible:z-10 motion-safe:hover:-translate-y-0.5 ${active ? "z-10 ring-2 ring-accent" : ""}`}><MemberAvatar member={member} /></button>;
      })}
      {hidden > 0 && <button type="button" aria-label={`Show ${hidden} more team members`} onClick={onShowAll} className="relative flex size-9 items-center justify-center rounded-full border-2 border-surface bg-subtle text-[11px] font-semibold text-muted hover:z-10 hover:text-ink">+{hidden}</button>}
    </div>
  );
}
