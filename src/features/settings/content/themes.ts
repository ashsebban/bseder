// The themes: six colors for light and six for dark, in the order [page, card, primary, highlight 1, text, highlight 2].
// `change` holds the few places a theme differs from the template in lib/theme-tokens.ts (see docs/DESIGN.md).
// `art` themes have their own pictures in app/*.css.
import type { BaseColors, Overrides } from "../lib/theme-tokens";

export type Theme = { name: string; description: string; light: BaseColors; dark: BaseColors; art?: true; change?: { light?: Overrides; dark?: Overrides } };
export type Collection = { name: string; description: string; themes: Theme[] };

export const catalog: Collection[] = [
  {
    name: "Essentials", description: "Clean everyday design", themes: [
      { name: "Default Blue", description: "Classic everyday appearance",
        light: ["#F5F7FA", "#FFFFFF", "#2563EB", "#E8F0FE", "#172033", "#0E7490"],
        dark: ["#101827", "#1C293D", "#6198FF", "#263B59", "#EAF0FA", "#5CC8DB"] },
      { name: "Default Green", description: "Classic everyday appearance",
        light: ["#F5F8F6", "#FFFFFF", "#16834B", "#E5F3E9", "#192B22", "#A16207"],
        dark: ["#101D17", "#1C2C23", "#4BC982", "#264634", "#E8F3EC", "#E2B85A"] },
      { name: "Default Purple", description: "Classic everyday appearance",
        light: ["#F7F5FA", "#FFFFFF", "#7C3AED", "#F0E8FC", "#292035", "#BE3A78"],
        dark: ["#191322", "#292036", "#AD85F5", "#3B2B53", "#F1EBFA", "#F08DB8"] },
      { name: "Default Black", description: "Classic everyday appearance",
        light: ["#F5F5F5", "#FFFFFF", "#222222", "#EAEAEA", "#171717", "#222222"],
        dark: ["#101010", "#202020", "#F0F0F0", "#353535", "#F5F5F5", "#F0F0F0"] },
    ],
  },
  {
    name: "Sacred Colors", description: "Sacred dyes and royal splendor", themes: [
      { name: "Techelet", description: "Celestial silk", art: true,
        light: ["#E0EAFB", "#EFF4FF", "#4269B4", "#93B8EC", "#293E6C", "#8BB9E7"],
        dark: ["#111D38", "#202F50", "#91B6F4", "#6FA2E8", "#E8F0FF", "#C4DDFB"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Argaman", description: "Imperial amethyst and reddish royal purple", art: true,
        light: ["#EEE2F5", "#F8EFFA", "#80457F", "#D6A6CE", "#4E305F", "#B6A0DE"],
        dark: ["#231329", "#39213F", "#C99DDB", "#C17EA9", "#F5E6F9", "#A89BDD"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Tola'at Shani", description: "Sacred scarlet silk", art: true,
        light: ["#F7E5E3", "#FFF2EF", "#B43B43", "#EBA49C", "#652B35", "#D2A38B"],
        dark: ["#2A101A", "#401D28", "#E47779", "#C34A53", "#FCE7E5", "#E2B09B"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Malchus", description: "Imperial velvet and antique gold", art: true,
        light: ["#E9E5F0", "#F6F1F7", "#62417F", "#D6B25A", "#392B4B", "#963E53"],
        dark: ["#171426", "#292039", "#9978C4", "#D9B866", "#F2E8F6", "#A94660"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
    ],
  },
  {
    name: "Mishkan", description: "Sacred craftsmanship and splendor", themes: [
      { name: "Precious Metals", description: "Brushed gold, silver and copper", art: true,
        light: ["#F5EAD3", "#FFF8EA", "#A77B32", "#D5DCE5", "#59452E", "#C58A68"],
        dark: ["#1D1C23", "#302D35", "#E8C77D", "#C7D1E0", "#FFF1D9", "#D19777"],
        change: {
          light: { nav: "label-2", progress: "label-2" },
          dark: { nav: "label-2", progress: "label-2" },
        } },
      { name: "Atzei Shittim", description: "Golden acacia and midnight woodwork", art: true,
        light: ["#F0DFC4", "#FFF6E8", "#986333", "#DAB582", "#65432D", "#C68A49"],
        dark: ["#241710", "#40291E", "#E2B37B", "#B87950", "#F5E5CF", "#C58C55"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Choshen", description: "Opalescent and royal gemstones", art: true,
        light: ["#EEE7F5", "#FFFAFD", "#7955A5", "#B6DFD9", "#48375F", "#E8B0CA"],
        dark: ["#17152C", "#29243E", "#B69AE9", "#55C4AC", "#F8EDF9", "#EAC17B"],
        change: {
          light: { nav: "label-2", progress: "label-2" },
          dark: { nav: "label-2", progress: "label-2" },
        } },
      { name: "Bigdei Kehunah", description: "White linen and the blue Me’il", art: true,
        light: ["#F3F0E8", "#FFFFFF", "#285A98", "#E3C78C", "#34435B", "#A43D50"],
        dark: ["#142B55", "#203D6B", "#E6C581", "#80B1E8", "#FFF7E7", "#C45B79"],
        change: {
          light: { nav: "label-1" },
          dark: { nav: "label-1" },
        } },
    ],
  },
  {
    name: "Shabbos", description: "Warmth and holiness", themes: [
      { name: "Kiddush", description: "Merlot velvet, polished silver and champagne gold", art: true,
        light: ["#F6EEF3", "#FFF8FB", "#7C2F57", "#C9CFDA", "#45243F", "#DDBD81"],
        dark: ["#1E1223", "#322036", "#D08AAF", "#D4D9E6", "#F8EBF1", "#E4C483"],
        change: {
          light: { nav: "label-2", "on-nav": "#000000", "success-solid": "#565E72", "success-soft": "#E6E9F0", "warning-solid": "#B0602A", "warning-soft": "#FBE6D6", "missed-solid": "#A8324A", "missed-soft": "#F8E1E6" },
          dark: { nav: "label-2", "success-solid": "#D4D9E6", "success-soft": "#2E2A3A", "warning-solid": "#F0A060", "warning-soft": "#47301F", "missed-solid": "#F08AA0", "missed-soft": "#4A1F33" },
        } },
      { name: "Havdalah", description: "Lavender besamim and sacred flame", art: true,
        light: ["#EFE6F6", "#F5EDF9", "#79549D", "#D3AD91", "#50365F", "#D3AD91"],
        dark: ["#190D32", "#302047", "#B49AEF", "#F58B63", "#F5E9FF", "#F6D28C"],
        change: {
          light: { nav: "label-1", progress: "label-1", link: "#664784", "on-nav": "#000000", "success-solid": "#7A5418", "success-soft": "#F6E6C4", "warning-solid": "#B0582F", "warning-soft": "#FBE6DA", "missed-solid": "#A03A5C", "missed-soft": "#F6E1EA" },
          dark: { nav: "label-2", progress: "label-2", "success-solid": "#F6D28C", "success-soft": "#3E3048", "warning-solid": "#F58B63", "warning-soft": "#45233A", "missed-solid": "#E58AA6", "missed-soft": "#47213F" },
        } },
      { name: "Shabbos Candles", description: "Sun-warmed silver and ivory by day, a home filled with candlelight by night", art: true,
        light: ["#F9EEDB", "#FFFCF5", "#E1E1D9", "#F2E3C4", "#514A42", "#DCB969"],
        dark: ["#3F3440", "#352D39", "#FFE0A8", "#51434F", "#FFF5E6", "#FFD28B"],
        change: {
          light: { nav: "label-1", progress: "label-2", "text-quiet": "#716554", link: "#62533C", "success-solid": "#F5DDA7", "success-soft": "#FAEFD6" },
          dark: { nav: "label-1", progress: "label-2", "text-quiet": "#DCCEC5", "on-primary": "#362C36", "progress-track": "#544650", "on-nav": "#FFE5B3", "success-solid": "#FFE0A3", "success-soft": "#4F3E3C" },
        } },
      { name: "Challah", description: "Friday kitchen · golden braids, honey wood and blue tiles", art: true,
        light: ["#F8EEDC", "#FFFAF1", "#8F5A26", "#E3A64F", "#4A3523", "#8EAFCD"],
        dark: ["#15223A", "#1E2F49", "#DDA35E", "#E3A64F", "#FFF1DC", "#9DBBDA"],
        change: {
          light: { nav: "label-2", progress: "label-1", "text-quiet": "#615142", link: "#784C20", "on-nav": "#000000", "success-solid": "#7A4A1C", "success-soft": "#F6E3C2", "warning-solid": "#A86A1E", "warning-soft": "#F9E9D1", "missed-solid": "#B0582F", "missed-soft": "#E4ECF3" },
          dark: { nav: "label-2", progress: "label-1", "on-primary": "#15223A", "on-selected": "#15223A", "success-solid": "#DDA35E", "success-soft": "#3A2E22", "warning-solid": "#E2964A", "warning-soft": "#45351F", "missed-solid": "#E58C68", "missed-soft": "#2C4566" },
        } },
    ],
  },
  {
    name: "Chagim", description: "The Jewish year", themes: [
      { name: "Apple & Honey", description: "Apple red and honey", art: true,
        light: ["#FFF3DB", "#FFFAEF", "#B5444D", "#E8BA62", "#743039", "#F5C451"],
        dark: ["#25171C", "#3E222B", "#C44E59", "#EBC477", "#FFF0D8", "#FFCA60"],
        change: {
          light: { nav: "label-1", progress: "#D6A13F", "text-quiet": "#725132", link: "#86551E", "progress-track": "#F5E2B8", "on-nav": "#442B20", "card-soft": "#F7E7C8" },
          dark: { nav: "label-1", progress: "label-1", link: "#EBC477", "progress-track": "#78583F", "on-nav": "#442B20", "highlight-1-soft": "#50323A" },
        } },
      { name: "Sukkos", description: "Forest green and gold", art: true,
        light: ["#F0F4E8", "#FFFCF3", "#226044", "#E7CB89", "#153D2B", "#A47C4B"],
        dark: ["#0D241B", "#153D2B", "#BD994D", "#226044", "#F3E9CF", "#A47C4B"],
        change: {
          light: { nav: "label-1", progress: "#BD994D", "text-quiet": "#526B50", "on-nav": "#153D2B", "card-soft": "#E1EAD7", "highlight-1-soft": "#DCE8D6" },
          dark: { progress: "#E7CB89", link: "#DECDA6", "on-primary": "#0D241B", "progress-track": "#226044", "card-soft": "#226044", "highlight-1-soft": "#226044", "on-selected": "#0D241B" },
        } },
      { name: "Matza", description: "Rustic toasted wheat", art: true,
        light: ["#F1E4D4", "#FFF9EF", "#93633F", "#C3A17B", "#60432E", "#C3A17B"],
        dark: ["#241A15", "#3D2B21", "#BD8B60", "#D8B696", "#F3E0CA", "#D8B696"],
        change: {
          light: { progress: "label-1" },
          dark: { progress: "label-1" },
        } },
      { name: "Chanukah", description: "Royal sapphire and miraculous golden light", art: true,
        light: ["#E2ECFC", "#F0F5FF", "#365CA8", "#F0CE7E", "#233E75", "#A9C4F0"],
        dark: ["#101B38", "#1D3056", "#8DB5F5", "#F4CE79", "#E9F1FF", "#E9F1FF"],
        change: {
          light: { nav: "label-1", progress: "label-1" },
          dark: { nav: "label-1", progress: "label-1" },
        } },
    ],
  },
  {
    name: "Four Holy Cities", description: "Fire, air, earth and water", themes: [
      { name: "Jerusalem", description: "Golden sandstone / sacred embers", art: true,
        light: ["#FAF0DC", "#FFFBF2", "#D5AC50", "#F0D89A", "#70502D", "#C45A40"],
        dark: ["#191C2A", "#292D3D", "#F2CE82", "#D9AE62", "#FFF1D6", "#D65A39"],
        change: {
          light: { progress: "label-1" },
          dark: { progress: "label-1" },
        } },
      { name: "Tzfat", description: "Turquoise mountain air / cedar forest", art: true,
        light: ["#E6EFF5", "#E3E6E8", "#1767A7", "#A4C5A8", "#354957", "#299BD5"],
        dark: ["#142338", "#29394D", "#79C5FA", "#83B99A", "#E7F0FA", "#409FE0"],
        change: {
          light: { nav: "label-2", progress: "label-1" },
          dark: { nav: "label-2", progress: "label-1" },
        } },
      { name: "Chevron", description: "Ancient warm earth", art: true,
        light: ["#F2E7DD", "#FFF9F2", "#925C43", "#BBA181", "#52382C", "#BBA181"],
        dark: ["#2C201B", "#443027", "#CB987C", "#BFA780", "#F3E4D8", "#BFA780"],
        change: {
          light: { nav: "label-1", progress: "label-1" },
          dark: { nav: "label-1", progress: "label-1" },
        } },
      { name: "Tiberias", description: "Luminous lake water", art: true,
        light: ["#E5F3F4", "#F9FFFF", "#258B9F", "#8FCBC9", "#214F60", "#8FCBC9"],
        dark: ["#102C39", "#1B4351", "#75C9DE", "#84C5B8", "#E5F8FA", "#84C5B8"],
        change: {
          light: { nav: "label-1", progress: "label-1" },
          dark: { nav: "label-1", progress: "label-1" },
        } },
    ],
  },
  {
    name: "Creation", description: "From the natural world to the heavens", themes: [
      { name: "Day & Night", description: "Shemesh & Yareach — clear blue skies, radiant gold and tranquil moonstone", art: true,
        light: ["#EDF6FC", "#FFFEFC", "#246FA8", "#FFE09B", "#213C55", "#F6C04D"],
        dark: ["#172340", "#243254", "#536FA4", "#B7CAEC", "#F0F4FC", "#9DB5E5"],
        change: {
          light: { nav: "#FFE8AB", progress: "label-2", "progress-track": "#DDEDF5", "on-nav": "#213C55", "card-soft": "#E9F3FA", "highlight-1-soft": "#DCEFFA", "success-solid": "#246FA8", "success-soft": "#FFF4D7", "warning-solid": "#89601D", "warning-soft": "#FFF4D7", "missed-solid": "#5C6F89", "missed-soft": "#E7EEF5" },
          dark: { nav: "#3D547F", progress: "label-2", "text-quiet": "#BAC9E1", link: "#CEDDF7", "progress-track": "#35466A", "card-soft": "#1D2A47", "highlight-1-soft": "#2D4169", "success-solid": "#D4E3FC", "success-soft": "#2D4169", "warning-solid": "#CEDDF7", "warning-soft": "#304467", "missed-solid": "#A5B5D4", "missed-soft": "#2A354F" },
        } },
      { name: "Earth & Heaven", description: "Living woodland and luminous heavens", art: true,
        light: ["#DFEFFB", "#E5F2E5", "#477D59", "#704735", "#344C3D", "#A9D6F5"],
        dark: ["#080E1E", "#142441", "#91B9FF", "#F4F9FF", "#EDF5FF", "#DCEBFF"],
        change: {
          light: { nav: "label-2" },
          dark: { nav: "label-2" },
        } },
      { name: "Galaxy", description: "Spiral galaxies and translucent nebulae", art: true,
        light: ["#DDF3F6", "#F4EDFF", "#7952B9", "#91E1E3", "#45335F", "#EAB3E6"],
        dark: ["#0D0925", "#24183F", "#B99AFB", "#70E4DE", "#F3E9FF", "#E9A4F1"],
        change: {
          light: { nav: "label-2", progress: "label-2" },
          dark: { nav: "label-2", progress: "label-2" },
        } },
    ],
  },
  {
    name: "Bloom", description: "Romantic botanical pastels", themes: [
      { name: "Rose Garden", description: "Sissinghurst, England · Blush pink and crimson", art: true,
        light: ["#FCEEF0", "#FFFAF9", "#B62D4E", "#F3B8C5", "#552636", "#638166"],
        dark: ["#321932", "#44283E", "#E4A0AE", "#C1878D", "#F4E3E8", "#D7BC91"],
        change: {
          light: { nav: "label-1", "on-nav": "#552636", "success-solid": "#638166", "success-soft": "#E7EDE4" },
          dark: { nav: "label-1", "on-primary": "#321932", "progress-track": "#513141", "on-nav": "#321932", "on-selected": "#321932", "success-solid": "#D7BC91", "success-soft": "#513141" },
        } },
      { name: "Lavender Hills", description: "Valensole, Provence · Blush skies and violet fields", art: true,
        light: ["#F0E5F4", "#FDF8FC", "#784C98", "#D0C8E8", "#4F4365", "#708A78"],
        dark: ["#24213F", "#3D3558", "#D7B1E5", "#C1A1E7", "#EFE3F5", "#F2DAAA"],
        change: {
          light: { nav: "label-1", progress: "label-2", "text-quiet": "#5A4C6F", "on-nav": "#000000", "success-solid": "#708A78", "success-soft": "#E3EBE3" },
          dark: { nav: "label-1", progress: "label-2", "progress-track": "#52426C", "success-solid": "#F2DAAA", "success-soft": "#4B3B4C" },
        } },
      { name: "Cherry Blossom Lake", description: "Lake Kawaguchi, Japan · Sakura, Fuji and still blue water", art: true,
        light: ["#E7EAF2", "#FFF8F9", "#EDC3D4", "#DEDCEA", "#3A3650", "#A2B0CB"],
        dark: ["#1A2448", "#2B385A", "#E4B5D0", "#BDA9D0", "#F5EBF1", "#ABC4E4"],
        change: {
          light: { nav: "label-1", progress: "label-2", link: "#625771", "success-solid": "#A2B0CB", "success-soft": "#E6EAF2" },
          dark: { nav: "label-1", progress: "label-2", "text-quiet": "#D6D3E6", "on-primary": "#1A2448", "progress-track": "#4B567E", "on-nav": "#1A2448", "on-selected": "#1A2448", "success-solid": "#ABC4E4", "success-soft": "#3B496B" },
        } },
      { name: "Tulip Fields", description: "Pink and apricot tulips in spring; a moonlit Dutch blue hour", art: true,
        light: ["#FFFAF8", "#FFFDFC", "#F3ABC4", "#FAD8C7", "#4D3340", "#FAE5A0"],
        dark: ["#1C2644", "#2B385F", "#F6B5CB", "#FFD0BD", "#FFF2F5", "#F7D896"],
        change: {
          light: { nav: "label-1", progress: "#DB799F", link: "#A64170", "on-nav": "#78434D", "card-soft": "#F9EEEC", "highlight-1-soft": "#FBE6EE", "success-solid": "#FAE5A0", "success-soft": "#FFF3D3" },
          dark: { nav: "#43476D", progress: "#EEA1C6", "text-quiet": "#CBD0E5", link: "#FFBFD6", "on-primary": "#422A40", "progress-track": "#435174", "on-nav": "#FFD0BD", "highlight-1-soft": "#454166", "on-selected": "#422A40", "success-solid": "#F7D896", "success-soft": "#514A43" },
        } },
    ],
  },
  {
    name: "Israeli Summer", description: "Sunny Mediterranean nostalgia", themes: [
      { name: "Avatiach", description: "Watermelon pink and green", art: true,
        light: ["#F9DDE4", "#FFF4F6", "#C82E42", "#42674A", "#633044", "#C93C56"],
        dark: ["#192D23", "#2D4035", "#FF8976", "#A9CD94", "#F8DCE6", "#C93C56"],
        change: {
          light: { nav: "#E99BB0", progress: "#91BC83", selected: "#B94B70", "text-quiet": "#80524E", "progress-track": "#F6DDD6", "on-nav": "#633044", "card-soft": "#EAF3E4", "highlight-1-soft": "#FFDCD5" },
          dark: { nav: "#E99BB0", progress: "label-1", selected: "#D96B92", "text-quiet": "#C4D6CA", "on-primary": "#351524", "progress-track": "#33554A", "on-nav": "#492333", "card-soft": "#2A4B3B", "highlight-1-soft": "#4A3330", "on-selected": "#351524" },
        } },
      { name: "Sababa", description: "Sand, coastal blue and gold", art: true,
        light: ["#F8EBD2", "#FFFAEE", "#3D789F", "#F3D38D", "#294D69", "#EF9953"],
        dark: ["#152C43", "#223E58", "#F1C36C", "#F1C36C", "#FFF0D1", "#EF9953"],
        change: {
          light: { nav: "label-1", progress: "#DDB050", "text-quiet": "#6B6252", link: "#336586", "progress-track": "#EFE3CC", "on-nav": "#294D69", "card-soft": "#D4E5EE", "highlight-1-soft": "#D4E5EE" },
          dark: { "on-primary": "#20394D", "progress-track": "#2A4A62", "card-soft": "#345570", "highlight-1-soft": "#345570", "on-selected": "#20394D" },
        } },
      { name: "Limonana", description: "Fresh mint and sunny lemon", art: true,
        light: ["#D9F5E5", "#EAF8EB", "#287E65", "#F5E46C", "#235649", "#A4DDCB"],
        dark: ["#102D28", "#21483D", "#7BD9B5", "#F3E67D", "#D5F4E7", "#A5DBC7"],
        change: {
          light: { nav: "label-1", progress: "label-1", link: "#226A55", "progress-track": "#DCEDE2", "on-nav": "#000000" },
          dark: { nav: "label-1", progress: "label-1", "progress-track": "#2C5447" },
        } },
      { name: "Choco B'Sakit", description: "Chocolate milk and playful blue", art: true,
        light: ["#F4E6D9", "#FFF9F1", "#895B42", "#68AEE0", "#5B3D2D", "#68AEE0"],
        dark: ["#2D1B16", "#493026", "#D5A27E", "#83C8F3", "#FBE8D7", "#83C8F3"],
        change: {
          light: { nav: "label-1", progress: "label-1", "text-quiet": "#745846", link: "#734C37", "on-nav": "#000000" },
          dark: { nav: "label-1", progress: "label-1", link: "#DCB193", "progress-track": "#5A4034" },
        } },
    ],
  },
  {
    name: "Four Seasons", description: "The changing natural world", themes: [
      { name: "Spring", description: "Blossom, sky, lake and meadow in harmony", art: true,
        light: ["#F8F4EC", "#FFFEFB", "#3B7A45", "#FFB0C3", "#3B2A2F", "#73B4AC"],
        dark: ["#172840", "#1E2F48", "#FF9AC0", "#8FBFC9", "#EEF3FF", "#6F9FBE"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Summer", description: "Sunlit gold and turquoise water", art: true,
        light: ["#FFF7E6", "#FFFFFF", "#14B3CB", "#F4A62A", "#3E2A1C", "#26CBDD"],
        dark: ["#0B2136", "#102B45", "#FFC76E", "#F5B54A", "#EAF3FA", "#6FAEDB"],
        change: {
          light: { nav: "label-2", progress: "label-2" },
          dark: { nav: "label-2", progress: "label-2" },
        } },
      { name: "Autumn", description: "Copper, maple and burgundy", art: true,
        light: ["#FFF6EC", "#FFFCF8", "#B6381B", "#FFB321", "#4A2219", "#ED5312"],
        dark: ["#1E1A28", "#2A2030", "#FFB352", "#FF7A45", "#FFF0E0", "#DC421E"],
        change: {
          light: { nav: "label-2", progress: "label-2" },
          dark: { nav: "label-2", progress: "label-2" },
        } },
      { name: "Winter", description: "Snow, silver and alpine blue", art: true,
        light: ["#F4F8FC", "#FFFFFF", "#3D6480", "#B9DCEE", "#1F3A52", "#518BAB"],
        dark: ["#0E2440", "#152C4A", "#A2CFFA", "#F2D7BD", "#EAF3FF", "#498AB0"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
    ],
  },
  {
    name: "Seven Species", description: "Grapes, olives, pomegranates, dates and golden harvest", themes: [
      { name: "Wheat & Barley", description: "Golden harvest fields", art: true,
        light: ["#FAEBC9", "#FFF9EA", "#D3A34D", "#EBD6AD", "#72502B", "#B99155"],
        dark: ["#302319", "#493725", "#F2CD83", "#E1C6A0", "#FFF1D7", "#C79B59"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Fig", description: "Pistachio, raspberry and fig purple", art: true,
        light: ["#E8F1D3", "#F8FBEF", "#B44778", "#B8D18A", "#56334F", "#EBA0B9"],
        dark: ["#301C35", "#49304D", "#F0A0C2", "#C6DD91", "#FCECF5", "#A8C779"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Vineyard", description: "Vineyard purple and silvery olive", art: true,
        light: ["#E9EDDC", "#F7F8F0", "#79479F", "#B4C28F", "#483254", "#C9ADE2"],
        dark: ["#252132", "#3B3248", "#D0A8F0", "#B8C99A", "#F5EDF9", "#8EAA70"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
      { name: "Orchard", description: "Ruby fruit and golden caramel", art: true,
        light: ["#F9E5D7", "#FFF6EB", "#BC3453", "#E2B17F", "#70373D", "#C98D56"],
        dark: ["#351820", "#502831", "#F58DA5", "#E7B47E", "#FFF0DF", "#CE925F"],
        change: {
          light: { nav: "label-1", progress: "label-2" },
          dark: { nav: "label-1", progress: "label-2" },
        } },
    ],
  },
  {
    name: "Creators Choice", description: "Personal favorites", themes: [
      { name: "Sunrise & Sunset", description: "Pastel dawn / dramatic dusk", art: true,
        light: ["#E3EDFC", "#FFF5EB", "#7664AD", "#F4B6A5", "#51436C", "#F5D18D"],
        dark: ["#25152F", "#47243E", "#EF87A6", "#F6AD60", "#FFF0E8", "#C09AE2"],
        change: {
          light: { nav: "label-2", progress: "label-1" },
          dark: { nav: "label-2", progress: "label-1" },
        } },
    ],
  },
];
export const catalogThemes = catalog.flatMap(c => c.themes);
