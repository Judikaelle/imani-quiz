/**
 * Les figures qu'un joueur peut prendre, choisies dans le salon avant la
 * partie.
 *
 * Module pur, sans import de lib/db : il est lu par le sélecteur côté client
 * comme par la validation côté serveur, et les deux doivent s'accorder sur la
 * même liste — même raison que lib/duel/match-format.ts.
 *
 * Cinquante figures, pas dix : le Battle Royale aligne deux colonnes de
 * vingt-cinq noms, et la promesse de cette grille est de repérer la sienne
 * d'un coup d'œil. À dix figures, cinquante joueurs en portent cinq fois la
 * même et la grille devient un mur de répétitions plutôt qu'un repère. C'est
 * aussi ce qu'attendent les bots de la tranche suivante : les instancier avec
 * sept figures reprises sept fois annulerait exactement ce que la liste sert
 * à distinguer.
 *
 * Ce que ça ne change pas : `AvatarId`, `BY_ID`, `isAvatarId`, `avatarEmoji`
 * et `avatarLabel` restent dérivés de cette liste — l'étendre ne touche rien
 * d'autre. La validation côté serveur (`isAvatarId`) n'accepte toujours qu'un
 * identifiant présent ici, la figure du bot (`BOT_AVATAR`) reste le manchot,
 * et la clé de stockage (`AVATAR_KEY`) reste partagée avec les réglages.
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
  { id: "loup", emoji: "🐺", label: "Loup" },
  { id: "ours", emoji: "🐻", label: "Ours" },
  { id: "chat", emoji: "🐱", label: "Chat" },
  { id: "chien", emoji: "🐶", label: "Chien" },
  { id: "lapin", emoji: "🐰", label: "Lapin" },
  { id: "souris", emoji: "🐭", label: "Souris" },
  { id: "hamster", emoji: "🐹", label: "Hamster" },
  { id: "ecureuil", emoji: "🐿️", label: "Écureuil" },
  { id: "herisson", emoji: "🦔", label: "Hérisson" },
  { id: "chauvesouris", emoji: "🦇", label: "Chauve-souris" },
  { id: "vache", emoji: "🐮", label: "Vache" },
  { id: "cochon", emoji: "🐷", label: "Cochon" },
  { id: "mouton", emoji: "🐑", label: "Mouton" },
  { id: "chevre", emoji: "🐐", label: "Chèvre" },
  { id: "cheval", emoji: "🐴", label: "Cheval" },
  { id: "zebre", emoji: "🦓", label: "Zèbre" },
  { id: "girafe", emoji: "🦒", label: "Girafe" },
  { id: "elephant", emoji: "🐘", label: "Éléphant" },
  { id: "rhinoceros", emoji: "🦏", label: "Rhinocéros" },
  { id: "hippopotame", emoji: "🦛", label: "Hippopotame" },
  { id: "singe", emoji: "🐵", label: "Singe" },
  { id: "gorille", emoji: "🦍", label: "Gorille" },
  { id: "kangourou", emoji: "🦘", label: "Kangourou" },
  { id: "paresseux", emoji: "🦥", label: "Paresseux" },
  { id: "loutre", emoji: "🦦", label: "Loutre" },
  { id: "moufette", emoji: "🦨", label: "Moufette" },
  { id: "ratonlaveur", emoji: "🦝", label: "Raton laveur" },
  { id: "castor", emoji: "🦫", label: "Castor" },
  { id: "cerf", emoji: "🦌", label: "Cerf" },
  { id: "bison", emoji: "🦬", label: "Bison" },
  { id: "chameau", emoji: "🐫", label: "Chameau" },
  { id: "dromadaire", emoji: "🐪", label: "Dromadaire" },
  { id: "lama", emoji: "🦙", label: "Lama" },
  { id: "leopard", emoji: "🐆", label: "Léopard" },
  { id: "crocodile", emoji: "🐊", label: "Crocodile" },
  { id: "tortue", emoji: "🐢", label: "Tortue" },
  { id: "lezard", emoji: "🦎", label: "Lézard" },
  { id: "serpent", emoji: "🐍", label: "Serpent" },
  { id: "dinosaure", emoji: "🦖", label: "Dinosaure" },
  { id: "baleine", emoji: "🐋", label: "Baleine" },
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
