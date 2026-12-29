import { defineTheme } from "../define";

// A king's robe: the velvet is what you do, the gold thread is what you know.
export default defineTheme({
  name: "Malchus", description: "Royal velvet and gold thread", art: true,
  light: {
    page: "#EDE8F5", card: "#FCFAFF", text: "#33244E", do: "#5D3A8C", know: "#F6D894", glow: "#DDD0EE",
    gradient: ["#EFC06B", "#F6D894 50%", "#FCEBC4"],
    tile: { background: "linear-gradient(165deg, #FCEBC4, #F6D894)", picture: "#5D3A8C" },
    change: { progress: "primary", info: "primary", success: "primary", "success-solid": "primary", "highlight-2": "primary" },
  },
  dark: {
    page: "#171030", card: "#2B204C", text: "#F6F1FF", do: "#A98CE4", know: "#F6D691", glow: "#3C2563",
    gradient: ["#F0BE68", "#F6D691 50%", "#FFEBC2"],
  },
});
