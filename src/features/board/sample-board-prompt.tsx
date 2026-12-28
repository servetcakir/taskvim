"use client";

import { AlertCircle, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";

export function SampleBoardPrompt({ onLoad }: { onLoad: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      await onLoad();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the sample board. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="sample-board-title" className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent/20 bg-accent/5 px-5 py-4">
      <div className="min-w-0">
        <h2 id="sample-board-title" className="text-sm font-semibold">Your board is empty</h2>
        <p className="mt-1 text-sm leading-5 text-muted">Create a task, or load sample tasks, teammates and labels to look around.</p>
        {error && <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-danger"><AlertCircle size={14} />{error}</p>}
      </div>
      <button type="button" disabled={loading} onClick={() => void load()} className="secondary-button">{loading ? <LoaderCircle size={16} className="animate-spin" /> : <Sparkles size={16} className="text-accent" />}{loading ? "Loading…" : "Load sample board"}</button>
    </section>
  );
}
