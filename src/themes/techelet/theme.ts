import { defineTheme } from "../define";

// Techelet is like the sea, the sea is like the sky, and the sky is like sapphire (Menachos 43b): sky by day, deep sea by night. In the header
// the silk is the sea, and at first light the blue string of the tzitzis shows. A progress bar and the + are its windings.
export default defineTheme({
  name: "Techelet", description: "Sea, sky and the first light", art: "moves", plus: true, counter: true, // tzitzis, sea, sky and sapphire
  layout: 2, add: "picture", bar: "picture", size: "thick",
  light: {
    page: "#D9EBFF", card: "#FFFFFF", text: "#12295C", main: "#1A4FC9", second: "#6DB8FF",
    adjust: { "card-soft": "#EEF6FF", border: "#CFE0F5", info: "#0A5AAE", "highlight-1-soft": "#D3E4FF", "highlight-2": "#0A5AAE", "on-holiday": "#0A5AAE" },
  },
  dark: {
    page: "#03182F", card: "#0A2D54", text: "#F2F9FF", main: "#3F92FF", second: "#A9E1FF",
    adjust: { "highlight-1-soft": "#14478F", "highlight-2-soft": "#0C5AA6", "info-soft": "#0F3F78" },
  },
});
