import { playerName } from "@/lib/duel/display";
import type { LigneDeClassement } from "@/lib/multi/scoring";

/**
 * Le podium de la finale : la partie se termine sur la scène du projecteur,
 * et non sur une page qui s'ouvre.
 *
 * Pierre, le 31 octobre 2026, dans la maquette retenue : « Dernière
 * question », un face-à-face plus long, « Si c'est ça, tu gagnes la partie »,
 * puis le podium sur la même scène. Le classement de fin s'ouvrait d'un coup,
 * son podium déjà en place : le vainqueur se lisait avant d'avoir été dit.
 *
 * Les marches montent une à une, de la troisième à la première, avec un
 * roulement avant la dernière. Elles suivent le classement de la partie
 * (`classer`) — le même que la page de fin, départage compris — et deux
 * joueurs à égalité parfaite montent ensemble, à la même hauteur.
 *
 * Comme tout le projecteur, c'est une fonction du temps écoulé.
 */

export const DUREE_DU_PODIUM_MS = 7_500;
/** Quand monte chaque marche, depuis le début du podium, selon son rang. */
export const MONTEE_DE_LA_TROISIEME_MS = 800;
export const MONTEE_DE_LA_DEUXIEME_MS = 2_200;
export const MONTEE_DE_LA_PREMIERE_MS = 5_200;
/** Le roulement, avant la première marche. */
export const ROULEMENT_MS = 3_400;
/** Les places suivantes, en une ligne, sous le titre. */
export const LA_SUITE_MS = 1_000;
/** « Victoire », au-dessus de qui gagne, une fois sa marche montée. */
export const VICTOIRE_MS = 5_600;

type Ligne = Pick<LigneDeClassement, "username" | "rang" | "points">;

export interface Marche extends Ligne {
  /** Quand elle monte, depuis le début du podium. */
  monte: number;
  /** La hauteur de la marche : 1 la plus haute. */
  hauteur: 1 | 2 | 3;
}

export interface Podium {
  /** Les trois premiers, dans l'ordre où l'œil les attend : deuxième, premier, troisième. */
  marches: Marche[];
  /** Les places suivantes. */
  suite: Ligne[];
  vainqueurs: string[];
}

const monteeDe = (rang: number) =>
  rang === 1 ? MONTEE_DE_LA_PREMIERE_MS : rang === 2 ? MONTEE_DE_LA_DEUXIEME_MS : MONTEE_DE_LA_TROISIEME_MS;

/** Le podium d'un classement final, rangs partagés compris. */
export function podiumDe(classement: Ligne[]): Podium {
  const marche = (l: Ligne): Marche => ({ ...l, monte: monteeDe(l.rang), hauteur: Math.min(3, l.rang) as 1 | 2 | 3 });
  const [premier, deuxieme, troisieme] = classement;
  return {
    marches: [deuxieme, premier, troisieme].filter((l): l is Ligne => l !== undefined).map(marche),
    suite: classement.slice(3),
    vainqueurs: classement.filter((l) => l.rang === 1).map((l) => l.username),
  };
}

const rangEcrit = (r: number) => (r === 1 ? "1ʳᵉ" : `${r}ᵉ`);
const points = (n: number) => `${n} ${Math.abs(n) > 1 ? "pts" : "pt"}`;

/** Ce que le podium dit à `moi`, une fois la première marche montée. */
export function phraseDuPodium(classement: Ligne[], moi: string): string {
  const vainqueurs = classement.filter((l) => l.rang === 1);
  const mien = classement.find((l) => l.username === moi);
  const noms = (ls: Ligne[]) => ls.map((l) => playerName(l.username)).join(" et ");
  if (!mien) {
    if (vainqueurs.length > 1) return `Victoire partagée : ${noms(vainqueurs)}, ${points(vainqueurs[0].points)}.`;
    return vainqueurs[0] ? `Victoire de ${noms(vainqueurs)}, avec ${points(vainqueurs[0].points)}.` : "";
  }
  if (mien.rang === 1) {
    const autres = vainqueurs.filter((l) => l.username !== moi);
    return autres.length ? `Victoire partagée avec ${noms(autres)}, ${points(mien.points)}.` : `Victoire : 1ʳᵉ place, ${points(mien.points)}.`;
  }
  return `Tu finis ${rangEcrit(mien.rang)}, avec ${points(mien.points)}.`;
}
