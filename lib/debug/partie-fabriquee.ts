import { type ScorableAnswer } from "@/lib/duel/scoring";
import type { EtatDePartie, LigneDeRecap } from "@/lib/multi/etat";
import { detailDe } from "@/lib/multi/course-au-classement";
import { vainqueurDeVitesse } from "@/lib/multi/regles";
import { classer, scorePartie, type LigneDeClassement } from "@/lib/multi/scoring";
import type { Confidence } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * UNE PARTIE FABRIQUÉE, pour regarder le projecteur du Multijoueur sans jouer
 * (Debug › Éprouver › « Le reveal de l'Arène », Tony, 2 décembre 2026 :
 * « montre-moi le reveal, et que je puisse cocher des réglages »).
 *
 * Le score passe par le VRAI barème (`scorePartie`, le même que le serveur) :
 * points, vagues de la course, bataille au temps et classement sont ceux
 * qu'une partie réelle donnerait avec ces réponses. Seules les réponses sont
 * inventées — et la question montrée suit la situation qu'on a choisie.
 */

/** Ce que la table a fait de la question montrée. */
export type SituationFabriquee = "partage" | "carton" | "hecatombe" | "contre-tous" | "troupeau" | "mouton-noir";

export const SITUATIONS_FABRIQUEES: { id: SituationFabriquee; label: string }[] = [
  { id: "partage", label: "Partagée" },
  { id: "carton", label: "Carton plein" },
  { id: "hecatombe", label: "Hécatombe" },
  { id: "contre-tous", label: "Une voix contre toutes" },
  { id: "troupeau", label: "Le troupeau" },
  { id: "mouton-noir", label: "Une seule erreur" },
];

export interface ReglagesDeLaPartie {
  /** De 2 à 8, moi compris. */
  joueurs: number;
  situation: SituationFabriquee;
  /** Ma réponse à la question montrée : juste, fausse, ou aucune. */
  moi: "juste" | "faux" | "silence";
  maMise: Confidence;
  /** La question montrée, à partir de 0 : les précédentes font l'histoire du classement. */
  index: number;
  /** La question montrée est la dernière : elle s'annonce et finit sur le récap. */
  finale: boolean;
  /** Un autre tirage des mises et des temps des autres. */
  graine: number;
  /**
   * Les mises des autres à la question montrée : au hasard, ou toutes basses
   * (🎲, 😕) — pour qu'une seule personne détonne avec 🎯 (la confiance d'abord).
   */
  misesDesAutres: "hasard" | "basses";
  /**
   * Une table écrite d'avance pour la question montrée — chaque réponse et
   * chaque confiance, moi compris —, celle des situations de la maquette « La
   * confiance au reveal » (14 décembre 2026). Elle passe avant la situation,
   * ma réponse, les mises des autres et le nombre de joueurs. Null : la table
   * se tire comme avant.
   */
  tableDeConfiance: IdDeTable | null;
}

/** Une place à la table : la bonne réponse, ou la fausse n° 0, 1, 2 ; et la confiance. */
type Place = { r: "bonne" | 0 | 1 | 2; c: Confidence };

export type IdDeTable = "ego" | "seul-sur" | "coup-de-bol" | "hecatombe" | "carton-timide" | "troupeau-sur" | "tout-perdu" | "banale";

/**
 * Les situations de la maquette, chacune avec le moment où sa confiance se
 * révèle (lib/multi/arene.ts, `revelationDeConfiance`). Moi d'abord.
 */
export const TABLES_DE_CONFIANCE: { id: IdDeTable; label: string; moment: string; places: Place[] }[] = [
  {
    id: "ego",
    label: "L'ego puni",
    moment: "avant",
    places: [{ r: 0, c: "certain" }, { r: "bonne", c: "unsure" }, { r: 1, c: "low" }, { r: "bonne", c: "low" }, { r: 2, c: "unsure" }],
  },
  {
    id: "seul-sur",
    label: "Une voix sûre contre la table",
    moment: "avant",
    places: [{ r: 0, c: "unsure" }, { r: "bonne", c: "certain" }, { r: 0, c: "low" }, { r: 1, c: "unsure" }, { r: 0, c: "low" }, { r: 2, c: "unsure" }],
  },
  {
    id: "hecatombe",
    label: "L'hécatombe des yeux fermés",
    moment: "juste avant le verdict",
    places: [{ r: 0, c: "certain" }, { r: 1, c: "certain" }, { r: 0, c: "high" }, { r: 2, c: "certain" }, { r: 1, c: "high" }, { r: 0, c: "certain" }],
  },
  {
    id: "troupeau-sur",
    label: "Le troupeau qui y croit",
    moment: "juste avant le verdict",
    places: [{ r: 0, c: "high" }, { r: 0, c: "certain" }, { r: 0, c: "high" }, { r: 0, c: "certain" }, { r: "bonne", c: "medium" }],
  },
  {
    id: "coup-de-bol",
    label: "Le coup de bol",
    moment: "en chute",
    places: [{ r: 0, c: "high" }, { r: 0, c: "medium" }, { r: "bonne", c: "low" }, { r: 1, c: "medium" }, { r: 2, c: "high" }],
  },
  {
    id: "carton-timide",
    label: "Le carton timide",
    moment: "en chute",
    places: [{ r: "bonne", c: "unsure" }, { r: "bonne", c: "low" }, { r: "bonne", c: "unsure" }, { r: "bonne", c: "low" }, { r: "bonne", c: "unsure" }],
  },
  {
    id: "tout-perdu",
    label: "Tout misé, tout perdu",
    moment: "en chute",
    places: [{ r: "bonne", c: "medium" }, { r: "bonne", c: "high" }, { r: "bonne", c: "unsure" }, { r: "bonne", c: "high" }, { r: 2, c: "certain" }],
  },
  {
    id: "banale",
    label: "Une table sans histoire",
    moment: "au sort de chacun",
    places: [{ r: "bonne", c: "high" }, { r: 0, c: "medium" }, { r: "bonne", c: "medium" }, { r: 1, c: "unsure" }, { r: "bonne", c: "certain" }],
  },
];

export const REGLAGES_PAR_DEFAUT: ReglagesDeLaPartie = {
  joueurs: 6,
  situation: "partage",
  moi: "juste",
  maMise: "high",
  index: 0,
  finale: false,
  graine: 1,
  misesDesAutres: "hasard",
  tableDeConfiance: null,
};

/** Les autres de la table, dans l'ordre où ils s'assoient. */
const AUTRES = ["lea", "sami", "ines", "malo", "jade", "noe", "zoe"];

const QUESTIONS: Pick<SessionQuestion, "question" | "choices" | "answer">[] = [
  { question: "Quelle est la capitale de l'Australie ?", choices: ["Sydney", "Canberra", "Melbourne", "Perth"], answer: "Canberra" },
  { question: "Combien de cœurs a une pieuvre ?", choices: ["1", "2", "3", "8"], answer: "3" },
  { question: "Quel est le plus long fleuve de France ?", choices: ["La Seine", "La Loire", "Le Rhône", "La Garonne"], answer: "La Loire" },
  // Des réponses longues, pour voir leur texte en entier sur les tuiles (Tony, 9 décembre 2026).
  {
    question: "Situé dans le massif d'Arabika en Abkhazie, quel gouffre est devenu en 2004 la première cavité naturelle explorée au-delà de 2 000 mètres de profondeur ?",
    choices: ["Le gouffre Krubera-Voronja", "Le gouffre Lamprechtsofen", "Le gouffre Sarma", "Le gouffre Veryovkina"],
    answer: "Le gouffre Krubera-Voronja",
  },
  { question: "En quelle année l'Homme a-t-il marché sur la Lune ?", choices: ["1965", "1969", "1972", "1959"], answer: "1969" },
];

const MISES: Confidence[] = ["low", "unsure", "medium", "high", "certain"];

/** Un tirage de 0 à 1, toujours le même pour les mêmes nombres. */
function tirage(...n: number[]): number {
  const x = Math.sin(n.reduce((a, b, i) => a + b * (127.1 + i * 311.7), 0.5)) * 43_758.5453;
  return x - Math.floor(x);
}

function questionDe(k: number): SessionQuestion {
  const q = QUESTIONS[k % QUESTIONS.length];
  return {
    id: `debug-arene-${k}`,
    mode: "qcm",
    question: q.question,
    choices: q.choices,
    answer: q.answer,
    acceptedAnswers: null,
    // Aussi longs que le corpus le permet : c'est la place qu'ils prennent sous la salle qu'on vient vérifier.
    explanation:
      "Choisie en 1908 comme compromis entre Sydney et Melbourne, qui se disputaient le titre, la ville fut dessinée par Walter Burley Griffin et Marion Mahony Griffin. Le Parlement s'y est installé en 1927, dans un bâtiment provisoire qui servit soixante et un ans.\n\nSource : https://fr.wikipedia.org/wiki/Canberra",
    image: null,
    mnemonic: "CANberra : le CAN-ton neutre, entre Sydney et Melbourne qui se chamaillaient.",
    choiceNotes: null,
    documentId: "debug",
    documentTitle: "Partie fabriquée",
    documentSlug: "debug",
  };
}

/**
 * Qui a juste à la question montrée, selon la situation — moi à part, qui
 * suis réglé à la main. `i` est la place de l'autre (0 pour le premier).
 */
function justeSelonLaSituation(situation: SituationFabriquee, i: number, nAutres: number): boolean {
  switch (situation) {
    case "carton":
      return true;
    case "hecatombe":
      return false;
    case "contre-tous":
      return false;
    case "mouton-noir":
      return i !== nAutres - 1;
    case "troupeau":
      return i < Math.max(1, Math.floor(nAutres / 3));
    case "partage":
      return i % 2 === 0;
  }
}

/** La mauvaise réponse d'un autre : toute la table sur la même au troupeau, éparpillée sinon. */
function mauvaiseReponse(q: SessionQuestion, situation: SituationFabriquee, i: number): string {
  const fausses = q.choices!.filter((c) => c !== q.answer);
  return situation === "troupeau" ? fausses[0] : fausses[i % fausses.length];
}

export function partieFabriquee(
  r: ReglagesDeLaPartie,
  moi: string,
): { etat: EtatDePartie; recap: LigneDeRecap[]; classement: LigneDeClassement[] } {
  const table = TABLES_DE_CONFIANCE.find((x) => x.id === r.tableDeConfiance) ?? null;
  const nAutres = table ? table.places.length - 1 : Math.max(1, Math.min(7, r.joueurs - 1));
  const usernames = [moi, ...AUTRES.slice(0, nAutres)];
  const total = r.finale ? r.index + 1 : r.index + 2;
  const questions = Array.from({ length: total }, (_, k) => questionDe(k));
  const limitMs = 20_000;

  const reponses: (ScorableAnswer & { choice: string })[] = [];
  questions.forEach((q, k) => {
    const montree = k === r.index;
    usernames.forEach((u, j) => {
      const autre = j - 1;
      let juste: boolean;
      let mise: Confidence;
      let choix: string | null = null;
      if (table && montree) {
        const place = table.places[j];
        juste = place.r === "bonne";
        mise = place.c;
        choix = place.r === "bonne" ? q.answer : q.choices!.filter((c) => c !== q.answer)[place.r];
      } else if (j === 0 && montree) {
        if (r.moi === "silence") return;
        juste = r.moi === "juste";
        mise = r.maMise;
      } else {
        // Une voix contre toutes : c'est moi la voix quand j'ai juste, sinon le premier des autres.
        juste = montree
          ? r.situation === "contre-tous" && autre === 0 && r.moi !== "juste"
            ? true
            : j === 0
              ? true
              : justeSelonLaSituation(r.situation, autre, nAutres)
          : tirage(r.graine, k, j, 1) < 0.55;
        mise =
          montree && r.misesDesAutres === "basses"
            ? (["low", "unsure"] as const)[Math.floor(tirage(r.graine, k, j, 2) * 2)]
            : MISES[Math.floor(tirage(r.graine, k, j, 2) * MISES.length)];
      }
      const ms = Math.round(1_500 + tirage(r.graine, k, j, 3) * 9_000);
      reponses.push({
        username: u,
        questionId: q.id,
        correct: juste,
        choice: choix ?? (juste ? q.answer : mauvaiseReponse(q, montree ? r.situation : "partage", autre + k)),
        confidence: mise,
        answeredAtMs: ms,
        stakedAtMs: ms + 400,
      });
    });
  });

  const ids = questions.map((q) => q.id);
  const scores = scorePartie(ids, usernames, reponses, () => limitMs);
  const recap: LigneDeRecap[] = questions.map((q) => {
    const ligne: LigneDeRecap = {
      question: q,
      questionId: q.id,
      answer: q.answer,
      choices: q.choices,
      limitMs,
      reponses: {},
      points: {},
      cumul: {},
      detail: {},
      vitesse: vainqueurDeVitesse(reponses.filter((x) => x.questionId === q.id)),
    };
    for (const u of usernames) {
      const x = reponses.find((y) => y.username === u && y.questionId === q.id);
      if (x) ligne.reponses[u] = { correct: x.correct, choice: x.choice, ms: x.stakedAtMs ?? x.answeredAtMs, confidence: x.confidence };
      const d = scores.get(u)?.perQuestion.get(q.id);
      ligne.points[u] = d ? d.points - d.saignee : 0;
      ligne.cumul[u] = d?.cumul ?? 0;
      if (d) ligne.detail![u] = detailDe(d);
    }
    return ligne;
  });
  const classement = classer(scores);

  const etat: EtatDePartie = {
    code: "DEBUG",
    hostUsername: moi,
    ecranTele: false,
    chefDeTable: null,
    partieSuivante: null,
    status: "finished",
    mode: "qcm",
    modeDeJeu: "classique",
    theme: null,
    joueurs: usernames.map((u) => ({ username: u, avatar: null, abandonne: false, aRepondu: true, aMise: true, emote: null, vies: 3, elimine: false })),
    currentIndex: total,
    totalQuestions: total,
    question: null,
    questionElapsedMs: null,
    timerSeconds: limitMs / 1000,
    myAnswered: true,
    myStaked: true,
    mesVies: 3,
    jeSuisElimine: false,
    autresEngages: true,
    revealIndex: r.index,
    revealElapsedMs: 0,
    meneur: moi,
    classement,
    recap,
  };
  return { etat, recap, classement };
}
