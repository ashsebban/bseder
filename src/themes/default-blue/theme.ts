import { defineTheme } from "../define";

// The first one people see. Very basic on purpose: one color, blue, for everything. No second color, no picture, no counter.
export default defineTheme({
  name: "Default Blue", description: "Classic everyday appearance",
  light: { page: "#F5F7FA", card: "#FFFFFF", text: "#172033", do: "#2563EB" },
  dark: { page: "#101827", card: "#1C293D", text: "#EAF0FA", do: "#6198FF" },
});
