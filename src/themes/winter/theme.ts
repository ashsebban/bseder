import { defineTheme } from "../define";

// The lake in Teves: snow on the buttons, and deep ice for what you know. The checkmarks are snowflakes and snowmen, taking turns, and
// a progress bar is a scarf being knitted, in the pink of the snowman's scarf and the skates on the tree.
export default defineTheme({
  name: "Winter", description: "Snow and blue ice", art: "moves", plus: "bare", counter: true, pair: true, tip: true, // snowflakes and snowmen
  layout: 5, add: "picture", shape: "circle", fill: "gradient", bar: "picture", size: "thick", tick: "both", card: "fade",
  light: { page: "#F1F6FB", card: "#FFFFFF", text: "#1E3850", main: "#3B6A94", second: "#BCDDF0", glow: "#DCEBF6" },
  dark: { page: "#0E1F39", card: "#1B3759", text: "#F1F8FF", main: "#9BCCFF", second: "#C4E0FD", glow: "#2B4A70" },
});
