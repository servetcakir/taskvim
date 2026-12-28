import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultGuestProfile, guestProfileStorageKey, normalizeGuestProfile, parseGuestProfile, profilePhotoLimit } from "../../src/lib/domain/guest-profile.ts";

test("guest profile names and colors are normalized", () => {
  assert.deepEqual(normalizeGuestProfile({ name: "  Alex Morgan  ", color: "#aabbcc", photo: null }), { name: "Alex Morgan", color: "#AABBCC", photo: null });
  assert.throws(() => normalizeGuestProfile({ ...defaultGuestProfile, name: " " }));
  assert.throws(() => normalizeGuestProfile({ ...defaultGuestProfile, name: "x".repeat(61) }));
  assert.throws(() => normalizeGuestProfile({ ...defaultGuestProfile, color: "red" }));
});

test("profile photos accept bounded JPEG data only", () => {
  const photo = "data:image/jpeg;base64,AAAA";
  assert.equal(normalizeGuestProfile({ ...defaultGuestProfile, photo }).photo, photo);
  for (const invalid of ["https://example.com/photo.jpg", "data:image/svg+xml;base64,AAAA", "javascript:alert(1)", "data:image/jpeg;base64,!", "data:image/jpeg;base64," + "A".repeat(profilePhotoLimit)]) {
    assert.throws(() => normalizeGuestProfile({ ...defaultGuestProfile, photo: invalid }));
  }
});

test("stored profile parsing is defensive and storage is scoped per guest", () => {
  const profile = { name: "Test guest", color: "#23847D", photo: "data:image/jpeg;base64,AAAA" };
  assert.deepEqual(parseGuestProfile(JSON.stringify(profile)), profile);
  for (const invalid of [null, "", "{", "null", "[]", '{"name":"Guest","color":"not a color","photo":null}', '{"name":12,"color":"#4969CE","photo":null}']) {
    assert.deepEqual(parseGuestProfile(invalid), defaultGuestProfile);
  }
  assert.notEqual(guestProfileStorageKey("guest-a"), guestProfileStorageKey("guest-b"));
});
