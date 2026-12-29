import { defineTheme } from "../define";

// Mint and lemon: the mint is what you do, the lemon is what you know.
export default defineTheme({
  name: "Limonana", description: "Frozen mint lemonade", art: true,
  light: {
    page: "#EEF8EC", card: "#FDFFFB", text: "#12402F", do: "#1B7852", know: "#F4E58A", glow: "#F4F6CF",
    gradient: ["#EDD95F", "#F4E58A 50%", "#FBF4C4"],
    tile: { background: "linear-gradient(165deg, #FBF4C4, #F4E58A)", picture: "#1B7852" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#0B2A22", card: "#174539", text: "#EFFBF3", do: "#7DDDB0", know: "#F6E88C", glow: "#205A46",
    gradient: ["#EED75E", "#F6E88C 50%", "#FCF5C4"],
  },
});
