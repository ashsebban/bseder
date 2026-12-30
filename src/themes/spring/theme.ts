import { defineTheme } from "../define";

// The lake in Nissan: new leaves are what you do, blossoms are what you know. The checkmarks are blossoms and bluebirds, taking turns, and
// a progress bar is a branch coming into bloom. Every other flower theme is pink with a little green, so this one is green with a little pink.
export default defineTheme({
  name: "Spring", description: "New leaves and first blossoms", art: true, counter: true, pair: true, // blossoms and bluebirds
  layout: 2, shape: "leaf", bar: "picture", size: "thick", tick: "both", corners: "round",
  light: {
    page: "#F8FBF1", card: "#FFFFFD", text: "#2C4636", main: "#A8DB88", second: "#FFCADB", blend: ["#D8F0E4", "#F8FBF1", "#FFE1EA"],
    words: "#35733F", bars: "#7DBD73",
    adjust: { link: "#35733F", "highlight-1-soft": "#E0F1DC", "highlight-2-soft": "#FFE6EE", border: "#DCEBD8" },
  },
  dark: {
    page: "#11283E", card: "#1D3F57", text: "#F4FBF3", main: "#A9DD92", second: "#FFBAD2",
    bars: "#7DBF77",
    adjust: { "highlight-1-soft": "#2B5A66", "highlight-2-soft": "#4B3B68", border: "#345970" },
  },
});
