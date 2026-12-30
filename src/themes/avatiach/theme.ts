import { defineTheme } from "../define";

// A cold slice of watermelon: the red is what you do, the rind is what you know. The buttons are slices.
// The bars stay green, because red ones would look like missed.
export default defineTheme({
  name: "Avatiach", description: "Watermelon in the shade", art: true, plus: true, counter: true, tip: true, // slices
  layout: 2, button: "rind", add: "ring", shape: "circle", tick: "picture", page: "glow",
  light: {
    page: "#FDF0EE", card: "#FFFCFB", text: "#4C1C2A", main: "#C93349", second: "#B5DDA8", glow: "#E2F0D9",
    bars: "#459A5B",
  },
  dark: {
    page: "#33101F", card: "#501C31", text: "#FFF1EC", main: "#FF8C8E", second: "#ACE3A4", glow: "#6E2340", // the inside of the melon: at night a dark green page looked like a swamp
    adjust: { "highlight-1-soft": "#74304A", "highlight-2-soft": "#662842", border: "#70334A" },
  },
});
