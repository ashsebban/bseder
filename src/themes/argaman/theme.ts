import { defineTheme } from "../define";

// Royal purple is one color, so its two jobs are two shades of it: deep purple is what you do, orchid is what you know. In the header is the
// carriage of Shlomo HaMelech, with its seat of argaman. A progress bar and the + are its cushion. Its pillars are silver and its trimmings are gold, as
// in the pasuk. The purple is richer and bluer than the wine of Kiddush, and stronger than the lavender of Havdalah.
export default defineTheme({
  name: "Argaman", description: "Royal purple, for a king's carriage", art: true, plus: true, counter: true, // the royal seat
  layout: 2, add: "picture", bar: "picture", size: "thick",
  light: {
    page: "#F5E9FA", card: "#FEFAFF", text: "#43215A", main: "#852A9E", second: "#E4B4EE",
    words: "main", bars: "main",
  },
  dark: {
    page: "#210C32", card: "#3A1C51", text: "#FBEEFF", main: "#D284EC", second: "#F1C5FA",
  },
});
