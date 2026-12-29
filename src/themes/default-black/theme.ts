import { defineTheme } from "../define";

// Very basic on purpose: one color, black, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Black", description: "Classic everyday appearance",
  light: { page: "#F5F5F5", card: "#FFFFFF", text: "#171717", do: "#222222" },
  dark: { page: "#101010", card: "#202020", text: "#F5F5F5", do: "#F0F0F0" },
});
