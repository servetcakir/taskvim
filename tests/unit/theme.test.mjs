import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { resolveTheme, themeScript, themeStorageKey } from "../../src/lib/domain/theme.ts";

test("a saved theme wins and anything else follows the system", () => {
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme("purple", false), "light");
});

test("the startup script applies the theme even when storage is blocked", () => {
  const run = (getItem, matches) => {
    const document = { documentElement: { dataset: {} } };
    runInNewContext(themeScript, { document, localStorage: { getItem }, matchMedia: () => ({ matches }) });
    return document.documentElement.dataset.theme;
  };
  assert.equal(run((key) => key === themeStorageKey ? "light" : null, true), "light");
  assert.equal(run(() => { throw new Error("blocked"); }, true), "dark");
});
