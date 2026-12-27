import { defineTheme } from "../define";

// The Seder table: the wine is what you do, the matza is what you know. By day thin things are wine, because thin gold turns brown.
export default defineTheme({
  name: "Matza", description: "Wine and golden matza at the Seder", art: true, counter: true, // round matzos
  light: {
    page: "#FBF1EC", card: "#FFFDFB", text: "#4C1632", do: "#A3204F", know: "#F8D892",
    gradient: ["#F3C36F", "#F8D892 50%", "#FDEDC4"],
    tile: { background: "linear-gradient(165deg, #FDEBC2, #F8D592)", picture: "#A3204F" },
    change: { progress: "#A3204F", info: "#861A45", success: "#861A45", "success-solid": "#861A45", "success-soft": "#FBE4EA", "highlight-2": "#861A45", border: "#F0DCD8" },
  },
  // The same table at night, under a deep violet-blue sky.
  dark: {
    page: "#191846", card: "#2B2965", text: "#FFF6EA", do: "#FF8FB2", know: "#FFDD96",
    gradient: ["#F6C670", "#FFDD96 50%", "#FFF0CC"],
    tile: { background: "linear-gradient(165deg, #8A3A78, #5B2F78 60%, #41307A)", picture: "#FFDD96" },
    change: { border: "#403E86", "highlight-1-soft": "#4A2F74", "highlight-2-soft": "#3D3A82" },
  },
});
