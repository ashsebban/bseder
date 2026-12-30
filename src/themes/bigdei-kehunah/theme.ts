import { defineTheme } from "../define";

// White linen and techelet, like the hem of the me'il. Gold is only in the bells: next to this much blue, more of it looked like a sports team.
export default defineTheme({
  name: "Bigdei Kehunah", description: "White linen, techelet and golden bells", art: true, counter: true, pair: true, tip: true, // bells and pomegranates
  layout: 2, tick: "both", page: "glow",
  light: {
    page: "#FAF7F0", card: "#FFFFFF", text: "#17325A", main: "#2358A8", second: "#C9DCF5", glow: "#E4EDF8",
    words: "main", bars: "main",
    adjust: { border: "#E4E3E0" },
  },
  dark: { page: "#0F2347", card: "#1D3866", text: "#F2F7FF", main: "#8FBAF2", second: "#D6E6FC", glow: "#244880" },
});
