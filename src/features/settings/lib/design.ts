import { FINISH_ATTRIBUTES, TOUCHES, type Theme } from "../../../themes/define";
import { cssColors, themeTokens } from "./theme-tokens";

/** What a design puts on the page: names such as data-button="rind", and the values its styles use. An empty one is taken off. */
export function designOf(theme: Theme, dark: boolean): { names: Record<string, string | undefined>; values: Record<string, string | undefined> } {
  const mode = dark ? "dark" : "light", colors = cssColors(themeTokens(theme[mode], dark, theme.change?.[mode], theme.know?.[mode], theme.behind?.[mode]), dark);
  return {
    names: { "data-color-roles": "balanced", "data-appearance": mode, "data-theme": theme.name.toLowerCase(), "data-theme-art": theme.art && "custom", ...Object.fromEntries(FINISH_ATTRIBUTES.map(part => [`data-${part}`, theme.finishes[part]])), "data-blend": theme.touches?.[mode]["--page-blend"] && "on" },
    values: { ...Object.fromEntries(Object.entries(colors).map(([name, value]) => [`--color-${name}`, value])), ...Object.fromEntries(TOUCHES.map(name => [name, theme.touches?.[mode][name]])) },
  };
}
