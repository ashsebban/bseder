import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppNav } from "@/components/layout/app-nav";
import { PageContainer, PageShell } from "@/components/ui/page-shell";
import { AdminDashboard } from "@/features/admin/components/admin-dashboard";
import { getReviews, liveCommit } from "@/features/admin/server/reviews";
import { getUsage } from "@/features/usage/server/report";
import { getCurrentActiveUser } from "@/lib/current-active-user";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Admin · Beseder" };

export default async function AdminPage() {
  const currentUser = await getCurrentActiveUser();
  if (!currentUser?.user.isAdmin) notFound();

  const [usage, people, log, todos, messages, quoteTags, reviews] = await Promise.all([
    getUsage(),
    db.user.findMany({
      where: { deletedAt: null }, orderBy: [{ lastActiveAt: "desc" }, { createdAt: "desc" }], take: 200,
      select: { id: true, email: true, displayName: true, avatarUrl: true, subscriptionStatus: true, isAdmin: true, onboardingComplete: true, createdAt: true, lastActiveAt: true },
    }),
    db.adminEvent.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    db.adminChecklistItem.findMany({ orderBy: { createdAt: "asc" } }),
    db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    db.quoteTag.findMany({ select: { quoteId: true, status: true, wording: true, confirmedBy: true } }),
    getReviews(),
  ]);

  return (
    <PageShell>
      <AppNav pageBar />
      <PageContainer>
        <AdminDashboard
          usage={usage}
          people={people.map(({ lastActiveAt, createdAt, ...p }) => ({ ...p, createdAt: createdAt.toISOString(), lastActive: lastActiveAt?.toISOString() ?? null }))}
          log={log.map(({ id, type, userEmail, details, createdAt }) => ({ id, type, userEmail, details, createdAt: createdAt.toISOString() }))}
          todos={todos.map(t => ({ id: t.id, title: t.title, done: t.doneAt !== null }))}
          messages={messages.map(m => ({ id: m.id, email: m.email, message: m.message, createdAt: m.createdAt.toISOString() }))}
          quoteTags={quoteTags}
          reviews={reviews}
          commit={liveCommit()}
        />
      </PageContainer>
    </PageShell>
  );
}
