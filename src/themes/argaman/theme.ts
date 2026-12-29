import { defineTheme } from "../define";

// Royal purple is one color, so its two jobs are two shades of it: deep purple is what you do, orchid is what you know.
export default defineTheme({
  name: "Argaman", description: "Royal purple", art: true,
  light: {
    page: "#F6EAF7", card: "#FEFAFE", text: "#4A2A58", do: "#84397E", know: "#E2B4DC", glow: "#EBCFEE",
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#26112E", card: "#3D2148", text: "#FAEDFB", do: "#CE8FD6", know: "#F2C6EE", glow: "#54295F",
  },
});
