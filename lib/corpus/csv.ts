/**
 * Le corpus de Hyphe, lu depuis l'export CSV que Pierre en fait.
 *
 * Le tri des questions (novembre 2026) se fait sur une copie locale : on la
 * mesure, on la relit, on la réécrit, et seules les retouches retenues
 * repartent vers Hyphe. Cette copie arrive d'un export de Hyphe — un CSV —,
 * et ce module le relit dans la même forme que `scripts/exporter-corpus.ts`
 * écrit quand on lit la base directement : le reste du travail n'a qu'une
 * forme à connaître.
 *
 * Le format, tel que le premier export (10 novembre 2026) l'a montré :
 * - séparateur `;`, BOM en tête, fins de ligne CRLF ou LF, guillemets à la
 *   RFC 4180 — et des retours à la ligne DANS les cellules (explications
 *   suivies de leur source, notes par choix) ;
 * - propositions, réponses acceptées et variantes jointes par ` | ` ;
 * - notes par choix : une par ligne, `proposition → note`. Une proposition
 *   peut contenir elle-même `→` (« 6 CO2 + 6 H2O + lumière → C6H12O6 … ») :
 *   on reconnaît donc la proposition en tête de ligne, au lieu de couper à la
 *   première flèche.
 */

export type Niveau = "facile" | "moyen" | "expert";

export interface QuestionDuCorpus {
  id: string;
  /** Les slugs des types du document — `cg-…` pour la culture générale. */
  types: string[];
  /** Le titre de la fiche de Hyphe d'où vient la question. */
  fiche: string;
  mode: "qcm" | "libre";
  niveau: Niveau | null;
  question: string;
  choices: string[] | null;
  answer: string;
  acceptedAnswers: string[] | null;
  choiceNotes: Record<string, string> | null;
  explanation: string | null;
  mnemonic: string | null;
  variantes: string[] | null;
  factCheck: "unverified" | "verified" | "flagged";
  factCheckNote: string | null;
  image: string | null;
  /** AAAA-MM-JJ. */
  createdAt: string | null;
}

/** Les colonnes que l'export doit porter, dans ses mots. */
export const COLONNES = [
  "id",
  "thèmes",
  "fiche",
  "mode",
  "difficulté",
  "énoncé",
  "choix",
  "réponse",
  "réponses acceptées",
  "notes par choix",
  "explication",
  "astuce",
  "variantes",
  "vérification",
  "note de vérification",
  "image",
  "créée le",
] as const;

/** Les lignes d'un CSV à la RFC 4180, cellules non retouchées. */
export function lireCsv(texte: string, separateur = ";"): string[][] {
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let cellule = "";
  let entreGuillemets = false;
  const t = texte.charCodeAt(0) === 0xfeff ? texte.slice(1) : texte;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (entreGuillemets) {
      if (c === '"' && t[i + 1] === '"') {
        cellule += '"';
        i++;
      } else if (c === '"') {
        entreGuillemets = false;
      } else {
        cellule += c;
      }
    } else if (c === '"' && cellule === "") {
      entreGuillemets = true;
    } else if (c === separateur) {
      ligne.push(cellule);
      cellule = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      ligne.push(cellule);
      lignes.push(ligne);
      ligne = [];
      cellule = "";
    } else {
      cellule += c;
    }
  }
  if (entreGuillemets) throw new Error("CSV tronqué : des guillemets ne se referment jamais.");
  if (cellule !== "" || ligne.length > 0) {
    ligne.push(cellule);
    lignes.push(ligne);
  }
  return lignes;
}

const liste = (brut: string): string[] | null => {
  const morceaux = brut
    .split(" | ")
    .map((m) => m.trim())
    .filter(Boolean);
  return morceaux.length ? morceaux : null;
};
const texteOuNul = (brut: string): string | null => (brut.trim() ? brut : null);

/** Les notes par choix : chaque ligne commence par l'une des propositions, puis ` → `. */
export function lireNotes(brut: string, propositions: readonly string[]): Record<string, string> | null {
  if (!brut.trim()) return null;
  // La plus longue d'abord : une proposition qui en prolonge une autre doit gagner.
  const parLongueur = [...propositions].sort((a, b) => b.length - a.length);
  const notes: Record<string, string> = {};
  for (const ligne of brut.split(/\r?\n/).filter((l) => l.trim())) {
    const p = parLongueur.find((x) => ligne.startsWith(`${x} → `));
    if (!p) throw new Error(`note sans proposition reconnue : « ${ligne.slice(0, 60)}… »`);
    notes[p] = ligne.slice(p.length + 3);
  }
  return notes;
}

/**
 * Les questions de l'export, et ce qui n'a pas pu se lire.
 *
 * Une ligne illisible n'arrête pas l'import : elle est écartée et dite, avec
 * son identifiant. Un en-tête qui ne porte pas les colonnes attendues, si —
 * c'est l'export entier qui a changé de forme.
 */
export function questionsDuCsv(texte: string): { questions: QuestionDuCorpus[]; erreurs: string[] } {
  const [entete, ...lignes] = lireCsv(texte);
  const manquantes = COLONNES.filter((c) => !entete?.includes(c));
  if (manquantes.length) throw new Error(`Colonnes absentes de l'export : ${manquantes.join(", ")}.`);
  const col = Object.fromEntries(COLONNES.map((c) => [c, entete.indexOf(c)])) as Record<(typeof COLONNES)[number], number>;

  const questions: QuestionDuCorpus[] = [];
  const erreurs: string[] = [];
  const vus = new Set<string>();
  for (const [n, cellules] of lignes.entries()) {
    if (cellules.length === 1 && cellules[0] === "") continue;
    const v = (c: (typeof COLONNES)[number]) => cellules[col[c]] ?? "";
    const id = v("id").trim();
    try {
      if (!id) throw new Error("sans identifiant");
      if (vus.has(id)) throw new Error("identifiant en double");
      const mode = v("mode");
      if (mode !== "qcm" && mode !== "libre") throw new Error(`mode inconnu « ${mode} »`);
      const niveau = v("difficulté");
      if (niveau && niveau !== "facile" && niveau !== "moyen" && niveau !== "expert") throw new Error(`niveau inconnu « ${niveau} »`);
      const verification = v("vérification");
      if (verification !== "unverified" && verification !== "verified" && verification !== "flagged") {
        throw new Error(`vérification inconnue « ${verification} »`);
      }
      const answer = v("réponse");
      const choices = mode === "qcm" ? liste(v("choix")) : null;
      if (mode === "qcm" && (!choices || !choices.includes(answer))) throw new Error("la réponse n'est pas parmi les propositions");
      questions.push({
        id,
        types: v("thèmes").split(",").map((t) => t.trim()).filter(Boolean),
        fiche: v("fiche"),
        mode,
        niveau: (niveau || null) as Niveau | null,
        question: v("énoncé"),
        choices,
        answer,
        acceptedAnswers: liste(v("réponses acceptées")),
        choiceNotes: choices ? lireNotes(v("notes par choix"), choices) : null,
        explanation: texteOuNul(v("explication")),
        mnemonic: texteOuNul(v("astuce")),
        variantes: liste(v("variantes")),
        factCheck: verification,
        factCheckNote: texteOuNul(v("note de vérification")),
        image: texteOuNul(v("image")),
        createdAt: texteOuNul(v("créée le")),
      });
      vus.add(id);
    } catch (erreur) {
      erreurs.push(`ligne ${n + 2}${id ? ` (${id})` : ""} : ${erreur instanceof Error ? erreur.message : erreur}`);
    }
  }
  return { questions, erreurs };
}
