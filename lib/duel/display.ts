import { demoDisplayName, isDemoUsername } from "@/lib/auth/demo";

/**
 * Account names are stored lowercase ("pierre", "tony"); the duel shows them
 * as names, so they're capitalised on the way out.
 *
 * The reveal used to call one side "Toi", which reads oddly once both players
 * are watching the same commentary — one of them is always reading about
 * themselves in the second person while the other is named.
 */
export function playerName(username: string | null | undefined): string {
  if (!username) return "Adversaire";
  if (username === "bot") return "🤖 Bot";
  if (isDemoUsername(username)) return demoDisplayName(username) ?? "Invité";
  return username.charAt(0).toUpperCase() + username.slice(1);
}
