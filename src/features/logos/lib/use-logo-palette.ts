import { useMemo, useSyncExternalStore } from "react";
import { useLogoChoice } from "./logo-choice";
import { logoPalette, type LogoPalette } from "./logo-colors";

// Read from the page itself, so it follows whatever paints it: a theme, light and dark, the saved colors while the app
// starts, or a theme being tried in the builder.
const NAMES = ["--color-brand", "--color-info-solid", "--color-text", "--color-surface"];
function painted() {
  const root = document.documentElement, style = getComputedStyle(root);
  return [...NAMES.map(name => "#" + style.getPropertyValue(name).trim().split(/\s+/).map(n => Math.round(Number(n)).toString(16).padStart(2, "0")).join("").toUpperCase()), root.dataset.appearance === "dark" ? "dark" : "light"].join();
}
function watch(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "data-theme", "data-appearance"] });
  return () => observer.disconnect();
}
/** The theme's colors for a logo, or nothing when it keeps its own. */
export function useLogoPalette(): LogoPalette | undefined {
  const { colors } = useLogoChoice(), theme = useSyncExternalStore(watch, painted, () => "");
  return useMemo(() => {
    const [main, second, text, card, mode] = theme.split(",");
    if (colors !== "theme" || ![main, second, text, card].every(c => /^#[0-9A-F]{6}$/.test(c ?? ""))) return undefined;
    return logoPalette({ main: main!, second: second!, text: text!, card: card!, dark: mode === "dark" });
  }, [colors, theme]);
}
