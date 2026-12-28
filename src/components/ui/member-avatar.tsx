import { colorText, memberInitials } from "@/lib/domain/workspace";
import type { TeamMember } from "@/types/database";

export function MemberAvatar({ member, compact = false }: { member: Pick<TeamMember, "name" | "avatar_color">; compact?: boolean }) {
  return (
    <span aria-label={member.name} title={member.name} className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-surface font-semibold leading-none ${compact ? "size-7 text-[9px]" : "size-9 text-[11px]"}`}
      style={{ backgroundColor: member.avatar_color, color: colorText(member.avatar_color) }}>
      {memberInitials(member.name)}
    </span>
  );
}

export function AvatarStack({ members }: { members: TeamMember[] }) {
  const visible = members.slice(0, 3);
  return (
    <div role="group" aria-label={`Assignees: ${members.map((member) => member.name).join(", ")}`} className="flex min-w-0 items-center -space-x-1.5">
      {visible.map((member) => <MemberAvatar key={member.id} member={member} compact />)}
      {members.length > visible.length && <span title={members.slice(visible.length).map((member) => member.name).join(", ")} className="flex size-7 items-center justify-center rounded-full border-2 border-surface bg-subtle text-[9px] font-semibold text-muted">+{members.length - visible.length}</span>}
    </div>
  );
}
