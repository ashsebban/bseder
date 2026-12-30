import { defineTheme } from "../define";

// The four species. The esrog is what you do and the leaves are what you know: green with a yellow second is Limonana.
// By day thin things are hadas green, because thin yellow disappears.
export default defineTheme({
  name: "Arba Minim", description: "The market before Sukkos: lulavim, esrogim, hadassim and aravos", art: "moves", counter: true, pair: true, // esrogim
  layout: 2, tick: "both",
  light: {
    page: "#FCF9E1", card: "#FFFFFA", text: "#173F2B", main: "#F6D93F", second: "#C3E2A2",
    tile: { background: "linear-gradient(#D6EBBD, #D6EBBD)", picture: "#1E7D45" },
    words: "#17633A", bars: "#5DAE55",
    adjust: { link: "#17633A", "success-solid": "#A5D27E", "success-soft": "#EDF6DF", border: "#E9E5BE" },
  },
  // The same market at night: hadas green, clear and deep, with the esrog glowing.
  dark: {
    page: "#062A22", card: "#0F4537", text: "#F6FBEF", main: "#F9E164", second: "#A3DD94",
    tile: { background: "linear-gradient(#1B614C, #1B614C)", picture: "#FBE88C" },
    adjust: { border: "#205C4A", "highlight-1-soft": "#1C5E4A", "highlight-2-soft": "#185343" },
  },
});
