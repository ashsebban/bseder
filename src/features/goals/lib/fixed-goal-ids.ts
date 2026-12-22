// Storage normalization needs only these compatibility defaults, not the date-
// dependent template factories (which would initialize Hebcal during each read).
export const DEFAULT_FIXED_GOAL_IDS = new Set([
  "__omer__", "__pack_tefillin__", "__pack_shacharis__", "__pack_shema_morning__",
  "__pack_mincha__", "__pack_maariv__", "__pack_shema_night__", "__pack_daf_yomi__",
  "__pack_chanukah__", "__pack_elul_selichot__", "__pre_arba_minim__",
  "__pre_candles__", "__pre_havdalah__",
]);
