import { demoDisplayName, isDemoUsername } from "@/lib/auth/demo";
import { EMOJI_BOT } from "@/lib/emoji/firefox";
import { caractereDe } from "@/lib/multi/bots";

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
  if (username === "bot") return `${EMOJI_BOT} Bot`;
  // Les bots du Multijoueur ont chacun un nom : à sept, « Bot » ne dirait plus
  // qui a fait quoi. Et le numéro de l'exemplaire dès le second : une royale à
  // cinquante répète sept caractères sept fois, et sans lui la grille affiche
  // sept fois « Bip » sans qu'on puisse suivre aucun d'eux.
  const bot = caractereDe(username);
  if (bot) return bot.numero > 1 ? `${EMOJI_BOT} ${bot.nom} ${bot.numero}` : `${EMOJI_BOT} ${bot.nom}`;
  if (isDemoUsername(username)) return demoDisplayName(username) ?? "Anonyme";
  return username.charAt(0).toUpperCase() + username.slice(1);
}
