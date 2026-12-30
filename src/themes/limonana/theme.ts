import { defineTheme } from "../define";

// Mint and lemon: the mint is what you do, the lemon is what you know.
export default defineTheme({
  name: "Limonana", description: "Frozen mint lemonade", art: true, tip: true,
  layout: 2, fill: "gradient", page: "glow",
  light: {
    page: "#EEF8EC", card: "#FDFFFB", text: "#12402F", main: "#1B7852", second: "#F4E58A", glow: "#F4F6CF",
    words: "main", bars: "main",
    secondShades: ["#EDD95F", "#F4E58A", "#FBF4C4"],
  },
  dark: {
    page: "#0B2A22", card: "#174539", text: "#EFFBF3", main: "#7DDDB0", second: "#F6E88C", glow: "#205A46",
    secondShades: ["#EED75E", "#F6E88C", "#FCF5C4"],
  },
});
