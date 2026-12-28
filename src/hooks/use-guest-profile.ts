"use client";

import { useState } from "react";
import { defaultGuestProfile, guestProfileStorageKey, normalizeGuestProfile, parseGuestProfile, type GuestProfile } from "@/lib/domain/guest-profile";

export function useGuestProfile(userId: string) {
  const key = guestProfileStorageKey(userId);
  const [profile, setProfile] = useState(() => {
    try {
      return parseGuestProfile(window.localStorage.getItem(key));
    } catch {
      return { ...defaultGuestProfile };
    }
  });

  function save(draft: GuestProfile) {
    const next = normalizeGuestProfile(draft);
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      throw new Error("Your browser could not save this profile. Check your storage settings and try again.");
    }
    setProfile(next);
  }

  return { profile, save };
}
