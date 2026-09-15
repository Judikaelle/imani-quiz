import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession } from "@/lib/db/schema";

/**
 * The duel row, but only for someone actually playing in it.
 *
 * Every mutation below is reachable as a server action — a plain POST
 * carrying a duel id, and that id is on screen for anyone in the room. Being
 * signed in was the only check, so any account could abandon a duel it was
 * not in, run another pair's reveal on, or file answers alongside them.
 * Returns the row so callers don't have to fetch it a second time.
 */
export async function duelForParticipant(db: DrizzleDb, duelId: string, username: string) {
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return null;
  if (session.hostUsername !== username && session.guestUsername !== username) return null;
  return session;
}

