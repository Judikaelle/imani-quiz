import type { DetailDesPoints } from "@/lib/multi/course-au-classement";
import { DUREE_DU_PODIUM_MS } from "@/lib/multi/podium";
import { REPLI_DU_REVEAL_MS } from "@/lib/multi/regles";
import { GRAND_RECLASSEMENT_MS } from "@/lib/multi/grand-reclassement";
import { rareteDe, type Rarete } from "@/lib/reveal/rarete";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Le projecteur à plusieurs, sans rendu : ce qu'une question raconte, et
 * quand chaque temps tombe.
 *
 * Tout est déduit des réponses, jamais tiré au hasard : les écrans de huit
 * joueurs regardent la même question au même instant, et doivent y voir les
 * mêmes vedettes, les mêmes stickers, la même rareté. C'est la règle que
 * `pickFor` et `rarete.ts` tiennent déjà pour le duel.
 *
 * Trois temps par question, dans cet ordre : la foule (les tuiles), une ou
 * deux vedettes, puis le classement qui bouge — où la bataille au temps se
 * court, dès deux bonnes réponses (lib/multi/bataille-au-temps.ts).
 */

export interface ReponseVue {
  correct: boolean;
  choice: string | null;
  ms: number;
  confidence: Confidence | null;
}

/** Ce que le projecteur sait d'une question, une fois la partie finie. */
export interface QuestionAuProjecteur {
  questionId: string;
  answer: string;
  choices: string[] | null;
  reponses: Record<string, ReponseVue | undefined>;
  /** Ce que cette question a rapporté à chacun, net de la saignée. */
  points: Record<string, number>;
  /** Le score après cette question, par joueur. */
  cumul: Record<string, number>;
  /** Qui a pris le point de vitesse, s'il est tombé. */
  vitesse: string | null;
  /**
   * Les points de chacun, terme à terme : la course au classement les fait
   * arriver en vagues (lib/multi/course-au-classement.ts). Absent, tout arrive
   * avec la réponse.
   */
  detail?: Record<string, DetailDesPoints>;
}

export interface Autocollant {
  titre: string;
  sous: string;
  rarete: Rarete;
}

export interface Vedette {
  username: string;
  sticker: Autocollant;
}

export interface Histoire {
  vedettes: Vedette[];
  /** Collé sur l'énoncé : personne, ou tout le monde. */
  surEnonce: Autocollant | null;
  /** Collé sur une tuile : la mauvaise réponse qu'une majorité a suivie. */
  troupeau: { choice: string; sticker: Autocollant } | null;
}

/** Les deux certitudes qui font d'une erreur un pari perdu. */
const GROS_PARIS: Confidence[] = ["certain", "high"];

function autocollant(questionId: string, titre: string, sous: string, qui = ""): Autocollant {
  return { titre, sous, rarete: rareteDe(`multi:${questionId}:${titre}:${qui}`) };
}

/**
 * Ce que la question raconte.
 *
 * Les vedettes sont au plus deux, par ordre d'intérêt : l'isolé qui avait
 * raison contre tous, le pari perdu le plus lourd, le plus rapide des justes.
 * Faute d'histoire, celui qui a le plus marqué — le projecteur montre
 * toujours quelqu'un, sauf quand personne n'a rien marqué.
 *
 * `partis` : qui a quitté la partie. Ses réponses comptent pour la foule — il
 * a bien fait partie du troupeau —, mais il n'est jamais mis en vedette : on
 * braquerait le projecteur sur une chaise vide.
 */
export function histoireDe(q: QuestionAuProjecteur, joueurs: string[], partis: string[] = []): Histoire {
  const repondants = joueurs.filter((u) => q.reponses[u]);
  // On compte sur ceux qui ont répondu : un joueur parti en cours de route
  // n'empêche pas un carton plein, ni ne grossit un troupeau.
  const n = repondants.length;
  const justes = repondants.filter((u) => q.reponses[u]!.correct);
  const faux = repondants.filter((u) => !q.reponses[u]!.correct);

  let surEnonce: Autocollant | null = null;
  if (justes.length === 0) surEnonce = autocollant(q.questionId, "Hécatombe", "Personne ne l'a eue");
  else if (n >= 2 && justes.length === n) surEnonce = autocollant(q.questionId, "Carton plein", "Tout le monde a bon");

  let troupeau: Histoire["troupeau"] = null;
  const parChoix = new Map<string, number>();
  for (const u of faux) {
    const c = q.reponses[u]!.choice;
    if (c) parChoix.set(c, (parChoix.get(c) ?? 0) + 1);
  }
  const [choixDuTroupeau, taille] = [...parChoix].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  if (choixDuTroupeau && taille >= 2 && taille >= Math.ceil(n / 2)) {
    troupeau = {
      choice: choixDuTroupeau,
      sticker: autocollant(q.questionId, "Le troupeau", `${taille} au même endroit, à tort`),
    };
  }

  const vedettes: Vedette[] = [];
  const ajouter = (username: string, titre: string, sous: string) => {
    if (vedettes.length >= 2 || partis.includes(username) || vedettes.some((v) => v.username === username)) return;
    vedettes.push({ username, sticker: autocollant(q.questionId, titre, sous, username) });
  };

  if (justes.length === 1 && n >= 3) ajouter(justes[0], "Envers et contre tous", "La seule bonne réponse");

  const parieurs = faux
    .filter((u) => GROS_PARIS.includes(q.reponses[u]!.confidence as Confidence))
    .sort((a, b) => {
      const ca = GROS_PARIS.indexOf(q.reponses[a]!.confidence as Confidence);
      const cb = GROS_PARIS.indexOf(q.reponses[b]!.confidence as Confidence);
      return ca - cb || q.reponses[a]!.ms - q.reponses[b]!.ms;
    });
  if (parieurs[0]) ajouter(parieurs[0], "Pari perdu", "Tout misé, et raté");

  if (q.vitesse) ajouter(q.vitesse, "Éclair", "La plus vive des bonnes réponses");

  if (vedettes.length === 0 && justes.length > 0) {
    const gains = (u: string) => q.points[u] ?? 0;
    const meilleur = justes.filter((u) => !partis.includes(u)).sort((a, b) => gains(b) - gains(a) || q.reponses[a]!.ms - q.reponses[b]!.ms)[0];
    if (meilleur) ajouter(meilleur, "Joli coup", "Le meilleur score de la question");
  }

  return { vedettes, surEnonce, troupeau };
}

/**
 * Le rang de chacun pour un jeu de scores : 1 pour le premier, et deux scores
 * égaux partagent leur rang — le suivant saute d'autant, comme au sport.
 */
export function rangsDe(scores: Record<string, number>, joueurs: string[]): Map<string, number> {
  const tries = [...joueurs].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));
  const rangs = new Map<string, number>();
  tries.forEach((u, i) => {
    const precedent = tries[i - 1];
    rangs.set(u, precedent !== undefined && (scores[precedent] ?? 0) === (scores[u] ?? 0) ? rangs.get(precedent)! : i + 1);
  });
  return rangs;
}

export interface Mouvement {
  username: string;
  avant: number;
  apres: number;
  rangAvant: number;
  rangApres: number;
}

/**
 * Le classement avant et après une question, et le sticker qui va avec.
 *
 * Un seul sticker par question, par ordre de priorité : la plus forte
 * remontée (deux places au moins), sinon un changement de tête, sinon la
 * plus forte chute. Plusieurs à la fois, on ne saurait plus où regarder.
 *
 * Avant la première question, il n'y a pas de classement : tout le monde
 * partageait le rang 1 à zéro point, et « descendre » de là ne voudrait rien
 * dire. On part donc du classement d'après, sans flèche ni sticker.
 *
 * Un joueur parti ne reçoit pas de sticker : sa chute n'est que la saignée de
 * ses silences, et le montrer du doigt n'apprend rien à personne.
 */
export function mouvementsDe(
  avant: Record<string, number> | null,
  apres: Record<string, number>,
  joueurs: string[],
  questionId: string,
  partis: string[] = [],
): { lignes: Mouvement[]; premiere: boolean; sticker: (Autocollant & { username: string }) | null } {
  const premiere = avant === null;
  const rp = rangsDe(apres, joueurs);
  const ra = avant ? rangsDe(avant, joueurs) : rp;
  const lignes = joueurs.map((u) => ({
    username: u,
    avant: avant?.[u] ?? 0,
    apres: apres[u] ?? 0,
    rangAvant: ra.get(u)!,
    rangApres: rp.get(u)!,
  }));
  const gain = (l: Mouvement) => l.rangAvant - l.rangApres;
  const presents = lignes.filter((l) => !partis.includes(l.username));

  const remontee = [...presents].sort((a, b) => gain(b) - gain(a))[0];
  if (remontee && gain(remontee) >= 2) {
    return {
      lignes,
      premiere,
      sticker: { username: remontee.username, ...autocollant(questionId, "Remontada", `+${gain(remontee)} places`, remontee.username) },
    };
  }
  // Seul en tête, et ne l'était pas. À la première question tout le monde
  // part de zéro et partage le rang 1 : personne n'y « prend » la tête.
  const tete = lignes.filter((l) => l.rangApres === 1);
  if (tete.length === 1 && tete[0].rangAvant !== 1 && !partis.includes(tete[0].username)) {
    return {
      lignes,
      premiere,
      sticker: { username: tete[0].username, ...autocollant(questionId, "Nouveau leader", "La tête change de mains", tete[0].username) },
    };
  }
  const chute = [...presents].sort((a, b) => gain(a) - gain(b))[0];
  if (chute && gain(chute) <= -2) {
    return {
      lignes,
      premiere,
      sticker: { username: chute.username, ...autocollant(questionId, "Dégringolade", `${gain(chute)} places`, chute.username) },
    };
  }
  return { lignes, premiere, sticker: null };
}

/**
 * Quand chaque temps tombe, en millisecondes depuis le départ de la question.
 *
 * Calculée, pas réglée : elle dépend du nombre de joueurs — une figure tombe
 * toutes les 140 ms — et de ce que la question raconte. Une question sans
 * vedette saute ce temps.
 */
/**
 * La forme du projecteur, selon le nombre de joueurs à la table.
 *
 * Il racontait toujours une foule : les figures qui tombent sur quatre tuiles,
 * une ou deux vedettes tirées du lot, un tableau de huit lignes. Pierre, le
 * 30 octobre 2026 : « quand on est 7-8 le format est assez adapté mais pas
 * vraiment quand on est 5j et moins ». À deux, les tuiles restaient à moitié
 * vides et la scène des vedettes montrait tout le monde ; le tableau tenait en
 * deux lignes au milieu de l'écran. Quand on est peu, chacun est une vedette :
 *
 * - `face`, à deux : un panneau chacun, de part et d'autre des propositions,
 *   et le score se dit en grand ;
 * - `colonnes`, à trois ou quatre : une colonne par joueur ;
 * - `urnes`, à cinq ou six : les propositions en colonnes où les figures
 *   tombent en grand ;
 * - `foule`, à sept ou huit : le projecteur d'avant, inchangé.
 *
 * Depuis le 14 novembre 2026, de trois à huit, c'est l'`arene` : les joueurs
 * en hémicycle, l'arc qui s'ouvre avec la table, et chacun qui descend sur sa
 * tuile (lib/multi/arene.ts) — choisie par Tony sur maquette. Les colonnes,
 * les urnes et la foule ne sont plus servies ; leur code reste, à Pierre de
 * dire s'il part. Le 20 novembre 2026, l'Arène passe aussi à deux : la
 * maquette allait de deux à huit joueurs, et Pierre la veut entière. Le
 * face-à-face n'est plus servi, son code reste avec les autres.
 *
 * Le classement se tient à côté des tuiles
 * (components/multi/classement-en-direct.tsx).
 *
 * On compte toute la table, partis compris : leurs réponses données restent à
 * l'écran, et la forme ne change pas en cours de partie.
 */
export type FormatDuProjecteur = "face" | "colonnes" | "urnes" | "foule" | "arene";

export function formatDuProjecteur(nombreDeJoueurs: number): FormatDuProjecteur {
  void nombreDeJoueurs;
  return "arene";
}

/** Dans l'Arène, les autocollants des vedettes attendent que leurs figures soient remontées à leur siège. */
export const VEDETTES_DE_L_ARENE_APRES_MS = 1_400;

export interface Frise {
  /** « Dernière question », en grand, avant que les figures ne tombent — à la finale seulement. */
  annonce: { de: number; a: number } | null;
  tuiles: number;
  verdict: number;
  /** La scène des vedettes — seulement dans la foule. */
  vedettes: number | null;
  /**
   * Ailleurs, les autocollants des vedettes se collent sur place, l'un après
   * l'autre : sur le panneau ou la colonne de chacun dès le verdict, ou sur
   * sa ligne du tableau dans les urnes.
   */
  enPlace: number | null;
  tableau: number;
  /** La course au classement part : les points arrivent en vagues. */
  vagues: number;
  /** Elle est finie : chacun est à sa place. */
  reclassement: number;
  stickerDuTableau: number;
  /**
   * La fin de partie, sur la même scène — à la finale seulement : le Récap en
   * gros plan (lib/multi/recap-gros-plan.ts) depuis le 20 novembre 2026, le
   * podium (lib/multi/podium.ts) avant lui.
   */
  finDePartie: number | null;
  fin: number;
}

export const CHUTE_PAR_FIGURE_MS = 140;
/** Quand les figures commencent à tomber, depuis le départ de la question. */
export const DEBUT_DES_TUILES_MS = 700;
/** À la finale, plus tard : « Dernière question » s'affiche d'abord. */
export const DEBUT_DES_TUILES_FINALE_MS = 2_600;
export const debutDesTuiles = (finale: boolean) => (finale ? DEBUT_DES_TUILES_FINALE_MS : DEBUT_DES_TUILES_MS);
/** L'écart entre deux autocollants de vedette collés sur place. */
export const VEDETTE_EN_PLACE_MS = 900;

/** Le tableau s'affiche avant que la course ne parte. */
export const AVANT_LA_COURSE_MS = 600;

export function friseDe(
  histoire: Histoire,
  nombreDeJoueurs: number,
  format: FormatDuProjecteur = formatDuProjecteur(nombreDeJoueurs),
  /**
   * Ce que dure la course au classement (`courseDe`), bataille au temps
   * comprise : elle dépend des points de la question. Au moins 800 ms, ce que
   * prenait le tableau pour se réordonner d'un bloc.
   */
  dureeDeLaCourse = 800,
  /**
   * Quand la bonne tuile s'allume, au bout des trappes et du face-à-face
   * (`trappesDe`, lib/multi/trappes.ts). Sans lui, 700 ms après la dernière
   * figure, comme avant les trappes.
   */
  verdictDesTrappes?: number,
  /** La dernière question : elle s'annonce, et finit sur la fin de partie. */
  finale = false,
  /** Ce que dure la fin de partie : le récap dure selon la partie qu'il raconte. */
  dureeDeLaFin = DUREE_DU_PODIUM_MS,
  /**
   * Le temps pris AVANT la question par la révélation des confiances, dans
   * l'Arène (`preludeDeConfiance`, lib/multi/arene.ts) : tout le reste —
   * figures, trappes, verdict, course — part d'autant plus tard.
   */
  prelude = 0,
  /**
   * Le temps pris APRÈS le verdict par la confiance révélée en chute, dans
   * l'Arène (`revelationDeConfiance`, lib/multi/arene.ts) : le tableau et la
   * course attendent qu'on en ait ri.
   */
  apresLeVerdict = 0,
): Frise {
  const tuiles = debutDesTuiles(finale) + prelude;
  const verdict = verdictDesTrappes ?? tuiles + nombreDeJoueurs * CHUTE_PAR_FIGURE_MS + 700;
  const n = histoire.vedettes.length;
  let t = verdict + 1_600 + apresLeVerdict;
  let vedettes: number | null = null;
  let enPlace: number | null = null;
  if (format === "foule") {
    if (n > 0) {
      vedettes = t;
      t += 1_600 + n * 900;
    }
  } else if (format !== "urnes" && n > 0) {
    // Chacun est déjà à l'écran : la scène s'allonge le temps de lire ce
    // qu'on colle sur lui, et c'est tout.
    enPlace = verdict + (format === "arene" ? VEDETTES_DE_L_ARENE_APRES_MS : 700);
    t = Math.max(t, enPlace + 900) + n * VEDETTE_EN_PLACE_MS;
  }
  const tableau = t;
  const vagues = tableau + AVANT_LA_COURSE_MS;
  const reclassement = vagues + Math.max(800, dureeDeLaCourse);
  // Dans les urnes, les vedettes se collent sur leur ligne une fois le
  // tableau rangé : avant, elles glisseraient avec elle.
  if (format === "urnes" && n > 0) enPlace = reclassement + 500;
  // Dans l'Arène, le grand reclassement se joue après le calcul des points
  // (lib/multi/grand-reclassement.ts) : la frise lui garde son temps.
  const apresLeReclassement = format === "arene" ? GRAND_RECLASSEMENT_MS : 900;
  const stickerDuTableau = (format === "urnes" && enPlace !== null ? enPlace + n * VEDETTE_EN_PLACE_MS : reclassement) + apresLeReclassement;
  return {
    tuiles,
    verdict,
    vedettes,
    enPlace,
    tableau,
    vagues,
    reclassement,
    stickerDuTableau,
    finDePartie: finale ? stickerDuTableau + 900 : null,
    // L'annonce de la finale passe avant le prélude des confiances : il ne la prolonge pas.
    annonce: finale ? { de: 0, a: tuiles - prelude - 350 } : null,
    fin: stickerDuTableau + 900 + (finale ? dureeDeLaFin : 0),
  };
}

/** La pause après le dernier temps, avant que le meneur ne passe à la suite. */
export const PAUSE_APRES_LA_QUESTION_MS = 2_500;

/**
 * Quand les autres que le meneur font avancer le projecteur, en millisecondes
 * depuis le départ de la question : le filet, si le meneur ne le fait plus.
 *
 * C'était trente et une secondes, toujours (REPLI_DU_REVEAL_MS, plus une de
 * marge). Une question chargée — trappes, course, bataille au temps — en dure
 * presque autant, et le podium de la finale bien davantage : le premier écran
 * à passer le filet la coupait à tout le monde, en pleine scène. Le filet
 * attend donc la fin de la question, et la pause qui la suit.
 */
export function quandLesAutresAvancent(fin: number): number {
  return Math.max(REPLI_DU_REVEAL_MS, fin + PAUSE_APRES_LA_QUESTION_MS) + 1_000;
}
