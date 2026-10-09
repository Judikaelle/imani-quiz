/**
 * Le trajet d'une réponse de royale : les cases choisies l'une après l'autre,
 * avec leur instant et ce qui les a choisies.
 *
 * C'est ce que la scène de la trappe rejoue au moment de dire la bonne
 * réponse : chaque figure sort de sa colonne et refait sa sélection comme
 * elle s'est faite — en courbe et en clics à la souris, en sauts de case en
 * case à la manette. Un changement d'avis s'y voit : la royale l'autorise
 * jusqu'au chrono.
 *
 * Module pur, sans import de lib/db : lu par l'écran pour savoir d'où vient un
 * clic, par le serveur pour décider ce qu'il écrit, par la résolution pour
 * rendre une colonne qu'elle n'a pas écrite elle-même.
 */

/** Ce qui a choisi la case. La scène ne rejoue pas la manette comme la souris. */
export type EntreeDeSaisie = "souris" | "tactile" | "clavier" | "manette";

const ENTREES: readonly EntreeDeSaisie[] = ["souris", "tactile", "clavier", "manette"];

export function estEntreeDeSaisie(x: unknown): x is EntreeDeSaisie {
  return typeof x === "string" && (ENTREES as readonly string[]).includes(x);
}

/**
 * D'où vient le clic qui a choisi une proposition.
 *
 * Trois indices, que tous les navigateurs donnent sur un `click` :
 *
 * - `isTrusted` faux : le clic a été posé par le code. Dans ce jeu, un seul
 *   code clique les propositions, la navigation à la manette, qui presse Ⓐ par
 *   `element.click()` (lib/gamepad/use-gamepad-navigation.ts) ;
 * - `detail` à zéro : un clic sans compte de clics, celui qu'Entrée ou Espace
 *   déclenchent sur un bouton ;
 * - `pointerType` : la souris, un doigt ou un stylet. Firefox l'a longtemps
 *   tu sur `click` : sans lui, c'est la souris, faute de mieux.
 */
export function entreeDuClic(e: { isTrusted: boolean; detail: number; pointerType?: string }): EntreeDeSaisie {
  if (!e.isTrusted) return "manette";
  if (e.detail === 0) return "clavier";
  if (e.pointerType === "touch" || e.pointerType === "pen") return "tactile";
  return "souris";
}

/** Un pas : la case choisie, l'instant du choix (l'écoulé de la question), ce qui l'a choisie. */
export interface PasDeTrajet {
  choix: string;
  ms: number;
  entree: EntreeDeSaisie;
}

/**
 * Au-delà, le serveur n'allonge plus le trajet — la réponse, elle, se met
 * toujours à jour. Douze changements d'avis dans une question, c'est déjà un
 * gag ; la borne garde la ligne et la charge de résolution petites, quel que
 * soit ce qu'un appel fait à la main enverrait.
 */
export const MAX_PAS_DE_TRAJET = 12;

function estPas(x: unknown): x is PasDeTrajet {
  if (typeof x !== "object" || x === null) return false;
  const p = x as Record<string, unknown>;
  return typeof p.choix === "string" && typeof p.ms === "number" && Number.isFinite(p.ms) && estEntreeDeSaisie(p.entree);
}

/**
 * Le trajet à rejouer pour une réponse, tel que la base le garde — ou à défaut.
 *
 * `repli` est la réponse RETENUE (`choice`, `answered_at_ms`) : le trajet finit
 * toujours sur elle, parce que c'est là que la scène doit poser la figure, et
 * c'est elle qui coûte ou non une vie. Elle manque au trajet dans trois cas
 * ordinaires : une réponse d'avant la colonne, celle d'un bot (qui écrit sans
 * passer par `repondreMulti`), et un trajet plein, que le serveur n'allonge
 * plus. Sans réponse retenue, le silence : pas de trajet.
 *
 * Une ligne abîmée ne casse pas la scène : ce qui n'est pas un pas est écarté.
 */
export function trajetDeSort(brut: unknown, repli: { choix: string; ms: number } | null): PasDeTrajet[] {
  if (repli === null) return [];
  const pas = (Array.isArray(brut) ? brut.filter(estPas) : [])
    .map((p) => ({ choix: p.choix, ms: p.ms, entree: p.entree }))
    .sort((a, b) => a.ms - b.ms);
  // Deux clics de suite sur la même case n'en font qu'un : le second ne
  // déplace rien.
  const sansDoublon = pas.filter((p, i) => i === 0 || pas[i - 1].choix !== p.choix);
  const dernier = sansDoublon.at(-1);
  if (dernier?.choix !== repli.choix) {
    sansDoublon.push({ choix: repli.choix, ms: repli.ms, entree: dernier?.entree ?? "souris" });
  }
  return sansDoublon.slice(-MAX_PAS_DE_TRAJET);
}
