import type { Metadata } from "next";
import { PublicPage } from "@/components/layout/public-page";
import { JoinPerson } from "@/features/people/components/join-person";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Connect on Beseder", description: "Someone you know invited you.", robots: { index: false } };

export default async function JoinPersonPage() {
  return <PublicPage><JoinPerson signedIn={!!await getCurrentActiveUser()} /></PublicPage>;
}
