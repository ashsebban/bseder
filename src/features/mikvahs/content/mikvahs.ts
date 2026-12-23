// Our own mikvah list. How to add and confirm one: docs/MIKVAHS.md.
import type { Gender } from "../../settings/types/calendar-preferences";

export type MikvahFor = "women" | "men" | "keilim";
export interface Mikvah {
  id: string;
  name: string;
  for: MikvahFor;
  neighborhood: string;
  address: string;
  /** Which door, buzzer and so on. Never a door code, even if one is published. */
  finding?: string;
  lat: number;
  lng: number;
  phone: string;
  canText?: boolean;
  hours: string;
  booking: string;
  bookingUrl?: string;
  website?: string;
  /** Where these details came from. */
  source: string;
  /** What to settle on the phone call. */
  ask: string[];
  /** YYYY-MM-DD of the phone call that confirmed all of it. Until then only admins see it. */
  confirmedOn?: string;
}

export const MIKVAHS: Mikvah[] = [
  {
    id: "west-side-women", name: "The West Side Mikvah", for: "women", neighborhood: "Upper West Side",
    address: "236 West 74th Street, New York, NY 10023", lat: 40.7805271, lng: -73.9825913,
    phone: "212-579-2011", hours: "Open every night. Opening times change daily and are on their website.",
    booking: "Reserve on their website.", bookingUrl: "https://westsidemikvah.org/reserve", website: "https://westsidemikvah.org/hours",
    source: "https://westsidemikvah.org", ask: ["Is 236 the right door? Other sites say 234 and 235.", "How do Friday night and Yom Tov work?"],
  },
  {
    id: "west-side-men", name: "The West Side Mikvah (men)", for: "men", neighborhood: "Upper West Side",
    address: "236 West 74th Street, New York, NY 10023", lat: 40.7805271, lng: -73.9825913,
    phone: "212-579-2011", hours: "Weekdays 5:00–10:00 AM. Erev Shabbos and Erev Yom Tov all day. Not during women’s hours.",
    booking: "$30 a visit or $60 a month. Chassanim should call or email for an appointment.", website: "https://westsidemikvah.org",
    source: "https://westsidemikvah.org", ask: ["Which door do men use?", "When exactly does it close on Erev Shabbos? Other sites give different hours.", "Is $30 a visit and $60 a month still right?"],
  },
  {
    id: "west-side-keilim", name: "The West Side Mikvah (keilim)", for: "keilim", neighborhood: "Upper West Side",
    address: "236 West 74th Street, New York, NY 10023", finding: "Ring the bell and wait for someone to open the door.", lat: 40.7805271, lng: -73.9825913,
    phone: "212-579-2011", hours: "Sunday–Friday mornings until 12:30 PM. Closed Shabbos and Yom Tov.",
    booking: "No appointment needed. Suggested donation $10.", website: "https://westsidemikvah.org/keilim-mikvah",
    source: "https://westsidemikvah.org/keilim-mikvah", ask: ["Does it open at 8:15 or 8:30? Their page says both."],
  },
  {
    id: "schwalbe-women", name: "The Jacques and Hanna Schwalbe Mikvah", for: "women", neighborhood: "Upper East Side",
    address: "419 East 77th Street, New York, NY 10075", lat: 40.7708976, lng: -73.9527814,
    phone: "212-359-2020", hours: "Times are on their website.",
    booking: "For kallahs and married women. Reserve on their website.", bookingUrl: "https://uesmikvah.mikvahrsvp.com", website: "https://uesmikvah.mikvahrsvp.com/hours",
    source: "https://www.uesmikvah.com", ask: ["Is 212-359-2020 the right number? It isn’t on their own page.", "What are the hours?", "What are the hours of the keilim mikvah there?"],
  },
  {
    id: "rennert-women", name: "The Rennert Mikvah", for: "women", neighborhood: "Upper East Side",
    address: "5 East 62nd Street, New York, NY 10065", finding: "At Fifth Avenue Synagogue. Private street entrance to the left of the main one.", lat: 40.7660234, lng: -73.9708121,
    phone: "212-753-6058", hours: "Call for hours.", booking: "Call for an appointment.",
    source: "https://www.ejsny.org/?p=334", ask: ["Is it open? Their own website was down on December 23, 2026.", "What are the hours, and how do people book?"],
  },
  {
    id: "washington-heights-women", name: "Mikvah of Washington Heights", for: "women", neighborhood: "Washington Heights",
    address: "4351 Broadway, New York, NY 10033", finding: "At 186th Street. The door is unmarked; ring the buzzer on the right side.", lat: 40.8530768, lng: -73.934471,
    phone: "929-266-6360", canText: true, hours: "By appointment.", booking: "Call or text, 48 hours ahead if you can.", website: "https://www.kajinc.org/services/mikveh",
    source: "https://www.kajinc.org/services/mikveh", ask: ["Is Friday night by appointment too?"],
  },
  {
    id: "washington-heights-men", name: "Dombrov Mikvah", for: "men", neighborhood: "Washington Heights",
    address: "121 Bennett Avenue, New York, NY 10033", finding: "In the basement, at the Dombrov shul.", lat: 40.8540475, lng: -73.9346943,
    phone: "212-923-8410", hours: "Weekday mornings until 8:00 AM, and Friday from around midday.", booking: "Call to check.",
    source: "https://www.shenkshul.com/welcome-packet.html", ask: ["What are the exact hours, and when does it close on Friday?", "Which entrance, and is there a fee?"],
  },
  {
    id: "washington-heights-keilim", name: "Keilim mikvah behind KAJ", for: "keilim", neighborhood: "Washington Heights",
    address: "85 Bennett Avenue, New York, NY 10033", finding: "Behind the shul.", lat: 40.853017, lng: -73.9350773,
    phone: "212-923-3582", hours: "Call for hours.", booking: "Call for how to get in.",
    source: "https://www.shenkshul.com/mikvahs.html", ask: ["What are the hours?", "How should a visitor get in? Don’t put a door code in the app."],
  },
];

/** What someone may see. Unconfirmed listings are for admins only. */
export function mikvahsFor(gender: Gender, isAdmin: boolean, list: readonly Mikvah[] = MIKVAHS): Mikvah[] {
  return list.filter(m => {
    if (isAdmin) return true;
    if (!m.confirmedOn) return false;
    return m.for === "keilim" || (m.for === "women" && gender === "female") || (m.for === "men" && gender === "male");
  });
}
