import { defineTheme } from "../define";

// Royal purple is one color, so its two jobs are two shades of it: deep purple is what you do, orchid is what you know. In the header is the
// carriage of Shlomo HaMelech, with its seat of argaman. A progress bar and the + are its cushion. The metal is silver: gold is Havdalah's.
export default defineTheme({
  name: "Argaman", description: "Royal purple, for a king's carriage", art: true, plus: true, counter: true, // a throne, a robe and the shell it comes from
  layout: 2, add: "picture", bar: "picture", size: "thick",
  light: {
    page: "#F6EAF7", card: "#FEFAFE", text: "#4A2A58", main: "#84397E", second: "#E2B4DC",
    words: "main", bars: "main",
  },
  dark: {
    page: "#26112E", card: "#3D2148", text: "#FAEDFB", main: "#CE8FD6", second: "#F2C6EE",
  },
});
