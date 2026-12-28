"use client";

import { Brand } from "@/components/brand";
import { Board } from "@/features/board/board";
import { ProfileButton } from "@/features/profile/profile-button";
import { useGuestProfile } from "@/hooks/use-guest-profile";

export function GuestWorkspace({ userId }: { userId: string }) {
  const { profile, save } = useGuestProfile(userId);
  return (
    <div id="workspace-top" className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-line bg-surface px-5 sm:px-8">
        <Brand />
        <ProfileButton profile={profile} onSave={save} />
      </header>
      <Board userId={userId} profile={profile} />
    </div>
  );
}
