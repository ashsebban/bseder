// NextAuth v5 configuration.
// - Google OAuth: sign in with Google account
// - Credentials: email + bcrypt password
// - JWT sessions: browser auth without relying on NextAuth adapter tables
// - Callbacks: sync app-specific user fields onto the session token
import { usageDay } from "@/features/usage/lib/days";
import { count } from "@/features/usage/server/counter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { isValidPasswordInput, isValidEmailInput } from "@/lib/auth-security";
import { db } from "@/lib/db";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import { clientIp } from "@/lib/auth-rate-policy";
import { canRecoverWithGoogle } from "@/lib/google-recovery";
import { isValidPasswordVersionProof, loginStillValid } from "@/lib/password-version";
import {
  findActiveUserByEmail,
  findActiveUserById,
  normalizeEmail,
  releaseDeletedEmailIfNeeded,
} from "@/lib/active-user";

// Made from random bytes that were thrown away, with the same cost as real password hashes.
const NO_ACCOUNT_HASH = "$2b$12$1EOWXCQT.4xiIey.Rgj17uYJCuZLKbYOsTAK55X5m.cQ3gxdqIBHW";

export const { handlers, auth, signIn, signOut, unstable_update } = NextAuth({
  providers: [
    // ── Google OAuth ───────────────────────────────────────────────────────
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          image: profile.picture,
        };
      },
    })] : []),

    // ── Email + Password ───────────────────────────────────────────────────
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        if (!isValidEmailInput(credentials?.email) || !isValidPasswordInput(credentials?.password, false)) return null;
        const email = normalizeEmail(credentials.email);
        if (!(await consumeAuthAttempt("login", email, clientIp(request?.headers)))) return null;

        const user = await findActiveUserByEmail(email);

        // Compare even when there is no account, so the time taken doesn't tell which emails have one.
        const valid = await bcrypt.compare(credentials.password as string, user?.passwordHash ?? NO_ACCOUNT_HASH);

        if (!valid || !user?.passwordHash) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          image: user.avatarUrl,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt", // JWT sessions work well with Credentials provider
  },

  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      if (!user.email || profile?.email_verified !== true || !account.providerAccountId) return false;
      const email = normalizeEmail(user.email);

      await releaseDeletedEmailIfNeeded(email);

      const existingUser = await findActiveUserByEmail(email);
      const linked = await db.account.findUnique({ where: { provider_providerAccountId: { provider: "google", providerAccountId: account.providerAccountId } } });
      // Never transfer an already-linked Google identity or match a different email by DB collation.
      if (linked && linked.userId !== existingUser?.id) return false;
      if (existingUser && normalizeEmail(existingUser.email) !== email) return false;
      if (existingUser && !linked) {
        // Recovery requires an explicit deployment-owner allowlist and an authoritative Google email.
        if (!canRecoverWithGoogle(existingUser.email, process.env.BETA_GOOGLE_RECOVERY_EMAIL, profile)) return false;
        return db.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT id FROM users WHERE id = ${existingUser.id} FOR UPDATE`;
          const active = await tx.user.findFirst({ where: { id: existingUser.id, deletedAt: null }, select: { email: true } });
          if (!active || !canRecoverWithGoogle(active.email, process.env.BETA_GOOGLE_RECOVERY_EMAIL, profile)) return false;
          const prior = await tx.account.findFirst({ where: { userId: existingUser.id, provider: "google" }, select: { providerAccountId: true } });
          if (prior) return prior.providerAccountId === account.providerAccountId;
          await tx.account.create({ data: { userId: existingUser.id, type: account.type, provider: "google", providerAccountId: account.providerAccountId } });
          await tx.adminEvent.create({ data: { type: "signin", userId: existingUser.id, details: "Owner-authorized Google recovery link" } });
          return true;
        });
      }
      let dbUserId = existingUser?.id;

      if (!existingUser && (process.env.BETA_INVITE_ONLY === "true" || process.env.BETA_INVITE_CODE)) return false;
      if (!existingUser) {
        const createdUser = await db.user.create({
          data: {
            email,
            displayName: user.name ?? undefined,
            avatarUrl: user.image ?? undefined,
            onboardingComplete: false,
          },
        });
        dbUserId = createdUser.id;

        await db.adminEvent.create({
          data: {
            type: "signup",
            userEmail: email,
            details: "Google signup",
          },
        });
      } else if (
        existingUser.displayName !== (user.name ?? null) ||
        existingUser.avatarUrl !== (user.image ?? null)
      ) {
        await db.user.update({
          where: { id: existingUser.id },
          data: {
            displayName: user.name ?? existingUser.displayName,
            avatarUrl: user.image ?? existingUser.avatarUrl,
          },
        });
        dbUserId = existingUser.id;
      }

      if (dbUserId && account.providerAccountId) {
        await db.account.upsert({
          where: {
            provider_providerAccountId: {
              provider: "google",
              providerAccountId: account.providerAccountId,
            },
          },
          create: {
            userId: dbUserId,
            type: account.type,
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            refresh_token: account.refresh_token ?? undefined,
            access_token: account.access_token ?? undefined,
            expires_at: account.expires_at ?? undefined,
            token_type: account.token_type ?? undefined,
            scope: account.scope ?? undefined,
            id_token: account.id_token ?? undefined,
            session_state: typeof account.session_state === "string" ? account.session_state : undefined,
          },
          update: {
            type: account.type,
            refresh_token: account.refresh_token ?? undefined,
            access_token: account.access_token ?? undefined,
            expires_at: account.expires_at ?? undefined,
            token_type: account.token_type ?? undefined,
            scope: account.scope ?? undefined,
            id_token: account.id_token ?? undefined,
            session_state: typeof account.session_state === "string" ? account.session_state : undefined,
          },
        });
      }

      // The one way to become an admin without editing the database. It takes Google's word for
      // the address: email sign-ups here aren't verified, so a matching address alone isn't enough.
      if (dbUserId && canRecoverWithGoogle(email, process.env.ADMIN_EMAIL, profile)) {
        const promoted = await db.user.updateMany({ where: { id: dbUserId, isAdmin: false }, data: { isAdmin: true } });
        if (promoted.count) await db.adminEvent.create({ data: { type: "admin-action", userId: dbUserId, userEmail: email, details: "Made an admin by ADMIN_EMAIL" } });
      }

      return true;
    },
    // Attach app-specific fields to the JWT token on sign-in
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const dbUser = user.email
          ? await findActiveUserByEmail(user.email)
          : user.id
            ? await findActiveUserById(user.id)
            : null;

        if (dbUser) {
          token.id = dbUser.id;
          token.email = dbUser.email;
          token.name = dbUser.displayName ?? user.name ?? null;
          token.picture = dbUser.avatarUrl ?? user.image ?? null;
          token.isAdmin = dbUser.isAdmin;
          token.onboardingComplete = dbUser.onboardingComplete;
          token.avatarUrl = dbUser.avatarUrl ?? null;
          token.displayName = dbUser.displayName ?? null;
          token.passwordVersion = dbUser.passwordVersion;
        }
        return token;
      }

      // Every later use of the login: sign it out if the account was deleted or its password
      // changed since the login was issued (returning null clears the login cookie).
      if (typeof token.id === "string") {
        // If the database is briefly unreachable, keep the login rather than sign everyone out;
        // the data routes check the account again themselves and fail without the database.
        const account = await db.user.findUnique({ where: { id: token.id }, select: { deletedAt: true, passwordVersion: true, isAdmin: true, onboardingComplete: true, displayName: true, avatarUrl: true, lastActiveAt: true } }).catch(() => undefined);
        if (account === undefined) return token;
        // The device that changed the password carries a server-made proof, so it stays signed in.
        const proof = trigger === "update" ? (session as { passwordVersionProof?: unknown } | undefined)?.passwordVersionProof : undefined;
        if (account && !account.deletedAt && isValidPasswordVersionProof(proof, token.id, account.passwordVersion)) {
          token.passwordVersion = account.passwordVersion;
        }
        if (!account || !loginStillValid(account, token.passwordVersion)) return null;

        // Always from the account, never from what a browser sends.
        token.isAdmin = account.isAdmin;
        token.onboardingComplete = account.onboardingComplete;
        token.displayName = account.displayName;
        token.name = account.displayName ?? token.name;
        token.avatarUrl = account.avatarUrl;
        token.picture = account.avatarUrl ?? token.picture;

        // For "active this week" on the admin page. Only the latest time is kept, to the hour or so.
        const now = new Date();
        const last = account.lastActiveAt, newDay = !last || usageDay(last) !== usageDay(now);
        if (newDay || now.getTime() - last.getTime() > 3600_000) {
          // Only if it is still what we read, so that two requests at once count one person once.
          const saved = await db.user.updateMany({ where: { id: token.id, lastActiveAt: last }, data: { lastActiveAt: now } }).catch(() => undefined);
          if (newDay && saved?.count) count("people", "active"); // how many people, not who
        }
      }

      return token;
    },
    // Expose id and isAdmin on the session object used in components
    async session({ session, token }) {
      if (token) {
        session.user.id = (token.id as string) ?? "";
        session.user.isAdmin = Boolean(token.isAdmin);
        session.user.onboardingComplete = Boolean(token.onboardingComplete);
        session.user.avatarUrl = (token.avatarUrl as string | null) ?? null;
        session.user.displayName = (token.displayName as string | null) ?? null;
      }
      return session;
    },
  },

  pages: {
    signIn: "/auth/sign-in",
    error: "/auth/sign-in", // auth errors go back to sign-in with ?error=...
  },

  events: {
    async signIn({ user }) {
      const dbUser = user.email
        ? await findActiveUserByEmail(user.email)
        : user.id
          ? await findActiveUserById(user.id)
          : null;

      await db.adminEvent.create({
        data: {
          type: "signin",
          userEmail: user.email ? normalizeEmail(user.email) : undefined,
          userId: dbUser?.id,
        },
      });
    },
  },
});
