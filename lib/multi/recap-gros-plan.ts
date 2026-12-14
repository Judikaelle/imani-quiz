import { fr } from "@/lib/i18n/fr";
import type { Confidence } from "@/lib/quiz/confidence";
import type { QuestionAuProjecteur } from "@/lib/multi/reveal";

/**
 * Le Récap en gros plan : la fin de partie du Multijoueur.
 *
 * La courbe des scores de toute la partie se dessine question par question.
 * À chaque basculement — quelqu'un passe en tête, ou une mise à fond ratée
 * coûte deux places —, la caméra plonge sur le croisement, le portrait de qui
 * l'a fait jaillit en médaillon puis vole jusqu'à sa carte, dans la colonne de
 * droite. À la fin, le sacre : une lumière remonte le fil de qui gagne, la
 * couronne tombe sur sa tête, les confettis pleuvent, et le classement final
 * tombe de la dernière place à la première.
 *
 * Tony l'a maquetté (« Le Récap en gros plan », 20 novembre 2026, branche
 * `tony/maquettes-fin-de-manche`), Pierre l'a retenu le même jour : il
 * remplace le podium de la finale (lib/multi/podium.ts).
 *
 * Ce fichier en est la partie pure : la partie lue dans le récapitulatif, ses
 * basculements et leur raison, et le temps — quand chaque chose arrive. Comme
 * tout le projecteur, l'écran (components/multi/recap-gros-plan.tsx) n'est
 * qu'une fonction du temps écoulé : tous les écrans de la table voient la même
 * chose au même moment.
 */

/** Les autocollants que le récap colle — les vrais du jeu (lib/album/catalogue.ts). */
export type Collant =
  | "Envers et contre tous"
  | "Éclair"
  | "Joli coup"
  | "Nouveau leader"
  | "Remontada"
  | "Carton plein"
  | "Hécatombe"
  | "Le troupeau"
  | "Pari perdu"
  | "Dégringolade";

export type Famille = "exploit" | "ensemble" | "gaffe";

export const FAMILLE_DU_COLLANT: Record<Collant, Famille> = {
  "Envers et contre tous": "exploit",
  "Éclair": "exploit",
  "Joli coup": "exploit",
  "Nouveau leader": "exploit",
  "Remontada": "exploit",
  "Carton plein": "ensemble",
  "Hécatombe": "ensemble",
  "Le troupeau": "ensemble",
  "Pari perdu": "gaffe",
  "Dégringolade": "gaffe",
};

/** Les deux certitudes qui font d'une erreur un pari perdu — comme au projecteur (lib/multi/reveal.ts). */
const GROS_PARIS: Confidence[] = ["certain", "high"];

/** Ce qu'il faut d'une question du récapitulatif pour la raconter. */
export type QuestionDuRecap = Pick<QuestionAuProjecteur, "reponses" | "points" | "cumul" | "vitesse" | "answer"> & {
  question: { question: string; documentTitle: string };
};

/** Ce qu'a fait une personne sur une question. */
export interface Coup {
  juste: boolean;
  /** A répondu « J'y crois » ou « Les yeux fermés ». */
  grosPari: boolean;
  mise: Confidence | null;
  /** Ce que la question lui a rapporté, net de la saignée. */
  pts: number;
  choix: string | null;
  /** Bonnes réponses d'affilée, celle-ci comprise. */
  serie: number;
}

export interface Raison {
  collant: Collant;
  phrase: string;
}

export interface Bascule {
  /** La question, de 1 à Q. */
  q: number;
  /** Qui passe devant — ou, pour une chute, qui dégringole. Un indice dans `joueurs`. */
  heros: number;
  /** Qui est doublé ; aucun pour une chute. */
  victime: number | null;
  /** Passer en tête, rejoindre la tête sur le fil, ou dégringoler. */
  type: "tete" | "rejoint" | "chute";
  /** Le dernier basculement, qui donne la partie à qui la gagne. */
  decisif: boolean;
  perte: number;
  raison: Raison;
  titre: string;
  /** Les concerné·es, qui paraissent en figures pendant le gros plan. */
  qui: number[];
  /** Où se croisent les fils, en questions (entre q − 1 et q). */
  qf: number;
  /** La hauteur du croisement, en points. */
  yv: number;
}

export interface Manche {
  joueurs: string[];
  n: number;
  /** Le nombre de questions. */
  Q: number;
  /** Les scores : S[p][q], de la question 0 (avant de commencer) à Q. */
  S: number[][];
  /** Les rangs, de 0 : R[p][q]. */
  R: number[][];
  /** coups[q − 1][p]. */
  coups: Coup[][];
  /** Qui a pris le point de vitesse à chaque question (−1 : personne). */
  eclair: number[];
  /** La situation de toute la table, à chaque question. */
  table: (Collant | null)[];
  textes: string[];
  bonnes: string[];
  sujets: string[];
  bascules: Bascule[];
  /** La première question où quelqu'un mène seul, hors basculement : sa prise de tête a sa petite scène. */
  premier: { q: number; p: number } | null;
  /** Qui gagne : une personne, ou plusieurs à égalité parfaite (trois au plus). */
  gagnants: number[];
}

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Le score de p à un instant de la courbe — q fractionnaire, entre deux questions. */
export function valeur(M: Pick<Manche, "S" | "Q">, p: number, q: number): number {
  const k = Math.min(M.Q - 1, Math.max(0, Math.floor(q)));
  return lerp(M.S[p][k], M.S[p][k + 1], clamp(q - k));
}

/** La situation de toute la table : « Hécatombe », « Carton plein », « Le troupeau »… */
function situationDeLaTable(coups: Coup[], n: number): Collant | null {
  const justes = coups.filter((x) => x.juste).length;
  if (justes === 0) return "Hécatombe";
  if (justes === n && n >= 2) return "Carton plein";
  const parChoix = new Map<string, number>();
  for (const x of coups) if (!x.juste && x.choix) parChoix.set(x.choix, (parChoix.get(x.choix) ?? 0) + 1);
  const gros = Math.max(0, ...parChoix.values());
  if (n >= 3 && gros >= 2 && gros * 2 >= n) return "Le troupeau";
  if (n >= 3 && justes === 1) return "Envers et contre tous";
  return null;
}

/**
 * Pourquoi la tête a changé, dit avec l'autocollant du jeu qui lui
 * correspond. L'ordre est un choix de jeu, celui de la maquette : la seule
 * bonne réponse d'abord, puis le pari perdu de qui est doublé, le point de
 * vitesse, deux places d'un coup, le meilleur score de la question — et
 * sinon, « Nouveau leader ».
 */
export function raisonDe(M: Omit<Manche, "bascules">, q: number, h: number, v: number | null, nom: (u: string) => string, mt: (typeof fr)["multi"]["recap"] = fr.multi.recap): Raison {
  const c = M.coups[q - 1];
  const justes = c.filter((x) => x.juste).length;
  const H = nom(M.joueurs[h]);
  const V = v !== null ? nom(M.joueurs[v]) : "";
  if (c[h].juste && justes === 1 && M.n >= 3) return { collant: "Envers et contre tous", phrase: mt.seule(H) };
  if (v !== null && !c[v].juste && c[v].grosPari) return { collant: "Pari perdu", phrase: mt.pariPerdu(V) };
  if (M.eclair[q - 1] === h) return { collant: "Éclair", phrase: mt.eclair(H) };
  const gagnees = M.R[h][q - 1] - M.R[h][q];
  if (gagnees >= 2) return { collant: "Remontada", phrase: mt.remontada(H, gagnees) };
  if (c[h].pts === Math.max(...c.map((x) => x.pts))) return { collant: "Joli coup", phrase: mt.jolicoup(H, c[h].pts) };
  return { collant: "Nouveau leader", phrase: v !== null ? mt.passeDevant(H, V) : mt.prendLaTete(H) };
}

/** Où se croisent deux fils entre q − 1 et q : là où leur écart est le plus petit. */
function croisement(M: Pick<Manche, "S" | "Q">, q: number, a: number, b: number): number {
  let meilleur = q - 0.5;
  let min = Infinity;
  for (let i = 0; i <= 40; i++) {
    const x = q - 1 + i / 40;
    const d = Math.abs(valeur(M, a, x) - valeur(M, b, x));
    if (d < min) {
      min = d;
      meilleur = x;
    }
  }
  return meilleur;
}

/** Quatre basculements au plus : un gros plan dure huit secondes. */
export const BASCULES_AU_PLUS = 4;

/**
 * Les basculements de la partie, et leur raison.
 *
 * Passer seul en tête, à partir de la deuxième question. Rejoindre la tête à
 * la dernière question compte aussi, même sans passer devant : à égalité, la
 * fin d'une partie serrée passait sans un regard. Et, dès trois, une mise à
 * fond ratée qui coûte deux places. On en garde quatre : le coup décisif
 * d'abord, puis les autres, hors des premières questions — la partie s'y
 * installe, la tête y change pour un rien.
 */
function basculesDe(M: Omit<Manche, "bascules">, nom: (u: string) => string, mt: (typeof fr)["multi"]["recap"]): Bascule[] {
  const { n, S, R, coups, Q } = M;
  const N = (p: number) => nom(M.joueurs[p]);
  const tete = (q: number) => {
    const m = Math.max(...S.map((s) => s[q]));
    const qui = S.map((s, p) => (s[q] === m ? p : -1)).filter((p) => p >= 0);
    return qui.length === 1 ? qui[0] : null;
  };
  const installation = Math.floor(Q * 0.3);
  type Brut = Pick<Bascule, "q" | "heros" | "victime" | "type"> & { decisif?: boolean; perte?: number };
  const B: Brut[] = [];
  let avant = tete(1);
  for (let q = 2; q <= Q; q++) {
    const t = tete(q);
    if (t !== null && avant !== null && t !== avant) B.push({ q, heros: t, victime: avant, type: "tete" });
    if (t !== null) avant = t;
  }
  const gagnant = tete(Q);
  const dernier = B[B.length - 1];
  if (dernier && dernier.heros === gagnant) dernier.decisif = true;
  // Sur le fil, à égalité : rejoindre la tête à la dernière question.
  if (Q >= 2) {
    const mQ = Math.max(...S.map((s) => s[Q]));
    const mAv = Math.max(...S.map((s) => s[Q - 1]));
    const enTeteQ = S.map((_, p) => p).filter((p) => S[p][Q] === mQ);
    const enTeteAv = S.map((_, p) => p).filter((p) => S[p][Q - 1] === mAv);
    const venus = enTeteQ.filter((p) => !enTeteAv.includes(p));
    if (enTeteQ.length > 1 && venus.length && !B.some((x) => x.q === Q)) {
      const v = enTeteQ.find((p) => !venus.includes(p)) ?? enTeteAv[0];
      B.push({ q: Q, heros: venus[0], victime: v, type: "rejoint", decisif: true });
    }
  }
  if (n >= 3) {
    for (let q = 2; q <= Q; q++) {
      for (let p = 0; p < n; p++) {
        const perte = R[p][q] - R[p][q - 1];
        const c = coups[q - 1][p];
        if (!c.juste && c.grosPari && perte >= 2) B.push({ q, heros: p, victime: null, type: "chute", perte });
      }
    }
  }
  const prio = (b: Brut) => (b.decisif ? 100 : b.type === "tete" ? 60 : 40);
  const gardes: Brut[] = [];
  for (const b of [...B].sort((a, z) => prio(z) - prio(a) || z.q - a.q)) {
    if (gardes.length >= BASCULES_AU_PLUS) break;
    if (!b.decisif && b.q <= installation) continue;
    if (gardes.some((g) => g.q === b.q)) continue;
    gardes.push(b);
  }
  return gardes
    .sort((a, z) => a.q - z.q)
    .map((b): Bascule => {
      const decisif = b.decisif ?? false;
      const perte = b.perte ?? 0;
      let raison: Raison =
        b.type === "chute"
          ? { collant: "Pari perdu", phrase: mt.chutePhrase(N(b.heros), perte) }
          : raisonDe(M, b.q, b.heros, b.victime, nom, mt);
      if (b.type === "rejoint" && raison.collant === "Nouveau leader") raison = { ...raison, phrase: mt.rejointPhrase(N(b.heros), N(b.victime!)) };
      const titre =
        b.type === "rejoint"
          ? mt.rejointTitre(N(b.heros), N(b.victime!))
          : b.type === "chute"
            ? mt.chuteTitre(N(b.heros))
            : decisif
              ? b.q === Q
                ? mt.surLeFil(N(b.heros))
                : mt.decisif(N(b.heros))
              : mt.prendTitre(N(b.heros));
      // Pour une chute, les figures de qui la double paraissent avec elle — deux au plus.
      const qui =
        b.victime !== null
          ? [b.heros, b.victime]
          : [b.heros, ...M.joueurs.map((_, o) => o).filter((o) => o !== b.heros && R[o][b.q - 1] > R[b.heros][b.q - 1] && R[o][b.q] < R[b.heros][b.q]).slice(0, 2)];
      const qf = b.victime !== null ? croisement(M, b.q, b.heros, b.victime) : b.q - 0.5;
      const yv = b.victime !== null ? (valeur(M, b.heros, qf) + valeur(M, b.victime, qf)) / 2 : valeur(M, b.heros, qf);
      return { q: b.q, heros: b.heros, victime: b.victime, type: b.type, decisif, perte, raison, titre, qui, qf, yv };
    });
}

/**
 * La partie, lue dans le récapitulatif.
 *
 * `gagnants` vient du classement de la partie — celui de la page de fin,
 * départage compris : la bannière ne doit pas nommer quelqu'un d'autre que
 * le podium qu'elle remplace.
 */
export function mancheDe(
  recap: QuestionDuRecap[],
  joueurs: string[],
  gagnants: string[],
  nom: (u: string) => string,
  mt: (typeof fr)["multi"]["recap"] = fr.multi.recap,
): Manche {
  const n = joueurs.length;
  const Q = recap.length;
  const S = joueurs.map(() => [0]);
  const serie = joueurs.map(() => 0);
  const coups: Coup[][] = recap.map((l, k) =>
    joueurs.map((u, p) => {
      const r = l.reponses[u];
      const juste = r?.correct ?? false;
      serie[p] = juste ? serie[p] + 1 : 0;
      const pts = l.points[u] ?? 0;
      S[p].push(l.cumul[u] ?? S[p][k] + pts);
      const mise = r?.confidence ?? null;
      return { juste, grosPari: mise !== null && GROS_PARIS.includes(mise), mise, pts, choix: r?.choice ?? null, serie: serie[p] };
    }),
  );
  // Les rangs : à égalité, l'ordre d'avant tient.
  const R: number[][] = joueurs.map(() => []);
  let ordre = joueurs.map((_, p) => p);
  for (let q = 0; q <= Q; q++) {
    ordre = [...ordre].sort((a, b) => S[b][q] - S[a][q]);
    ordre.forEach((p, k) => (R[p][q] = k));
  }
  const eclair = recap.map((l) => (l.vitesse ? joueurs.indexOf(l.vitesse) : -1));
  const table = coups.map((c) => situationDeLaTable(c, n));
  let lesGagnants = gagnants.map((u) => joueurs.indexOf(u)).filter((p) => p >= 0);
  if (!lesGagnants.length && n) {
    const max = Math.max(...S.map((s) => s[Q]));
    lesGagnants = S.map((_, p) => p).filter((p) => S[p][Q] === max);
  }
  const base: Omit<Manche, "bascules" | "premier"> = {
    joueurs,
    n,
    Q,
    S,
    R,
    coups,
    eclair,
    table,
    textes: recap.map((l) => l.question.question),
    bonnes: recap.map((l) => l.answer),
    sujets: recap.map((l) => l.question.documentTitle),
    gagnants: lesGagnants.slice(0, 3),
  };
  const bascules = basculesDe({ ...base, premier: null }, nom, mt);
  let premier: Manche["premier"] = null;
  for (let q = 1; q <= Q && !premier; q++) {
    const m = Math.max(...S.map((s) => s[q]));
    const qui = joueurs.map((_, p) => p).filter((p) => S[p][q] === m);
    if (qui.length === 1 && !bascules.some((b) => b.q === q)) premier = { q, p: qui[0] };
  }
  return { ...base, bascules, premier };
}

/* ---------------------------------------------------------------------------
   LE TEMPS
   --------------------------------------------------------------------------- */

/** Une question ordinaire se dessine en PAS ; les axes s'ajustent d'abord, en RECADRE. */
export const RECADRE_MS = 380;
export const PAS_MS = 700;
/** Un basculement : la caméra plonge, la question se dessine au ralenti, une fois, on tient, la caméra recule. */
export const ENTREE_MS = 650;
export const PASSAGE_MS = 1_300;
const PAUSE_MS = 500;
export const TIENT_MS = 5_100;
export const SORTIE_MS = 650;
export const FORT_MS = ENTREE_MS + PASSAGE_MS + PAUSE_MS + TIENT_MS + SORTIE_MS;
/** Après le croisement : le médaillon tient au milieu, puis s'envole vers sa carte à ENVOL. */
export const EXPLOIT_MS = 3_600;
export const ENVOL_MS = 3_050;
/** Le sacre : la lumière, la caméra, la couronne, les confettis, la bannière. */
export const SACRE_MS = 7_400;
export const LUMIERE_DE_MS = 150;
export const LUMIERE_MS = 1_400;
export const CAMERA_DU_SACRE_MS = 1_500;
export const COURONNE_DE_MS = 2_300;
export const COURONNE_MS = 750;
export const CONFETTIS_DE_MS = 3_050;
export const BANNIERE_DE_MS = 3_250;
/** La première prise de tête : la couronne tombe, puis la bannière. */
export const OUVERTURE_MS = 3_200;
export const OUVERTURE_CHUTE_MS = 600;
export const OUVERTURE_POSE_MS = 1_250;
/** Le classement final : une ligne toutes les CLASSE ms, de la dernière à la première ; puis on le lit. */
export const CLASSE_MS = 320;
export const LECTURE_DU_CLASSEMENT_MS = 3_200;
export const EMOTE_MS = 1_800;

/** L'axe du bas ne montre que les questions jouées — trois au moins. */
export const cadreDe = (M: Pick<Manche, "Q">, q: number) => Math.max(Math.min(3, M.Q), Math.min(M.Q, q));
/** L'axe de gauche va du 0 au meilleur score du moment, +12 % — 30 au moins. */
export const vmaxDe = (M: Pick<Manche, "S" | "Q">, q: number) =>
  Math.max(30, Math.max(0, ...M.S.map((s) => s[Math.max(1, Math.min(M.Q, q))] ?? 0)) * 1.12);

export interface Segment {
  q: number;
  debut: number;
  /** Le basculement de la question, s'il y en a un (un indice dans `bascules`). */
  b: number | null;
  rec: number;
  ouv: number;
}

export interface Temps {
  segments: Segment[];
  /** Quand la caméra plonge sur chaque basculement. */
  t0: number[];
  /** Le croisement, dans le passage de chaque basculement, en ms depuis sa fin d'entrée. */
  uc: number[];
  /** Quand la première couronne commence à tomber. */
  premier: number | null;
  sacre: number;
  classement: number;
  fin: number;
}

const doux = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const sortie = (p: number) => 1 - (1 - p) ** 3;
const inverseDoux = (f: number) => {
  let a = 0;
  let z = 1;
  for (let i = 0; i < 30; i++) {
    const m = (a + z) / 2;
    if (doux(m) < f) a = m;
    else z = m;
  }
  return (a + z) / 2;
};

/** Quand chaque chose arrive, depuis le début du récap. */
export function tempsDe(M: Manche): Temps {
  const segments: Segment[] = [];
  const t0: number[] = M.bascules.map(() => 0);
  let premier: number | null = null;
  let t = 300;
  for (let q = 1; q <= M.Q; q++) {
    const bi = M.bascules.findIndex((x) => x.q === q);
    const b = bi >= 0 ? bi : null;
    const rec = cadreDe(M, q) !== cadreDe(M, q - 1) || Math.abs(vmaxDe(M, q) - vmaxDe(M, q - 1)) > 0.5 ? RECADRE_MS : 0;
    const ouv = b === null && M.premier?.q === q ? OUVERTURE_MS : 0;
    segments.push({ q, debut: t, b, rec, ouv });
    if (b !== null) t0[b] = t + rec;
    if (ouv) premier = t + rec + PAS_MS;
    t += rec + (b !== null ? FORT_MS : PAS_MS + ouv);
  }
  const uc = M.bascules.map((b) => PASSAGE_MS * inverseDoux(clamp(b.qf - (b.q - 1))));
  const classement = t + SACRE_MS - 500;
  return { segments, t0, uc, premier, sacre: t, classement, fin: classement + M.n * CLASSE_MS + LECTURE_DU_CLASSEMENT_MS };
}

/** Où en est le récap à l'instant t. */
export interface Etat {
  /** La courbe est tracée jusqu'à cette question (fractionnaire). */
  qt: number;
  /** La caméra du basculement, de 0 à 1. */
  k: number;
  /** Le basculement en gros plan (un indice), s'il y en a un. */
  b: number | null;
  /** Le temps depuis le croisement ; −1 avant. */
  depuis: number;
  xmax: number;
  vmax: number;
  /** Le temps du sacre ; −1 avant. */
  us: number;
  /** Le temps de la première prise de tête ; −1 hors d'elle. */
  uo: number;
}

/** Sans mouvement (prefers-reduced-motion), la caméra ne bouge pas : la courbe se dessine, simplement. */
export function etatA(M: Manche, T: Temps, t: number, mouvement = true): Etat {
  const rien = { k: 0, b: null, depuis: -1, us: -1, uo: -1 };
  if (t >= T.sacre) return { ...rien, qt: M.Q, xmax: cadreDe(M, M.Q), vmax: vmaxDe(M, M.Q), us: t - T.sacre };
  let seg: Segment | null = null;
  for (const s of T.segments) if (t >= s.debut) seg = s;
  if (!seg) return { ...rien, qt: 0, xmax: cadreDe(M, 0), vmax: vmaxDe(M, 0) };
  // Les axes s'ajustent d'abord, le trait arrêté ; ensuite seulement la question se dessine.
  const r = seg.rec ? doux(clamp((t - seg.debut) / seg.rec)) : 1;
  const xmax = lerp(cadreDe(M, seg.q - 1), cadreDe(M, seg.q), r);
  const vmax = lerp(vmaxDe(M, seg.q - 1), vmaxDe(M, seg.q), r);
  const u = t - seg.debut - seg.rec;
  if (u < 0) return { ...rien, qt: seg.q - 1, xmax, vmax };
  if (seg.b === null) return { ...rien, qt: seg.q - 1 + doux(clamp(u / PAS_MS)), xmax, vmax, uo: seg.ouv && u >= PAS_MS ? u - PAS_MS : -1 };
  const prog = (a: number, d: number) => clamp((u - a) / d);
  const k = mouvement ? sortie(prog(0, ENTREE_MS)) * (1 - doux(prog(FORT_MS - SORTIE_MS, SORTIE_MS))) : 0;
  const ub = u - ENTREE_MS;
  const p = ub < 0 ? 0 : ub >= PASSAGE_MS + PAUSE_MS ? 1 : clamp(ub / PASSAGE_MS);
  const depuis = ub < 0 ? -1 : ub - T.uc[seg.b];
  return { ...rien, qt: seg.q - 1 + doux(p), k, b: seg.b, depuis, xmax, vmax };
}

/* ---------------------------------------------------------------------------
   LES EMOTES, LES SONS
   --------------------------------------------------------------------------- */

export interface EmoteDuRecap {
  p: number;
  texte: string;
  t0: number;
  duree: number;
  /** −1 : la bulle s'ouvre à gauche de la tête, +1 : à droite, 0 : au-dessus. Fixé une fois pour toutes. */
  cote: -1 | 0 | 1;
}

/**
 * Qui dit quoi, et quand — les emotes du jeu (lib/figure/emotes.ts). Qui
 * passe devant chambre, qui est doublé panique ou se cache, qui dégringole
 * pleure et qui la double en rit ; au sacre, la fête puis « GG ».
 */
export function emotesDe(M: Manche, T: Temps, mt: (typeof fr)["multi"]["recap"] = fr.multi.recap): EmoteDuRecap[] {
  const L: EmoteDuRecap[] = [];
  const dit = (p: number, texte: string, t0: number, duree = EMOTE_MS, cote: -1 | 0 | 1 = 0) => L.push({ p, texte, t0, duree, cote });
  M.bascules.forEach((b, i) => {
    const c0 = T.t0[i] + ENTREE_MS + T.uc[i];
    const ch = M.coups[b.q - 1];
    const h = ch[b.heros];
    if (b.type === "chute") {
      dit(b.heros, h.mise === "certain" ? "😭" : mt.oups, c0 + EXPLOIT_MS + 60, EMOTE_MS, -1);
      if (b.qui[1] !== undefined) dit(b.qui[1], "😂", c0 + EXPLOIT_MS + 620, EMOTE_MS, 1);
      return;
    }
    const v = ch[b.victime!];
    dit(b.victime!, b.type === "rejoint" ? "😱" : !v.juste && v.grosPari ? "🙈" : v.juste ? "🤔" : "😱", c0 + EXPLOIT_MS + 60, EMOTE_MS, -1);
    dit(b.heros, b.decisif ? "🔥" : h.grosPari ? mt.jeLeSavais : M.eclair[b.q - 1] === b.heros ? mt.facile : "😎", c0 + EXPLOIT_MS + 620, EMOTE_MS, 1);
  });
  const pose = T.sacre + COURONNE_DE_MS + COURONNE_MS;
  const cote = (i: number): -1 | 0 | 1 => (M.gagnants.length > 1 ? (i ? 1 : -1) : 0);
  M.gagnants.forEach((w, i) => {
    dit(w, i ? "🔥" : "🎉", pose + 300 + i * 260, 1_700, cote(i));
    dit(w, "GG", pose + 2_150 + i * 200, 1_250, cote(i));
  });
  if (M.premier && T.premier !== null) dit(M.premier.p, "😎", T.premier + OUVERTURE_POSE_MS + 250, 1_600);
  return L;
}

export type SonDuRecap = "tic" | "plonge" | "croise" | "exploit" | "envol" | "carte" | "recule" | "premiere" | "lumiere" | "couronne" | "sacre" | "banniere" | "ligne" | "or";

/** Chaque son à son instant — l'écran les joue avec ceux du projecteur, une fois chacun. */
export function sonsDe(M: Manche, T: Temps): { cle: string; t: number; son: SonDuRecap }[] {
  const L: { cle: string; t: number; son: SonDuRecap }[] = [];
  const s = (cle: string, t: number, son: SonDuRecap) => L.push({ cle, t, son });
  if (T.premier !== null) {
    s("o-sifflet", T.premier + OUVERTURE_CHUTE_MS, "couronne");
    s("o-pose", T.premier + OUVERTURE_POSE_MS, "premiere");
  }
  for (const seg of T.segments) {
    if (seg.b === null) {
      s(`tic-${seg.q}`, seg.debut + seg.rec + PAS_MS - 40, "tic");
      continue;
    }
    const t0 = T.t0[seg.b];
    const c0 = t0 + ENTREE_MS + T.uc[seg.b];
    s(`tic-${seg.q}`, t0 + ENTREE_MS + PASSAGE_MS - 40, "tic");
    s(`plonge-${seg.q}`, t0, "plonge");
    s(`croise-${seg.q}`, c0, "croise");
    s(`exploit-${seg.q}`, c0 + 30, "exploit");
    s(`envol-${seg.q}`, c0 + ENVOL_MS, "envol");
    s(`carte-${seg.q}`, c0 + EXPLOIT_MS + 40, "carte");
    s(`recule-${seg.q}`, t0 + FORT_MS - SORTIE_MS, "recule");
  }
  s("s-lumiere", T.sacre + LUMIERE_DE_MS, "lumiere");
  s("s-plonge", T.sacre + CAMERA_DU_SACRE_MS, "plonge");
  M.gagnants.forEach((_, i) => {
    s(`s-couronne-${i}`, T.sacre + COURONNE_DE_MS + 220 * i, "couronne");
    s(`s-pose-${i}`, T.sacre + COURONNE_DE_MS + 220 * i + COURONNE_MS, i ? "croise" : "sacre");
  });
  s("s-banniere", T.sacre + BANNIERE_DE_MS, "banniere");
  for (let k = 0; k < M.n; k++) s(`ligne-${k}`, T.classement + k * CLASSE_MS, "ligne");
  s("classement-or", T.classement + (M.n - 1) * CLASSE_MS + 60, "or");
  return L.sort((a, b) => a.t - b.t);
}

/**
 * Les emotes qui sonnent : les mêmes que les bulles (`emotesDe`), chacune à
 * l'instant où sa bulle paraît. L'écran les fait sonner avec le reste du
 * projecteur, une fois chacune, par le son de l'emote du jeu
 * (lib/figure/sons-d-emotes.ts) — à la Royale, chaque emote a le sien ; ici
 * elles restaient muettes (Tony, 23 novembre 2026). Déduites des bulles et non
 * écrites à côté : un son ne peut pas partir sans sa bulle, ni à un autre
 * moment. La clé tient l'instant, parce que le même joueur fait la fête puis
 * dit « GG » : deux sons, pas un.
 */
export function sonsDesEmotes(M: Manche, T: Temps): { cle: string; t: number; texte: string; username: string }[] {
  return emotesDe(M, T).map((e) => ({ cle: `emote-${e.p}-${e.t0}`, t: e.t0, texte: e.texte, username: M.joueurs[e.p] }));
}

/* ---------------------------------------------------------------------------
   LE CLASSEMENT FINAL
   --------------------------------------------------------------------------- */

export interface LigneFinale {
  p: number;
  rang: number;
  points: number;
  bonnes: number;
  serie: number;
  eclairs: number;
  /** La question qui lui a le plus rapporté (de 1 à Q) et ses points. */
  meilleur: { q: number; pts: number };
  parisPerdus: number;
  /** Les autocollants de ses basculements. */
  moments: Collant[];
  /** « en tête », « ex æquo », « à 3 pts ». */
  ecart: string;
}

/** Le classement final, dans l'ordre du classement de la partie — celui de la page de fin. */
export function classementFinal(M: Manche, ordre: { username: string; rang: number }[], mt: (typeof fr)["multi"]["recap"] = fr.multi.recap): LigneFinale[] {
  const max = Math.max(...M.S.map((s) => s[M.Q]));
  const exAequo = M.S.filter((s) => s[M.Q] === max).length > 1;
  return ordre
    .map((l) => ({ ...l, p: M.joueurs.indexOf(l.username) }))
    .filter((l) => l.p >= 0)
    .map(({ p, rang }) => {
      const points = M.S[p][M.Q];
      const cs = M.coups.map((c) => c[p]);
      const meilleur = cs.reduce((m, x, k) => (x.pts > cs[m].pts ? k : m), 0);
      const d = max - points;
      return {
        p,
        rang,
        points,
        bonnes: cs.filter((x) => x.juste).length,
        serie: Math.max(0, ...cs.map((x) => x.serie)),
        eclairs: M.eclair.filter((x) => x === p).length,
        meilleur: { q: meilleur + 1, pts: cs[meilleur]?.pts ?? 0 },
        parisPerdus: cs.filter((x) => !x.juste && x.grosPari).length,
        moments: M.bascules.filter((b) => b.heros === p).map((b) => (b.type === "chute" ? "Dégringolade" : b.raison.collant)),
        ecart: d === 0 ? (rang === 1 && exAequo ? mt.exAequo : mt.enTete) : mt.aPts(d),
      };
    });
}
