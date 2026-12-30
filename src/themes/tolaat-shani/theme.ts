import { defineTheme } from "../define";

// Scarlet is one color, so its two jobs are two shades of it: scarlet is what you do, coral blush is what you know.
export default defineTheme({
  name: "Tola'at Shani", description: "Scarlet silk", art: true,
  layout: 2, fill: "gradient", bar: "shine", size: "thick", page: "glow",
  light: {
    page: "#FCEBE7", card: "#FFFAF8", text: "#5E1F2C", main: "#B8323F", second: "#F5B5AC", glow: "#F8D0C9",
    words: "main", bars: "main",
    secondShades: ["#EB9489", "#F5B5AC", "#FBD2CA"], missed: "#8A2B40",
    // Missed is wine, because a red would look like done.
    adjust: { "missed-solid": "#7A2438" },
  },
  dark: {
    page: "#300F1B", card: "#4C1C2B", text: "#FFEEEA", main: "#F0777C", second: "#FFBDB2", glow: "#66202F",
    adjust: { "highlight-1-soft": "#75304A", "highlight-2-soft": "#6A2A42" },
  },
});
