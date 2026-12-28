export type ThemeInterface = "CLAIR" | "SOMBRE" | "SYSTEME";

const CLE_THEME = "cantine-theme-prefere";

export function appliquerThemeInterface(theme: ThemeInterface): void {
  if (typeof window === "undefined") return;
  const sombre =
    theme === "SOMBRE" ||
    (theme === "SYSTEME" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = sombre ? "SOMBRE" : "CLAIR";
  window.localStorage.setItem(CLE_THEME, theme);
}

export function synchroniserThemeInterface(): () => void {
  if (typeof window === "undefined") return () => undefined;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const actualiser = () => {
    const enregistre = window.localStorage.getItem(CLE_THEME);
    const theme: ThemeInterface =
      enregistre === "CLAIR" || enregistre === "SOMBRE" ? enregistre : "SYSTEME";
    appliquerThemeInterface(theme);
  };
  actualiser();
  media.addEventListener("change", actualiser);
  return () => media.removeEventListener("change", actualiser);
}
