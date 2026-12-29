import type { Metadata } from "next";
import Link from "next/link";
import { PublicPage } from "@/components/layout/public-page";

export const metadata: Metadata = { title: "About Beseder", description: "A planner built around the Jewish week." };

const PARTS = [
  ["Goals", "Track what you want to keep up with, from Tehillim to exercise, each day, week or month."],
  ["Calendar", "Plan your day with Hebrew dates, zmanim and Yom Tov already on it. If you choose to connect Google Calendar, your events show up beside your goals. Beseder can look at them but never change them."],
  ["Shabbos", "Candle lighting, a parsha summary, a dvar Torah for the table, and a list for getting ready."],
  ["Shopping", "One list for the whole week, sorted by store, that you can share with your family."],
  ["Cookbook", "Keep your recipes, put one on a Shabbos meal, and send what you’re missing to the shopping list."],
  ["Chavrusas", "Set a time to learn with someone, keep track of how far you’ve gotten, and make a siyum together."],
  ["Shuls and mikvahs", "Find a minyan or a women’s mikvah near you."],
] as const;

export default function AboutPage() {
  return (
    <PublicPage>
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-text">A planner built around the Jewish week</h1>
      <p className="mt-3 text-lg leading-relaxed text-text">Beseder keeps your goals, your calendar and Shabbos in one place.</p>
      <dl className="mt-8 space-y-6">
        {PARTS.map(([name, text]) => (
          <div key={name}><dt className="text-lg font-bold text-text">{name}</dt><dd className="mt-1 text-base leading-relaxed text-text">{text}</dd></div>
        ))}
      </dl>
      <p className="mt-8 text-base text-text">Beseder is in beta. We don’t show ads or sell your information. <Link href="/privacy" className="font-semibold text-brand">Read how we handle it</Link>.</p>
    </PublicPage>
  );
}
