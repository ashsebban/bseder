import { defineTheme } from "../define";

// Techelet is like the sea, the sea is like the sky, and the sky is like the Kisei HaKavod: sky by day, deep sea by night.
export default defineTheme({
  name: "Techelet", description: "Celestial silk", art: true, counter: true, // tzitzis
  light: {
    page: "#D9EBFF", card: "#FFFFFF", text: "#12295C", do: "#1A4FC9", know: "#6DB8FF",
    change: { "card-soft": "#EEF6FF", border: "#CFE0F5", info: "#0A5AAE", "highlight-1-soft": "#D3E4FF", "highlight-2": "#0A5AAE", "on-holiday": "#0A5AAE" },
  },
  dark: {
    page: "#03182F", card: "#0A2D54", text: "#F2F9FF", do: "#3F92FF", know: "#A9E1FF",
    change: { "highlight-1-soft": "#14478F", "highlight-2-soft": "#0C5AA6", "info-soft": "#0F3F78" },
  },
});
