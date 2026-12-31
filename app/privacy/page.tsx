import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { PublicPage } from "@/components/layout/public-page";

// Keep this true. When the app starts keeping something new, or sending it somewhere new, change
// this page and its date in the same pull request.
const UPDATED = "December 30, 2026";

export const metadata: Metadata = { title: "Privacy · Beseder", description: "What Beseder keeps, who it is shared with, and how to delete it." };

const link = "font-semibold text-brand underline-offset-2 hover:underline";
function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-8 space-y-3 text-base leading-relaxed text-text [&_ul]:ms-5 [&_ul]:list-disc [&_ul]:space-y-2"><h2 className="text-xl font-bold">{title}</h2>{children}</section>;
}

export default function PrivacyPage() {
  return (
    <PublicPage>
      <h1 className="text-3xl font-bold leading-tight tracking-tight text-text">Privacy</h1>
      <p className="mt-2 text-sm text-text-muted">Updated {UPDATED}</p>
      <p className="mt-4 text-lg leading-relaxed text-text">Beseder keeps what it needs to be your planner. We don’t sell your information, show ads, or use tracking or analytics companies.</p>

      <Part title="What we keep">
        <ul>
          <li><strong>Your account:</strong> name, email, and profile picture if you sign in with Google. Passwords are scrambled so that we can’t read them.</li>
          <li><strong>Your planner:</strong> goals, history, schedule and settings, including whether you chose man or woman, your minhagim, and your calendar location if you save one.</li>
          <li><strong>Shabbos plans and shopping:</strong> menus, things to do, your shopping list and what you bought before, your guests’ names and how many are coming, and whose house you’re eating at. If you share your plan, the people you invite see and change it, and see your name and picture. While you have it open they also see that you’re there and which part you’re changing; that isn’t saved. Your goals, calendar and notes aren’t shared.</li>
          <li><strong>Recipes:</strong> the ones you write. The people you share your Shabbos plan with can see them and your mini cookbooks, except the ones you mark private. Only you can change them. Stars show how many people starred a dish, and a cookbook in Browse shows how many people added it, but not who.</li>
          <li><strong>Chavrusas:</strong> the name you give your chavrusa, what you learn, when you meet and how much you learned. If they join, you both see and change that, and see each other’s name and picture. Nothing else is shared. If one of you leaves, the other keeps the record.</li>
          <li><strong>People:</strong> the cards you keep about people you know, such as a phone number, an address, a city, a photo, allergies, how they’re related to you and to each other, tags and notes. Only you can see them, except two things. If someone is a guest on a Shabbos plan you share, the people you share it with see the allergies you wrote for them, and if they’re vegetarian or gluten free. The person isn’t told. They go when you remove them or delete your account. If you tap an address, Google Maps gets it. And if your husband or wife is on Beseder with you, you can offer them the family: only names, how they’re related and how many kids. You see the list first, they see it only if they ask to, and what they keep becomes theirs. It’s taken back if you remove someone or stop sharing, or after 30 days without an answer. If you invite someone from their card, the link carries no names. Once you’re connected, you see each other’s name and picture and nothing else, and either of you can disconnect.</li>
          <li><strong>Basic records:</strong> when you signed up, signed in and last used Beseder, how you heard about us if you told us, and scrambled codes that limit repeated sign-in attempts.</li>
          <li><strong>Counts:</strong> how many people used Beseder each day, how often each part of it was asked for, how big the answers were, and what broke. These are totals, without who. We keep them ourselves, and the Mikvahs page isn’t in them.</li>
          <li><strong>Messages you send us:</strong> what you write and the email you give, until we’ve dealt with it and delete it.</li>
        </ul>
        <p>Some things stay only on your device, such as your daily notes and which pages you put in your main menu. We don’t record what you look at or search for on the Mikvahs page. If you add an appointment to your calendar, it’s saved like any other plan. It says only “Appointment” unless you choose otherwise. If you tap “Check in Google Maps”, Google gets that trip.</p>
      </Part>

      <Part title="Google Calendar">
        <p>Connecting Google Calendar is up to you. If you do, Beseder asks Google for permission to view your list of calendars and your events. It can’t add to, change or delete anything in the calendars you already have.</p>
        <ul>
          <li>We use your events only to show them to you beside your goals.</li>
          <li>We read them when you open your calendar and don’t save them. We do save the key Google gives us, encrypted, and which calendars you turned off.</li>
          <li>If you turn on “Copy my plans to Google”, Beseder also asks to make a calendar of its own there. It puts the name, time and place of your planned items in it, for today and the next two weeks, and of goals you finish with a time. That permission covers only the calendar Beseder made. Google then keeps those copies under its own privacy policy, and anyone you share that calendar with can see them.</li>
          <li>We don’t share your calendar with anyone, use it for ads, or use it to train AI. People don’t read it, unless you ask us to for support, or we have to for security or by law.</li>
          <li>You can disconnect at any time in Settings, under Calendar, or in <a className={link} href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">your Google account</a>. When you disconnect in Beseder we remove the calendar we made, delete the key and tell Google to cancel it.</li>
        </ul>
        <p>Beseder’s use and transfer of information received from Google APIs will adhere to the <a className={link} href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>
      </Part>

      <Part title="Who else is involved">
        <ul>
          <li><strong>Railway</strong> runs our servers, database and backups.</li>
          <li><strong>Google</strong> signs you in, if you choose that. <strong>Resend</strong> sends password reset emails.</li>
          <li><strong>Finding shuls and places:</strong> to answer a search we send the location you searched, or your current one if you allow it, to services such as ShulGo, GoDaven, OpenStreetMap, Mapbox, Open-Meteo and Zippopotam. We don’t send your name or email with it.</li>
          <li><strong>Finding women’s mikvahs:</strong> the listings come from mikvah.org. Our server asks them which mikvahs are around a place, rounded to about half a mile. They aren’t told who is asking.</li>
          <li><strong>Maps</strong> load from MapTiler or OpenStreetMap, and a style file loads from unpkg. Like any website you visit, they can see your internet address.</li>
        </ul>
        <p>We would also share information if the law required it.</p>
      </Part>

      <Part title="How long we keep it, and deleting it">
        <ul>
          <li>You can delete your account in Settings, under Your account. That erases your account, goals, history and plans right away, along with any messages you sent us from that email. If you started a shared Shabbos plan, it goes too, for everyone using it.</li>
          <li>If you remove a single goal, it leaves the app, but we keep a hidden copy until you delete your account.</li>
          <li>Backups are separate. Daily ones are kept for 30 days and one a month is kept for a year. One copy of our first test version, from December 2026, is kept longer.</li>
        </ul>
        <p>For a copy of your information, or help deleting it, <Link className={link} href="/contact">send us a message</Link>.</p>
      </Part>

      <Part title="Children">
        <p>Beseder isn’t meant for children under 13.</p>
      </Part>

      <Part title="Changes and questions">
        <p>If we change how we handle your information, we’ll update this page and its date. Questions? <Link className={link} href="/contact">Send us a message</Link>.</p>
      </Part>
    </PublicPage>
  );
}
