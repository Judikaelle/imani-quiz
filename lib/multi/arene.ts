import { type Bataille, horlogeDe } from "@/lib/multi/bataille-au-temps";
import type { QuestionAuProjecteur } from "@/lib/multi/reveal";
import { CHUTE_DE_LA_MISE, SAUT_DE_LA_MISE, type Trappes, tuileAllumee } from "@/lib/multi/trappes";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * L'Arène : le projecteur du Multijoueur, de trois à huit, dans un hémicycle.
 *
 * Les joueurs siègent sur un arc qui s'ouvre avec la table — 70° à deux,
 * 180° à huit, un demi-cercle. Chacun quitte son siège pour sa tuile, dans
 * l'ordre des réponses ; les trappes avalent les mauvaises, qui retombent du
 * ciel sur leur siège ; les bonnes sautent, puis remontent. Choisi par Tony
 * sur maquette le 14 novembre 2026 (artefact « L'Arène »), après « Les
 * Assemblées » : l'hémicycle comme salle, la scène B comme mise en scène.
 *
 * LES GESTES SONT CEUX DE LA TRAPPE DE LA ROYALE (lib/multi/trappe.ts) :
 * l'envol, le trajet courbe de `versLeLong`, le bond, l'écrasement à
 * l'arrivée, la figure qui déambule une fois posée, la peur avant sa trappe,
 * la chute en vrille, la retombée du ciel et son éclat, le regard.
 *
 * LES TEMPS NE SONT PAS LES SIENS : ils viennent de `trappesDe`, comme pour
 * toutes les scènes du projecteur. L'Arène ne fait qu'allonger le début de la
 * question du temps du vol (`DUREE_DU_VOL_MS`, à ajouter à `finChute`) : sans
 * lui, la première trappe s'ouvrait sous des figures encore en l'air.
 *
 * RIEN NE S'Y DEVINE (Pierre, lib/multi/trappes.ts). Avant le verdict, la mise
 * en scène ne lit que ce que tout le monde voit déjà : combien de figures sur
 * chaque tuile. Une figure seule face au groupe a le projecteur, qu'elle ait
 * raison ou tort ; c'est le verdict qui en fait l'héroïne ou la brebis
 * égarée. La FORME de la table (`formeDe`), qui sait qui a bon, ne joue
 * qu'après.
 *
 * Comme `poseA`, tout est une fonction du temps écoulé : la scène se
 * redessine depuis n'importe quel instant, et les huit écrans voient la même
 * chose au même moment.
 */

/* ---------------------------------------------------------------------------
   LA SALLE — des unités de dessin, 1600 × 800
   --------------------------------------------------------------------------- */

export const LARGEUR = 1600;
export const HAUTEUR = 800;
/** L'air au-dessus de l'arc : les figures du haut s'envolent avant de descendre, et sortaient du cadre. */
const MARGE_HAUT = 40;
/** La taille d'une figure à son siège ; sur sa tuile, elle en fait `SUR_LA_TUILE`. */
export const D = 100;
export const SUR_LA_TUILE = 0.6;

export interface Point {
  x: number;
  y: number;
}

/** L'arc de la table : son ouverture grandit de 70° à deux jusqu'à 180° à huit, à largeur à peu près constante. */
export function arcDe(n: number): { ouverture: number; rayon: number; centre: Point } {
  const k = Math.max(0, Math.min(6, n - 2));
  const ouverture = ((70 + (k * 110) / 6) * Math.PI) / 180;
  const rayon = (680 - (k * 120) / 6) / Math.sin(ouverture / 2);
  return { ouverture, rayon, centre: { x: LARGEUR / 2, y: 178 + MARGE_HAUT + rayon } };
}

/** Le siège `i` d'une table de `n` : au milieu de sa part d'arc, pour que personne ne tombe pile au bord. */
export function siegeDe(n: number, i: number): Point {
  const a = arcDe(n);
  const phi = -a.ouverture / 2 + (a.ouverture * (i + 0.5)) / n;
  return { x: a.centre.x + a.rayon * Math.sin(phi), y: a.centre.y - a.rayon * Math.cos(phi) };
}

export interface Rect extends Point {
  w: number;
  h: number;
}

/**
 * Les tuiles au creux de l'arc, sur deux colonnes ; une tuile seule sur sa rangée se centre.
 * Assez étroites pour ne pas mordre sur les plaques des sièges du milieu, à huit : vu dans le jeu.
 */
export function placesDesTuiles(tuiles: string[]): Record<string, Rect> {
  const rangs = Math.max(1, Math.ceil(tuiles.length / 2));
  // À trois rangées, plus basses et plus serrées : la première mordait sur les sièges du haut de l'arc, à huit.
  const h = rangs <= 2 ? 130 : 92;
  const pas = rangs <= 2 ? 150 : 105;
  const centre = MARGE_HAUT + (rangs <= 2 ? 475 : 490);
  const places: Record<string, Rect> = {};
  tuiles.forEach((t, k) => {
    const r = Math.floor(k / 2);
    const seule = tuiles.length % 2 === 1 && k === tuiles.length - 1;
    const x = tuiles.length === 1 || seule ? LARGEUR / 2 : LARGEUR / 2 + (k % 2 ? 175 : -175);
    places[t] = { x, y: centre - ((rangs - 1) * pas) / 2 + r * pas, w: 330, h };
  });
  return places;
}


/* ---------------------------------------------------------------------------
   LES TEMPS DES GESTES — repris de lib/multi/trappe.ts quand ils existent
   --------------------------------------------------------------------------- */

const ENVOL_MS = 300;
const TRAJET_MS = 600;
/** Ce que met une figure à rejoindre sa tuile : à ajouter à `finChute` pour l'Arène. */
export const DUREE_DU_VOL_MS = ENVOL_MS + TRAJET_MS;
const TREMBLE_MS = 500;
const CHUTE_MS = 650;
const PAUSE_AVANT_RETOMBEE_MS = 250;
export const RETOMBEE_MS = 550;
export const IMPACT_MS = 700;
const JOIE_MS = 420;
const RETOUR_MS = 700;
const RETOUR_DU_HEROS_MS = 1_100;
const ETALEMENT_DU_RETOUR_MS = 300;
const PAS_DE_LA_OLA_MS = 110;
/** La course : le temps d'aller de la bonne tuile à sa ligne de départ, avant que l'horloge ne parte. */
const MISE_EN_PLACE_MS = 900;
/** L'écart entre deux anneaux de la course. */
const ECART_DES_ANNEAUX = 34;
/** Après la course, les coureurs regagnent leur siège l'un après l'autre. */
const ETALEMENT_APRES_LA_COURSE_MS = 120;
/**
 * La course de l'Arène court deux fois et demie plus lentement que la
 * bataille des autres écrans (`etireeDe`) : l'allure « posée » de la maquette
 * « Le Tour de l'arène », après « ça va beaucoup trop vite » (Tony, 17/11).
 */
export const ALLURE_DE_LA_COURSE = 2.5;
/** Du bout de son anneau à sa marche du podium. */
const SAUT_SUR_LE_PODIUM_MS = 650;
/** La médaille tombe au cou, avec un rebond. */
const CHUTE_DE_MEDAILLE_MS = 380;
/** Le seul bond d'une coureuse : celui de son arrêt. */
const JOIE_A_L_ARRET_MS = 420;
/** La couronne de grains de la médaille. */
export const ECLAT_DE_MEDAILLE_MS = 650;

/* ---------------------------------------------------------------------------
   LA FORME DE LA TABLE — ce que la question a fait de la table
   --------------------------------------------------------------------------- */

export type Forme =
  | "silence"
  | "solo"
  | "hecatombe"
  | "carton"
  | "duel"
  | "contre-tous"
  | "mouton-noir"
  | "coupee"
  | "troupeau"
  | "partage";

/** Les comptes dont la forme se déduit : ceux qui ont répondu, ceux qui ont bon, et la plus grosse mauvaise tuile. */
export interface Comptes {
  repondants: number;
  justes: number;
  /** Combien sur la mauvaise tuile la plus suivie. */
  troupeau: number;
}

export function comptesDe(ligne: Pick<QuestionAuProjecteur, "reponses">, joueurs: string[]): Comptes {
  const reps = joueurs.map((u) => ligne.reponses[u]).filter((r) => r !== undefined);
  const parTuile = new Map<string, number>();
  for (const r of reps) if (!r.correct && r.choice) parTuile.set(r.choice, (parTuile.get(r.choice) ?? 0) + 1);
  return { repondants: reps.length, justes: reps.filter((r) => r.correct).length, troupeau: Math.max(0, ...parTuile.values()) };
}

/**
 * La forme de la table, une seule par question — elle choisit la mise en
 * scène qui suit le verdict.
 *
 * Plusieurs formes peuvent être vraies à la fois : une seule bonne réponse
 * face à un troupeau, par exemple, est « contre tous » ET « troupeau ».
 * L'ordre dans lequel on les essaie décide laquelle l'emporte.
 */
export function formeDe(comptes: Comptes): Forme {
  const { repondants, justes, troupeau } = comptes;
  const faux = repondants - justes;
  // TODO(human) — l'ordre des formes. Une échelle de `if (…) return "…";`,
  // de la plus particulière à la plus banale, qui finit par « partage ».
  // Les tests de lib/multi/arene.test.ts (« la forme de la table ») disent
  // ce qu'on attend des cas francs ; l'ordre tranche les cas doubles.
  void faux;
  void troupeau;
  return repondants === 0 ? "silence" : "partage";
}

/* ---------------------------------------------------------------------------
   LE PLAN D'UNE QUESTION
   --------------------------------------------------------------------------- */

export interface FigureDArene {
  username: string;
  /** Sa place sur l'arc, dans l'ordre de la table. */
  i: number;
  siege: Point;
  /** De quel côté de l'arc : le sens des courbes. */
  sens: 1 | -1;
  /** Propre à chacune : ses oscillations ne sont pas celles des autres. */
  phase: number;
  choix: string | null;
  mise: Confidence;
  juste: boolean;
  parti: boolean;
  depart: number | null;
  arrive: number | null;
  /** Son rang sur sa tuile, dans l'ordre d'arrivée. */
  place: number;
  chute: number | null;
  retombe: number | null;
  joie: number | null;
  retour: number | null;
  dureeRetour: number;
  /** Son anneau dans la course — le rang de son couloir —, s'il la court. */
  anneau: number | null;
}

export interface TuileDArene {
  texte: string;
  base: Rect;
  juste: boolean;
  /** Combien de figures s'y posent : tout le monde le voit. */
  charge: number;
  /** Quand elle se décide (lib/multi/trappes.ts) : sa trappe, ou sa lumière. */
  quand: number | null;
}

/**
 * Comment l'arène fête les médailles — Tony et Pierre aiment les deux
 * (maquette « Le Cadran des médailles », 18 novembre 2026) ; elles alternent
 * d'une course à l'autre (`feteDe`).
 *
 * - « cou » : la médaille tombe au cou de la figure, là où elle s'est arrêtée,
 *   et l'anneau qu'elle a parcouru s'allume de son métal ;
 * - « podium » : les trois premières places sautent sur leur marche, au
 *   milieu de l'arène ; à partir de la 4ᵉ, on reste sur son anneau.
 */
export type Fete = "cou" | "podium";

/** La première course d'une partie fête au cou, la suivante au podium, et ainsi de suite. */
export function feteDe(numeroDeLaCourse: number): Fete {
  return numeroDeLaCourse % 2 === 0 ? "cou" : "podium";
}

/** Combien de courses avant celle-ci : les questions précédentes à deux bonnes réponses au moins (`batailleDe`). */
export function numeroDeLaCourse(precedentes: Pick<QuestionAuProjecteur, "reponses">[], joueurs: string[]): number {
  return precedentes.filter((l) => joueurs.filter((u) => l.reponses[u]?.correct).length >= 2).length;
}

/**
 * Le rang de chacun : combien ont répondu strictement plus vite. Des ex æquo
 * le partagent, et la suivante saute une place — or, or, bronze —, comme sur
 * les podiums du sport.
 */
export function rangsDe(b: Pick<Bataille, "couloirs" | "temps">): Record<string, number> {
  return Object.fromEntries(b.couloirs.map((u) => [u, b.couloirs.filter((v) => b.temps[v] < b.temps[u]).length]));
}

/** Le podium : trois marches au creux de l'arène, l'or au milieu et plus haut. */
export interface Podium {
  /** Or, argent, bronze : le centre de la marche, sa hauteur et sa largeur. */
  marches: { x: number; haut: number; w: number }[];
  /** Le sol des marches. */
  base: number;
  /** La taille d'une figure sur sa marche. */
  echelle: number;
}

export interface CourseDArene {
  b: Bataille;
  /** Son départ, celui de la bataille. */
  debut: number;
  /** Quand les coureurs quittent la tuile pour leur ligne. */
  depart: number;
  fete: Fete;
  rangs: Record<string, number>;
  /** Le temps le plus long : le tour entier du cadran. */
  max: number;
  podium: Podium | null;
}

export interface PlanDArene {
  n: number;
  figures: FigureDArene[];
  tuiles: TuileDArene[];
  finPose: number;
  /** Ce que tout le monde voit avant le verdict. */
  isolee: string | null;
  gros: string | null;
  camps: [string, string] | null;
  face: { debut: number; fin: number; gauche: string; droite: string } | null;
  trappes: Trappes;
  verdict: number;
  /** Ce qui ne se joue qu'après. */
  forme: Forme;
  heros: string | null;
  ola: number | null;
  /** Quand les trappes se referment : leurs figures sont toutes retombées à leur siège. */
  fermeture: number;
  /** La course des bonnes réponses — la bataille au temps de Pierre, courue en cadran autour de l'arène. */
  course: CourseDArene | null;
  fin: number;
}

/** Une phase propre à chacune, tirée de son nom : la même sur tous les écrans. */
function phaseDe(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 0x01000193);
  return ((h >>> 0) / 4294967296) * Math.PI * 2;
}

export function planDArene({
  ligne,
  tuiles,
  joueurs,
  partis,
  trappes,
  debut,
  pasParFigure,
  course = null,
}: {
  ligne: Pick<QuestionAuProjecteur, "answer" | "reponses">;
  /** Les tuiles, dans l'ordre de l'écran (`tuilesDe`). */
  tuiles: string[];
  /** Dans l'ordre de la table : c'est l'ordre des sièges. */
  joueurs: string[];
  partis: string[];
  trappes: Trappes;
  /** Quand la première figure part : le début des tuiles de la frise. */
  debut: number;
  /** L'écart entre deux départs : celui des figures qui tombent (`CHUTE_PAR_FIGURE_MS`). */
  pasParFigure: number;
  /** La bataille au temps, dès deux bonnes réponses, quand elle part, et comment on fête ses médailles. */
  course?: { bataille: Bataille; debut: number; fete?: Fete } | null;
}): PlanDArene {
  const n = joueurs.length;
  const places = placesDesTuiles(tuiles);
  const repondants = joueurs.filter((u) => ligne.reponses[u]).sort((a, b) => ligne.reponses[a]!.ms - ligne.reponses[b]!.ms);
  const m = repondants.length;
  const charge = (t: string) => joueurs.filter((u) => ligne.reponses[u]?.choice === t).length;
  const justeTuile = (t: string) => t === ligne.answer || joueurs.some((u) => ligne.reponses[u]?.choice === t && ligne.reponses[u]!.correct);
  const T: TuileDArene[] = tuiles.map((t) => ({ texte: t, base: places[t], juste: justeTuile(t), charge: charge(t), quand: trappes.quand[t] ?? null }));

  const figures: FigureDArene[] = joueurs.map((u, i) => {
    const r = ligne.reponses[u];
    const siege = siegeDe(n, i);
    return {
      username: u,
      i,
      siege,
      sens: siege.x < LARGEUR / 2 ? 1 : -1,
      phase: phaseDe(u),
      choix: r?.choice && places[r.choice] ? r.choice : null,
      mise: r?.confidence ?? "medium",
      juste: !!r?.correct,
      parti: partis.includes(u),
      depart: null,
      arrive: null,
      place: 0,
      chute: null,
      retombe: null,
      joie: null,
      retour: null,
      dureeRetour: RETOUR_MS,
      anneau: null,
    };
  });
  const parNom = new Map(figures.map((f) => [f.username, f]));
  const enJeu = repondants.map((u) => parNom.get(u)!).filter((f) => f.choix);
  enJeu.forEach((f, k) => {
    f.depart = debut + k * pasParFigure;
    f.arrive = f.depart + DUREE_DU_VOL_MS;
  });
  for (const t of tuiles) enJeu.filter((f) => f.choix === t).forEach((f, k) => (f.place = k));
  const finPose = enJeu.length ? Math.max(...enJeu.map((f) => f.arrive!)) : debut;

  // CE QUE TOUT LE MONDE VOIT : les comptes par tuile, rien d'autre.
  const pleines = T.filter((t) => t.charge > 0).sort((a, b) => b.charge - a.charge);
  const seules = T.filter((t) => t.charge === 1);
  const premiere = pleines[0]?.charge ?? 0;
  const isolee =
    m >= 3 && seules.length === 1 && premiere >= 2 && premiere >= Math.ceil((m - 1) / 2)
      ? (enJeu.find((f) => f.choix === seules[0].texte)?.username ?? null)
      : null;
  const gros = m >= 4 && premiere >= 3 && premiere * 2 >= m && premiere < m ? pleines[0].texte : null;
  const camps: [string, string] | null =
    m >= 4 && pleines.length >= 2 && pleines[0].charge === pleines[1].charge && pleines[0].charge >= 2 && (pleines[2]?.charge ?? 0) < pleines[1].charge
      ? [pleines[0].texte, pleines[1].texte]
      : null;

  const face = trappes.face
    ? (() => {
        const [a, b] = trappes.face!.tuiles;
        const gauche = places[a].x <= places[b].x ? a : b;
        return { debut: trappes.face!.debut, fin: trappes.face!.fin, gauche, droite: gauche === a ? b : a };
      })()
    : null;
  const verdict = trappes.verdict;
  const forme = formeDe(comptesDe(ligne, joueurs));

  // Les chutes et les retombées : à la trappe de sa tuile.
  for (const f of enJeu.filter((x) => !x.juste)) {
    const o = trappes.quand[f.choix!] ?? verdict;
    f.chute = o + 120 + (f.choix === gros ? 0 : f.place * 70);
    f.retombe = f.chute + CHUTE_MS + PAUSE_AVANT_RETOMBEE_MS;
    // L'hécatombe : les dernières retombent une à une, de gauche à droite — tout l'arc s'affaisse.
    if (forme === "hecatombe" && f.retombe > verdict - 300) f.retombe = verdict + 500 + f.i * 150;
  }
  // Les justes : la joie, puis le retour.
  const justes = enJeu.filter((x) => x.juste);
  const ensemble = forme === "mouton-noir" || forme === "coupee";
  justes.forEach((f, k) => {
    const decide = Math.max(verdict, trappes.quand[f.choix!] ?? verdict);
    f.joie = decide + 150 + (ensemble ? 0 : k * 160);
    f.retour = decide + 900 + (forme === "carton" ? f.i * 140 : k * ETALEMENT_DU_RETOUR_MS);
  });
  // LE TOUR DE L'ARÈNE (choisi par Tony sur maquette, le 14 novembre 2026),
  // EN CADRAN (18 novembre) : les coureurs restent sur la bonne tuile, la
  // quittent pour leur ligne, puis avancent tous ensemble au pas de l'horloge
  // et s'arrêtent chacun à son temps. L'anneau suit l'ordre des couloirs — le
  // classement d'avant la question —, jamais l'arrivée.
  const laCourse: CourseDArene | null = course
    ? (() => {
        const fete = course.fete ?? "cou";
        const b = course.bataille;
        return {
          b,
          debut: course.debut,
          depart: course.debut - MISE_EN_PLACE_MS,
          fete,
          rangs: rangsDe(b),
          max: Math.max(1, ...b.couloirs.map((u) => b.temps[u])),
          podium: fete === "podium" ? podiumDe(n, b.couloirs.length) : null,
        };
      })()
    : null;
  if (laCourse) {
    for (const f of justes) {
      const k = laCourse.b.couloirs.indexOf(f.username);
      if (k < 0) continue;
      f.anneau = k;
      f.retour = laCourse.debut + laCourse.b.duree + k * ETALEMENT_APRES_LA_COURSE_MS;
      f.dureeRetour = RETOUR_MS;
    }
  }
  const heros = forme === "contre-tous" && justes.length === 1 ? justes[0] : null;
  if (heros) {
    heros.retour = verdict + 1_900;
    heros.dureeRetour = RETOUR_DU_HEROS_MS;
  }
  const ola = forme === "carton" && justes.length ? Math.max(...justes.map((f) => f.retour! + f.dureeRetour)) + 250 : null;

  const retombees = figures.filter((f) => f.retombe !== null).map((f) => f.retombe! + RETOMBEE_MS);
  const fermeture = Math.max(verdict + 600, ...retombees);
  let fin = verdict + 1_500;
  for (const f of figures) {
    if (f.retour !== null) fin = Math.max(fin, f.retour + f.dureeRetour + 600);
    if (f.retombe !== null) fin = Math.max(fin, f.retombe + RETOMBEE_MS + IMPACT_MS);
  }
  if (ola !== null) fin = Math.max(fin, ola + 2 * (n * PAS_DE_LA_OLA_MS + 300) + 400);

  return { n, figures, tuiles: T, finPose, isolee, gros, camps, face, trappes, verdict, forme, heros: heros?.username ?? null, ola, fermeture, course: laCourse, fin };
}

/* ---------------------------------------------------------------------------
   LES COURBES — celles de lib/multi/trappe.ts
   --------------------------------------------------------------------------- */

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const prog = (t: number, a: number, d: number) => clamp((t - a) / d);
const doux = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const accelere = (p: number) => p * p;
const rebond = (d: number, dur: number, h: number) => (d < 0 || d > dur ? 0 : h * Math.sin((Math.PI * d) / dur));
/** L'écrasement amorti d'un atterrissage : deux oscillations, puis plus rien. */
const ecrase = (q: number) => (q < 0 || q > 520 ? 0 : Math.exp(-q / 110) * Math.cos(q / 45));

function versLeLong(a: Point, b: Point, p: number, courbe: number): Point {
  const e = doux(p);
  const x = a.x + (b.x - a.x) * e;
  const y = a.y + (b.y - a.y) * e;
  const decale = Math.sin(Math.PI * p) * courbe;
  return { x: x - (b.y - a.y) * decale, y: y + (b.x - a.x) * decale };
}

/* ---------------------------------------------------------------------------
   LES TUILES À L'INSTANT t
   --------------------------------------------------------------------------- */

export interface EtatDeTuile extends Point {
  w: number;
  h: number;
  rot: number;
  /** La peur, juste avant sa trappe : la tuile tremble. */
  tremble: boolean;
  /** Le double battant ouvert sur le fond sombre. */
  ouverte: boolean;
  /** Ses figures sont retombées : les battants reviennent sur leurs charnières. */
  refermee: boolean;
  /** « Clac ! » : des figures y tombent. */
  clac: boolean;
  allumee: boolean;
  /** De 0 à 1 : effacée pendant la course. */
  opacite: number;
}

/**
 * LA TRAPPE DE LA ROYALE, TELLE QUELLE (Tony, 14 novembre 2026) : un double
 * battant sur le plancher de la tuile, qui s'ouvre sur un fond sombre de la
 * couleur des cases — jamais un trou noir (Tony, 14 octobre 2026) —, « Clac ! »
 * quand des figures y tombent. La tuile reste ouverte à sa place, et se
 * referme quand ses figures sont retombées à leur siège. Les classes de la
 * Royale (`trappe-plancher`, `trappe-vantail`…) font le dessin ; ceci ne dit
 * que quand.
 */
export function tuileA(plan: PlanDArene, texte: string, t: number): EtatDeTuile {
  const tuile = plan.tuiles.find((x) => x.texte === texte)!;
  let { x } = tuile.base;
  const { y } = tuile.base;
  let rot = 0;
  let tremble = false;
  let ouverte = false;
  let clac = false;
  const F = plan.face;
  // Deux camps de même taille au face-à-face : les deux tuiles tirent chacune à leur tour, comme une corde entre elles.
  if (F && plan.camps?.includes(F.gauche) && plan.camps.includes(F.droite) && (texte === F.gauche || texte === F.droite) && t >= F.debut && t < F.fin) {
    const tire = Math.sin(((t - F.debut) / 450) * Math.PI) * 10;
    x -= tire;
    rot = (texte === F.gauche ? 1 : -1) * tire * 0.15;
  }
  if (!tuile.juste && tuile.quand !== null) {
    const o = tuile.quand;
    if (tuile.charge > 0 && t >= o - TREMBLE_MS && t < o) tremble = true;
    ouverte = t >= o && t < plan.fermeture;
    clac = tuile.charge > 0 && t >= o + 120 && t < o + 820;
  }
  const refermee = !tuile.juste && tuile.quand !== null && t >= plan.fermeture;
  const allumee = tuileAllumee(plan.trappes.face, t) === texte;
  // Pendant la course, les tuiles s'effacent : l'arène est aux coureurs, et le podium prend leur place.
  const opacite = 1 - courseA(plan, t).visible;
  return { x, y, w: tuile.base.w, h: tuile.base.h, rot, tremble, ouverte, refermee, clac, allumee, opacite };
}

/** La place d'une figure sur sa tuile : en rang, serrée quand c'est un gros groupe. */
function surSaTuile(plan: PlanDArene, f: FigureDArene, t: number): Point & { tuile: EtatDeTuile } {
  const T = tuileA(plan, f.choix!, t);
  const nb = plan.tuiles.find((x) => x.texte === f.choix)!.charge;
  const serre = f.choix === plan.gros ? 1 - 0.3 * doux(prog(t, plan.finPose - 300, 700)) : 1;
  const rangs = nb > 5 ? 2 : 1;
  const parRang = Math.ceil(nb / rangs);
  const r = Math.floor(f.place / parRang);
  const col = f.place % parRang;
  const dansLeRang = r < rangs - 1 ? parRang : nb - parRang * (rangs - 1);
  const dx = (col - (dansLeRang - 1) / 2) * 62 * serre;
  const dy = T.h * 0.17 + (rangs === 1 ? 0 : r === 0 ? -18 : 22);
  const a = (T.rot * Math.PI) / 180;
  return { x: T.x + dx * Math.cos(a) - dy * Math.sin(a), y: T.y + dx * Math.sin(a) + dy * Math.cos(a), tuile: T };
}

/* ---------------------------------------------------------------------------
   UNE FIGURE À L'INSTANT t
   --------------------------------------------------------------------------- */

export interface PoseDArene extends Point {
  /** Son échelle : 1 à son siège. */
  s: number;
  rot: number;
  a: number;
  /** De 0 à 1 : le gris d'une mauvaise réponse revenue à son siège, ou du sommeil. */
  gris: number;
  dort: boolean;
  /** Son ombre au sol, quand elle est en l'air. */
  ombre: (Point & { s: number; a: number }) | null;
  /** L'éclat au pointillé de la retombée, de 0 (le choc) à 1 (plus rien). */
  impact: number | null;
  /** Dans l'arène plutôt qu'à son siège : la chaise vide se voit. */
  partie: boolean;
}

export function poseA(plan: PlanDArene, f: FigureDArene, t: number): PoseDArene {
  const assis = { x: f.siege.x, y: f.siege.y - 46 };
  const sol = assis.y + 42;
  const respire = (k: number) => 0.05 * D * k * Math.sin(t / 380 + f.phase);
  const K = SUR_LA_TUILE;
  const base: PoseDArene = { x: assis.x, y: assis.y, s: 1, rot: 0, a: 1, gris: 0, dort: false, ombre: null, impact: null, partie: false };

  if (f.depart === null || f.arrive === null || !f.choix) {
    const dort = t >= plan.finPose;
    return { ...base, y: assis.y + respire(1), gris: dort ? 0.6 : 0, dort };
  }
  if (t < f.depart) return { ...base, y: assis.y + respire(1) };

  // 1. L'envol : elle se soulève de son siège.
  const envol = { x: assis.x + (LARGEUR / 2 - assis.x) * 0.08, y: assis.y - 70 };
  if (t < f.depart + ENVOL_MS) {
    const p = prog(t, f.depart, ENVOL_MS);
    const pos = versLeLong(assis, envol, p, 0);
    return { ...base, ...pos, s: 1 - 0.12 * doux(p), partie: true, ombre: { x: assis.x, y: sol, s: 1 - 0.4 * p, a: 0.6 } };
  }
  // 2. Le trajet courbe, avec un bond d'autant plus haut que sa mise est forte.
  if (t < f.arrive) {
    const p = prog(t, f.depart + ENVOL_MS, TRAJET_MS);
    const cible = surSaTuile(plan, f, t);
    const pos = versLeLong(envol, cible, p, 0.12 * f.sens);
    const bond = Math.sin(Math.PI * p) * (40 + CHUTE_DE_LA_MISE[f.mise] * 2.4);
    return {
      ...base,
      x: pos.x,
      y: pos.y - bond,
      s: lerp(0.88, K, doux(p)),
      rot: Math.sin(Math.PI * p) * 10 * f.sens,
      partie: true,
      ombre: { x: lerp(assis.x, cible.x, doux(p)), y: lerp(sol, cible.y + 30 * K, doux(p)), s: lerp(0.6, K, p), a: 0.45 },
    };
  }
  // 3. La chute dans la trappe, en vrille, vers le centre du trou.
  if (f.chute !== null && t >= f.chute) {
    if (t < f.chute + CHUTE_MS) {
      const p = prog(t, f.chute, CHUTE_MS);
      const ep = accelere(p);
      const dep = surSaTuile(plan, f, f.chute);
      return {
        ...base,
        x: dep.x + (dep.tuile.x - dep.x) * 0.6 * ep,
        y: dep.y + (dep.tuile.y - dep.y) * 0.5 * ep + 0.3 * D * K * ep,
        s: K * (1 - 0.94 * ep),
        rot: p * 3 * f.sens * (180 / Math.PI),
        a: 1 - 0.9 * p,
        partie: true,
      };
    }
    // 4. La retombée du ciel sur son siège : l'ombre l'annonce, puis l'écrasement et l'éclat.
    if (f.retombe === null || t < f.retombe) return { ...base, a: 0, partie: true };
    if (t < f.retombe + RETOMBEE_MS) {
      const p = prog(t, f.retombe, RETOMBEE_MS);
      return { ...base, y: -D + (assis.y + D) * accelere(p), gris: 0.3, partie: true, ombre: { x: assis.x, y: sol, s: 0.3 + 0.7 * p, a: 0.7 * p } };
    }
    const q = t - (f.retombe + RETOMBEE_MS);
    const e = ecrase(q);
    return {
      ...base,
      y: assis.y + 0.12 * D * e + respire(0.6),
      s: 1 - 0.18 * e,
      rot: -7 * clamp(q / 300),
      gris: 0.3 + 0.55 * clamp(q / 500),
      impact: q < IMPACT_MS ? q / IMPACT_MS : null,
    };
  }
  // 5. Le retour des justes, en arc, jusqu'à leur siège.
  if (f.juste && f.retour !== null && t >= f.retour) {
    if (t < f.retour + f.dureeRetour) {
      const p = prog(t, f.retour, f.dureeRetour);
      const marche = surLaMarche(plan, f);
      const dep = marche ?? (f.anneau !== null && plan.course ? arretSurLAnneau(plan, f) : surSaTuile(plan, f, f.retour));
      const pos = versLeLong(dep, assis, p, 0.15 * f.sens);
      const haut = f.username === plan.heros ? 190 : 110;
      return {
        ...base,
        x: pos.x,
        y: pos.y - Math.sin(Math.PI * p) * haut,
        s: lerp(marche ? marche.s : K, 1, doux(p)),
        rot: Math.sin(Math.PI * p) * -12 * f.sens,
        partie: true,
        ombre: { x: lerp(dep.x, assis.x, doux(p)), y: lerp(dep.y + 30 * K, sol, doux(p)), s: lerp(K, 1, p), a: 0.4 },
      };
    }
    const q = t - (f.retour + f.dureeRetour);
    const e = ecrase(q);
    let saut = 0;
    // La ola du carton plein : deux tours, d'un bout de l'arc à l'autre.
    if (plan.ola !== null) {
      for (let tour = 0; tour < 2; tour++) saut += rebond(t - (plan.ola + tour * (plan.n * PAS_DE_LA_OLA_MS + 300) + f.i * PAS_DE_LA_OLA_MS), 380, 46);
    }
    return { ...base, y: assis.y + 0.12 * D * e - saut + respire(1), s: 1 - 0.18 * e };
  }
  // 5 bis. La course : de la tuile à sa ligne, puis le tour de l'arène sur son anneau.
  const C = plan.course;
  if (f.anneau !== null && C && t >= C.depart) {
    if (t < C.debut) {
      const p = prog(t, C.depart, MISE_EN_PLACE_MS - 100);
      const dep = surSaTuile(plan, f, C.depart);
      const pos = versLeLong(dep, pointDeLAnneau(plan, f.anneau, 0), p, 0.1 * f.sens);
      return { ...base, x: pos.x, y: pos.y - Math.sin(Math.PI * p) * 60, s: K, partie: true };
    }
    const rel = t - C.debut;
    const arret = C.b.arrivees[f.username];
    // Au podium, les trois premières sautent sur leur marche dès leur arrêt.
    const marche = surLaMarche(plan, f);
    if (marche && rel >= arret) {
      const p = prog(rel, arret, SAUT_SUR_LE_PODIUM_MS);
      const pos = versLeLong(arretSurLAnneau(plan, f), marche, p, 0.08 * f.sens);
      const e = p >= 1 ? ecrase(rel - arret - SAUT_SUR_LE_PODIUM_MS) : 0;
      return {
        ...base,
        x: pos.x,
        y: pos.y - Math.sin(Math.PI * p) * 150 + 0.12 * D * marche.s * e,
        s: lerp(K, marche.s, doux(p)) * (1 - 0.18 * e),
        partie: true,
      };
    }
    // ELLE GLISSE (Tony, 17 novembre : les sautillements cachaient qui mène),
    // penchée vers l'avant, au pas de l'horloge — la même vitesse pour toutes.
    const q = pointDeLAnneau(plan, f.anneau, avanceeAuCadran(C, f.username, rel));
    if (rel < arret) return { ...base, x: q.x, y: q.y, s: K, rot: 9 + 2.5 * Math.sin(t / 140 + f.phase), partie: true };
    // Arrêtée : un seul bond de joie, plus haut pour une médaille.
    const r = C.rangs[f.username];
    const h = r === 0 ? 46 : r < 3 ? 30 : 14;
    return { ...base, x: q.x, y: q.y - rebond(rel - arret, JOIE_A_L_ARRET_MS, h), s: K, partie: true };
  }
  // 6. Posée sur sa tuile : elle déambule, penche à sa façon, respire — et tremble avant sa trappe.
  const ici = surSaTuile(plan, f, t);
  const posee = t - f.arrive;
  const monte = clamp(posee / 600);
  const e = ecrase(posee);
  let x = ici.x + monte * D * K * 0.2 * Math.sin(t / 1_900 + f.phase * 3);
  let y = ici.y + monte * D * K * 0.1 * Math.sin(t / 2_700 + f.phase * 5) + respire(K) + 0.12 * D * K * e;
  const propre = (((f.phase * 7_919) % 1) * 2 - 1) * 9;
  const rot = monte * (propre + 3 * Math.sin(t / 1_300 + f.phase * 4)) + ici.tuile.rot;
  const o = plan.trappes.quand[f.choix];
  if (!f.juste && o !== undefined && t >= o - TREMBLE_MS && t < o) {
    x += Math.sin(t * 0.09 + f.phase * 7) * D * K * 0.08;
    y += Math.cos(t * 0.13 + f.phase * 5) * D * K * 0.06;
  }
  if (ici.tuile.allumee) x += Math.sin(t * 0.07 + f.phase) * D * K * 0.04;
  if (f.juste && f.joie !== null && t >= f.joie) {
    const h = (SAUT_DE_LA_MISE[f.mise] * 2 + 12) * (f.username === plan.heros ? 2 : 1);
    y -= rebond(t - f.joie, JOIE_MS, h) + rebond(t - f.joie - JOIE_MS, 300, h * 0.35);
  }
  return { ...base, x, y, s: K * (1 - 0.18 * e), rot, partie: true };
}

/** Où regarde la figure, en direction unitaire : la route en courant, sinon ce qui se joue. */
export function regardA(plan: PlanDArene, f: FigureDArene, t: number): Point {
  const ici = poseA(plan, f, t);
  const avant = poseA(plan, f, Math.max(0, t - 40));
  const vers = (c: Point) => {
    const dx = c.x - ici.x;
    const dy = c.y - ici.y;
    const d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  };
  if (f.chute !== null && t >= f.chute && (f.retombe === null || t < f.retombe)) return { x: 0, y: -1 };
  const vx = ici.x - avant.x;
  const vy = ici.y - avant.y;
  const vite = Math.hypot(vx, vy);
  if (vite > 3) return { x: vx / vite, y: vy / vite };
  const heros = plan.heros ? plan.figures.find((x) => x.username === plan.heros)! : null;
  if (t >= plan.verdict) {
    if (heros && f !== heros) return vers(poseA(plan, heros, t));
    if (f.juste) return { x: 0, y: 0.35 };
    const bonne = plan.tuiles.find((x) => x.juste);
    return bonne ? vers(tuileA(plan, bonne.texte, t)) : { x: 0, y: 0.35 };
  }
  // La figure seule : le groupe la regarde.
  const isolee = plan.isolee ? plan.figures.find((x) => x.username === plan.isolee)! : null;
  if (isolee && f !== isolee && f.choix && t >= plan.finPose) return vers(poseA(plan, isolee, t));
  if (plan.face && t >= plan.face.debut) {
    const l = plan.tuiles.find((x) => tuileAllumee(plan.trappes.face, t) === x.texte);
    if (l) return vers(tuileA(plan, l.texte, t));
  }
  if (!f.choix || f.depart === null || t < f.depart) return vers({ x: LARGEUR / 2, y: 475 + MARGE_HAUT });
  const angle = f.phase * 3 + Math.floor(t / 1_400 + f.phase) * 2.4;
  return { x: Math.cos(angle) * 0.7, y: Math.sin(angle) * 0.5 };
}

/* ---------------------------------------------------------------------------
   LA SALLE À L'INSTANT t
   --------------------------------------------------------------------------- */

/** Sur qui se pose le projecteur : la figure seule face au groupe, ou la seule voix. Il vire à l'or au verdict. */
export function projecteurA(plan: PlanDArene, t: number): { qui: string; or: boolean } | null {
  const enJeu = plan.figures.filter((f) => f.choix);
  const seule = plan.forme === "solo" && enJeu.length === 1 ? enJeu[0] : plan.isolee ? plan.figures.find((f) => f.username === plan.isolee)! : null;
  if (!seule || seule.depart === null) return null;
  const debut = plan.forme === "solo" ? seule.depart : plan.finPose - 200;
  const fin = seule.juste ? (seule.retour ?? plan.verdict) + seule.dureeRetour : (seule.chute ?? plan.verdict) + CHUTE_MS * 0.6;
  return t >= debut && t < fin ? { qui: seule.username, or: t >= plan.verdict } : null;
}

/** La salle qui tremble quand le gros groupe tombe : un décalage en unités de dessin. */
export function secousseA(plan: PlanDArene, t: number): Point {
  const o = plan.gros ? plan.trappes.quand[plan.gros] : undefined;
  if (o === undefined || t < o || t >= o + 550 || plan.tuiles.find((x) => x.texte === plan.gros)?.juste) return { x: 0, y: 0 };
  const k = (1 - (t - o) / 550) * 10;
  return { x: Math.sin(t * 0.09) * k, y: Math.cos(t * 0.13) * k * 0.6 };
}

/** Ce que dit la plaque d'une figure : rien tant que son sort ne s'est pas joué à l'écran. */
export function verdictDeLaPlaque(plan: PlanDArene, f: FigureDArene, t: number): "juste" | "faux" | null {
  if (!f.choix) return null;
  if (f.juste) return t >= plan.verdict ? "juste" : null;
  return f.retombe !== null && t >= f.retombe + RETOMBEE_MS ? "faux" : null;
}

/**
 * Où court l'anneau `k`, à l'avancée `a` (de 0 au départ à 1 sur la ligne) :
 * un arc à l'intérieur de celui des sièges, du bout gauche au bout droit.
 */
export function pointDeLAnneau(plan: PlanDArene, k: number, a: number): Point {
  const arc = arcDe(plan.n);
  const r = arc.rayon - 150 - k * ECART_DES_ANNEAUX;
  const phi = -arc.ouverture / 2 + arc.ouverture * (0.12 + 0.76 * a);
  return { x: arc.centre.x + r * Math.sin(phi), y: arc.centre.y - r * Math.cos(phi) - 20 };
}

/**
 * La course à l'instant t : ce que l'horloge affiche, le ralenti du
 * photo-finish, qui a passé sa ligne, et combien la piste se voit.
 */
export function courseA(plan: PlanDArene, t: number): { visible: number; horloge: number; ralenti: boolean; passees: string[] } {
  const C = plan.course;
  if (!C) return { visible: 0, horloge: 0, ralenti: false, passees: [] };
  const u = t - C.debut;
  return {
    visible: prog(t, C.depart, 400) * (1 - prog(u, C.b.duree, 500)),
    horloge: horlogeDe(C.b, u),
    ralenti: !!C.b.ralenti && u >= C.b.ralenti.de && u < C.b.ralenti.a,
    passees: C.b.couloirs.filter((x) => u >= C.b.arrivees[x]).sort((x, y) => C.b.temps[x] - C.b.temps[y]),
  };
}

/** Le voile de l'hécatombe : la salle s'assombrit après le verdict. */
export function voileA(plan: PlanDArene, t: number): number {
  return plan.forme === "hecatombe" ? 0.38 * doux(prog(t, plan.verdict, 700)) : 0;
}

/* ---------------------------------------------------------------------------
   LE CADRAN ET SES MÉDAILLES
   --------------------------------------------------------------------------- */

/**
 * Où en est `u` de son tour, `rel` millisecondes après le départ : au pas de
 * l'horloge, la même vitesse pour toutes, jusqu'à son temps — le tour entier
 * est le temps le plus long.
 */
export function avanceeAuCadran(C: CourseDArene, u: string, rel: number): number {
  return Math.min(horlogeDe(C.b, Math.max(0, rel)), C.b.temps[u]) / C.max;
}

/** Là où la figure s'est arrêtée sur son anneau : son drapeau s'y plante. */
export function arretSurLAnneau(plan: PlanDArene, f: FigureDArene): Point {
  const C = plan.course!;
  return pointDeLAnneau(plan, f.anneau!, C.b.temps[f.username] / C.max);
}

/**
 * Le podium, au creux de l'arène, là où étaient les tuiles. Il se resserre
 * quand les anneaux sont nombreux : le plus intérieur finit plus près du
 * centre, et ses bouts tombaient sur les marches à huit.
 */
export function podiumDe(n: number, couloirs: number): Podium {
  const arc = arcDe(n);
  const r = arc.rayon - 150 - (couloirs - 1) * ECART_DES_ANNEAUX;
  const libre = 2 * r * Math.sin(arc.ouverture * 0.38) - 70;
  const pas = Math.max(86, Math.min(130, libre / 3));
  const w = pas - 8;
  return {
    marches: [
      { x: LARGEUR / 2, haut: 100, w },
      { x: LARGEUR / 2 - pas, haut: 68, w },
      { x: LARGEUR / 2 + pas, haut: 46, w },
    ],
    base: 706,
    echelle: Math.min(0.72, w / 165),
  };
}

/** Sa place sur le podium : seulement au podium, et pour les trois premières places. Des ex æquo s'y serrent. */
export function surLaMarche(plan: PlanDArene, f: FigureDArene): (Point & { s: number }) | null {
  const C = plan.course;
  if (!C?.podium || f.anneau === null) return null;
  const r = C.rangs[f.username];
  if (r === undefined || r > 2) return null;
  const M = C.podium.marches[r];
  const pairs = C.b.couloirs.filter((u) => C.rangs[u] === r);
  const j = pairs.indexOf(f.username);
  const s = C.podium.echelle;
  // L'origine de la figure est à 80 % de sa hauteur : ses pieds, à 30 + 20·s sous son centre.
  return { x: M.x + (j - (pairs.length - 1) / 2) * 64 * s, y: C.podium.base - M.haut - 30 - 20 * s, s };
}

/** Le podium se lève avec la mise en place, et redescend quand les coureurs ont regagné leur siège. */
export function podiumA(plan: PlanDArene, t: number): number {
  const C = plan.course;
  if (!C?.podium) return 0;
  const leve = 1 - (1 - prog(t, C.depart + 200, 600)) ** 3;
  return leve * (1 - prog(t, C.debut + C.b.duree + C.b.couloirs.length * ETALEMENT_APRES_LA_COURSE_MS + RETOUR_MS, 500));
}

/** Où se lit l'horloge : au fond du creux, ou sous le podium, plus petite. */
export function horlogeDeLaCourse(plan: PlanDArene): Point & { s: number } {
  return plan.course?.podium ? { x: LARGEUR / 2, y: 762, s: 0.72 } : { x: LARGEUR / 2, y: 640, s: 1 };
}

/**
 * Où se colle l'Éclair : sous l'horloge — à sa droite, au podium. Il reste
 * collé après la course, et au milieu, il cachait les tuiles revenues (vu
 * dans le jeu).
 */
export function placeDeLEclair(plan: PlanDArene): Point {
  return plan.course?.podium ? { x: LARGEUR / 2 + 250, y: 752 } : { x: LARGEUR / 2, y: 735 };
}

/**
 * La médaille de `f` à l'instant t : rien avant son arrêt — RIEN NE S'Y
 * DEVINE —, puis elle tombe au cou, avec un rebond. Au podium, elle tombe à
 * l'atterrissage sur la marche. Elle reste jusqu'à la fin de la question.
 */
export function medailleA(plan: PlanDArene, f: FigureDArene, t: number): (Point & { rang: number; s: number }) | null {
  const C = plan.course;
  if (!C || f.anneau === null) return null;
  const arret = C.debut + C.b.arrivees[f.username];
  const tombe = surLaMarche(plan, f) ? arret + SAUT_SUR_LE_PODIUM_MS - 120 : arret + 80;
  if (t < tombe) return null;
  const p = prog(t, tombe, CHUTE_DE_MEDAILLE_MS);
  const amorti = p >= 1 ? 1 : 1 - Math.cos(p * Math.PI * 2.5) * (1 - p) ** 2;
  const pose = poseA(plan, f, t);
  return { rang: C.rangs[f.username], x: pose.x, y: pose.y + 14 * pose.s - (1 - amorti) * 120, s: pose.s };
}

/** La couronne de grains de son métal, à l'arrêt — à l'atterrissage, au podium : de 0 (le choc) à 1 (plus rien). */
export function eclatDeMedailleA(plan: PlanDArene, f: FigureDArene, t: number): { centre: Point; p: number; rang: number } | null {
  const C = plan.course;
  if (!C || f.anneau === null) return null;
  const marche = surLaMarche(plan, f);
  const te = C.debut + C.b.arrivees[f.username] + (marche ? SAUT_SUR_LE_PODIUM_MS : 0);
  if (t < te || t >= te + ECLAT_DE_MEDAILLE_MS) return null;
  const centre = marche ? { x: marche.x, y: marche.y + 10 } : { x: arretSurLAnneau(plan, f).x, y: arretSurLAnneau(plan, f).y + 6 };
  return { centre, p: (t - te) / ECLAT_DE_MEDAILLE_MS, rang: C.rangs[f.username] };
}

/** Au cou, l'anneau parcouru par une médaille s'allume de son métal à son arrêt : de 0 à 0,9. */
export function arcDuMetalA(plan: PlanDArene, f: FigureDArene, t: number): number {
  const C = plan.course;
  if (!C || C.fete !== "cou" || f.anneau === null || C.rangs[f.username] > 2) return 0;
  return 0.9 * prog(t - C.debut, C.b.arrivees[f.username], 500) * courseA(plan, t).visible;
}

/** Les graduations du cadran, en secondes : une marque par pas, un chiffre une marque sur deux. */
export function graduationsDe(plan: PlanDArene): { a: number; s: number; chiffre: boolean }[] {
  const C = plan.course;
  if (!C) return [];
  const pas = C.max <= 10_000 ? 1 : C.max <= 20_000 ? 2 : 5;
  const marques: { a: number; s: number; chiffre: boolean }[] = [];
  for (let k = 0; k * pas * 1000 <= C.max; k++) marques.push({ a: (k * pas * 1000) / C.max, s: k * pas, chiffre: k % 2 === 0 });
  return marques;
}
