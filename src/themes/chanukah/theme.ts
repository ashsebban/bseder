import { defineTheme } from "../define";

export default defineTheme({
  name: "Chanukah", description: "Royal sapphire and miraculous golden light", art: true, plus: true, counter: true, pair: true, // candles
  // Gold dark enough to show as a thin line on white turns orange, so by day thin things and checkmarks are sapphire.
  layout: 2, add: "picture", fill: "gradient", bar: "picture", size: "thick", tick: "both",
  light: {
    page: "#DCE8FF", card: "#FFFFFF", text: "#142A66", main: "#1F4FD0", second: "#EFD59B",
    secondShades: ["#DFC081", "#F0DBAA", "#FCF4DE"],
    tile: { background: "linear-gradient(165deg, #FBF0D2, #F3DFB2)", picture: "#1F4FD0" },
    words: "#2C4C9E", bars: "#2C4C9E",
    adjust: { "card-soft": "#EFF5FF", border: "#D3E0F7", "success-soft": "#E4EDFF", holiday: "info-solid", "on-holiday": "#142A66", "on-nav": "#142A66" },
  },
  dark: {
    page: "#081450", card: "#14277E", text: "#FFFFFF", main: "#8FB6FF", second: "#FBE8BE",
    secondShades: ["#E3BE77", "#F6DFAE", "#FFF8E4"],
    tile: { background: "linear-gradient(165deg, #3F62DA, #233DA8 60%, #1A2F8C)", picture: "#FBE8BE" },
    adjust: { border: "#3A52B4", "highlight-1-soft": "#2843A8", "highlight-2-soft": "#213A98", holiday: "info-solid", "on-holiday": "#1A1F4A", "on-nav": "#1A1F4A" },
  },
});
