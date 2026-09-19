/**
 * Une partie qui n'a jamais été jouée, mais qui compte pour de vrai.
 *
 * Le Banc a besoin d'un duel sous les yeux pour régler quoi que ce soit, et
 * n'a aucune raison d'en écrire un en base : ce qu'on regarde, ce sont des
 * durées et des macarons, pas un historique. La partie est donc fabriquée en
 * mémoire — mais avec le VRAI barème et le VRAI choix de scénario, sans quoi
 * le banc réglerait autre chose que le jeu.
 *
 * L'onglet Projecteur du mode debug reste là pour l'autre besoin : voir un
 * reveal complet, sur de vraies questions, écrit dans les vraies tables.
 */
import { revealScript, type RevealFacts, type RevealScript, stepBoundaries } from "@/lib/duel/reveal-script";
import { questionPoints } from "@/lib/duel/scoring";
import { serieALaQuestion } from "@/lib/duel/serie";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import type { ReglageJoueur, ReglageQuestion } from "@/lib/debug/reveal";
import type { ReglageTemps } from "@/lib/reveal/reglage";

export interface QuestionDuBanc {
  facts: RevealFacts;
  script: RevealScript;
  /** Les frontières de temps, pour placer le curseur et les poignées. */
  bornes: number[];
  ptsMien: number;
  ptsSien: number;
  /**
   * Le détail terme à terme, du vrai barème.
   *
   * Il n'était pas fabriqué, « une ventilation inventée se donnerait pour un
   * calcul ». Elle ne l'est pas : `questionPoints` est la fonction du jeu, et
   * c'est déjà elle qui donne les points ci-dessus. La laisser de côté rendait
   * le décompte vide au Banc — deux noms, deux avatars, et rien à régler dans
   * la page qui règle le pas de l'addition.
   */
  detailMien: DuelPointsBreakdown;
  detailSien: DuelPointsBreakdown;
  avantMien: number;
  avantSien: number;
  apresMien: number;
  apresSien: number;
  changementDeTete: boolean;
}

const justesse = (j: ReglageJoueur): boolean | null => (j.ms === null ? null : j.juste);

/**
 * Déroule la partie question par question.
 *
 * Les scores se cumulent, donc l'ordre compte : la série d'une question tient
 * à celles d'avant, et le changement de tête au classement d'avant.
 */
export function fabriquerPartie(
  reglages: ReglageQuestion[],
  temps: ReglageTemps,
  limitMs: number,
): QuestionDuBanc[] {
  const correctsMien = reglages.map((r) => justesse(r.moi));
  const correctsSien = reglages.map((r) => justesse(r.lui));

  let cumulMien = 0;
  let cumulSien = 0;
  return reglages.map((r, i) => {
    const lesDeuxJustes = correctsMien[i] === true && correctsSien[i] === true;
    const plusRapide = (a: number | null, b: number | null) => a !== null && b !== null && a < b;

    /**
     * Le net d'une question : ses points moins ce que le temps a pris.
     *
     * Le brut se cumulait ici, comme il se cumulait au projecteur — et le Banc
     * affichait donc le même total faux que le jeu. Le plafond par le score
     * courant est celui de scorePlayer : on ne prend pas ce qui n'existe pas.
     */
    const detailDe = (j: ReglageJoueur, corrects: (boolean | null)[], vite: boolean) =>
      questionPoints({
        correct: justesse(j) === true,
        confidence: j.ms === null ? null : j.confiance,
        combo: justesse(j) === true ? serieALaQuestion(corrects, i) : 0,
        speedBonus: lesDeuxJustes && vite,
        answeredAtMs: j.ms,
        limitMs,
      });

    const detailMien = detailDe(r.moi, correctsMien, plusRapide(r.moi.ms, r.lui.ms));
    const detailSien = detailDe(r.lui, correctsSien, plusRapide(r.lui.ms, r.moi.ms));
    // Le net, plafonné par le score courant comme dans scorePlayer : on ne
    // prend pas ce qui n'existe pas. Le brut se cumulait ici comme il se
    // cumulait au projecteur, et le Banc affichait le même total faux.
    const ptsMien = detailMien.points - Math.min(detailMien.saignee, cumulMien);
    const ptsSien = detailSien.points - Math.min(detailSien.saignee, cumulSien);

    const avantMien = cumulMien;
    const avantSien = cumulSien;
    cumulMien += ptsMien;
    cumulSien += ptsSien;

    // Le même calcul que dans duel-reveal.tsx : la tête change quand le signe
    // de l'écart s'inverse, et qu'il y avait déjà des points en jeu.
    const changementDeTete =
      Math.sign(avantMien - avantSien) !== Math.sign(cumulMien - cumulSien) &&
      Math.sign(cumulMien - cumulSien) !== 0 &&
      (avantMien > 0 || avantSien > 0);

    const facts: RevealFacts = {
      stakeA: r.moi.ms === null ? null : r.moi.confiance,
      stakeB: r.lui.ms === null ? null : r.lui.confiance,
      correctA: correctsMien[i],
      correctB: correctsSien[i],
      msA: r.moi.ms,
      msB: r.lui.ms,
      // Le Banc le règle par question : voir ReglageQuestion.memeErreur.
      memeChoix: r.moi.ms === null || r.lui.ms === null ? null : r.memeErreur,
      leadChanged: changementDeTete,
      last: i === reglages.length - 1,
    };
    const script = revealScript(facts, temps);

    return {
      facts,
      script,
      bornes: stepBoundaries(script),
      ptsMien,
      ptsSien,
      detailMien,
      detailSien,
      avantMien,
      avantSien,
      apresMien: cumulMien,
      apresSien: cumulSien,
      changementDeTete,
    };
  });
}
