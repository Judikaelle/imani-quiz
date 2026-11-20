/**
 * Ce qui part d'une sauvegarde de Hyphe vers la base de questions de Tricky
 * Quiz.
 *
 * La conception est dans docs/superpowers/specs/2026-11-20-transfert-du-
 * corpus-design.md. Les questions de culture générale passent à Tricky Quiz,
 * qui en devient le seul propriétaire ; Hyphe garde ses propres données. Ce
 * module ne fait que choisir — il ne lit ni n'écrit aucune base.
 *
 * Les lignes sont celles d'une sauvegarde : noms de colonnes SQL, colonnes
 * JSON gardées en texte. Elles partent telles quelles, sauf le contenu des
 * fiches, vidé.
 */

/** Une ligne d'une table, telle que la sauvegarde l'écrit. */
export type Ligne = Record<string, unknown>;

export interface TablesDeHyphe {
  quiz_question: Ligne[];
  document: Ligne[];
  entity_type: Ligne[];
  document_type: Ligne[];
}

export interface Selection {
  questions: Ligne[];
  /** Les fiches qui rangent ces questions — titre gardé, contenu vidé. */
  documents: Ligne[];
  /** Les thèmes `cg-*`, et eux seuls. */
  themes: Ligne[];
  /** Les liaisons fiche ↔ thème `cg-*`. */
  liaisons: Ligne[];
  /** Les questions de la base de connaissance emportées parce que déjà jouées. */
  horsCulture: string[];
}

const estDeCultureGenerale = (t: Ligne) => typeof t.slug === "string" && t.slug.startsWith("cg-");

/**
 * Une fiche, sans son contenu.
 *
 * Tricky Quiz n'en affiche que le titre, comme sujet de la question. Le
 * contenu — un article, ou les notes personnelles de Pierre pour une fiche
 * de la base de connaissance — reste chez Hyphe. Les colonnes obligatoires
 * reçoivent une valeur vide plutôt que d'être retirées : la structure de la
 * table reste celle que Hyphe et Tricky Quiz lisent.
 */
function sansContenu(fiche: Ligne): Ligne {
  return { ...fiche, content_json: "{}", content_text: "", infobox: null, infobox_text: "", essentials: null };
}

/**
 * Choisit ce qui part.
 *
 * `jouees` : les identifiants que la base de jeu retient. Une question de la
 * base de connaissance qui y figure part aussi — sinon l'historique la
 * perdrait en silence —, mais **sans aucun thème** : le tirage ne prend que
 * ce qui porte un thème `cg-*`, même sous « Toutes les matières », et une
 * question sans thème ne peut donc plus jamais être tirée.
 */
export function selectionner(tables: TablesDeHyphe, jouees: ReadonlySet<string> = new Set()): Selection {
  const themes = tables.entity_type.filter(estDeCultureGenerale);
  const idsDesThemes = new Set(themes.map((t) => t.id));

  // Seules les liaisons vers un thème de culture générale comptent : une
  // fiche mixte perd ses thèmes de la base de connaissance.
  const liaisonsCg = tables.document_type.filter((l) => idsDesThemes.has(l.type_id));
  const fichesCg = new Set(liaisonsCg.map((l) => l.document_id));

  const questionsCg = tables.quiz_question.filter((q) => fichesCg.has(q.document_id));
  const dejaPrises = new Set(questionsCg.map((q) => q.id));
  const horsCulture = tables.quiz_question.filter((q) => jouees.has(String(q.id)) && !dejaPrises.has(q.id));

  const questions = [...questionsCg, ...horsCulture];
  const fichesVoulues = new Set(questions.map((q) => q.document_id));
  const documents = tables.document.filter((d) => fichesVoulues.has(d.id)).map(sansContenu);
  // Et seulement celles des fiches qui partent : une fiche de culture
  // générale sans aucune question reste chez Hyphe, et sa liaison avec elle —
  // sinon la clé étrangère refuse l'import (vu le 20 novembre 2026).
  const liaisons = liaisonsCg.filter((l) => fichesVoulues.has(l.document_id));

  const presentes = new Set(documents.map((d) => d.id));
  const orphelines = questions.filter((q) => !presentes.has(q.document_id)).map((q) => q.id);
  if (orphelines.length) {
    // Une sauvegarde incomplète : mieux vaut s'arrêter que d'écrire des
    // questions dont la fiche manque — les lectures font une jointure interne,
    // et elles disparaîtraient sans un mot.
    throw new Error(`${orphelines.length} question(s) sans leur fiche dans la sauvegarde : ${orphelines.slice(0, 3).join(", ")}…`);
  }

  return { questions, documents, themes, liaisons, horsCulture: horsCulture.map((q) => String(q.id)) };
}

/**
 * Les identifiants de questions qu'une sauvegarde de la base de jeu retient.
 *
 * La sauvegarde est un fichier SQL (`npm run sauvegarde`). On y cherche tous
 * les identifiants, et l'on ne garde que ceux du corpus : les autres sont des
 * parties, des séances, des joueurs.
 */
export function questionsJoueesDans(texte: string, idsDuCorpus: ReadonlySet<string>): Set<string> {
  const trouves = texte.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) ?? [];
  return new Set(trouves.filter((id) => idsDuCorpus.has(id)));
}
