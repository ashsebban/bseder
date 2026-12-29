import type { Metadata } from "next";
import { PublicPage } from "@/components/layout/public-page";
import { JoinList } from "@/features/shabbos/components/join-list";
import { getCurrentActiveUser } from "@/lib/current-active-user";

export const metadata: Metadata = { title: "Plan Shabbos together · Beseder", description: "Join a shared Shabbos plan.", robots: { index: false } };

export default async function JoinPage() {
  return <PublicPage><JoinList signedIn={!!await getCurrentActiveUser()} /></PublicPage>;
}
