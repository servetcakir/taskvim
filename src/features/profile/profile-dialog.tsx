"use client";

import { useEffect, useRef, useState, type FormEvent, type ChangeEvent } from "react";
import { AlertCircle, Camera, Check, Info, LoaderCircle, X } from "lucide-react";
import { GuestAvatar } from "@/components/ui/guest-avatar";
import { type GuestProfile } from "@/lib/domain/guest-profile";
import { identityColors } from "@/lib/domain/workspace";
import { resizeProfilePhoto } from "@/lib/domain/profile-photo";

export function ProfileDialog({ profile, onSave, onClose }: {
  profile: GuestProfile;
  onSave: (profile: GuestProfile) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const processingRef = useRef(false);
  const [draft, setDraft] = useState(profile);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const current = dialog.current;
    current?.showModal();
    return () => { current?.close(); };
  }, []);

  async function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || processingRef.current) return;
    processingRef.current = true;
    setProcessing(true);
    setError(null);
    try {
      const photo = await resizeProfilePhoto(file);
      setDraft((current) => ({ ...current, photo }));
    } catch (cause) {
      setError(cause instanceof Error && cause.message.startsWith("Choose") ? cause.message : "Could not open this image. Choose a JPG, PNG or WebP file.");
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processingRef.current) return;
    setError(null);
    try {
      onSave(draft);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save your profile. Please try again.");
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="profile-title" className="task-editor panel-dialog"
      onCancel={(event) => { event.preventDefault(); if (!processingRef.current) onClose(); }}
      onClick={(event) => { if (event.target === dialog.current && !processingRef.current) onClose(); }}>
      <form onSubmit={submit} className="flex max-h-[calc(100dvh-32px)] flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div><h2 id="profile-title" className="text-lg font-semibold tracking-tight">Your profile</h2><p className="mt-0.5 text-xs text-muted">Personalize your guest workspace.</p></div>
          <button type="button" aria-label="Close profile" onClick={onClose} disabled={processing} className="icon-button"><X size={19} /></button>
        </header>
        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex items-center gap-4 rounded-xl border border-line bg-canvas/70 p-4">
            <GuestAvatar profile={draft} size="large" />
            <div className="min-w-0 flex-1 space-y-2">
              <button type="button" onClick={() => photoInput.current?.click()} disabled={processing} className="secondary-button !px-3 !py-2 text-xs"><Camera size={15} />{processing ? "Processing…" : "Choose photo"}</button>
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Profile photo" className="hidden" onChange={choosePhoto} disabled={processing} />
              {draft.photo && <button type="button" onClick={() => setDraft((current) => ({ ...current, photo: null }))} disabled={processing} className="block text-xs font-medium text-muted hover:text-danger">Remove photo</button>}
              <p className="text-[11px] leading-4 text-muted">JPG, PNG or WebP · up to 5 MB</p>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="profile-name" className="block text-sm font-medium">Display name</label>
            <input id="profile-name" required maxLength={60} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="field-control" placeholder="Your name" />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Avatar color</legend>
            <div className="flex flex-wrap gap-2">
              {identityColors.map((entry) => <label key={entry.value} title={entry.name} className="relative cursor-pointer">
                <input type="radio" name="profile-color" aria-label={entry.name} checked={draft.color.toUpperCase() === entry.value} onChange={() => setDraft((current) => ({ ...current, color: entry.value }))} className="peer sr-only" />
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-surface ring-1 ring-transparent transition peer-checked:ring-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent motion-safe:hover:scale-110" style={{ backgroundColor: entry.value }}>{draft.color.toUpperCase() === entry.value && <Check size={15} className="text-white" />}</span>
              </label>)}
            </div>
          </fieldset>
          <div className="flex gap-2.5 rounded-xl border border-line bg-canvas/70 p-3 text-xs leading-5 text-muted"><Info size={16} className="mt-0.5 shrink-0 text-accent" /><div><p className="font-medium text-ink">Guest session</p><p>Your profile is saved on this browser only. Your tasks remain stored in your private workspace. Clearing site data may remove access.</p></div></div>
          {error && <p role="alert" className="flex gap-2 text-xs leading-5 text-danger"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</p>}
        </div>
        <footer className="flex items-center justify-end gap-2 border-t border-line px-5 py-4 sm:px-6">
          <button type="button" disabled={processing} onClick={onClose} className="secondary-button">Cancel</button>
          <button type="submit" disabled={processing} className="primary-button">{processing && <LoaderCircle size={15} className="animate-spin" />}Save profile</button>
        </footer>
      </form>
    </dialog>
  );
}
