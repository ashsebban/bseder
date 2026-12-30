import { defineTheme } from "../define";

// The first one people see. Very basic on purpose: one color, blue, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Blue", description: "Classic everyday appearance",
  layout: 1,
  light: { page: "#F5F7FA", card: "#FFFFFF", text: "#172033", main: "#2563EB" },
  dark: { page: "#101827", card: "#1C293D", text: "#EAF0FA", main: "#6198FF" },
});
