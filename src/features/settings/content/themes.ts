// Every theme, in the order people see them. One with a folder in src/themes is imported here. The rest are still written out below
// as six colors, in the order [page, card, primary, highlight 1, text, highlight 2], until they get a folder and a second color.
import appleHoney from "../../../themes/apple-honey/theme";
import argaman from "../../../themes/argaman/theme";
import atzeiShittim from "../../../themes/atzei-shittim/theme";
import autumn from "../../../themes/autumn/theme";
import avatiach from "../../../themes/avatiach/theme";
import bigdeiKehunah from "../../../themes/bigdei-kehunah/theme";
import challah from "../../../themes/challah/theme";
import chanukah from "../../../themes/chanukah/theme";
import cherryBlossomLake from "../../../themes/cherry-blossom-lake/theme";
import chevron from "../../../themes/chevron/theme";
import chocoBsakit from "../../../themes/choco-bsakit/theme";
import choshen from "../../../themes/choshen/theme";
import dayNight from "../../../themes/day-night/theme";
import defaultBlack from "../../../themes/default-black/theme";
import defaultBlue from "../../../themes/default-blue/theme";
import defaultGreen from "../../../themes/default-green/theme";
import defaultPurple from "../../../themes/default-purple/theme";
import earthHeaven from "../../../themes/earth-heaven/theme";
import fig from "../../../themes/fig/theme";
import galaxy from "../../../themes/galaxy/theme";
import havdalah from "../../../themes/havdalah/theme";
import jerusalem from "../../../themes/jerusalem/theme";
import kiddush from "../../../themes/kiddush/theme";
import lavenderHills from "../../../themes/lavender-hills/theme";
import limonana from "../../../themes/limonana/theme";
import malchus from "../../../themes/malchus/theme";
import matza from "../../../themes/matza/theme";
import orchard from "../../../themes/orchard/theme";
import preciousMetals from "../../../themes/precious-metals/theme";
import roseGarden from "../../../themes/rose-garden/theme";
import sababa from "../../../themes/sababa/theme";
import shabbosCandles from "../../../themes/shabbos-candles/theme";
import spring from "../../../themes/spring/theme";
import arbaMinim from "../../../themes/arba-minim/theme";
import summer from "../../../themes/summer/theme";
import sunriseSunset from "../../../themes/sunrise-sunset/theme";
import techelet from "../../../themes/techelet/theme";
import tiberias from "../../../themes/tiberias/theme";
import tolaatShani from "../../../themes/tolaat-shani/theme";
import tulipFields from "../../../themes/tulip-fields/theme";
import tzfat from "../../../themes/tzfat/theme";
import vineyard from "../../../themes/vineyard/theme";
import wheatBarley from "../../../themes/wheat-barley/theme";
import winter from "../../../themes/winter/theme";
import type { Theme } from "../../../themes/define";

export type { Theme };
export type Collection = { name: string; description: string; themes: Theme[] };

export const catalog: Collection[] = [
  {
    name: "Essentials", description: "Clean everyday design", themes: [
      defaultBlue,
      defaultGreen,
      defaultPurple,
      defaultBlack,
    ],
  },
  {
    name: "Sacred Colors", description: "Sacred dyes and royal splendor", themes: [
      techelet,
      argaman,
      tolaatShani,
      malchus,
    ],
  },
  {
    name: "Mishkan", description: "Sacred craftsmanship and splendor", themes: [
      preciousMetals,
      atzeiShittim,
      choshen,
      bigdeiKehunah,
    ],
  },
  {
    name: "Shabbos", description: "Warmth and holiness", themes: [
      kiddush,
      havdalah,
      shabbosCandles,
      challah,
    ],
  },
  {
    name: "Chagim", description: "The Jewish year", themes: [
      appleHoney,
      arbaMinim,
      matza,
      chanukah,
    ],
  },
  {
    name: "Four Holy Cities", description: "Fire, air, earth and water", themes: [
      jerusalem,
      tzfat,
      chevron,
      tiberias,
    ],
  },
  {
    name: "Creation", description: "From the natural world to the heavens", themes: [
      dayNight,
      earthHeaven,
      galaxy,
    ],
  },
  {
    name: "Bloom", description: "Romantic botanical pastels", themes: [
      roseGarden,
      lavenderHills,
      cherryBlossomLake,
      tulipFields,
    ],
  },
  {
    name: "Israeli Summer", description: "Sunny Mediterranean nostalgia", themes: [
      avatiach,
      sababa,
      limonana,
      chocoBsakit,
    ],
  },
  {
    name: "Four Seasons", description: "The changing natural world", themes: [
      spring,
      summer,
      autumn,
      winter,
    ],
  },
  {
    name: "Seven Species", description: "Grapes, olives, pomegranates, dates and golden harvest", themes: [
      wheatBarley,
      fig,
      vineyard,
      orchard,
    ],
  },
  {
    name: "Creators Choice", description: "Personal favorites", themes: [
      sunriseSunset,
    ],
  },
];
export const catalogThemes = catalog.flatMap(c => c.themes);
