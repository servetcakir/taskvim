import { ArrowRight, CirclePlus, Clock3, LoaderCircle, Pencil, Tag, UserMinus, UserPlus } from "lucide-react";
import { describeActivity, formatActivityTime, formatRelativeTime } from "@/lib/domain/activity";
import type { TaskActivity } from "@/types/database";

type ActivityState = { status: "loading" | "error" } | { status: "ready"; items: TaskActivity[] };

const eventIcons = { created: CirclePlus, status_changed: ArrowRight, task_updated: Pencil, assignee_added: UserPlus, assignee_removed: UserMinus, label_added: Tag, label_removed: Tag };

export function ActivityTimeline({ state, onRetry }: { state: ActivityState; onRetry: () => void }) {
  if (state.status === "loading") return <p role="status" className="flex items-center gap-2 py-3 text-xs text-muted"><LoaderCircle size={15} className="animate-spin" />Loading activity…</p>;
  if (state.status === "error") return <p role="alert" className="text-xs text-danger">Could not load activity. <button type="button" onClick={onRetry} className="font-semibold underline">Try again</button></p>;
  if (state.status !== "ready") return null;
  if (!state.items.length) return <p className="flex items-center gap-2 rounded-xl border border-dashed border-line p-3 text-xs text-muted"><Clock3 size={15} />No activity yet.</p>;
  return <ol className="max-h-80 overflow-y-auto">
    {state.items.map((event) => {
      const Icon = eventIcons[event.event_type] ?? Clock3;
      const description = describeActivity(event);
      return <li key={event.id} className="relative flex gap-3 pb-4 last:pb-0 before:absolute before:bottom-0 before:left-3.5 before:top-7 before:w-px before:bg-line last:before:hidden"><span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent"><Icon size={14} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{description.title}</p>{description.detail && <p className="mt-1 break-words text-xs leading-5 text-muted">{description.detail}</p>}<time dateTime={event.created_at} title={formatActivityTime(event.created_at)} className="mt-1 block text-[10px] text-muted">{formatRelativeTime(event.created_at)}</time></div></li>;
    })}
  </ol>;
}
