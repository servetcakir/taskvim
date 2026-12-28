"use client";

import { useEffect, useRef, useState } from "react";
import { createComment, listActivity, listComments } from "@/lib/data/task-details";
import type { Comment, TaskActivity } from "@/types/database";

type LoadState<T> = { status: "loading" } | { status: "error" } | { status: "ready"; items: T[] };

export function useTaskDetails(userId: string, taskId: string, activityRevision: number) {
  const [comments, setComments] = useState<LoadState<Comment>>({ status: "loading" });
  const [activity, setActivity] = useState<LoadState<TaskActivity>>({ status: "loading" });
  const [commentsAttempt, setCommentsAttempt] = useState(0);
  const [activityAttempt, setActivityAttempt] = useState(0);
  const posting = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setComments({ status: "loading" });
    void listComments(userId, taskId).then((items) => { if (active) setComments({ status: "ready", items }); })
      .catch(() => { if (active) setComments({ status: "error" }); });
    return () => { active = false; };
  }, [userId, taskId, commentsAttempt]);

  useEffect(() => {
    let active = true;
    setActivity((current) => current.status === "ready" ? current : { status: "loading" });
    void listActivity(userId, taskId).then((items) => { if (active) setActivity({ status: "ready", items }); })
      .catch(() => { if (active) setActivity({ status: "error" }); });
    return () => { active = false; };
  }, [userId, taskId, activityRevision, activityAttempt]);

  async function post(body: string) {
    if (posting.current || comments.status !== "ready") throw new Error("Please wait for the comments to finish loading.");
    posting.current = true;
    try {
      const comment = await createComment(taskId, body);
      if (mounted.current) setComments((current) => current.status === "ready" ? { status: "ready", items: [...current.items, comment] } : current);
      return comment;
    } catch {
      throw new Error("Couldn't post the comment. Please try again.");
    } finally {
      posting.current = false;
    }
  }

  return { comments, activity, retryComments: () => setCommentsAttempt((value) => value + 1), retryActivity: () => setActivityAttempt((value) => value + 1), post };
}
