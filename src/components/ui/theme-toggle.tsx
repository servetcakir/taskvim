"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";
import { resolveTheme, themeStorageKey } from "@/lib/domain/theme";

function savedTheme() {
  try {
    return window.localStorage.getItem(themeStorageKey);
  } catch {
    return null;
  }
}

export function ThemeToggle() {
  useEffect(() => {
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => { document.documentElement.dataset.theme = resolveTheme(savedTheme(), system.matches); };
    system.addEventListener("change", follow);
    return () => system.removeEventListener("change", follow);
  }, []);

  function toggle() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(themeStorageKey, next);
    } catch {
      return;
    }
  }

  return (
    <button type="button" onClick={toggle} title="Switch between light and dark" className="icon-button">
      <Moon size={18} aria-hidden="true" className="dark:hidden" />
      <Sun size={18} aria-hidden="true" className="hidden dark:block" />
      <span className="sr-only dark:hidden">Switch to dark mode</span>
      <span className="sr-only hidden dark:inline">Switch to light mode</span>
    </button>
  );
}
