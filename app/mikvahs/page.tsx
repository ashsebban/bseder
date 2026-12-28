import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { resolveLocation } from "@/features/calendar/lib/locations";
import { AppNav } from "@/components/layout/app-nav";
import { PageShell, PageContainer } from "@/components/ui/page-shell";
import { MikvahWorkspace } from "@/features/mikvahs/components/mikvah-workspace";
import { kindsFor, MIKVAHS, mikvahsFor } from "@/features/mikvahs/content/mikvahs";
import { calendarPreferencesFromUserPreferences } from "@/features/settings/lib/calendar-preference-utils";
import { hasDirectory } from "@/features/mikvahs/server/directory-source";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db, withPrismaReconnectRetry } from "@/lib/db";

export const metadata: Metadata = { title: "Mikvahs" };

export default async function MikvahsPage() {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser) redirect("/auth/sign-in");
  const isAdmin = currentUser.user.isAdmin;
  if (!isAdmin && !MIKVAHS.some(m => m.checkedOn)) notFound();

  const saved = await withPrismaReconnectRetry(() => db.userPreferences.findUnique({ where: { userId: currentUser.user.id } }));
  const preferences = calendarPreferencesFromUserPreferences(saved);
  const gender = preferences.gender ?? "unspecified";
  const home = resolveLocation({ locationKey: preferences.locationKey ?? "", customLocation: preferences.customLocation });
  const near = home ? { lat: home.getLatitude(), lng: home.getLongitude(), label: home.getName() ?? "your location" } : { lat: 40.79, lng: -73.97, label: "Manhattan" };
  const seesDirectory = hasDirectory(isAdmin) && (isAdmin || gender === "female");
  const mikvahs = mikvahsFor(gender, isAdmin);
  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer className="pb-24 md:pb-16">
        <div className="mx-auto w-full max-w-2xl space-y-3">
          <MikvahWorkspace mikvahs={mikvahs} kinds={kindsFor(gender, mikvahs)} near={near} directory={seesDirectory} userId={currentUser.user.id} timeFormat={preferences.timeFormat ?? "12h"} />
          {gender === "unspecified" && (
            <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-text">
              <Link href="/settings?tab=my-judaism" className="font-semibold text-brand">Choose Man or Woman in Settings</Link> to see the mikvahs for you.
            </p>
          )}
          <p className="text-xs leading-relaxed text-text-muted">
            {!seesDirectory && <>Somewhere else? <a className="font-semibold text-brand" href="https://mikvah.org" target="_blank" rel="noreferrer">mikvah.org</a> has a worldwide directory of women’s mikvahs. </>}Map points © OpenStreetMap contributors.
          </p>
        </div>
      </PageContainer>
    </PageShell>
  );
}
