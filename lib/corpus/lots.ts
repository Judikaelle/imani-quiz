import type { QuestionDuCorpus } from "./csv";

/**
 * Les lots d'astuces : quel morceau du corpus traiter, dans quel ordre.
 *
 * Tony et Pierre écrivent les astuces chacun de leur côté (novembre 2026).
 * Pour ne jamais traiter deux fois la même question, l'ordre ne se décide
 * pas à la main : il se calcule ici depuis l'export, le même pour les deux,
 * et chacun prend un numéro de lot. « Je fais le lot 3 » suffit.
 *
 * L'ordre suit la Battle Royale : ses premiers tours ne posent que des
 * questions faciles (lib/multi/progression.ts), que TOUT LE MONDE voit ;
 * les difficiles ne voient que les survivants. Dans chaque niveau, une
 * question sans astuce passe avant une astuce trop longue, qui passe avant
 * celles déjà bonnes, qu'on ne retouche pas.
 */

/** L'astuce reste 6,4 s à l'écran (ASTUCE_MS, lib/multi/trappe.ts) : à peu près cent caractères lus. */
export const LONGUEUR_MAX_ASTUCE = 100;
export const TAILLE_DE_LOT = 250;

const RANG_DU_NIVEAU = { facile: 0, moyen: 1, expert: 2 } as const;

/** Ce qu'une question demande : une astuce, une plus courte, ou rien. */
export function besoin(q: Pick<QuestionDuCorpus, "mnemonic">): "sans-astuce" | "trop-longue" | null {
  if (!q.mnemonic?.trim()) return "sans-astuce";
  if (q.mnemonic.length > LONGUEUR_MAX_ASTUCE) return "trop-longue";
  return null;
}

/** Les questions que le jeu tire et qui demandent une astuce, dans l'ordre où les traiter. */
export function ordreDeTraitement(corpus: readonly QuestionDuCorpus[]): QuestionDuCorpus[] {
  const rangDuBesoin = (q: QuestionDuCorpus) => (besoin(q) === "sans-astuce" ? 0 : 1);
  return corpus
    .filter((q) => q.mode === "qcm" && q.types.some((t) => t.startsWith("cg-")) && besoin(q) !== null)
    .sort(
      (a, b) =>
        (a.niveau ? RANG_DU_NIVEAU[a.niveau] : 3) - (b.niveau ? RANG_DU_NIVEAU[b.niveau] : 3) ||
        rangDuBesoin(a) - rangDuBesoin(b) ||
        a.id.localeCompare(b.id),
    );
}

/** Le lot n° `numero` (à partir de 1). Vide au-delà du dernier. */
export function lot(corpus: readonly QuestionDuCorpus[], numero: number, taille = TAILLE_DE_LOT): QuestionDuCorpus[] {
  if (!Number.isInteger(numero) || numero < 1) throw new Error(`Numéro de lot invalide : ${numero}`);
  return ordreDeTraitement(corpus).slice((numero - 1) * taille, numero * taille);
}

/** Ce qu'on rend pour une question d'un lot. */
export interface AstuceRendue {
  id: string;
  /** Une phrase, cent caractères au plus, qui accroche la réponse à quelque chose de mémorable. */
  astuce: string;
  /** Un dessin expliquerait-il la réponse ? */
  dessin: "utile" | "possible" | "non";
  /** Ce qu'il montrerait, en une phrase — obligatoire si le dessin est utile. */
  idee?: string;
  /** Un fait de l'astuce qu'on n'a pas pu vérifier sûrement. */
  aVerifier?: string;
}

/** Les défauts d'un lot rendu, une phrase chacun ; vide s'il est bon. */
export function verifierLot(rendues: readonly AstuceRendue[], attendues: readonly QuestionDuCorpus[]): string[] {
  const defauts: string[] = [];
  const parId = new Map(attendues.map((q) => [q.id, q]));
  const vues = new Set<string>();
  for (const r of rendues) {
    const q = parId.get(r.id);
    const nom = `${r.id.slice(0, 8)}`;
    if (!q) defauts.push(`${nom} : n'est pas dans ce lot.`);
    if (vues.has(r.id)) defauts.push(`${nom} : rendue deux fois.`);
    vues.add(r.id);
    const a = r.astuce?.trim() ?? "";
    if (!a) defauts.push(`${nom} : astuce vide.`);
    if (a.length > LONGUEUR_MAX_ASTUCE) defauts.push(`${nom} : astuce de ${a.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus.`);
    if (!["utile", "possible", "non"].includes(r.dessin)) defauts.push(`${nom} : dessin « ${r.dessin} » inconnu.`);
    if (r.dessin === "utile" && !r.idee?.trim()) defauts.push(`${nom} : dessin utile sans idée.`);
    if (q && q.mnemonic && a === q.mnemonic.trim()) defauts.push(`${nom} : astuce inchangée alors qu'elle était trop longue.`);
  }
  for (const q of attendues) if (!vues.has(q.id)) defauts.push(`${q.id.slice(0, 8)} : manquante.`);
  return defauts;
}
