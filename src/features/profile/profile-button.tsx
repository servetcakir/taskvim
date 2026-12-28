"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { GuestAvatar } from "@/components/ui/guest-avatar";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import { ProfileDialog } from "./profile-dialog";

export function ProfileButton({ profile, onSave }: { profile: GuestProfile; onSave: (profile: GuestProfile) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label="Open guest profile" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className="group flex max-w-[200px] items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-1.5 text-left transition-[background-color,border-color,box-shadow] hover:border-line hover:bg-canvas hover:shadow-sm">
        <GuestAvatar profile={profile} />
        <span className="hidden min-w-0 sm:block"><span className="block truncate text-xs font-semibold text-ink">{profile.name}</span><span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-[10px] text-muted"><span className="size-1.5 rounded-full bg-success" />Guest workspace</span></span>
        <ChevronDown size={15} className="shrink-0 text-muted transition-transform group-hover:text-accent group-aria-expanded:rotate-180" />
      </button>
      {open && <ProfileDialog profile={profile} onSave={onSave} onClose={() => setOpen(false)} />}
    </>
  );
}
