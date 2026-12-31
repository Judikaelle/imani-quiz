/**
 * Les nouvelles questions : ce qu'il leur faut pour entrer dans le corpus.
 *
 * Depuis le 28 novembre 2026, les questions naissent dans Tricky Quiz, plus
 * dans Hyphe (décision de Pierre). Hyphe les vérifiait et leur donnait leur
 * niveau ; ce module tient la même exigence, à l'entrée : une question qui
 * ne la remplit pas n'est pas écrite. Il ne parle à aucune base — l'écriture
 * est dans scripts/ajouter-questions.ts.
 *
 * Le format est celui des questions déjà là (un QCM de quatre propositions,
 * la bonne d'abord, une note par mauvaise), plus ce que Pierre a demandé :
 * DEUX sources, une astuce, un niveau — et le dessin quand il aide, qui se
 * relie ensuite par l'identifiant (lib/dessins/corpus.ts).
 */
import { LANGUES, type Langue } from "@/lib/i18n/langues";
import { LONGUEUR_MAX_ASTUCE, LONGUEUR_MAX_INFORMATION } from "./lots";
import { defautsDuLotTraduit, type QuestionTraduite } from "./traductions";

export const NIVEAUX_DE_NOUVELLE = ["facile", "moyen", "expert"] as const;

/**
 * Une proposition se lit d'un coup d'œil, dans une tuile : soixante
 * caractères au plus. Le corpus en compte 14 en médiane et 45 au
 * 90e centile ; une règle à 200 (celle de Debug › Corpus) laissait passer
 * des phrases entières.
 */
export const LONGUEUR_MAX_PROPOSITION = 60;

/**
 * La bonne réponse ne doit pas se reconnaître à sa longueur. Elle est
 * refusée quand elle dépasse de moitié la plus longue des mauvaises — et
 * d'au moins cet écart, pour ne pas juger « 1843 » contre « 12 ».
 */
export const ECART_MIN_TRAHISSANT = 8;

/** Une question naît dans toutes les langues du jeu (décidé le 5 décembre 2026). */
export const LANGUES_DE_TRADUCTION = LANGUES.filter((l): l is Exclude<Langue, "fr"> => l !== "fr");

/** Le format des lots de lib/corpus/traductions/, sans l'identifiant : c'est celui de la question. */
export type TraductionDeNouvelle = Omit<QuestionTraduite, "id">;

export interface NouvelleQuestion {
  /** Fixé une fois pour toutes dans le lot : c'est lui qui relie le dessin. */
  id: string;
  /** Un thème de culture générale (`cg-*`) : la question rejoint sa fiche. */
  theme: string;
  question: string;
  /** Quatre propositions, la bonne d'abord, comme dans le reste du corpus. */
  choices: string[];
  answer: string;
  /** Une note par mauvaise proposition : pourquoi elle est fausse. */
  choiceNotes: Record<string, string>;
  /** Le texte, puis « \n\nSource : <url> ; <url> ». */
  explanation: string;
  mnemonic: string;
  difficulty: (typeof NIVEAUX_DE_NOUVELLE)[number];
  /** Ce qui a été vérifié, contre quoi : la question entre « vérifiée ». */
  factCheckNote: string;
  /**
   * Sa traduction dans chaque autre langue du jeu, prête : sans elle, la
   * question ne sort jamais dans une partie de cette langue, et rien ne le dit.
   */
  traductions: Record<(typeof LANGUES_DE_TRADUCTION)[number], TraductionDeNouvelle>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SOURCES = /\n\nSource : (https?:\/\/\S+) ; (https?:\/\/\S+)$/;

/** Les deux sources de l'explication, ou null si elle n'en porte pas deux. */
export function sourcesDe(explication: string): [string, string] | null {
  const m = SOURCES.exec(explication);
  return m ? [m[1], m[2]] : null;
}

/** Ce qui empêche la question d'entrer, ou une liste vide. */
export function defautsDe(q: NouvelleQuestion): string[] {
  const d: string[] = [];
  if (!UUID.test(q.id)) d.push("l'identifiant n'est pas un UUID");
  if (!q.theme?.startsWith("cg-")) d.push(`thème « ${q.theme} » : un thème cg-* est attendu`);
  if (!q.question?.trim()) d.push("l'énoncé est vide");
  if (q.question?.length > 600) d.push(`énoncé de ${q.question.length} caractères, 600 au plus`);

  const choix = q.choices ?? [];
  if (choix.length !== 4) d.push(`${choix.length} propositions, il en faut 4`);
  if (new Set(choix.map((c) => c.trim().toLocaleLowerCase("fr"))).size !== choix.length) d.push("deux propositions sont identiques");
  for (const c of choix) {
    if (!c.trim()) d.push("une proposition est vide");
    if (c.length > LONGUEUR_MAX_PROPOSITION) d.push(`proposition de ${c.length} caractères, ${LONGUEUR_MAX_PROPOSITION} au plus : « ${c} »`);
  }
  if (choix[0] !== q.answer) d.push("la bonne réponse doit être la première proposition");

  const mauvaises = choix.filter((c) => c !== q.answer);
  const plusLongueMauvaise = Math.max(0, ...mauvaises.map((c) => c.length));
  if (q.answer.length > plusLongueMauvaise * 1.5 && q.answer.length - plusLongueMauvaise >= ECART_MIN_TRAHISSANT) {
    d.push(`la bonne réponse se reconnaît à sa longueur (${q.answer.length} caractères, ${plusLongueMauvaise} pour la plus longue des autres)`);
  }

  const notes = q.choiceNotes ?? {};
  const cles = Object.keys(notes);
  for (const m of mauvaises) if (!notes[m]?.trim()) d.push(`pas de note pour « ${m} »`);
  for (const c of cles) if (!mauvaises.includes(c)) d.push(`note pour « ${c} », qui n'est pas une mauvaise proposition`);
  for (const [c, n] of Object.entries(notes)) if (n.length > 300) d.push(`note de « ${c} » : ${n.length} caractères, 300 au plus`);

  const explication = q.explanation ?? "";
  const sources = sourcesDe(explication);
  if (!sources) d.push("l'explication ne finit pas par « \\n\\nSource : <url> ; <url> » — deux sources");
  else if (sources[0] === sources[1]) d.push("les deux sources sont la même adresse");
  if (sources && !explication.slice(0, explication.lastIndexOf("\n\nSource :")).trim()) d.push("l'explication n'a que ses sources");
  if (explication.length > LONGUEUR_MAX_INFORMATION) d.push(`explication de ${explication.length} caractères, ${LONGUEUR_MAX_INFORMATION} au plus`);

  if (!q.mnemonic?.trim()) d.push("pas d'astuce");
  else if (q.mnemonic.length > LONGUEUR_MAX_ASTUCE) d.push(`astuce de ${q.mnemonic.length} caractères, ${LONGUEUR_MAX_ASTUCE} au plus`);
  if (!NIVEAUX_DE_NOUVELLE.includes(q.difficulty)) d.push(`niveau « ${q.difficulty} » : facile, moyen ou expert`);
  if (!q.factCheckNote?.trim()) d.push("pas de note de vérification");
  for (const langue of LANGUES_DE_TRADUCTION) d.push(...defautsDeLaTraduction(q.traductions?.[langue], langue, q.id));
  return d;
}

/** Ce qui manque à une traduction pour entrer avec sa question — préfixé de la langue. */
function defautsDeLaTraduction(t: TraductionDeNouvelle | undefined, langue: string, id: string): string[] {
  if (!t) return [`pas de traduction en ${langue}`];
  const d = defautsDuLotTraduit([{ ...t, id }]).map((x) => x.replace(/^#0 \S+ : /, ""));
  if (t.statut !== "traduite") d.push(`la traduction n'est pas prête : ${t.raison ?? t.statut}`);
  if (t.choix?.length !== 4) d.push(`${t.choix?.length ?? 0} propositions, il en faut 4`);
  for (const m of (t.choix ?? []).slice(1)) if (!t.notesParChoix?.[m]?.trim()) d.push(`pas de note pour « ${m} »`);
  if (!t.explication?.trim()) d.push("pas d'explication");
  if (!t.astuce?.trim()) d.push("pas d'astuce");
  return d.map((x) => `${langue} : ${x}`);
}

/** Les défauts d'un lot entier, préfixés de la question qui les porte ; les doublons compris. */
export function defautsDuLot(lot: NouvelleQuestion[]): string[] {
  const d: string[] = [];
  const ids = new Set<string>();
  const enonces = new Set<string>();
  lot.forEach((q, i) => {
    const qui = `${i + 1} (${q.id?.slice(0, 8)})`;
    for (const x of defautsDe(q)) d.push(`${qui} : ${x}`);
    if (ids.has(q.id)) d.push(`${qui} : identifiant en double`);
    ids.add(q.id);
    const enonce = q.question?.trim().toLocaleLowerCase("fr");
    if (enonces.has(enonce)) d.push(`${qui} : énoncé en double`);
    enonces.add(enonce);
  });
  return d;
}
