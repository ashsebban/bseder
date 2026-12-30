import { defineTheme } from "../define";

// Jerusalem is fire: white stone in the light of it, and flames that go from gold to apricot. Soft fire: hot orange, brick red and strong
// yellow next to navy were tiring to look at, so the night is the violet just after sunset, which goes with it.
export default defineTheme({
  name: "Jerusalem", description: "City of fire · golden stone and the flame on the mizbeach", art: "moves", counter: true, // flames
  layout: 2, button: "gradient", fill: "gradient", bar: "blend", size: "thick", tick: "picture",
  light: {
    page: "#FDF4E4", card: "#FFFEFB", text: "#52334A", main: "#FFC777", second: "#FFE2A6",
    mainShades: ["#FFDC94", "#FFC777", "#FDB068"],
    secondShades: ["#FFD488", "#FFE2A6", "#FFF0CC"],
    tile: { background: "linear-gradient(165deg, #FFE7B4, #FFD08C)", picture: "#9A4524" },
    missed: "#B98AA6",
    words: "#A34A22", bars: "#F6AE52",
    adjust: { link: "#A34A22", "success-solid": "#F9C370", "success-soft": "#FFF3DC", "highlight-1-soft": "#FFEACB", "highlight-2-soft": "#FFF1D6", border: "#F3E3C8" },
  },
  dark: {
    page: "#21173F", card: "#382A5E", text: "#FFF5E8", main: "#FFC078", second: "#FFDC9C",
    mainShades: ["#FFDA98", "#FFC078", "#FFA765"],
    secondShades: ["#FFC987", "#FFDC9C", "#FFEEC8"],
    tile: { background: "linear-gradient(165deg, #7A4A80, #533B78)", picture: "#FFDFA8" },
    missed: "#7A4A78",
    adjust: { progress: "#FFC078", border: "#54427E", "highlight-1-soft": "#523C78", "highlight-2-soft": "#493670" },
  },
});
