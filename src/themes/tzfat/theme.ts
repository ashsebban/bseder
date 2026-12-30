import { defineTheme } from "../define";

// Tzfat is air: the blue of its doors and the lilac mist that sits on the mountain at dawn. A progress bar is clouds, and the checkmarks are
// doves. The + is a door.
export default defineTheme({
  name: "Tzfat", description: "City of air · blue doors and mountain mist", art: "moves", counter: true, // blue doors
  layout: 2, shape: "arch", fill: "gradient", bar: "picture", size: "thick", tick: "picture",
  light: {
    page: "#EDF3FD", card: "#FFFFFF", text: "#24355F", main: "#2D68C4", second: "#C6C4F7", blend: ["#D3E6FB", "#F4F6FE", "#E6E0FA"],
    secondShades: ["#A9ACF2", "#C6C4F7", "#E9E4FD"],
    tile: { background: "linear-gradient(165deg, #C9CDFA, #DEDFFC 55%, #F1EAFB)", picture: "#2D68C4" },
    words: "#4A4FAE",
    adjust: { progress: "#8287E2", "success-solid": "#5F65C8", border: "#D7E1F3" },
  },
  dark: {
    page: "#141B45", card: "#222C63", text: "#F3F4FF", main: "#7FB4FF", second: "#CFCBFF",
    secondShades: ["#A7A6F5", "#CBC8FD", "#EFEBFF"],
    tile: { background: "linear-gradient(165deg, #5C64C2, #464DA0 55%, #353C82)", picture: "#DAD6FF" },
    missed: "#8A4A6B",
    adjust: { border: "#3C478A", "highlight-1-soft": "#2F4590", "highlight-2-soft": "#3A3F88" },
  },
});
