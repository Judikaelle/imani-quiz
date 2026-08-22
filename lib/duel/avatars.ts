/**
 * Les figures qu'un joueur peut prendre, choisies dans le salon avant la
 * partie.
 *
 * Module pur, sans import de lib/db : il est lu par le sélecteur côté client
 * comme par la validation côté serveur, et les deux doivent s'accorder sur la
 * même liste — même raison que lib/duel/match-format.ts.
 *
 * Dix silhouettes franchement différentes plutôt qu'une grande galerie : à la
 * taille d'une pastille, ce qui distingue deux joueurs est la forme et la
 * couleur, pas le détail. Le poulpe reprend celui de la carte joker du décor.
 */
export const AVATARS = [
  { id: "renard", emoji: "🦊", label: "Renard" },
  { id: "panda", emoji: "🐼", label: "Panda" },
  { id: "grenouille", emoji: "🐸", label: "Grenouille" },
  { id: "hibou", emoji: "🦉", label: "Hibou" },
  { id: "poulpe", emoji: "🐙", label: "Poulpe" },
  { id: "licorne", emoji: "🦄", label: "Licorne" },
  { id: "tigre", emoji: "🐯", label: "Tigre" },
  { id: "manchot", emoji: "🐧", label: "Manchot" },
  { id: "lion", emoji: "🦁", label: "Lion" },
  { id: "koala", emoji: "🐨", label: "Koala" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

/** La figure du bot, posée à la création : il ne passera jamais par le salon la choisir. */
export const BOT_AVATAR = "manchot";

/** Retenu d'une partie à l'autre : on ne rechoisit pas sa figure à chaque duel. */
export const AVATAR_KEY = "duel-avatar";

const BY_ID = new Map(AVATARS.map((a) => [a.id as string, a]));

/** Vrai pour un identifiant de la liste — la seule chose que le serveur accepte d'écrire. */
export function isAvatarId(value: unknown): value is AvatarId {
  return typeof value === "string" && BY_ID.has(value);
}

/**
 * L'emoji d'un identifiant, ou celui de repli.
 *
 * Un duel joué avant l'existence des figures n'en a aucune en base, et son
 * rejeu doit rester lisible plutôt que d'afficher un trou.
 */
export function avatarEmoji(id: string | null | undefined): string {
  return (id && BY_ID.get(id)?.emoji) || "🎭";
}

export function avatarLabel(id: string | null | undefined): string {
  return (id && BY_ID.get(id)?.label) || "Sans figure";
}
