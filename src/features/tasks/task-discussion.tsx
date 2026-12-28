"use client";

import { useState } from "react";
import { Clock3, MessageSquare } from "lucide-react";
import { useTaskDetails } from "@/hooks/use-task-details";
import { ActivityTimeline } from "@/features/activity/activity-timeline";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import { CommentThread } from "@/features/comments/comment-thread";

export function TaskDiscussion({ userId, taskId, activityRevision, profile, onCommentDraftChange }: { userId: string; taskId: string; activityRevision: number; profile: GuestProfile; onCommentDraftChange: (hasText: boolean) => void }) {
  const [view, setView] = useState<"comments" | "activity">("comments");
  const details = useTaskDetails(userId, taskId, activityRevision);
  const buttonClass = "flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition";
  return (
    <section aria-label="Task discussion and activity" className="space-y-4 border-t border-line pt-5">
      <div className="flex gap-1 rounded-xl bg-canvas p-1" role="group" aria-label="Task history view">
        <button type="button" aria-pressed={view === "comments"} onClick={() => setView("comments")} className={buttonClass + (view === "comments" ? " bg-surface text-ink shadow-sm" : " text-muted hover:bg-raised/60 hover:text-ink")}><MessageSquare size={15} />Comments {details.comments.status === "ready" && <span className="text-[10px] text-muted">{details.comments.items.length}</span>}</button>
        <button type="button" aria-pressed={view === "activity"} onClick={() => setView("activity")} className={buttonClass + (view === "activity" ? " bg-surface text-ink shadow-sm" : " text-muted hover:bg-raised/60 hover:text-ink")}><Clock3 size={15} />Activity</button>
      </div>
      <div hidden={view !== "comments"}><CommentThread profile={profile} state={details.comments} onRetry={details.retryComments} onPost={details.post} onDraftChange={onCommentDraftChange} /></div>
      <div hidden={view !== "activity"}><ActivityTimeline state={details.activity} onRetry={details.retryActivity} /></div>
    </section>
  );
}
