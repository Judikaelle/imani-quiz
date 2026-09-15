import { and, eq, isNull, like, ne, notLike, or, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { DEMO_USERNAME_PREFIX, isDemoUsername } from "@/lib/auth/demo";

/**
 * Entrer dans une salle — un duel ou des Playoffs, c'est la même porte.
 *
 * Les deux étaient écrites deux fois, à la table près : même cloisonnement des
 * comptes de démonstration, même « jamais les miens », même tri. Et elles
 * avaient déjà divergé, ce qui est la signature du copier-coller : la version
 * avec code n'avait pas la garde de statut que celle sans code portait depuis
 * toujours, et aucune des deux n'empêchait l'hôte de s'inscrire comme son
 * propre invité.
 *
 * La règle vit donc ici, une fois. Les deux requêtes restent chez elles — une
 * table n'est pas l'autre — mais elles ne décident plus rien.
 */

/** Ce qu'il faut faire de quelqu'un qui présente un code. */
export type Entree =
  /** Il est déjà de la partie : on lui rend sa salle, quel que soit l'état. */
  | { quoi: "dedans" }
  /** La place est libre et la salle attend : on l'y inscrit. */
  | { quoi: "prendre-la-place" }
  /** Quelqu'un d'autre l'occupe. */
  | { quoi: "complet" }
  /** Rien à ouvrir ici : pas de salle, ou une salle morte. */
  | { quoi: "introuvable" };

/**
 * Ce qu'on fait de l'arrivant.
 *
 * L'ordre des trois questions est la règle elle-même :
 *
 * 1. **Est-il déjà dedans ?** Hôte comme invité, on lui rend sa salle sans
 *    regarder l'état — rafraîchir sa page au milieu d'une partie ne doit pas
 *    fermer la porte, et l'hôte qui retape son propre code doit retomber chez
 *    lui, pas s'inscrire en face.
 * 2. **La place est-elle prise ?** Alors c'est complet, et le dire ainsi :
 *    « introuvable » laisserait croire à un code mal tapé.
 * 3. **La salle attend-elle encore ?** Une partie jouée ou abandonnée n'offre
 *    qu'un écran mort ; mieux vaut ne pas y entrer du tout.
 */
export function deciderEntree(
  salle: { status: string; hostUsername: string; guestUsername: string | null } | undefined | null,
  arrivant: string,
): Entree {
  if (!salle) return { quoi: "introuvable" };
  if (salle.hostUsername === arrivant || salle.guestUsername === arrivant) return { quoi: "dedans" };
  if (salle.guestUsername) return { quoi: "complet" };
  if (salle.status !== "waiting") return { quoi: "introuvable" };
  return { quoi: "prendre-la-place" };
}

/** Un code tel qu'on le tape : espaces autour, casse au choix. */
export function codeNormalise(brut: string): string {
  return brut.trim().toUpperCase();
}

/**
 * Les salles en attente qu'on a le droit de rejoindre sans code.
 *
 * Deux garde-fous, et les deux comptent. On ne rejoint pas les siennes — sans
 * quoi le raccourci ferait de l'hôte son propre adversaire. Et les comptes de
 * démonstration ne voient que ceux des autres comptes de démonstration : leurs
 * questions ne sortent pas du même pool, et une partie mêlée n'aurait rien à
 * jouer.
 *
 * Les colonnes sont passées en paramètre : c'est ce qui permet à la même règle
 * de servir la table des duels et celle des matchs, qui portent les mêmes
 * champs sous d'autres noms de table.
 */
export function clauseDuDernierEnAttente(
  colonnes: { status: SQLiteColumn; hostUsername: SQLiteColumn; guestUsername: SQLiteColumn },
  arrivant: string,
): SQL | undefined {
  const motif = `${DEMO_USERNAME_PREFIX}%`;
  return and(
    eq(colonnes.status, "waiting"),
    isDemoUsername(arrivant)
      ? like(colonnes.hostUsername, motif)
      : notLike(colonnes.hostUsername, motif),
    or(
      and(isNull(colonnes.guestUsername), ne(colonnes.hostUsername, arrivant)),
      eq(colonnes.guestUsername, arrivant),
    ),
  );
}
