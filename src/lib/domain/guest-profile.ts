export type GuestProfile = {
  name: string;
  color: string;
  photo: string | null;
};

export const defaultGuestProfile: GuestProfile = {
  name: "Guest",
  color: "#4969CE",
  photo: null,
};

export const profilePhotoLimit = 80_000;

export function normalizeGuestProfile(profile: GuestProfile): GuestProfile {
  const name = profile.name.trim();
  if (!name || name.length > 60) throw new Error("Enter a display name between 1 and 60 characters.");
  if (!/^#[0-9A-Fa-f]{6}$/.test(profile.color)) throw new Error("Choose a valid avatar color.");
  if (profile.photo !== null && (profile.photo.length > profilePhotoLimit || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(profile.photo))) {
    throw new Error("Choose a valid profile photo.");
  }
  return { name, color: profile.color.toUpperCase(), photo: profile.photo };
}

export function parseGuestProfile(value: string | null): GuestProfile {
  if (!value) return { ...defaultGuestProfile };
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null || !("name" in parsed) || !("color" in parsed) || !("photo" in parsed)) return { ...defaultGuestProfile };
    if (typeof parsed.name !== "string" || typeof parsed.color !== "string" || (parsed.photo !== null && typeof parsed.photo !== "string")) return { ...defaultGuestProfile };
    return normalizeGuestProfile({ name: parsed.name, color: parsed.color, photo: parsed.photo });
  } catch {
    return { ...defaultGuestProfile };
  }
}

export function guestProfileStorageKey(userId: string) {
  return `taskvim:guest-profile:v1:${userId}`;
}
