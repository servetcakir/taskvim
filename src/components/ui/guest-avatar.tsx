import Image from "next/image";
import { UserRound } from "lucide-react";
import type { GuestProfile } from "@/lib/domain/guest-profile";
import { colorText, memberInitials } from "@/lib/domain/workspace";

export function GuestAvatar({ profile, size = "small" }: { profile: GuestProfile; size?: "small" | "medium" | "large" }) {
  const sizes = { small: "size-8 text-xs", medium: "size-9 text-xs", large: "size-20 text-xl" };
  return (
    <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold ring-2 ring-white ${sizes[size]}`} style={{ backgroundColor: profile.color, color: colorText(profile.color) }}>
      {profile.photo ? <Image src={profile.photo} alt="" width={192} height={192} unoptimized className="h-full w-full object-cover" /> : profile.name === "Guest" ? <UserRound size={size === "large" ? 32 : 17} /> : memberInitials(profile.name)}
    </span>
  );
}
