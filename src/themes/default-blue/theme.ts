import { defineTheme } from "../define";

// The first one people see. Clean and simple on purpose: no picture and no counter.
export default defineTheme({
  name: "Default Blue", description: "Classic everyday appearance",
  light: {
    page: "#F3F6FB", card: "#FFFFFF", text: "#14203A", do: "#2563EB", know: "#2CC8D0",
    change: { "card-soft": "#EEF3FB", "highlight-2-soft": "#D3F4F6", holiday: "#C6F0F3" },
  },
  dark: {
    page: "#0E1424", card: "#19233B", text: "#F1F5FD", do: "#5B94FF", know: "#4FD8E0", missed: "#B4475A",
    change: { "highlight-2-soft": "#0D4C5A", "info-soft": "#0D4050", holiday: "#0F5363" },
  },
});
