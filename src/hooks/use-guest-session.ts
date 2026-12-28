"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { ensureGuestSession } from "@/lib/supabase/guest-session";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";

type GuestState =
  | { status: "loading" }
  | { status: "unconfigured" }
  | { status: "ready"; session: Session }
  | { status: "error"; message: string };

export function useGuestSession() {
  const [state, setState] = useState<GuestState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setState({ status: "unconfigured" });
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    setState({ status: "loading" });

    try {
      const client = getSupabaseClient();
      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (!active || event === "INITIAL_SESSION") return;

        if (session) {
          setState({ status: "ready", session });
        } else if (event === "SIGNED_OUT") {
          setState({
            status: "error",
            message: "Your session ended. Try connecting again.",
          });
        }
      });

      unsubscribe = () => data.subscription.unsubscribe();

      void ensureGuestSession()
        .then((session) => {
          if (active) setState({ status: "ready", session });
        })
        .catch(() => {
          if (active) {
            setState({
              status: "error",
              message: "We couldn't start your guest session. Please try again.",
            });
          }
        });
    } catch {
      setState({
        status: "error",
        message: "The workspace connection could not be initialized.",
      });
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [attempt]);

  return {
    state,
    retry: () => setAttempt((current) => current + 1),
  };
}
