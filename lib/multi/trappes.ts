import { fr } from "@/lib/i18n/fr";
import { playerName } from "@/lib/duel/display";
import {
  CONFIDENCE_BONUS_CORRECT,
  CONFIDENCE_BONUS_WRONG,
  comboBonus,
  DUEL_POINTS_BASE,
  DUEL_POINTS_CORRECT,
  DUEL_SPEED_BONUS,
} from "@/lib/duel/scoring";
import type { QuestionAuProjecteur } from "@/lib/multi/reveal";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Les trappes et le face-à-face : comment le projecteur dit la bonne réponse.
 *
 * Toutes les tuiles prenaient leur couleur ensemble, 0,7 s après la dernière
 * figure, et le suspense s'arrêtait là. Désormais les mauvaises tombent une à
 * une, de la plus légère à la plus lourde, puis les deux dernières se font
 * face, la lumière passant de l'une à l'autre, avant que la bonne ne s'allume
 * — la maquette retenue par Pierre le 31 octobre 2026.
 *
 * RIEN NE S'Y DEVINE. Pierre, à propos d'un tempo plus rapide pour les
 * questions sans histoire : « quand cela va vite, on saura : pas de
 * changement ». D'où les règles :
 *
 * - chaque temps a sa durée fixe ; seule une tuile vide, que tout le monde
 *   voit vide, tombe plus vite ;
 * - toujours la même forme : les trappes, puis le face-à-face ;
 * - la tuile qui affronte la bonne est tirée au sort parmi les autres, la
 *   question pour graine — même tirage sur tous les écrans, et rien à lire
 *   dans le choix ;
 * - « Si c'est… » s'affiche à chaque face-à-face, et dit ce que donnerait
 *   chacune des deux : l'enjeu, pas le résultat.
 *
 * Comme tout le projecteur, c'est une fonction du temps écoulé.
 */

/** Une trappe sur une tuile où sont tombées des figures. */
export const TRAPPE_MS = 1_500;
/** Une tuile vide tombe plus vite : tout le monde la voit vide. */
export const TRAPPE_VIDE_MS = 700;
/** Le temps de souffler entre la dernière figure posée et la première trappe. */
export const AVANT_LES_TRAPPES_MS = 500;
export const FACE_A_FACE_MS = 2_400;
/** À la dernière question, le face-à-face dure plus longtemps. */
export const FACE_A_FACE_FINALE_MS = 3_200;
/** Ce que met l'adversaire de la bonne à tomber, avant qu'elle ne s'allume. */
export const CHUTE_DE_L_ADVERSAIRE_MS = 1_200;
export const CHUTE_DE_L_ADVERSAIRE_VIDE_MS = 600;

/** De quelle hauteur une figure tombe, selon sa mise, en pixels : la mise, c'est la hauteur de la chute. */
export const CHUTE_DE_LA_MISE: Record<Confidence, number> = { low: 16, unsure: 12, medium: 20, high: 30, certain: 44 };
/** Et de quelle hauteur elle bondit, sur la bonne tuile. */
export const SAUT_DE_LA_MISE: Record<Confidence, number> = { low: 10, unsure: 13, medium: 19, high: 27, certain: 36 };

export interface FaceAFace {
  tuiles: [string, string];
  debut: number;
  fin: number;
  /** « Si c'est ça : … », pour chacune des deux tuiles, dans le même ordre. */
  si: [string, string];
}

export interface Trappes {
  /** Quand chaque tuile se décide, en millisecondes depuis le départ de la question. */
  quand: Record<string, number>;
  face: FaceAFace | null;
  /** Quand la bonne tuile s'allume. */
  verdict: number;
  /** Les chutes, dans l'ordre : chaque trappe, puis l'adversaire de la bonne. `choc` : un 🎯 y tombe. */
  chutes: { t: number; tuiles: string[]; choc: boolean }[];
}

/** Une graine tirée du texte : FNV-1a, sur 32 bits. */
function graineDe(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Les séries de bonnes réponses de chacun avant cette question : le bonus de série en dépend. */
export function seriesAvant(recap: Pick<QuestionAuProjecteur, "reponses">[], index: number, joueurs: string[]): Record<string, number> {
  const series: Record<string, number> = {};
  for (const u of joueurs) {
    let n = 0;
    for (let k = index - 1; k >= 0 && recap[k].reponses[u]?.correct; k--) n++;
    series[u] = n;
  }
  return series;
}

/**
 * Le score de chacun si cette tuile était la bonne — tout le barème : base,
 * bonne réponse, mise, éclair, série, et la saignée qui, elle, ne dépend pas
 * de la tuile.
 */
function scoresSiCetait(
  tuile: string,
  ligne: Pick<QuestionAuProjecteur, "reponses" | "detail">,
  joueurs: string[],
  avant: Record<string, number>,
  series: Record<string, number>,
): Record<string, number> {
  const justes = joueurs.filter((u) => ligne.reponses[u]?.choice === tuile);
  const meilleur = Math.min(...justes.map((u) => ligne.reponses[u]!.ms));
  const premiers = justes.filter((u) => ligne.reponses[u]!.ms === meilleur);
  const eclair = justes.length >= 2 && premiers.length === 1 ? premiers[0] : null;
  const scores: Record<string, number> = {};
  for (const u of joueurs) {
    const r = ligne.reponses[u];
    let points = 0;
    if (r) {
      const juste = r.choice === tuile;
      const bareme = juste ? CONFIDENCE_BONUS_CORRECT : CONFIDENCE_BONUS_WRONG;
      points =
        DUEL_POINTS_BASE +
        (juste ? DUEL_POINTS_CORRECT : 0) +
        (r.confidence ? bareme[r.confidence] : 0) +
        (u === eclair ? DUEL_SPEED_BONUS : 0) +
        (juste ? comboBonus((series[u] ?? 0) + 1) : 0);
    }
    scores[u] = (avant[u] ?? 0) + (ligne.detail?.[u]?.retard ?? 0) + points;
  }
  return scores;
}

function enTete(scores: Record<string, number>, joueurs: string[]): string | null {
  const tries = [...joueurs].sort((a, b) => scores[b] - scores[a]);
  return tries.length > 0 && (tries.length === 1 || scores[tries[0]] > scores[tries[1]]) ? tries[0] : null;
}

function rangDe(scores: Record<string, number>, joueurs: string[], u: string): number {
  return 1 + joueurs.filter((v) => scores[v] > scores[u]).length;
}

/**
 * Ce que dit « Si c'est… » sous chacune des deux tuiles : qui mènerait, sinon
 * ma place, sinon combien auraient trouvé. Il dit l'enjeu des deux côtés, donc
 * jamais le résultat.
 */
export function textesSi(
  duo: [string, string],
  ligne: Pick<QuestionAuProjecteur, "reponses" | "detail">,
  joueurs: string[],
  avant: Record<string, number>,
  series: Record<string, number>,
  moi: string,
  finale: boolean,
  ms: (typeof fr)["multi"]["si"] = fr.multi.si,
): [string, string] {
  const chefAvant = enTete(avant, joueurs);
  const [a, b] = duo.map((t) => scoresSiCetait(t, ligne, joueurs, avant, series));
  const tete = (l: string | null) => {
    if (!l) return ms.egaliteTete;
    if (finale) return l === moi ? ms.gagneMoi : ms.gagne(playerName(l));
    if (l === moi) return l === chefAvant ? ms.gardesTete : ms.prendsTete;
    return ms.teteAutre(playerName(l), l === chefAvant);
  };
  const rangAvant = joueurs.includes(moi) ? rangDe(avant, joueurs, moi) : 0;
  const place = (r: number) => (r < rangAvant ? ms.passes(ms.rang(r)) : r === rangAvant ? ms.restes(ms.rang(r)) : ms.recules(ms.rang(r)));
  const compte = (t: string) => {
    const k = joueurs.filter((u) => ligne.reponses[u]?.choice === t).length;
    const repondants = joueurs.filter((u) => ligne.reponses[u]).length;
    return k === 0 ? ms.personne : k === repondants && k >= 2 ? ms.cartonPlein : ms.bonnes(k);
  };
  const [ta, tb] = [enTete(a, joueurs), enTete(b, joueurs)];
  let dit: [string, string];
  if (ta !== tb) dit = [tete(ta), tete(tb)];
  else if (joueurs.includes(moi) && rangDe(a, joueurs, moi) !== rangDe(b, joueurs, moi)) dit = [place(rangDe(a, joueurs, moi)), place(rangDe(b, joueurs, moi))];
  else dit = [compte(duo[0]), compte(duo[1])];
  return [ms.siCestCa(dit[0]), ms.siCestCa(dit[1])];
}

/**
 * Quand chaque tuile tombe, le face-à-face et le verdict.
 *
 * `finChute` : quand la dernière figure se pose. Une question à réponse libre,
 * ou dont plusieurs tuiles sont justes, garde le verdict d'avant — toutes les
 * tuiles ensemble, 700 ms après : il n'y a pas une bonne tuile à opposer aux
 * autres.
 */
export function trappesDe({
  ligne,
  tuiles,
  joueurs,
  avant,
  series,
  finChute,
  finale,
  moi,
  mots,
}: {
  ligne: Pick<QuestionAuProjecteur, "questionId" | "answer" | "choices" | "reponses" | "detail">;
  /** Les tuiles, dans l'ordre de l'écran. */
  tuiles: string[];
  joueurs: string[];
  avant: Record<string, number>;
  series: Record<string, number>;
  finChute: number;
  finale: boolean;
  moi: string;
  /** Les mots du « Si c'est ça », dans la langue de l'écran. */
  mots?: (typeof fr)["multi"]["si"];
}): Trappes {
  const figures = (t: string) => joueurs.filter((u) => ligne.reponses[u]?.choice === t);
  const juste = (t: string) => t === ligne.answer || figures(t).some((u) => ligne.reponses[u]!.correct);
  const justes = tuiles.filter(juste);

  if (!ligne.choices || justes.length !== 1 || tuiles.length < 2) {
    const verdict = finChute + 700;
    return { quand: Object.fromEntries(tuiles.map((t) => [t, verdict])), face: null, verdict, chutes: [] };
  }

  const bonne = justes[0];
  const choc = (ts: string[]) => ts.some((t) => figures(t).some((u) => ligne.reponses[u]!.confidence === "certain"));
  // L'adversaire de la bonne, tiré parmi les autres — triées par leur texte,
  // pour que l'ordre de l'écran n'y entre pour rien.
  const autres = tuiles.filter((t) => t !== bonne).sort();
  const adversaire = autres[graineDe(`${ligne.questionId}:face-à-face`) % autres.length];
  // Les autres tombent avant, de la plus légère à la plus lourde : le poids,
  // c'est le nombre de figures, puis la hauteur de leurs mises.
  const poids = (t: string) =>
    figures(t).length * 100 + figures(t).reduce((s, u) => s + CHUTE_DE_LA_MISE[ligne.reponses[u]!.confidence ?? "medium"], 0);
  // PAS DE FACE-À-FACE ENTRE DEUX TUILES VIDES (Tony, 9 décembre 2026) : le
  // pile ou face n'a d'enjeu pour personne. L'adversaire tombe alors avec les
  // autres, et la bonne s'allume. Rien ne s'y devine : tout le monde voit ces
  // deux tuiles vides.
  const sansEnjeu = figures(bonne).length === 0 && figures(adversaire).length === 0;
  const eliminees = autres.filter((t) => sansEnjeu || t !== adversaire).sort((a, b) => poids(a) - poids(b) || a.localeCompare(b));
  // Deux trappes au plus : au-delà de quatre propositions, les plus légères tombent ensemble.
  const groupes = eliminees.length <= 2 ? eliminees.map((t) => [t]) : [eliminees.slice(0, -1), eliminees.slice(-1)];

  const quand: Record<string, number> = {};
  const chutes: Trappes["chutes"] = [];
  let c = finChute + AVANT_LES_TRAPPES_MS;
  for (const groupe of groupes) {
    for (const t of groupe) quand[t] = c;
    chutes.push({ t: c, tuiles: groupe, choc: choc(groupe) });
    c += groupe.some((t) => figures(t).length > 0) ? TRAPPE_MS : TRAPPE_VIDE_MS;
  }
  if (sansEnjeu) {
    quand[bonne] = c;
    return { quand, face: null, verdict: c, chutes };
  }
  const duo: [string, string] = tuiles.indexOf(adversaire) < tuiles.indexOf(bonne) ? [adversaire, bonne] : [bonne, adversaire];
  const face: FaceAFace = {
    tuiles: duo,
    debut: c,
    fin: c + (finale ? FACE_A_FACE_FINALE_MS : FACE_A_FACE_MS),
    si: textesSi(duo, ligne, joueurs, avant, series, moi, finale, mots),
  };
  c = face.fin;
  quand[adversaire] = c;
  chutes.push({ t: c, tuiles: [adversaire], choc: choc([adversaire]) });
  c += figures(adversaire).length > 0 ? CHUTE_DE_L_ADVERSAIRE_MS : CHUTE_DE_L_ADVERSAIRE_VIDE_MS;
  quand[bonne] = c;
  return { quand, face, verdict: c, chutes };
}

/**
 * La tuile allumée pendant le face-à-face : la lumière passe de l'une à
 * l'autre, de plus en plus vite. Null hors du face-à-face.
 */
export function tuileAllumee(face: FaceAFace | null, t: number): string | null {
  if (!face || t < face.debut || t >= face.fin) return null;
  let acc = 0;
  let pas = Math.min(420, (face.fin - face.debut) / 3);
  let k = 0;
  while (acc + pas <= t - face.debut) {
    acc += pas;
    k++;
    pas = Math.max(70, pas * 0.8);
  }
  return face.tuiles[k % 2];
}
