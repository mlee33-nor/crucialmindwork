import "server-only";

import { randomUUID } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";

import { getDb, users } from "@/db";
import { COOKIE_OPTIONS, SESSION_COOKIE, sign, verify } from "@/lib/session-cookie";

/**
 * Sessions.
 *
 * §3 names Supabase Auth or Clerk, and either drops in behind this module —
 * `requireUser()` is the only thing the rest of the app calls. What is here is
 * a signed-cookie session, which exists to satisfy a product requirement that
 * comes before either of them: §5.1 says onboarding must end with the user
 * *inside a simulation*, not on a sign-up form, and calls that the single most
 * important conversion decision in the product.
 *
 * The cookie itself is minted in `src/middleware.ts`, not here. Next.js only
 * permits cookie writes from middleware, server actions and route handlers, so
 * a server component that tried to create a session inline would throw and
 * every page would 500 on a first visit. This module reads the cookie the
 * middleware issued and makes sure a matching database row exists.
 */

export type SessionUser = typeof users.$inferSelect;

async function readUserId(): Promise<string | null> {
  const store = await cookies();
  return verify(store.get(SESSION_COOKIE)?.value);
}

/** Read the current user without creating one. Null when there is no row yet. */
export async function currentUser(): Promise<SessionUser | null> {
  const userId = await readUserId();
  if (!userId) return null;

  const db = await getDb();
  const [found] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return found ?? null;
}

/**
 * The user for this request, creating the row on first use.
 *
 * Anonymous users get a placeholder email keyed to their id, so the unique
 * constraint holds without a nullable column and without a second code path
 * for "real" users. `isAnonymous()` is how the UI tells them apart.
 */
/**
 * Deduped per request.
 *
 * A page, its layout and any server action inside it all call this, and
 * without `cache` each call is a separate SELECT. On PGlite those add up
 * fast enough to be felt.
 */
export const requireUser = cache(async function requireUser(): Promise<SessionUser> {
  const existing = await currentUser();
  if (existing) return existing;

  const db = await getDb();
  // Normally the id the middleware signed; the fallback covers a request that
  // somehow bypassed the matcher.
  const id = (await readUserId()) ?? randomUUID();

  // onConflictDoUpdate rather than DoNothing: two concurrent first requests
  // (a page and its prefetch) both reach this line, and DoNothing returns no
  // row for the loser.
  const [created] = await db
    .insert(users)
    .values({ id, email: `anon+${id}@level-ground.local` })
    .onConflictDoUpdate({ target: users.id, set: { id } })
    .returning();

  return created!;
});

export function isAnonymous(user: SessionUser): boolean {
  return user.email.endsWith("@level-ground.local");
}

/**
 * Attach an email to the session's existing user row.
 *
 * Deliberately not a "create account and migrate data" flow. The row already
 * owns their situation, their sessions and their transcripts; claiming it is a
 * rename.
 */
export async function claimAccount(
  email: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const user = await requireUser();
  const db = await getDb();

  const normalised = email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalised)) {
    return { ok: false, reason: "That does not look like an email address." };
  }

  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalised))
    .limit(1);
  if (taken && taken.id !== user.id) {
    return { ok: false, reason: "There is already an account with that address." };
  }

  await db.update(users).set({ email: normalised }).where(eq(users.id, user.id));
  return { ok: true };
}

/** Only callable from a server action or route handler — see the note above. */
export async function signOut(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export { COOKIE_OPTIONS, SESSION_COOKIE, sign };
