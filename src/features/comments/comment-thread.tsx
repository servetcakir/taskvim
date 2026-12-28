"use client";

import { useRef, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, MessageSquare, Send } from "lucide-react";
import { formatActivityTime, formatRelativeTime } from "@/lib/domain/activity";
import { normalizeComment } from "@/lib/domain/workspace";
import { GuestAvatar } from "@/components/ui/guest-avatar";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import type { Comment } from "@/types/database";

type CommentsState = { status: "loading" | "error" } | { status: "ready"; items: Comment[] };

export function CommentThread({ state, onRetry, onPost, onDraftChange, profile }: {
  profile: GuestProfile;
  state: CommentsState;
  onRetry: () => void;
  onPost: (body: string) => Promise<unknown>;
  onDraftChange: (hasText: boolean) => void;
}) {
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const postingRef = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (postingRef.current) return;
    postingRef.current = true;
    setPosting(true);
    setError(null);
    try {
      await onPost(normalizeComment(body));
      setBody("");
      onDraftChange(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not post the comment. Please try again.");
    } finally {
      postingRef.current = false;
      setPosting(false);
    }
  }

  return (
    <div className="space-y-4">
      {state.status === "loading" && <p role="status" className="flex items-center gap-2 py-3 text-xs text-muted"><LoaderCircle size={15} className="animate-spin" />Loading comments…</p>}
      {state.status === "error" && <p role="alert" className="text-xs text-danger">Could not load comments. <button type="button" onClick={onRetry} className="font-semibold underline">Try again</button></p>}
      {state.status === "ready" && (state.items.length === 0 ? <p className="flex items-center gap-2 rounded-xl border border-dashed border-line p-3 text-xs text-muted"><MessageSquare size={15} />No comments yet.</p> : <ol className="max-h-72 space-y-3 overflow-y-auto">
        {state.items.map((comment) => <li key={comment.id} className="flex gap-2.5"><GuestAvatar profile={profile} /><div className="min-w-0 flex-1 rounded-xl border border-line bg-canvas/60 px-3 py-2.5"><div className="flex flex-wrap items-baseline justify-between gap-1"><span className="break-words text-xs font-semibold">{profile.name}</span><time dateTime={comment.created_at} title={formatActivityTime(comment.created_at)} className="text-[10px] text-muted">{formatRelativeTime(comment.created_at)}</time></div><p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-5">{comment.body}</p></div></li>)}
      </ol>)}
      <form onSubmit={submit} className="space-y-2">
        <label htmlFor="task-comment" className="block text-xs font-medium">Add a comment</label>
        <textarea id="task-comment" value={body} required maxLength={2000} rows={3} placeholder="Write a comment…" disabled={posting || state.status !== "ready"} onChange={(event) => { setBody(event.target.value); onDraftChange(event.target.value.trim() !== ""); }} className="field-control resize-y" />
        {error && <p role="alert" className="flex gap-2 text-xs leading-5 text-danger"><AlertCircle size={15} className="shrink-0" />{error}</p>}
        <div className="flex items-center justify-between gap-2"><span className="text-[10px] tabular-nums text-muted">{body.length}/2,000</span><button type="submit" disabled={posting || state.status !== "ready" || !body.trim()} className="primary-button !px-3 !py-2 !text-xs">{posting ? <LoaderCircle size={14} className="animate-spin" /> : <Send size={13} />}{posting ? "Posting…" : "Post comment"}</button></div>
      </form>
    </div>
  );
}
