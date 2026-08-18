// Identity helpers for the shared "demo" account — pure, no DB import, so
// this is safe to import from both client components (login form, home
// page) and server code (login action, duel engine).
//
// One password is shared with everyone testing the app, but the duel engine
// identifies players by their exact `username` string (duel_session.host_
// username/guest_username, duel_answer.username, unique per question) — two
// people both logged in as literally "demo" would collide as the same
// player. So logging in as "demo" asks for a display name once, which gets
// folded into a unique per-session identity like "demo:Léa|a3f21c" that's
// what actually goes in the session cookie and every DB row. playerName()
// (lib/duel/display.ts) strips it back down to just "Léa" everywhere it's
// shown, so the technical suffix never surfaces.

/** The literal login username everyone shares — never what ends up in a session cookie or a DB row (see makeDemoIdentity). */
export const DEMO_LOGIN_USERNAME = "demo";

export const DEMO_USERNAME_PREFIX = "demo:";

export function isDemoUsername(username: string | null | undefined): boolean {
  return !!username && username.startsWith(DEMO_USERNAME_PREFIX);
}

function randomSuffix(): string {
  const bytes = new Uint8Array(3);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Builds the unique per-session identity from a chosen display name.
 *
 * "|" is the delimiter demoDisplayName splits on, so it's stripped from the
 * input along with ":" (which would otherwise be ambiguous with the
 * "demo:" prefix) rather than escaped — a testing feature doesn't need to
 * round-trip arbitrary punctuation, just render a name back cleanly.
 */
export function makeDemoIdentity(displayName: string): string {
  const safe = displayName.replace(/[|:]/g, "").trim().slice(0, 24) || "Invité";
  return `${DEMO_USERNAME_PREFIX}${safe}|${randomSuffix()}`;
}

/** Inverse of makeDemoIdentity — the chosen display name, or null if `identity` isn't a demo identity. */
export function demoDisplayName(identity: string | null | undefined): string | null {
  if (!identity || !isDemoUsername(identity)) return null;
  const rest = identity.slice(DEMO_USERNAME_PREFIX.length);
  const lastPipe = rest.lastIndexOf("|");
  return lastPipe === -1 ? rest : rest.slice(0, lastPipe);
}
