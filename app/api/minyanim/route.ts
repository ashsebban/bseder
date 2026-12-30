import { unstable_cache } from "next/cache";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { counted } from "@/features/usage/server/counter";
import { searchGoDaven } from "@/features/shuls/lib/godaven";
import { parseGoDavenV2Response } from "@/features/shuls/lib/godaven-v2-parser";
import { consolidateShuls } from "@/features/shuls/lib/consolidate-shuls";
import { searchShulGo, SHULGO_MAX_DAYS_AHEAD, type SaveAnswer } from "@/features/shuls/lib/shulgo";
import type { Prayer, ShulGroup } from "@/features/shuls/types/minyan";

// unstable_cache rather than fetch's own cache: it saves nothing when the function throws, while
// fetch would keep any 200 answer, including an error page.
const saveAnswer: SaveAnswer = (load, key, seconds) => unstable_cache(load, key, { revalidate: seconds })();

// ShulGo is the main source when SHULGO_API_KEY is set. GoDaven below is the fallback: no key,
// ShulGo down or over its limit, past dates, or more than 30 days ahead.

const ALL_PRAYERS: Prayer[] = ["shacharit", "mincha", "maariv"];

function pad(n: number) { return n.toString().padStart(2, "0"); }

// Approximate local time at the searched location using longitude.
// When the client's timezone is close to the shul's timezone (within 90 min),
// we use the client's actual offset so DST is handled correctly.
// For cross-timezone searches (e.g. Israel → LA), we fall back to the
// longitude estimate.
function estimateLocalNow(utcNow: Date, lng: number, clientTzOffsetMins?: number): Date {
  const lngOffsetMins = Math.round(lng / 15) * 60;
  const offsetMins =
    clientTzOffsetMins !== undefined && Math.abs(lngOffsetMins - clientTzOffsetMins) < 90
      ? clientTzOffsetMins
      : lngOffsetMins;
  return new Date(utcNow.getTime() + offsetMins * 60 * 1000);
}

function normalizeGoDavenNusachParam(raw: string): string {
  if (raw === "ashkenaz") return "ashkenaz";
  if (raw === "sfard" || raw === "sefard") return "sefard";
  return "";
}

function normalizePrayerParam(raw: string | null): Prayer[] {
  if (raw === "shacharit" || raw === "mincha" || raw === "maariv") return [raw];
  return ALL_PRAYERS;
}

function getSearchWindowForPrayer(
  prayer: Prayer,
  nowStr: string,
  nowMins: number,
  dateOffset: number,
): { start: string; end: string } {
  if (dateOffset !== 0) {
    if (prayer === "shacharit") return { start: "04:00", end: "13:00" };
    if (prayer === "mincha") return { start: "12:00", end: "23:59" };
    return { start: "18:00", end: "23:59" };
  }

  // After midnight, show what is left of last night's Maariv and then tonight's. "Tomorrow"
  // is the next civil day, so tonight's would otherwise not appear anywhere.
  if (prayer === "maariv" && nowMins < 6 * 60) {
    return { start: nowStr, end: "23:59" };
  }

  // For same-day prayers, users expect to see what they missed as well as what
  // is still available. For Maariv, start at the evening block instead of 00:00
  // so post-midnight records do not look like last night's missed minyanim.
  if (prayer === "maariv") return { start: "18:00", end: "23:59" };
  if (prayer === "mincha") return { start: "12:00", end: "23:59" };
  return { start: "04:00", end: "13:00" };
}

export const GET = counted("api/minyanim GET", async (request: Request) => {
  // Signed-in users only: this calls outside services on our behalf.
  if (!(await getCurrentActiveUser())) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") ?? "");
  const lng = parseFloat(searchParams.get("lng") ?? "");
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) {
    return Response.json({ error: "lat and lng required" }, { status: 400 });
  }
  const distance = Number(searchParams.get("distance") ?? "5");
  if(!Number.isFinite(distance)||distance<=0||distance>5)return Response.json({error:"Invalid distance"},{status:400});
  const nusach = normalizeGoDavenNusachParam(searchParams.get("nusach") ?? "");
  const prayersToFetch = normalizePrayerParam(searchParams.get("prayer"));
  const dateOffset = Number(searchParams.get("dateOffset") ?? "0");
  if(!Number.isInteger(dateOffset)||Math.abs(dateOffset)>366)return Response.json({error:"Invalid date offset"},{status:400});
  const tzParam=searchParams.get("tzOffsetMins");
  const clientTzOffsetMins = tzParam===null?NaN:Number(tzParam);

  const now = estimateLocalNow(
    new Date(),
    lng,
    Number.isFinite(clientTzOffsetMins) ? clientTzOffsetMins : undefined,
  );
  const nowMins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const nowStr = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}`;
  // usersDate is always today — GoDaven uses it as "what's today" and computes
  // tomorrow itself when tomorrow_search=true, so passing a future date shifts
  // the result one extra day.
  const usersDate = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}`;

  // For tomorrow, use GoDaven's tomorrow_search flag and pass tomorrow's day-of-week.
  const tomorrowSearch = dateOffset === 1;
  const target = dateOffset === 0 ? now : new Date(now.getTime() + dateOffset * 24 * 60 * 60 * 1000);
  const day = target.getUTCDay();

  const shulGoKey = process.env.SHULGO_API_KEY?.trim();
  if (shulGoKey && prayersToFetch.length === 1 && dateOffset >= 0 && dateOffset <= SHULGO_MAX_DAYS_AHEAD) {
    const prayer = prayersToFetch[0]!;
    const result = await searchShulGo({
      key: shulGoKey, lat, lng, distance, nusach, prayer,
      date: target.toISOString().slice(0, 10), // target's UTC fields hold the local clock
      today: usersDate,
      overnight: dateOffset === 0 && prayer === "maariv" && nowMins < 6 * 60,
      now: new Date(),
    }, saveAnswer);
    if (result) {
      const shulGroups = consolidateShuls(result.groups);
      const happeningNow = shulGroups.flatMap(group => group.occurrences)
        .filter((o) => o.minutesUntil >= 0 && o.minutesUntil <= 180)
        .sort((a, b) => a.minutesUntil - b.minutesUntil);
      return Response.json({
        shulGroups,
        happeningNow,
        _meta: { source: "shulgo", shuls: shulGroups.length, upcoming: happeningNow.length,
          scheduleUnavailable: false, partial: result.partial, directoryLimited: result.directoryLimited },
      });
    }
  }

  // Shift nowMins so minutesUntil is relative to now, not midnight of the target day.
  const parserNowMins = nowMins - dateOffset * 24 * 60;

  const found = await Promise.all(prayersToFetch.map(prayer => searchGoDaven({
    lat, lng, distance, nusach, prayer, day, window: getSearchWindowForPrayer(prayer, nowStr, nowMins, dateOffset),
    today: usersDate, tomorrow: tomorrowSearch, signal: request.signal,
  }, saveAnswer)));
  const shulMap = new Map<string, ShulGroup>(found.flatMap(f => f.nearby).map(shul => [shul.shulId, shul]));
  const times = found.flatMap(f => f.times);
  const parsedOccurrences = parseGoDavenV2Response(
    { total: times.length, num_of_pages: 1, shuls: times },
    parserNowMins,
    dateOffset===0,
  );

  // Deduplicate occurrences
  const seenKeys = new Set<string>();
  for (const o of parsedOccurrences) {
    if (seenKeys.has(o.key)) continue;
    seenKeys.add(o.key);

    // Attach to existing shul group, or create one if the shul wasn't in radius-search
    if (!shulMap.has(o.shulId)) {
      shulMap.set(o.shulId, {
        shulId: o.shulId,
        shulName: o.shulName,
        address: o.address,
        lat: o.lat,
        lng: o.lng,
        nusach: o.nusach,
        phone: o.phone,
        rabbi: o.rabbi,
        distanceMiles: o.distanceMiles,
        occurrences: [],
      });
    }
    const group = shulMap.get(o.shulId)!;
    if (!group.rabbi && o.rabbi) group.rabbi = o.rabbi;
    group.occurrences.push(o);
  }

  // Sort shul groups by distance
  const shulGroups = consolidateShuls(Array.from(shulMap.values()));

  // Flat upcoming occurrences for "Happening Now"
  const happeningNow = shulGroups.flatMap(group => group.occurrences)
    .filter((o) => o.minutesUntil >= 0 && o.minutesUntil <= 180)
    .sort((a, b) => a.minutesUntil - b.minutesUntil);

  return Response.json({
    shulGroups,
    happeningNow,
    _meta: {
      source: "godaven", shuls: shulGroups.length, upcoming: happeningNow.length,
      scheduleUnavailable: found.every(f => f.unavailable), partial: found.some(f => f.partial), directoryLimited: found.some(f => f.directoryLimited),
    },
  });
});
