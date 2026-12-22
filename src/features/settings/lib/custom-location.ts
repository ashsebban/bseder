import { z } from "zod";

export const customLocationSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  tzid: z.string().min(1).max(100).refine((value) => {
    try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
  }),
  label: z.string().min(1).max(500),
});

export const calendarPreferencePatchSchema = z.object({
  locationKey: z.string().max(64).optional(),
  customLocation: customLocationSchema.nullish(),
  missedBehavior: z.enum(["punish", "forgive"]).optional(),
  nusach: z.enum(["ashkenaz", "sfard", "sephardi", "temanim", "chabad", "custom"]).optional(),
  havdalahMode: z.enum(["nusach", "custom"]).optional(),
  observanceLevel: z.enum(["shabbos", "not-shabbos", "mixed", "unknown"]).optional(),
  timeFormat: z.enum(["12h", "24h"]).optional(),
  showHebrewDates: z.boolean().optional(),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
  defaultView: z.enum(["month", "week", "day"]).optional(),
  showParsha: z.boolean().optional(),
  showRoshChodesh: z.boolean().optional(),
  showModernHolidays: z.boolean().optional(),
  showOutsideMonthDays: z.boolean().optional(),
  havdalahOpinion: z.enum(["tzeit-8_5", "42", "50", "72"]).optional(),
  timelineSnapMins: z.union([z.literal(5), z.literal(15), z.literal(30), z.literal(60)]).optional(),
  timelineDefaultDurationMins: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60), z.literal(90), z.literal(120)]).optional(),
  showHebrewDatesOnGoals: z.boolean().optional(),
  hebrewDateFormat: z.enum(["english", "hebrew", "both"]).optional(),
  hebrewDateIncludeYear: z.boolean().optional(),
});

export type CalendarPreferencePatch = z.input<typeof calendarPreferencePatchSchema>;
