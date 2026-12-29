import { defineTheme } from "../define";

// The lake in Cheshvan: the maple is what you do, the golden leaves are what you know.
export default defineTheme({
  name: "Autumn", description: "Maple and golden leaves", art: true,
  light: {
    page: "#FCF0E6", card: "#FFFDFA", text: "#54241C", do: "#B53D29", know: "#F6D190", glow: "#F8DEC4",
    gradient: ["#EFB863", "#F6D190 50%", "#FCE7C0"],
    tile: { background: "linear-gradient(165deg, #FCE7C0, #F6D190)", picture: "#B53D29" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#291527", card: "#43253B", text: "#FFEFE6", do: "#F28E70", know: "#FFD48E", glow: "#5E2C3C",
    gradient: ["#F4B95F", "#FFD48E 50%", "#FFE9BE"],
  },
});
