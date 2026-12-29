import type { Metadata } from "next";
import { PublicPage } from "@/components/layout/public-page";
import { JoinChavrusa } from "@/features/chavrusas/components/join-chavrusa";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Learn together · Beseder", description: "Join your chavrusa.", robots: { index: false } };

export default async function JoinChavrusaPage() {
  return <PublicPage><JoinChavrusa signedIn={!!await getCurrentActiveUser()} /></PublicPage>;
}
