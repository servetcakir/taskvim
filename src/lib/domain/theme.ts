export type Theme = "light" | "dark";

export const themeStorageKey = "taskvim:theme";

export function resolveTheme(saved: string | null, systemPrefersDark: boolean): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return systemPrefersDark ? "dark" : "light";
}

export const themeScript = `(function(){var saved=null;try{saved=localStorage.getItem(${JSON.stringify(themeStorageKey)})}catch(e){}document.documentElement.dataset.theme=(${resolveTheme.toString()})(saved,matchMedia("(prefers-color-scheme: dark)").matches)})()`;
