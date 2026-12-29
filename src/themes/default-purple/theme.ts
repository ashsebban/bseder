import { defineTheme } from "../define";

// Very basic on purpose: one color, purple, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Purple", description: "Classic everyday appearance",
  light: { page: "#F7F5FA", card: "#FFFFFF", text: "#292035", do: "#7C3AED" },
  dark: { page: "#191322", card: "#292036", text: "#F1EBFA", do: "#AD85F5" },
});
