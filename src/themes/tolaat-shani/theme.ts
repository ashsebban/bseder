import { defineTheme } from "../define";

// Scarlet is one color, so its two jobs are two shades of it: scarlet is what you do, coral blush is what you know.
export default defineTheme({
  name: "Tola'at Shani", description: "Scarlet silk", art: true,
  light: {
    page: "#FCEBE7", card: "#FFFAF8", text: "#5E1F2C", do: "#B8323F", know: "#F5B5AC", glow: "#F8D0C9",
    gradient: ["#EB9489", "#F5B5AC 50%", "#FBD2CA"], missed: "#8A2B40",
    // Missed is wine, because a red would look like done.
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary", "missed-solid": "#7A2438" },
  },
  dark: {
    page: "#300F1B", card: "#4C1C2B", text: "#FFEEEA", do: "#F0777C", know: "#FFBDB2", glow: "#66202F",
  },
});
