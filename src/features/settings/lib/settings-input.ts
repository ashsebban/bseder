import { z } from "zod";

// Server actions can be called with any object, not only what our own forms send. These rules
// are the only shape the database ever sees: anything else (unknown fields, nested objects,
// made-up values, over-long text) is refused before it reaches Prisma.

const locationKey = z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const displayName = z.string().trim().min(1).max(100);
const timeFormat = z.enum(["12h", "24h"]);
const weekStartsOn = z.union([z.literal(0), z.literal(1)]);
const gender = z.enum(["male", "female"]);
const havdalahOpinion = z.enum(["tzeit-8_5", "42", "50", "72"]);

export const calendarPreferencesInput = z.strictObject({
  locationKey,
  nusach: z.enum(["ashkenaz", "sfard", "sephardi", "temanim", "chabad", "custom"]),
  havdalahMode: z.enum(["nusach", "custom"]),
  observanceLevel: z.enum(["shabbos", "not-shabbos", "mixed", "unknown"]),
  gender,
  timeFormat,
  showHebrewDates: z.boolean(),
  weekStartsOn,
  defaultView: z.enum(["month", "week", "day"]),
  showParsha: z.boolean(),
  showRoshChodesh: z.boolean(),
  showModernHolidays: z.boolean(),
  showOutsideMonthDays: z.boolean(),
  havdalahOpinion,
  timelineSnapMins: z.union([z.literal(5), z.literal(15), z.literal(30), z.literal(60)]),
  timelineDefaultDurationMins: z.union([15, 30, 45, 60, 90, 120].map((n) => z.literal(n)) as [z.ZodLiteral<number>, z.ZodLiteral<number>, ...z.ZodLiteral<number>[]]),
  showHebrewDatesOnGoals: z.boolean(),
  hebrewDateFormat: z.enum(["english", "hebrew", "both"]),
  hebrewDateIncludeYear: z.boolean(),
  // null clears it (back to a city from the list).
  customLocation: z.strictObject({
    label: z.string().trim().min(1).max(120),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    tzid: z.string().max(64).regex(/^[A-Za-z_]+(?:\/[A-Za-z0-9_+-]+)*$/),
  }).nullable(),
  missedBehavior: z.enum(["punish", "forgive"]),
}).partial();

export const onboardingInput = z.strictObject({
  displayName,
  locationKey,
  weekStartsOn,
  timeFormat,
  havdalahOpinion,
  gender: gender.optional(),
  referralSource: z.string().trim().max(100).optional(),
});

export const profileNameInput = displayName;
