/**
 * Retoucher une question depuis Debug › Corpus : ce qui est permis.
 *
 * Ce module ne parle pas à la base. L'écran l'importe pour son niveau et ses
 * limites, et le serveur pour valider : un formulaire de debug reste une
 * adresse qu'on peut appeler à la main, et la saisie s'y relit entièrement,
 * comme si elle venait d'ailleurs.
 *
 * La question est née dans Hyphe, et Hyphe doit pouvoir la relire. D'où des
 * règles qui sont les siennes : un QCM a
 * quatre propositions, dont la bonne réponse ; une note dit pourquoi une
 * proposition est FAUSSE, elle ne s'attache donc pas à la bonne.
 */

import { playerName } from "@/lib/duel/display";

export const NIVEAUX = ["facile", "moyen", "expert"] as const;
export type Niveau = (typeof NIVEAUX)[number];

/** Ce que l'écran affiche. La valeur `expert` est celle de Hyphe ; le jeu dit « Difficile ». */
export const NIVEAU_LABELS: Record<Niveau, string> = { facile: "Facile", moyen: "Moyen", expert: "Difficile" };

export const PROPOSITIONS_PAR_QCM = 4;

/**
 * L'astuce s'affiche en doré sous la réponse, dans une carte. Au-delà de 220
 * caractères elle déborde sur les petits écrans : l'écran le signale, et le
 * serveur ne refuse qu'au-delà de cette marge.
 */
export const LONGUEUR_CONSEILLEE_ASTUCE = 220;
export const LONGUEUR_MAX_ASTUCE = 320;

const LONGUEUR_MAX = {
  question: 600,
  proposition: 200,
  note: 300,
  reponse: 200,
  explication: 1200,
  variante: 600,
} as const;

/** Une question telle qu'on la lit, et telle qu'on la réécrit. Les noms sont ceux du schéma. */
export interface EtatQuestion {
  mode: "qcm" | "libre";
  question: string;
  answer: string;
  choices: string[] | null;
  choiceNotes: Record<string, string> | null;
  acceptedAnswers: string[] | null;
  explanation: string | null;
  mnemonic: string | null;
  difficulty: Niveau | null;
  variantes: string[] | null;
}

export type Champ = Exclude<keyof EtatQuestion, "mode">;

/** Ce que rend un enregistrement : les champs écrits, ou ce qui l'en a empêché. */
export type ResultatRetouche = { ok: true; champs: Champ[] } | { ok: false; erreurs: string[] };

/** Les noms qu'affiche l'écran, en face de ceux du schéma. */
export const CHAMP_LABELS: Record<Champ, string> = {
  question: "énoncé",
  answer: "bonne réponse",
  choices: "propositions",
  choiceNotes: "notes",
  acceptedAnswers: "formes acceptées",
  explanation: "explication",
  mnemonic: "astuce",
  difficulty: "niveau",
  variantes: "variantes",
};

/**
 * L'en-tête d'une note de vérification faite à la main : c'est elle qui la
 * reconnaît, dans le tableau comme dans le filtre.
 */
export const EN_TETE_A_LA_MAIN = "Vérifiée à la main";

/**
 * La note d'une question vérifiée à la main, depuis Debug › Corpus : qui et
 * quand, puis la note d'avant — ses sources, son constat —, gardée telle
 * quelle. Une nouvelle vérification remplace l'en-tête de la précédente au lieu
 * de s'empiler dessus.
 *
 * C'est la demande de Pierre du 10 octobre 2026 : une question retouchée et
 * enregistrée ne disait nulle part qu'un humain l'avait regardée.
 */
export function noteALaMain(username: string, quand: Date, ancienne: string | null): string {
  const date = quand.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
  const tete = `${EN_TETE_A_LA_MAIN} par ${playerName(username)}, le ${date}, dans Debug › Corpus.`;
  let reste = (ancienne ?? "").trim();
  if (reste.startsWith(EN_TETE_A_LA_MAIN)) {
    const fin = reste.indexOf("\n\n");
    reste = fin === -1 ? "" : reste.slice(fin + 2).trim();
  }
  return reste ? `${tete}\n\n${reste}` : tete;
}

/** Une note de vérification écrite à la main ? */
export function estVerifieeALaMain(note: string | null | undefined): boolean {
  return (note ?? "").startsWith(EN_TETE_A_LA_MAIN);
}

/**
 * Ce que l'historique d'une fiche dit d'une retouche, en mots d'écran.
 *
 * La levée d'un signalement écrit deux colonnes qui ne sont pas des champs du
 * formulaire, le statut et la note de vérification : elle se dit d'un mot, et
 * non par les noms du schéma — « factCheck, factCheckNote » ne parlait qu'à
 * qui avait lu le code. La vérification à la main aussi.
 */
export function resumerRetouche(changements: Record<string, { avant: unknown; apres: unknown }>): string[] {
  const statut = changements.factCheck;
  const aLaMain = "verifieeALaMain" in changements;
  return Object.keys(changements)
    .filter((nom) => !(nom === "factCheckNote" && (statut || aLaMain)) && !(nom === "factCheck" && aLaMain))
    .map((nom) => {
      if (nom === "verifieeALaMain") return "vérifiée à la main";
      // Le script d'application des lots signe ses écritures du numéro du lot.
      if (nom === "lotDAstuces") return `lot d'astuces ${String(changements.lotDAstuces.apres)}`;
      // Le même script écrit la traduction anglaise avec le français, sous `<champ>En`.
      if (nom.endsWith("En") && nom.slice(0, -2) in CHAMP_LABELS) return `${CHAMP_LABELS[nom.slice(0, -2) as Champ]} (anglais)`;
      if (nom !== "factCheck") return CHAMP_LABELS[nom as Champ] ?? nom;
      return statut.avant === "flagged" && statut.apres === "unverified"
        ? "signalement de Hyphe levé"
        : `statut de vérification (${String(statut.avant)} → ${String(statut.apres)})`;
    });
}

const CHAMPS: Champ[] = [
  "question",
  "answer",
  "choices",
  "choiceNotes",
  "acceptedAnswers",
  "explanation",
  "mnemonic",
  "difficulty",
  "variantes",
];

/** Ce que le formulaire envoie, tel quel. */
export interface Saisie {
  question: string;
  /** QCM : les quatre propositions, dans l'ordre où elles sont écrites. */
  propositions: string[];
  /** QCM : l'index de la bonne parmi `propositions`. */
  bonne: number;
  /** QCM : une note par proposition, ignorée pour la bonne. */
  notes: string[];
  /** Question libre : la réponse attendue. */
  reponse: string;
  /** Question libre : les autres formes acceptées, une par ligne. */
  acceptees: string[];
  explication: string;
  astuce: string;
  niveau: Niveau | "";
  variantes: string[];
}

/**
 * Un formulaire envoie ses zones de texte avec des retours à la ligne en CRLF,
 * et la base les garde en LF. Sans les ramener à LF, toute explication de deux
 * paragraphes passait pour retouchée, et s'écrivait en CRLF chez Hyphe.
 */
const texte = (valeur: FormDataEntryValue | null) => String(valeur ?? "").replace(/\r\n?/g, "\n");
const lignes = (valeur: FormDataEntryValue | null) => texte(valeur).split("\n");

/**
 * La saisie qui reproduit exactement un état — ce qu'enverrait le formulaire
 * ouvert sur la question, sans rien y toucher, `retouche` en plus. Les
 * corrections par lot (scripts/corriger-questions.ts) passent par elle pour
 * être jugées comme une retouche de Debug › Corpus.
 */
export function saisieDe(etat: EtatQuestion, retouche: Partial<Saisie> = {}): Saisie {
  const choix = etat.choices ?? [];
  return {
    question: etat.question,
    propositions: [...choix],
    bonne: choix.indexOf(etat.answer),
    notes: choix.map((c) => etat.choiceNotes?.[c] ?? ""),
    reponse: etat.mode === "libre" ? etat.answer : "",
    acceptees: etat.acceptedAnswers ?? [],
    explication: etat.explanation ?? "",
    astuce: etat.mnemonic ?? "",
    niveau: etat.difficulty ?? "",
    variantes: etat.variantes ?? [],
    ...retouche,
  };
}

/** Relit le formulaire. Rien n'y est encore jugé : c'est le travail de `valider`. */
export function lireSaisie(formulaire: FormData): Saisie {
  const indices = Array.from({ length: PROPOSITIONS_PAR_QCM }, (_, i) => i);
  const bonne = Number(texte(formulaire.get("bonne")));
  return {
    question: texte(formulaire.get("question")),
    propositions: indices.map((i) => texte(formulaire.get(`proposition-${i}`))),
    bonne: Number.isInteger(bonne) && texte(formulaire.get("bonne")) !== "" ? bonne : -1,
    notes: indices.map((i) => texte(formulaire.get(`note-${i}`))),
    reponse: texte(formulaire.get("reponse")),
    acceptees: lignes(formulaire.get("acceptees")),
    explication: texte(formulaire.get("explication")),
    astuce: texte(formulaire.get("astuce")),
    niveau: texte(formulaire.get("niveau")) as Saisie["niveau"],
    variantes: lignes(formulaire.get("variantes")),
  };
}

/** Une forme qui ne dépend pas de l'ordre des clés : celui d'un objet relu en JSON n'est pas garanti. */
function forme(valeur: unknown): string {
  return JSON.stringify(valeur ?? null, (_cle, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

/**
 * L'empreinte d'une question au moment où on l'ouvre.
 *
 * Pierre et Tony retouchent le même corpus : le formulaire porte l'empreinte
 * de ce qu'il a affiché, et le serveur refuse d'écrire si la question a
 * changé depuis — sans quoi le second enregistrement effacerait le premier
 * sans que personne le sache. FNV-1a sur la forme triée : de quoi distinguer
 * deux états, pas de quoi chiffrer.
 */
export function versionDe(etat: EtatQuestion): string {
  const source = forme(CHAMPS.map((c) => etat[c]));
  let h = 0x811c9dc5;
  for (let i = 0; i < source.length; i++) {
    h ^= source.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Une liste nettoyée : sans blancs autour, sans lignes vides, sans doublons à la casse près. */
function nettoyer(valeurs: string[]): string[] {
  const vues = new Set<string>();
  const sortie: string[] = [];
  for (const brute of valeurs) {
    const v = brute.trim();
    const cle = v.toLocaleLowerCase("fr");
    if (!v || vues.has(cle)) continue;
    vues.add(cle);
    sortie.push(v);
  }
  return sortie;
}

/**
 * Juge une saisie, et rend l'état qu'elle demande — ou ce qui l'empêche.
 *
 * Le mode ne se retouche pas : il décide de la forme même de la question, et
 * passer un QCM en libre (ou l'inverse) est une autre question.
 */
export function valider(saisie: Saisie, mode: EtatQuestion["mode"]): { etat: EtatQuestion } | { erreurs: string[] } {
  const erreurs: string[] = [];
  const trop = (valeur: string, max: number, quoi: string) => {
    if (valeur.length > max) erreurs.push(`${quoi} : ${valeur.length} caractères, ${max} au plus.`);
  };

  const question = saisie.question.trim();
  if (!question) erreurs.push("L'énoncé est vide.");
  trop(question, LONGUEUR_MAX.question, "L'énoncé");

  let answer = "";
  let choices: string[] | null = null;
  let choiceNotes: Record<string, string> | null = null;
  let acceptedAnswers: string[] | null = null;

  if (mode === "qcm") {
    const propositions = saisie.propositions.map((p) => p.trim());
    if (propositions.length !== PROPOSITIONS_PAR_QCM) {
      erreurs.push(`Un QCM a ${PROPOSITIONS_PAR_QCM} propositions, pas ${propositions.length}.`);
    }
    if (propositions.some((p) => !p)) erreurs.push("Une proposition est vide.");
    if (new Set(propositions.map((p) => p.toLocaleLowerCase("fr"))).size !== propositions.length) {
      erreurs.push("Deux propositions sont identiques.");
    }
    propositions.forEach((p, i) => trop(p, LONGUEUR_MAX.proposition, `La proposition ${i + 1}`));
    if (!(saisie.bonne >= 0 && saisie.bonne < propositions.length)) {
      erreurs.push("Aucune proposition n'est cochée comme bonne réponse.");
    } else {
      answer = propositions[saisie.bonne];
    }
    choices = propositions;
    const notes: Record<string, string> = {};
    propositions.forEach((p, i) => {
      const note = (saisie.notes[i] ?? "").trim();
      if (!note || i === saisie.bonne) return;
      trop(note, LONGUEUR_MAX.note, `La note de « ${p} »`);
      notes[p] = note;
    });
    choiceNotes = Object.keys(notes).length ? notes : null;
  } else {
    answer = saisie.reponse.trim();
    if (!answer) erreurs.push("La réponse est vide.");
    trop(answer, LONGUEUR_MAX.reponse, "La réponse");
    const acceptees = nettoyer(saisie.acceptees).filter((a) => a.toLocaleLowerCase("fr") !== answer.toLocaleLowerCase("fr"));
    acceptees.forEach((a) => trop(a, LONGUEUR_MAX.reponse, `La forme « ${a.slice(0, 30)} »`));
    acceptedAnswers = acceptees.length ? acceptees : null;
  }

  const explanation = saisie.explication.trim() || null;
  if (explanation) trop(explanation, LONGUEUR_MAX.explication, "L'explication");

  const mnemonic = saisie.astuce.trim() || null;
  if (mnemonic) trop(mnemonic, LONGUEUR_MAX_ASTUCE, "L'astuce");

  let difficulty: Niveau | null = null;
  if (saisie.niveau) {
    if ((NIVEAUX as readonly string[]).includes(saisie.niveau)) difficulty = saisie.niveau;
    else erreurs.push(`Niveau inconnu : « ${saisie.niveau} ».`);
  }

  const variantes = nettoyer(saisie.variantes);
  variantes.forEach((v, i) => trop(v, LONGUEUR_MAX.variante, `La variante ${i + 1}`));

  if (erreurs.length) return { erreurs };
  return {
    etat: {
      mode,
      question,
      answer,
      choices,
      choiceNotes,
      acceptedAnswers,
      explanation,
      mnemonic,
      difficulty,
      variantes: variantes.length ? variantes : null,
    },
  };
}

/** Les champs qui changent, avec leur valeur avant et après — ce que le journal garde. */
export function changementsEntre(avant: EtatQuestion, apres: EtatQuestion): Partial<Record<Champ, { avant: unknown; apres: unknown }>> {
  const changements: Partial<Record<Champ, { avant: unknown; apres: unknown }>> = {};
  for (const c of CHAMPS) {
    if (forme(avant[c]) !== forme(apres[c])) changements[c] = { avant: avant[c], apres: apres[c] };
  }
  return changements;
}
