import { defineTheme } from "../define";

// Air: the blue of Tzfat's doors, and the lilac mist that sits on the mountain at dawn.
export default defineTheme({
  name: "Tzfat", description: "Blue doors in the mountain air", art: true, counter: true, // blue doors
  light: {
    page: "#E9F0FC", card: "#FFFFFF", text: "#24355F", do: "#2D68C4", know: "#C6C4F7",
    gradient: ["#A9ACF2", "#C6C4F7 50%", "#E9E4FD"],
    tile: { background: "linear-gradient(165deg, #C9CDFA, #DEDFFC 55%, #F1EAFB)", picture: "#2D68C4" },
    change: { progress: "#8287E2", info: "#4A4FAE", success: "#4A4FAE", "success-solid": "#5F65C8", "highlight-2": "#4A4FAE", border: "#D7E1F3" },
  },
  dark: {
    page: "#141B45", card: "#222C63", text: "#F3F4FF", do: "#7FB4FF", know: "#CFCBFF",
    gradient: ["#A7A6F5", "#CBC8FD 50%", "#EFEBFF"],
    tile: { background: "linear-gradient(165deg, #5C64C2, #464DA0 55%, #353C82)", picture: "#DAD6FF" },
    missed: "#8A4A6B",
    change: { border: "#3C478A", "highlight-1-soft": "#2F4590", "highlight-2-soft": "#3A3F88" },
  },
});
