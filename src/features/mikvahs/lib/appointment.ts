import type { Goal } from "@/features/goals/types/goal";
import type { DayAssignment } from "@/features/planner/lib/day-assignment-store";

export interface Appointment {
  name: string;
  address: string;
  date: string;
  /** "HH:MM" */
  time: string;
  minutes: number;
  /** Calendars get shared and copied to Google, so a private one says nothing about what or where. */
  isPrivate: boolean;
  /** Also block off the drive before it. */
  driveMinutes?: number;
  /** Already in words, such as "0.9 mi". */
  distance?: string;
}
const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** When to leave, or undefined when that would be the day before. */
export function leaveAt(time: string, driveMinutes: number): string | undefined {
  const start = toMinutes(time) - driveMinutes;
  return start >= 0 ? toTime(start) : undefined;
}
/** The next five minutes up or down, so a few taps reach any drive. */
export function stepDrive(minutes: number, up: boolean): number {
  return Math.min(240, Math.max(5, up ? Math.floor(minutes / 5) * 5 + 5 : Math.ceil(minutes / 5) * 5 - 5));
}
/** Opens Google Maps with the trip filled in. Nothing reaches Google unless it's tapped. Without a start, Google uses where she is. */
export function directionsUrl(address: string, start?: { lat: number; lng: number }): string {
  return "https://www.google.com/maps/dir/?" + new URLSearchParams({ api: "1", destination: address, travelmode: "driving", ...(start ? { origin: `${start.lat},${start.lng}` } : {}) });
}
/** Returns the new lists. The page saves them, the same way Shuls does. */
export function addAppointment(goals: Goal[], assignments: DayAssignment[], a: Appointment, newId: () => string = () => crypto.randomUUID()) {
  const added: { goals: Goal[]; assignments: DayAssignment[] } = { goals: [], assignments: [] };
  const plan = (title: string, scheduledTime: string, durationMins: number, location?: string) => {
    const goal: Goal = { id: newId(), title, cadence: "one-time", type: "binary", status: "ongoing", adhoc: true };
    const assignment: DayAssignment = { id: newId(), goalId: goal.id, date: a.date, completed: false, scheduledTime, durationMins, ...(location ? { location } : {}) };
    added.goals.push(goal); added.assignments.push(assignment);
    return assignment.id;
  };
  const leave = a.driveMinutes ? leaveAt(a.time, a.driveMinutes) : undefined;
  if (leave && a.driveMinutes) plan(a.distance ? `Drive · ${a.distance}` : "Drive", leave, a.driveMinutes);
  const id = plan(a.isPrivate ? "Appointment" : `Mikvah · ${a.name}`.slice(0, 200), a.time, a.minutes, a.isPrivate ? undefined : [a.name, a.address].filter(Boolean).join(" · ").slice(0, 300));
  return { goals: [...goals, ...added.goals], assignments: [...assignments, ...added.assignments], id };
}
