import { defineTheme } from "../define";

// A king's robe: the velvet is what you do, the gold thread is what you know.
export default defineTheme({
  name: "Malchus", description: "Royal velvet and gold thread", art: true, counter: true, // crowns
  layout: 2, add: "ring", shape: "circle", fill: "gradient", tick: "picture", card: "edge",
  light: {
    page: "#EDE8F5", card: "#FCFAFF", text: "#33244E", main: "#5D3A8C", second: "#F6D894",
    words: "main", bars: "#E3B552",
    secondShades: ["#EFC06B", "#F6D894", "#FCEBC4"],
  },
  dark: {
    page: "#171030", card: "#2B204C", text: "#F6F1FF", main: "#A98CE4", second: "#F6D691",
    secondShades: ["#F0BE68", "#F6D691", "#FFEBC2"], bars: "#EFC36C",
  },
});
