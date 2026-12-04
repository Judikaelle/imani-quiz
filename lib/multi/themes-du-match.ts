import { getDb } from "@/lib/db/client";
import { ALL_THEMES, type MatchThemeMode, RANDOM_THEME } from "@/lib/duel/match-format";
import { collectQuestionIdsWithTypes, shuffled } from "@/lib/quiz/queries";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import type { Langue } from "@/lib/i18n/langues";

/**
 * Le programme des matières d'un Playoffs, décidé une fois, à la création.
 *
 * Écrit pour les Playoffs du duel, et repris tel quel par ceux du
 * Multijoueur : le calcul ne dépend ni du nombre de joueurs ni du moteur de
 * manche. Il a quitté lib/duel/match.ts quand le duel a été retiré, le
 * 4 octobre 2026.
 */

/**
 * Les thèmes parmi lesquels un tirage « aléatoire » pioche : culture générale
 * seulement, et seulement ceux qui portent au moins une question dans le mode
 * du match.
 *
 * Ce second filtre n'est pas une précaution de confort. Le tirage se faisait
 * sur listQuizThemes(), qui compte les questions tous modes confondus : un
 * thème riche en texte libre mais vide en QCM pouvait sortir, et la manche
 * n'avait alors plus rien à tirer. Pour la manche 1 c'est une erreur à la
 * création, que le formulaire sait montrer ; pour les suivantes, la manche est
 * créée par l'arbitre pendant le sondage de la salle — le match aurait gelé
 * sans rien dire.
 */
async function randomThemeSlugs(mode: "qcm" | "libre", langue: Langue): Promise<string[]> {
  const questions = await collectQuestionIdsWithTypes(getDb());
  const slugs = new Set<string>();
  for (const question of questions) {
    if (question.mode !== mode) continue;
    // Même raison que le mode : un thème sans question traduite laisserait
    // une manche en anglais sans rien à tirer.
    if (langue !== "fr" && !question.langues.has(langue)) continue;
    for (const type of question.types) if (type.startsWith("cg-")) slugs.add(type);
  }
  return [...slugs];
}

/**
 * One random theme per round. Recycles the shuffled pool if there are more
 * rounds than available themes rather than repeating the same one
 * back-to-back where avoidable.
 */
function spreadRandomly(slugs: string[], maxRounds: number): (string | null)[] {
  if (slugs.length === 0) return Array.from({ length: maxRounds }, () => null);
  const themes: string[] = [];
  while (themes.length < maxRounds) themes.push(...shuffled(slugs));
  return themes.slice(0, maxRounds);
}

/**
 * Turns the creator's intent into one concrete theme per round, once, at
 * creation time.
 *
 * Everything downstream reads the match's themes and never learns which mode
 * produced it — and because the theme of a round that hasn't started is
 * withheld, a hand-picked programme stays as hidden from the opponents as a
 * drawn one.
 */
export async function resolveThemes(
  maxRounds: number,
  themeMode: MatchThemeMode,
  chosen: string[] | undefined,
  mode: "qcm" | "libre",
  langue: Langue = "fr",
): Promise<(string | null)[]> {
  // Toutes les matières : aucune manche n'a de thème, toutes piochent partout.
  if (themeMode === "all") return Array.from({ length: maxRounds }, () => null);
  const slugs = await randomThemeSlugs(mode, langue);
  const drawOne = () => (slugs.length ? slugs[Math.floor(Math.random() * slugs.length)] : null);

  if (themeMode === "manual") {
    // Une manche laissée sur « Aléatoire » est tirée pour elle seule : un
    // programme peut donc mêler manches décidées et manches mystère. Et une
    // manche sur « Toutes les matières » n'a pas de thème du tout — elle
    // pioche dans tout ce qui existe.
    // Une manche dont la matière n'existe pas est tirée au sort, et non
    // écrite : l'action s'appelle à la main, et une manche au slug inventé
    // faisait échouer chaque lancement de la manche suivante — le match
    // restait en cours, sans suite, pour toute la table (audit du
    // 1er décembre 2026).
    const connues = new Set(slugs);
    return Array.from({ length: maxRounds }, (_, i) => {
      const pick = chosen?.[i];
      if (pick === ALL_THEMES) return null;
      if (typeof pick !== "string" || !pick || pick === RANDOM_THEME) return drawOne();
      return slugsDeMatieres(pick).every((s) => connues.has(s)) && slugsDeMatieres(pick).length > 0 ? pick : drawOne();
    });
  }
  return spreadRandomly(slugs, maxRounds);
}
