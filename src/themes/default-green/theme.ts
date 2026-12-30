import { defineTheme } from "../define";

// Very basic on purpose: one color, green, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Green", description: "Classic everyday appearance",
  layout: 1,
  light: { page: "#F5F8F6", card: "#FFFFFF", text: "#192B22", main: "#16834B" },
  dark: { page: "#101D17", card: "#1C2C23", text: "#E8F3EC", main: "#4BC982" },
});
