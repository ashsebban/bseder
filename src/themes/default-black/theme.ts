import { defineTheme } from "../define";

// Very basic on purpose: one color, black, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Black", description: "Classic everyday appearance",
  layout: 1,
  light: { page: "#F5F5F5", card: "#FFFFFF", text: "#171717", main: "#222222" },
  dark: { page: "#101010", card: "#202020", text: "#F5F5F5", main: "#F0F0F0" },
});
