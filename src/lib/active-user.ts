import { leaveAll } from "@/features/chavrusas/server/chavrusas";
import { db, withPrismaReconnectRetry } from "@/lib/db";

function nowStamp() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function findActiveUserById(id: string) {
  return withPrismaReconnectRetry(() =>
    db.user.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    }),
  );
}

export async function findActiveUserByEmail(email: string) {
  return withPrismaReconnectRetry(() =>
    db.user.findFirst({
      where: {
        email: normalizeEmail(email),
        deletedAt: null,
      },
    }),
  );
}

function buildDeletedPlaceholderEmail(userId: string) {
  return `deleted+${userId}+${nowStamp()}@deleted.local`;
}

/** Deletes an account and everything in it, for good. Only nightly backups still have a copy. */
export async function eraseUser(userId: string) {
  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user) return;
    await leaveAll(tx, userId); // whoever learns with them keeps their own record of it
    await tx.verificationToken.deleteMany({ where: { identifier: user.email } });
    // The admin log keeps what happened and when, but not who.
    await tx.adminEvent.updateMany({ where: { OR: [{ userId }, { userEmail: user.email }] }, data: { userId: null, userEmail: null } });
    await tx.contactMessage.deleteMany({ where: { email: user.email } });
    // These three aren't linked to the account in the database, so they don't go with it.
    await tx.goalSuppression.deleteMany({ where: { userId } });
    await tx.projectProgress.deleteMany({ where: { userId } });
    await tx.userGoalOrder.deleteMany({ where: { userId } });
    await tx.assignment.deleteMany({ where: { userId } });
    await tx.goal.deleteMany({ where: { userId } });
    // Takes sign-ins, settings and Shabbos plans with it.
    await tx.user.delete({ where: { id: userId } });
  }, { timeout: 30_000 });
}

/** For accounts deleted before eraseUser existed, when someone signs up with that email again. */
async function tombstoneDeletedUser(userId: string) {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) return null;

    const tombstoneEmail = buildDeletedPlaceholderEmail(user.id);

    await tx.verificationToken.deleteMany({
      where: { identifier: user.email },
    });
    await tx.account.deleteMany({ where: { userId: user.id } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await tx.userPreferences.deleteMany({ where: { userId: user.id } });
    await tx.shabbosPlan.deleteMany({ where: { userId: user.id } }); // has guests' names
    await tx.person.deleteMany({ where: { userId: user.id } });
    await tx.family.deleteMany({ where: { userId: user.id } });
    await leaveAll(tx, user.id);
    const recipes = await tx.recipe.findMany({ where: { userId: user.id }, select: { id: true } });
    await tx.recipeStar.deleteMany({ where: { OR: [{ userId: user.id }, { recipeId: { in: recipes.map(r => r.id) } }] } });
    await tx.cookbook.deleteMany({ where: { userId: user.id } });
    await tx.recipe.deleteMany({ where: { userId: user.id } });
    await tx.shabbosShare.deleteMany({ where: { OR: [{ memberId: user.id }, { ownerId: user.id }] } });
    await tx.shabbosInvite.deleteMany({ where: { ownerId: user.id } });
    await tx.adminEvent.updateMany({
      where: { userId: user.id },
      data: { userId: null, userEmail: null },
    });

    return tx.user.update({
      where: { id: user.id },
      data: {
        deletedAt: user.deletedAt ?? new Date(),
        email: tombstoneEmail,
        displayName: null,
        passwordHash: null,
        avatarUrl: null,
        subscriptionStatus: "free",
        isAdmin: false,
        onboardingComplete: false,
      },
    });
  });
}

export async function releaseDeletedEmailIfNeeded(email: string) {
  const normalizedEmail = normalizeEmail(email);
  const existing = await db.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing?.deletedAt) {
    await tombstoneDeletedUser(existing.id);
  }
}
