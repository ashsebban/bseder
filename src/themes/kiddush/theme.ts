import { defineTheme } from "../define";

// The Kiddush cup: the wine is what you do, the silver is what you know. By day thin things are wine, because thin silver disappears.
export default defineTheme({
  name: "Kiddush", description: "Merlot velvet and polished silver", art: true, counter: true,
  light: {
    glow: "#F9D9E7", page: "#F4E4EC", card: "#FFFAFC", text: "#45243F", do: "#7C2F57", know: "#D9DEE8",
    gradient: ["#BCC4D2", "#F4F6FB 48%", "#C9CFDA"],
    tile: { background: "linear-gradient(150deg, #C9CFDB, #F4F6FB 48%, #D3D8E2)", picture: "#7C2F57" },
    change: { progress: "#7C2F57", info: "#7C2F57", success: "#7C2F57", "success-solid": "#D9DEE8", "success-soft": "#F6E3EC", "highlight-2": "#7C2F57", border: "#E8D3DF" },
  },
  dark: {
    glow: "#5C3150", page: "#28122A", card: "#3E2140", text: "#F8EBF1", do: "#D08AAF", know: "#DFE3EC",
    gradient: ["#BCC4D2", "#F4F6FB 48%", "#C9CFDA"],
    tile: { background: "linear-gradient(165deg, #8A3A62, #6B2A4D 60%, #54243F)", picture: "#E6E9F1" },
    change: { border: "#5A3459" },
  },
});
