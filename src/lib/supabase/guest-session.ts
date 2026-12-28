import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient } from "./client";

let pendingSession: Promise<Session> | undefined;

async function initializeSession(): Promise<Session> {
  const supabase = getSupabaseClient();
  const { data: existing, error: sessionError } = await supabase.auth.getSession();

  if (sessionError) {
    throw sessionError;
  }

  if (existing.session) {
    return existing.session;
  }

  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) {
    throw error;
  }

  if (!data.session) {
    throw new Error("A guest session could not be created.");
  }

  return data.session;
}

export function ensureGuestSession(): Promise<Session> {
  pendingSession ??= initializeSession().finally(() => {
    pendingSession = undefined;
  });

  return pendingSession;
}
