/**
 * L'ordre des propositions au projecteur : celui que ce joueur a vu en jouant.
 *
 * Pierre, le 1er novembre 2026 : « la réponse affichée en haut à gauche est
 * toujours la bonne réponse et pas affichée dans le même ordre que la
 * partie ». Chaque écran mélange les propositions à sa façon pendant la
 * question (components/quiz/tour-de-question.tsx), mais le projecteur
 * reprenait l'ordre du contenu — où la bonne réponse est rangée la première.
 * La tuile en haut à gauche donnait donc la réponse avant le verdict, et on ne
 * retrouvait pas sa propre tuile là où on l'avait touchée.
 *
 * L'ordre vu est noté pendant la partie, dans la session de l'onglet : une
 * page rechargée le retrouve. Rouverte ailleurs — un autre appareil, l'onglet
 * fermé —, la partie le perd ; les propositions sont alors mélangées d'après
 * la question, le même mélange sur tous les écrans, et rien n'y met la bonne
 * réponse à une place fixe.
 */

const cle = (partieId: string) => `multi-ordre-des-propositions:${partieId}`;

/** Note l'ordre dans lequel ce joueur a vu les propositions d'une question. */
export function noterOrdreVu(partieId: string, questionId: string, ordre: readonly string[]): void {
  try {
    const ordres = lireOrdresVus(partieId);
    ordres[questionId] = [...ordre];
    sessionStorage.setItem(cle(partieId), JSON.stringify(ordres));
  } catch {
    // Stockage refusé (navigation privée, quota) : le mélange de repli prendra le relais.
  }
}

/** Les ordres notés pour cette partie, question par question. Vide quand rien n'a été noté ou lisible. */
export function lireOrdresVus(partieId: string): Record<string, string[]> {
  try {
    const brut = sessionStorage.getItem(cle(partieId));
    const lu: unknown = brut ? JSON.parse(brut) : null;
    return lu && typeof lu === "object" && !Array.isArray(lu) ? (lu as Record<string, string[]>) : {};
  } catch {
    return {};
  }
}

/** Une graine tirée du texte : FNV-1a, sur 32 bits. */
export function graineDe(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * L'ordre des tuiles d'une question au projecteur.
 *
 * L'ordre vu s'il est connu, et s'il porte bien les mêmes propositions — un
 * contenu retouché depuis en aurait changé une. Sinon, un mélange tiré de la
 * question elle-même : stable d'un rendu et d'un écran à l'autre.
 */
export function ordreDesTuiles(choices: readonly string[], questionId: string, vu?: readonly string[] | null): string[] {
  if (vu && vu.length === choices.length && choices.every((c) => vu.includes(c))) return [...vu];
  let s = graineDe(questionId) || 1;
  const hasard = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const tuiles = [...choices];
  for (let i = tuiles.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [tuiles[i], tuiles[j]] = [tuiles[j], tuiles[i]];
  }
  return tuiles;
}
