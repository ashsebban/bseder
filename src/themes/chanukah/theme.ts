import { defineTheme } from "../define";

export default defineTheme({
  name: "Chanukah", description: "Royal sapphire and miraculous golden light", art: true, counter: true, // candles
  // Gold dark enough to show as a thin line on white turns orange, so by day thin things and checkmarks are sapphire.
  light: {
    page: "#DCE8FF", card: "#FFFFFF", text: "#142A66", do: "#1F4FD0", know: "#EFD59B",
    gradient: ["#DFC081", "#F0DBAA 50%", "#FCF4DE"],
    tile: { background: "linear-gradient(165deg, #FBF0D2, #F3DFB2)", picture: "#1F4FD0" },
    change: { progress: "#2C4C9E", "card-soft": "#EFF5FF", border: "#D3E0F7", info: "#2C4C9E", success: "#2C4C9E", "success-solid": "#2C4C9E", "success-soft": "#E4EDFF", "highlight-2": "#2C4C9E", holiday: "info-solid", "on-holiday": "#142A66", "on-nav": "#142A66" },
  },
  dark: {
    page: "#081450", card: "#14277E", text: "#FFFFFF", do: "#8FB6FF", know: "#FBE8BE",
    gradient: ["#E3BE77", "#F6DFAE 50%", "#FFF8E4"],
    tile: { background: "linear-gradient(165deg, #3F62DA, #233DA8 60%, #1A2F8C)", picture: "#FBE8BE" },
    change: { border: "#3A52B4", "highlight-1-soft": "#2843A8", "highlight-2-soft": "#213A98", holiday: "info-solid", "on-holiday": "#1A1F4A", "on-nav": "#1A1F4A" },
  },
});
