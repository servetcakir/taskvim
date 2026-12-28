"use client";

import { AlertCircle, LoaderCircle, Settings2 } from "lucide-react";
import { Brand } from "@/components/brand";
import { GuestWorkspace } from "@/features/workspace/guest-workspace";
import { useGuestSession } from "@/hooks/use-guest-session";

export default function Home() {
  const { state, retry } = useGuestSession();

  if (state.status === "ready") return <GuestWorkspace key={state.session.user.id} userId={state.session.user.id} />;

  return (
    <div id="workspace-top" className="flex min-h-dvh flex-col">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-line bg-surface px-5 sm:px-8">
        <Brand />
        <div className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className="h-2 w-2 rounded-full bg-line" />
          Workspace
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-12">
          <section className="w-full max-w-sm rounded-xl border border-line bg-surface p-7 text-left shadow-panel" aria-live="polite">
            {state.status === "loading" && <><LoaderCircle aria-hidden="true" className="mb-4 size-5 animate-spin text-accent" /><h1 className="mb-1 text-lg font-semibold tracking-tight">Preparing your workspace</h1><p className="text-sm leading-6 text-muted">Connecting securely to your guest session.</p></>}
            {state.status === "unconfigured" && <><Settings2 aria-hidden="true" className="mb-4 size-5 text-accent" /><h1 className="mb-1 text-lg font-semibold tracking-tight">Connect your workspace</h1><p className="text-sm leading-6 text-muted">Supabase configuration is missing. Add the project URL and public key to your local environment, then restart the app.</p></>}
            {state.status === "error" && <><AlertCircle aria-hidden="true" className="mb-4 size-5 text-danger" /><h1 className="mb-1 text-lg font-semibold tracking-tight">Connection unavailable</h1><p className="mb-5 text-sm leading-6 text-muted">{state.message}</p><button className="rounded-md bg-accent-fill px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover" onClick={retry}>Try again</button></>}
          </section>
      </main>
    </div>
  );
}
