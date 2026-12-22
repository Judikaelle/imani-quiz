import { type Bataille, horlogeDe } from "@/lib/multi/bataille-au-temps";
import type { Histoire, QuestionAuProjecteur } from "@/lib/multi/reveal";
import { CHUTE_DE_LA_MISE, SAUT_DE_LA_MISE, type Trappes, tuileAllumee } from "@/lib/multi/trappes";
import type { Confidence } from "@/lib/quiz/confidence";
import { graineDe } from "@/lib/multi/ordre-des-tuiles";
import { playerName } from "@/lib/duel/display";
import { fr } from "@/lib/i18n/fr";

/** Les textes de l'Arène, dans la langue de qui regarde (lib/i18n/fr/multi.ts). */
type TextesDArene = (typeof fr)["multi"]["arene"];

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
/**
 * L'ARÈNE EN BOL (Tony, 30 novembre 2026, maquette « L'Arène à l'envers »,
 * planche B) : la question reste en haut et les réponses se révèlent par le
 * haut — l'arc s'ouvre donc vers elles, en demi-cercle qui descend. La salle
 * est plus haute qu'avant (1600 × 800) : le classement est à côté, et le bol
 * prend la hauteur qu'il lui laisse.
 */
export const HAUTEUR = 1000;
/** Le fond du bol : le siège le plus bas, sa plaque tient dessous. */
const FOND = 860;
/** Le bol est un peu plus profond que large, comme sur la maquette : un cercle étiré en hauteur. */
const ETIRE = 1.15;
/** Le milieu des tuiles, en haut du bol, sous la question. */
const HAUT_DES_TUILES = 215;
/** La taille d'une figure à son siège ; sur sa tuile, elle en fait `SUR_LA_TUILE`. */
export const D = 100;
export const SUR_LA_TUILE = 0.6;

export interface Point {
  x: number;
  y: number;
}

/** L'arc de la table : son ouverture grandit de 70° à deux jusqu'à 180° à huit, à largeur à peu près constante. */
export function arcDe(n: number): { ouverture: number; rayon: number; centre: Point; etire: number } {
  const k = Math.max(0, Math.min(6, n - 2));
  const ouverture = ((70 + (k * 110) / 6) * Math.PI) / 180;
  const rayon = (680 - (k * 120) / 6) / Math.sin(ouverture / 2);
  return { ouverture, rayon, centre: { x: LARGEUR / 2, y: FOND - rayon * ETIRE }, etire: ETIRE };
}

/** Le point de l'arc à l'angle `phi` (0 : au fond du bol) et au rayon `r`. */
export function surLArc(n: number, r: number, phi: number): Point {
  const a = arcDe(n);
  return { x: a.centre.x + r * Math.sin(phi), y: a.centre.y + r * a.etire * Math.cos(phi) };
}

/** Le siège `i` d'une table de `n` : au milieu de sa part d'arc, pour que personne ne tombe pile au bord. */
export function siegeDe(n: number, i: number): Point {
  const a = arcDe(n);
  const phi = -a.ouverture / 2 + (a.ouverture * (i + 0.5)) / n;
  return surLArc(n, a.rayon, phi);
}

export interface Rect extends Point {
  w: number;
  h: number;
}

/**
 * Les tuiles en haut du bol, sous la question, sur deux colonnes ; une tuile seule sur sa rangée se centre.
 * Assez étroites pour ne pas mordre sur les plaques des sièges des bouts, à huit.
 */
export function placesDesTuiles(tuiles: string[]): Record<string, Rect> {
  const rangs = Math.max(1, Math.ceil(tuiles.length / 2));
  // À trois rangées, plus basses et plus serrées : la première mordait sur les sièges du haut de l'arc, à huit.
  const h = rangs <= 2 ? 130 : 92;
  const pas = rangs <= 2 ? 150 : 105;
  const centre = HAUT_DES_TUILES + (rangs <= 2 ? 0 : 15);
  const places: Record<string, Rect> = {};
  tuiles.forEach((t, k) => {
    const r = Math.floor(k / 2);
    const seule = tuiles.length % 2 === 1 && k === tuiles.length - 1;
    const x = tuiles.length === 1 || seule ? LARGEUR / 2 : LARGEUR / 2 + (k % 2 ? 175 : -175);
    places[t] = { x, y: centre - ((rangs - 1) * pas) / 2 + r * pas, w: 330, h };
  });
  return places;
}

/**
 * LE TEXTE D'UNE TUILE, EN ENTIER (Tony, 9 décembre 2026 : « des réponses ne
 * s'affichent pas entièrement »). Une ligne coupée de points de suspension
 * — « Le gouffre Krube… » — ne laissait pas lire la réponse. Désormais : sa
 * taille tant qu'elle tient ; sinon elle rétrécit un peu, sur une ligne ; et
 * au-delà, deux lignes équilibrées, la trappe descend d'autant
 * (`.arene-tuile--deux-lignes`) et les figures avec elle (`surSaTuile`).
 *
 * Estimé, pas mesuré : le même partout, au rendu du serveur comme sur
 * chaque écran, et testable. Les largeurs, en em, sont celles d'un gras
 * proportionnel ; la CSS (`text-wrap: balance`, césure) couvre l'écart.
 */
// 295 de place réelle ; 275 pour l'estimation, qui sous-compte la police du jeu (« Veryovkina » débordait).
export const LARGEUR_DU_TEXTE_DE_TUILE = 275;
/** La taille du texte d'une tuile, en unités de la salle (1,9 cqw). */
const CORPS_DU_TEXTE_DE_TUILE = 30.4;
export const ECHELLE_MINIMALE_D_UNE_LIGNE = 0.78;
export const ECHELLE_MINIMALE_DE_DEUX_LIGNES = 0.6;
const DEUX_LIGNES_AU_PLUS = 0.82;

/** Ce que le texte demande de largeur, à la taille pleine, en unités de la salle. */
export function largeurDuTexte(texte: string): number {
  let em = 0;
  for (const c of texte) {
    if (" ,.;:'’!|-ilIjtf".includes(c)) em += 0.32;
    else if ("rJ()«»".includes(c)) em += 0.42;
    else if ("mwMWœæŒÆ".includes(c)) em += 0.9;
    else if (c >= "A" && c <= "Z") em += 0.7;
    else if (/\d/.test(c)) em += 0.6;
    else em += 0.58;
  }
  return em * CORPS_DU_TEXTE_DE_TUILE;
}

/** La plus longue des deux lignes, coupées au meilleur espace (ou au milieu d'un mot trop long). */
function demiLargeur(texte: string): number {
  const mots = texte.split(" ");
  if (mots.length < 2) return largeurDuTexte(texte) / 2;
  let mieux = Infinity;
  for (let k = 1; k < mots.length; k++)
    mieux = Math.min(mieux, Math.max(largeurDuTexte(mots.slice(0, k).join(" ")), largeurDuTexte(mots.slice(k).join(" "))));
  return mieux;
}

/**
 * De combien le plancher descend sous un texte de deux lignes, en unités de la
 * salle — la même règle que `.arene-tuile--deux-lignes .arene-plancher`, dont
 * le haut suit le bas du texte. Les figures en prennent les deux cinquièmes :
 * debout sur la trappe, pas dans le vide.
 */
export function descenteDuPlancher(texte: string, h: number): number {
  const m = texteDeLaTuile(texte);
  if (m.lignes === 1) return 0;
  const basDuTexte = 8 + 2 * 1.05 * CORPS_DU_TEXTE_DE_TUILE * m.echelle + 6.4;
  return Math.max(0, basDuTexte - 0.34 * h) * 0.4;
}

export function texteDeLaTuile(texte: string): { echelle: number; lignes: 1 | 2 } {
  const une = LARGEUR_DU_TEXTE_DE_TUILE / largeurDuTexte(texte);
  if (une >= 1) return { echelle: 1, lignes: 1 };
  if (une >= ECHELLE_MINIMALE_D_UNE_LIGNE) return { echelle: Math.floor(une * 100) / 100, lignes: 1 };
  const deux = LARGEUR_DU_TEXTE_DE_TUILE / demiLargeur(texte);
  return { echelle: Math.max(ECHELLE_MINIMALE_DE_DEUX_LIGNES, Math.min(DEUX_LIGNES_AU_PLUS, Math.floor(deux * 100) / 100)), lignes: 2 };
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
/**
 * LE TEMPO DE L'ARÈNE (Tony, 1er décembre 2026 : « ça va trop vite »). Toute
 * la scène — vols, trappes, verdict, lumière, classement — se joue sur une
 * horloge ralentie : celle que partagent les écrans, divisée par ce tempo.
 * Un seul réglage, appliqué partout de la même façon : les écrans restent
 * d'accord entre eux, et rien ne se désynchronise d'une pièce à l'autre.
 *
 * La course autour de l'arène garde l'allure « posée » choisie le 18/11 : son
 * étirement est divisé d'autant (`ALLURE_DE_LA_COURSE`).
 */
export const TEMPO_DE_L_ARENE = 1.4;

/**
 * L'histoire d'une question, dans l'Arène : sans ses autocollants — vedettes,
 * énoncé, troupeau —, retirés pour le moment (Tony, 1er décembre 2026). La
 * frise ne leur garde donc plus de temps.
 */
export function histoireSansAutocollants(h: Histoire): Histoire {
  return { ...h, vedettes: [], surEnonce: null, troupeau: null };
}

/** L'heure de l'Arène, depuis l'heure partagée du projecteur. */
export function horlogeDeLArene(ms: number): number {
  return ms / TEMPO_DE_L_ARENE;
}

/** Après la course, les coureurs regagnent leur siège l'un après l'autre. */
const ETALEMENT_APRES_LA_COURSE_MS = 120;
/**
 * La course de l'Arène court deux fois et demie plus lentement que la
 * bataille des autres écrans (`etireeDe`) : l'allure « posée » de la maquette
 * « Le Tour de l'arène », après « ça va beaucoup trop vite » (Tony, 17/11).
 */
export const ALLURE_DE_LA_COURSE = 2.5 / TEMPO_DE_L_ARENE;
/** Du bout de son anneau à sa marche du podium. */
const SAUT_SUR_LE_PODIUM_MS = 650;
/** La médaille tombe au cou, avec un rebond. */
const CHUTE_DE_MEDAILLE_MS = 380;
/** Le seul bond d'une coureuse : celui de son arrêt. */
const JOIE_A_L_ARRET_MS = 420;
/** Où pend la médaille, depuis le centre de la figure, en unités de figure (`D` = 100) : à la hanche. */
export const MEDAILLE_A_LA_HANCHE = { x: 40, y: 24 };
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
  // De la plus particulière à la plus banale (30 novembre 2026 : jusque-là,
  // tout était « partage », et aucune des mises en scène qui suivent — le
  // héros, le voile de l'hécatombe, l'ola du carton — ne se jouait).
  // « Contre tous » passe avant « troupeau » : une voix juste face au groupe
  // est l'histoire, le groupe n'en est que le décor.
  if (repondants === 0) return "silence";
  if (repondants === 1) return "solo";
  if (justes === 0) return "hecatombe";
  if (faux === 0) return "carton";
  if (repondants === 2) return "duel";
  if (justes === 1) return "contre-tous";
  if (faux === 1) return "mouton-noir";
  if (justes === faux && troupeau === faux) return "coupee";
  if (troupeau >= 3 && troupeau > justes) return "troupeau";
  return "partage";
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
  // Effacée pendant la course, et tant que le podium tient leur place.
  const opacite = 1 - Math.max(courseA(plan, t).visible, podiumA(plan, t));
  return { x, y, w: tuile.base.w, h: tuile.base.h, rot, tremble, ouverte, refermee, clac, allumee, opacite };
}

/** La place d'une figure sur sa tuile : en rang, serrée quand c'est un gros groupe. */
/** L'écart le plus serré entre deux figures d'une même tuile, en unités de la salle (une figure y fait 60). */
export const ECART_MINIMAL_SUR_LA_TUILE = 50;
function surSaTuile(plan: PlanDArene, f: FigureDArene, t: number): Point & { tuile: EtatDeTuile; pas: number } {
  const T = tuileA(plan, f.choix!, t);
  const nb = plan.tuiles.find((x) => x.texte === f.choix)!.charge;
  const serre = f.choix === plan.gros ? 1 - 0.3 * doux(prog(t, plan.finPose - 300, 700)) : 1;
  const rangs = nb > 5 ? 2 : 1;
  const parRang = Math.ceil(nb / rangs);
  const r = Math.floor(f.place / parRang);
  const col = f.place % parRang;
  const dansLeRang = r < rangs - 1 ? parRang : nb - parRang * (rangs - 1);
  // Serrées, jamais à se cacher : 50 entre deux figures de 60 laisse chaque visage entier
  // (à 62 × 0,7, l'une passait derrière l'autre — Tony, 9 décembre 2026).
  const pas = Math.max(ECART_MINIMAL_SUR_LA_TUILE, 62 * serre);
  const dx = (col - (dansLeRang - 1) / 2) * pas;
  // Sur deux lignes, le texte descend la trappe : les figures descendent avec elle.
  const dy = T.h * 0.17 + (rangs === 1 ? 0 : r === 0 ? -18 : 22) + descenteDuPlancher(f.choix!, T.h);
  const a = (T.rot * Math.PI) / 180;
  return { x: T.x + dx * Math.cos(a) - dy * Math.sin(a), y: T.y + dx * Math.sin(a) + dy * Math.cos(a), tuile: T, pas: dansLeRang > 1 ? pas : Infinity };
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
  // Elle déambule dans la place qu'elle a : deux voisines serrées, chacune à sa
  // phase, se croisaient et l'une cachait l'autre (9 décembre 2026).
  const flane = Math.min(D * K * 0.2, Math.max(0, (ici.pas - ECART_MINIMAL_SUR_LA_TUILE + 4) / 2));
  let x = ici.x + monte * flane * Math.sin(t / 1_900 + f.phase * 3);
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
/* ---------------------------------------------------------------------------
   L'AIR : CE QUE LA TRAPPE ASPIRE, ET CE QUE LA RETOMBÉE FEND
   ---------------------------------------------------------------------------
   Tony, 22 décembre 2026 : « un truc avec de l'air qui aspire », et « un effet
   visuel au moment où ça traverse l'écran ». Deux moments de chaque figure qui
   avait tort, lus d'après les mêmes instants que sa pose : le dessin est en CSS
   (`.arene-aspire`, `.arene-souffle`), qui ne voit que ces deux progressions. */

/** L'aspiration commence un peu avant que la figure bascule, et finit après qu'elle a disparu. */
export const ASPIRE_AVANT_MS = 120;
export const ASPIRE_APRES_MS = 220;

export interface AirDArene {
  /** Le trou qui aspire : son centre, sa largeur, et la progression (0 → 1). */
  aspire: (Point & { w: number; p: number }) | null;
  /** La figure qui fend l'air en retombant du haut : sa place, et la progression (0 → 1). */
  souffle: (Point & { p: number }) | null;
}

export function airA(plan: PlanDArene, f: FigureDArene, t: number): AirDArene {
  const air: AirDArene = { aspire: null, souffle: null };
  if (f.chute === null || !f.choix) return air;
  const debut = f.chute - ASPIRE_AVANT_MS;
  const duree = ASPIRE_AVANT_MS + CHUTE_MS + ASPIRE_APRES_MS;
  if (t >= debut && t < debut + duree) {
    const T = tuileA(plan, f.choix, f.chute);
    // Le trou est dans le bas de la tuile (`.arene-plancher` : de 34 % à 93 % de sa hauteur).
    air.aspire = { x: T.x, y: T.y + T.h * 0.135, w: T.w * 0.93, p: prog(t, debut, duree) };
  }
  if (f.retombe !== null && t >= f.retombe && t < f.retombe + RETOMBEE_MS) {
    const pose = poseA(plan, f, t);
    air.souffle = { x: pose.x, y: pose.y, p: prog(t, f.retombe, RETOMBEE_MS) };
  }
  return air;
}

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
  if (!f.choix || f.depart === null || t < f.depart) return vers({ x: LARGEUR / 2, y: HAUT_DES_TUILES });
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
  const q = surLArc(plan.n, r, phi);
  return { x: q.x, y: q.y - 20 };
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
  return plan.forme === "hecatombe" ? 0.22 * doux(prog(t, plan.verdict, 700)) : 0;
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
 * Où se plante le drapeau du temps d'une coureuse : sur son anneau, mais du
 * côté des gradins, à `DRAPEAU_HORS_DE_L_ANNEAU` — au-dessus d'elle, il lui
 * tombait sur la tête (mesuré au film du 1er décembre 2026).
 */
export const DRAPEAU_HORS_DE_L_ANNEAU = 60;
/** Le drapeau, en unités de la salle : son demi-encombrement (« 4,75 s » en 1,3 cqw), marge comprise. */
const DEMI_DRAPEAU = { w: 50, h: 19 };

/**
 * PLUS DE DRAPEAU SUR UNE FIGURE (Tony, 9 décembre 2026 : « des éléments
 * cachés sous d'autres »). À 60 du dehors de son anneau, un drapeau tombait
 * sur l'anneau voisin — 34 plus loin —, où une autre s'était arrêtée, et sur
 * le drapeau d'à côté quand deux temps se suivaient de près. Chacun, dans
 * l'ordre des arrivées, prend le premier écart à son anneau — dehors, puis
 * dedans, de plus en plus loin — qui ne touche ni une figure arrêtée ni un
 * drapeau déjà planté. Rien de libre (une table très serrée) : la place
 * d'avant. Calculé une fois par plan.
 */
const DRAPEAUX = new WeakMap<PlanDArene, Map<string, Point>>();
function placesDesDrapeaux(plan: PlanDArene): Map<string, Point> {
  const deja = DRAPEAUX.get(plan);
  if (deja) return deja;
  const C = plan.course!;
  const arc = arcDe(plan.n);
  const fin = C.debut + C.b.duree + 50;
  const corps = plan.figures.map((f) => {
    const p = poseA(plan, f, fin);
    return { x: p.x, y: p.y - 30 * p.s, r: 44 * p.s };
  });
  const coureuses = plan.figures.filter((f) => f.anneau !== null).sort((a, b) => C.b.temps[a.username] - C.b.temps[b.username]);
  const places = new Map<string, Point>();
  const ECARTS = [60, -60, 95, -95, 130, -130, 165, 200, 235];
  for (const f of coureuses) {
    const phi = -arc.ouverture / 2 + arc.ouverture * (0.12 + 0.76 * (C.b.temps[f.username] / C.max));
    const a = (e: number) => {
      const q = surLArc(plan.n, arc.rayon - 150 - f.anneau! * ECART_DES_ANNEAUX + e, phi);
      return { x: q.x, y: q.y - 20 };
    };
    const libre = (d: Point) =>
      corps.every((c) => Math.hypot(Math.max(Math.abs(c.x - d.x) - DEMI_DRAPEAU.w, 0), Math.max(Math.abs(c.y - d.y) - DEMI_DRAPEAU.h, 0)) >= c.r) &&
      [...places.values()].every((e) => Math.abs(e.x - d.x) >= 2 * DEMI_DRAPEAU.w || Math.abs(e.y - d.y) >= 2 * DEMI_DRAPEAU.h);
    places.set(f.username, ECARTS.map(a).find(libre) ?? a(DRAPEAU_HORS_DE_L_ANNEAU));
  }
  DRAPEAUX.set(plan, places);
  return places;
}

export function placeDuDrapeau(plan: PlanDArene, f: FigureDArene): Point {
  return placesDesDrapeaux(plan).get(f.username)!;
}

/**
 * Où claque « Bonne réponse » : au-dessus de la tuile quand rien ne l'y
 * attend, et SOUS elle quand une autre tuile la surmonte. Elle se posait sur
 * son bord haut, au milieu des têtes des figures qui avaient bon (film du
 * 1er décembre 2026).
 */
export function placeDeLEtiquette(plan: PlanDArene, texte: string): Point {
  const b = plan.tuiles.find((x) => x.texte === texte)!.base;
  const surmontee = plan.tuiles.some((x) => x.texte !== texte && Math.abs(x.base.x - b.x) < b.w && x.base.y < b.y);
  return surmontee ? { x: b.x, y: b.y + b.h / 2 + OMBRE_DE_LA_TUILE + ECART_DE_L_ETIQUETTE } : { x: b.x, y: b.y - b.h / 2 - ECART_DE_L_ETIQUETTE };
}

/**
 * Du bord de la tuile au milieu de son étiquette, au-dessus comme en dessous :
 * elles étaient à 52 au-dessus et à 26 en dessous, et deux « Si c'est ça… »
 * d'une même salle flottaient à des distances différentes (Tony, 14 décembre
 * 2026). 40 tient l'étiquette du dessus loin des têtes des figures posées.
 */
export const ECART_DE_L_ETIQUETTE = 40;

/** L'ombre pleine sous une tuile (`.arene-tuile`, 0,38 cqw) : à l'œil, la tuile finit sous elle. */
export const OMBRE_DE_LA_TUILE = 6;

/**
 * Le podium, en haut du bol, À LA PLACE des tuiles : elles s'effacent tant
 * qu'il est levé (`tuileA`) — elles revenaient à la fin de la course, sous lui
 * (vu dans le jeu, 30/11). Plus bas, les anneaux intérieurs le traversaient. Il se resserre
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
    base: HAUT_DES_TUILES + 165,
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

/** Où se lit l'horloge : au milieu du bol, sous les tuiles, ou sous le podium, plus petite. */
export function horlogeDeLaCourse(plan: PlanDArene): Point & { s: number } {
  return plan.course?.podium ? { x: LARGEUR / 2, y: 470, s: 0.72 } : { x: LARGEUR / 2, y: 480, s: 1 };
}

/**
 * Où se colle l'Éclair : sous l'horloge — à sa droite, au podium. Il reste
 * collé après la course, et au milieu, il cachait les tuiles revenues (vu
 * dans le jeu).
 */
export function placeDeLEclair(plan: PlanDArene): Point {
  return plan.course?.podium ? { x: LARGEUR / 2 + 250, y: 470 } : { x: LARGEUR / 2, y: 575 };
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
  // À la hanche, du côté de la salle, et non sur la poitrine : au cou, grande
  // comme la figure, elle cachait tout l'avatar (Tony, 1er décembre 2026).
  const cote = f.sens;
  return { rang: C.rangs[f.username], x: pose.x + cote * MEDAILLE_A_LA_HANCHE.x * pose.s, y: pose.y + MEDAILLE_A_LA_HANCHE.y * pose.s - (1 - amorti) * 120, s: pose.s };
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

/* ---------------------------------------------------------------------------
   LA LUMIÈRE SUR LA BONNE RÉPONSE
   --------------------------------------------------------------------------- */

/**
 * Où se colle l'autocollant d'une vedette : au-dessus de son siège — sauf aux
 * sièges des bouts, en haut du bol, où il sortait de la salle : dessous.
 */
export function placeDeLaVedette(siege: Point): Point {
  return siege.y < 450 ? { x: siege.x, y: siege.y + 150 } : { x: siege.x + 40, y: siege.y - 150 };
}

export interface Lumiere {
  /** Le voile sombre, troué sur la bonne tuile. */
  voile: number;
  /** Les rayons dorés qui tournent derrière elle. */
  rayons: number;
  /** Ce que la bonne tuile grandit : l'éclat au verdict, puis un peu, tant qu'elle brille. */
  pop: number;
  /** « Bonne réponse », qui claque au-dessus d'elle : son échelle. */
  etiquette: number;
  /** Le reflet qui la balaie, de -1 (à gauche, hors d'elle) à 1 ; null hors de ses deux passages. */
  balaie: number | null;
  /** Le halo des figures qui avaient bon. */
  halo: number;
}

const BALAYAGES = [300, 1_600];
const BALAYAGE_MS = 520;

/**
 * La lumière à l'instant t (maquette « L'Arène à l'envers », 30 novembre
 * 2026) : rien avant le verdict — rien ne s'y devine —, puis le voile tombe,
 * la bonne tuile éclate et grandit, les rayons s'ouvrent derrière elle, le
 * reflet la balaie deux fois, « Bonne réponse » claque, et les figures qui
 * avaient bon s'entourent d'un halo. Tout s'éteint avant que les coureurs ne
 * quittent la tuile, ou avant la fin de la scène.
 */
export function lumiereA(plan: PlanDArene, t: number): Lumiere {
  const v = plan.verdict;
  const fin = (plan.course ? plan.course.depart : plan.fin) - 500;
  const reste = 1 - prog(t, fin, 500);
  const d = t - v;
  if (d < 0 || reste <= 0) return { voile: 0, rayons: 0, pop: 0, etiquette: 0, balaie: null, halo: 0 };
  // L'éclat : la tuile grandit d'un coup, puis se pose un peu plus grande qu'elle n'était.
  const pop = (d < 170 ? (0.12 * d) / 170 : 0.05 + 0.07 * Math.exp(-(d - 170) / 220)) * reste;
  const etiquette = d < 150 ? 0 : (1 + 0.18 * Math.exp(-(d - 150) / 120) * Math.cos((d - 150) / 60)) * Math.min(1, (d - 150) / 90) * reste;
  const passage = BALAYAGES.find((b) => d >= b && d < b + BALAYAGE_MS);
  return {
    voile: doux(prog(d, -100, 500)) * reste,
    rayons: doux(prog(d, 100, 600)) * reste,
    pop,
    etiquette,
    balaie: passage === undefined ? null : -1 + (2 * (d - passage)) / BALAYAGE_MS,
    halo: doux(prog(d, 300, 400)) * reste,
  };
}

/**
 * L'AURA de qui gagne le plus à la question (Tony, 2 décembre 2026 : « une
 * vraie aura, en mode grand sachant » ; puis : « quand plusieurs ont bon,
 * c'est seulement la personne qui a répondu le plus vite qui gagne le plus de
 * points, et qui reçoit le halo »).
 *
 * - Une seule bonne réponse : elle s'allume au verdict.
 * - Plusieurs : seulement sur l'Éclair de la bataille au temps (le point de
 *   vitesse), et seulement quand il passe sa ligne — avant, rien ne doit dire
 *   qui gagne. Ex æquo, personne ne l'a.
 *
 * Elle reste ensuite jusqu'à la fin de la question, où elle s'éteint
 * doucement. De 0 à 1.
 */
export function auraA(plan: PlanDArene, f: FigureDArene, t: number): number {
  if (!f.juste || !f.choix) return 0;
  const justes = plan.figures.filter((x) => x.juste && x.choix);
  let allume: number;
  if (justes.length === 1) allume = plan.verdict + 250;
  else {
    const C = plan.course;
    if (!C || C.b.eclair !== f.username) return 0;
    allume = C.debut + C.b.arrivees[f.username];
  }
  return doux(prog(t, allume, 450)) * (1 - prog(t, plan.fin - 500, 500));
}

/* ---------------------------------------------------------------------------
   LES MOMENTS DE LA CONFIANCE (Tony, 2 décembre 2026 : « quand c'est marrant
   — une seule personne ultra confiante et les autres qui ne savent pas —,
   révèle le niveau de confiance d'abord, ensuite la question, ensuite la
   réponse » ; puis le 14 décembre 2026 : « l'emphase sur le niveau de
   confiance est un truc important du reveal », sur la maquette « La
   confiance au reveal »).

   La confiance se révèle là où est la blague :
   - AVANT la question, quand une personne détonne : on installe l'attente,
     le verdict la paie (l'ego puni, seul·e contre tous) ;
   - JUSTE AVANT LE VERDICT, quand la table entière est sûre d'elle — de
     choses différentes, ou en troupeau : ça ne peut pas bien finir ;
   - EN CHUTE, après le verdict, quand c'est la confiance elle-même qui fait
     rire : la seule bonne réponse était au hasard, tout le monde avait bon
     sans y croire, une personne s'est trompée les yeux fermés ;
   - sinon AU SORT de chacun : sa confiance paraît quand sa tuile se joue.

   Dans tous les cas, elle reste cachée jusqu'à son moment — y compris sur la
   plaque. Sinon, une plaque vide trahirait un moment à venir.

   RIEN NE S'Y DEVINE : « avant » ne lit que les mises, « juste avant » que
   les mises et les tuiles (ce que la salle voit déjà) ; seule la chute lit
   qui a bon, et elle se joue après le verdict.
   --------------------------------------------------------------------------- */

export type MomentDeLaConfiance = "avant" | "avant-le-verdict" | "chute" | "au-sort";

/** Ce que la table raconte, pour l'accroche qui s'affiche en grand. Null : pas d'accroche. */
export type HistoireDeConfiance =
  | "seul-sur"
  | "seul-a-douter"
  | "tous-surs"
  | "troupeau-sur"
  | "coup-de-bol"
  | "carton-timide"
  | "tout-perdu"
  | null;

export interface RevelationDeConfiance {
  moment: MomentDeLaConfiance;
  histoire: HistoireDeConfiance;
  /** Qui se révèle, dans l'ordre : de la confiance la plus basse à la plus haute, la vedette en dernier. */
  ordre: string[];
  /** Celle ou celui qu'on est venu voir : révélé·e en dernier, plus grand, sous le projecteur. */
  vedette: string | null;
}

/** Ce que dure la révélation des confiances, avant que la question ne paraisse. */
export const PRELUDE_DE_CONFIANCE_MS = 3_400;
/** Le premier emoji paraît un peu après le début, le temps que la salle se pose. */
const PREMIERE_CONFIANCE_MS = 350;
/** L'écart entre deux confiances révélées. */
const PAS_DES_CONFIANCES_MS = 230;
/** La vedette attend un temps de plus : c'est elle qu'on est venu voir. */
const SUSPENSE_AVANT_LA_VEDETTE_MS = 550;
const POP_D_UNE_CONFIANCE_MS = 280;
/** Après la dernière bulle, le temps de lire la table avant que les trappes ne s'ouvrent. */
const LECTURE_AVANT_LE_VERDICT_MS = 1_500;
/** La chute commence quand la lumière du verdict s'est posée. */
export const CHUTE_APRES_LE_VERDICT_MS = 1_000;
/** Ce que la chute ajoute à la question : la bulle, l'accroche, et le temps d'en rire. */
export const DUREE_DE_LA_CHUTE_MS = 2_800;
/** Au sort de chacun : la bulle reste le temps de lire ce que la confiance a coûté ou rapporté. */
const BULLE_AU_SORT_MS = 1_900;

const RANG_DE_LA_MISE: Record<Confidence, number> = { low: 0, unsure: 1, medium: 2, high: 3, certain: 4 };
const sur = (c: Confidence) => RANG_DE_LA_MISE[c] >= 3;
const doute = (c: Confidence) => RANG_DE_LA_MISE[c] <= 1;

/**
 * Qui détonne à cette table — la personne dont on révèlera la confiance en
 * dernier, et pour qui toute la question commence par les confiances. Null :
 * personne ne détonne.
 *
 * `mises` : la confiance de chaque joueur qui a répondu (les silences n'y
 * sont pas). Règle de la maquette « La confiance au reveal » (14 décembre
 * 2026) : à trois au moins, une seule personne sûre d'elle (😎, 🎯) face à une
 * table qui doute (🎲, 😕) — ou l'inverse, une seule qui doute face à une
 * table sûre d'elle.
 */
export function quiDetonne(mises: Record<string, Confidence>): string | null {
  const qui = Object.keys(mises);
  if (qui.length < 3) return null;
  const surs = qui.filter((u) => sur(mises[u]));
  const doutes = qui.filter((u) => doute(mises[u]));
  if (surs.length === 1 && doutes.length === qui.length - 1) return surs[0];
  if (doutes.length === 1 && surs.length === qui.length - 1) return doutes[0];
  return null;
}

/**
 * Le moment de la confiance à cette question, et qui se révèle dans quel
 * ordre. `forcer` : le banc du debug impose un moment ; null, la table décide.
 */
export function revelationDeConfiance(
  ligne: Pick<QuestionAuProjecteur, "reponses">,
  joueurs: string[],
  forcer: MomentDeLaConfiance | null = null,
): RevelationDeConfiance {
  const mises: Record<string, Confidence> = {};
  const tuile: Record<string, string> = {};
  const juste: Record<string, boolean> = {};
  for (const u of joueurs) {
    const r = ligne.reponses[u];
    if (r?.confidence && r.choice) {
      mises[u] = r.confidence;
      tuile[u] = r.choice;
      juste[u] = r.correct;
    }
  }
  const qui = Object.keys(mises);
  const n = qui.length;
  const parConfiance = [...qui].sort((a, b) => RANG_DE_LA_MISE[mises[a]] - RANG_DE_LA_MISE[mises[b]] || joueurs.indexOf(a) - joueurs.indexOf(b));
  const fait = (moment: MomentDeLaConfiance, histoire: HistoireDeConfiance, vedette: string | null): RevelationDeConfiance => ({
    moment,
    histoire,
    ordre: vedette ? [...parConfiance.filter((u) => u !== vedette), vedette] : parConfiance,
    vedette,
  });
  if (n < 2 && forcer === null) return fait("au-sort", null, null);

  // 1. Avant la question : une personne détonne.
  const detonne = quiDetonne(mises);
  if (forcer === "avant" || (forcer === null && detonne))
    return fait("avant", detonne ? (sur(mises[detonne]) ? "seul-sur" : "seul-a-douter") : null, detonne ?? parConfiance[n - 1] ?? null);

  // 2. Juste avant le verdict : presque toute la table est sûre d'elle, sur
  //    des tuiles différentes ; ou un troupeau sûr de lui se forme sur une tuile.
  const surs = qui.filter((u) => sur(mises[u]));
  const tuilesSures = new Set(surs.map((u) => tuile[u]));
  const parTuile = new Map<string, string[]>();
  for (const u of surs) parTuile.set(tuile[u], [...(parTuile.get(tuile[u]) ?? []), u]);
  const troupeau = Math.max(0, ...[...parTuile.values()].map((x) => x.length));
  const tousSurs = n >= 3 && surs.length >= Math.ceil((2 * n) / 3) && tuilesSures.size >= 2;
  const troupeauSur = n >= 4 && troupeau >= 3 && new Set(qui.map((u) => tuile[u])).size >= 2;
  if (forcer === "avant-le-verdict" || (forcer === null && (tousSurs || troupeauSur)))
    return fait("avant-le-verdict", tousSurs ? "tous-surs" : troupeauSur ? "troupeau-sur" : null, null);

  // 3. En chute, après le verdict : c'est la confiance elle-même qui fait rire.
  const justes = qui.filter((u) => juste[u]);
  const yeuxFermesFaux = qui.filter((u) => !juste[u] && mises[u] === "certain");
  if (n >= 3 && justes.length === 1 && doute(mises[justes[0]]) && forcer !== "au-sort") return fait("chute", "coup-de-bol", justes[0]);
  if (n >= 3 && justes.length === n && qui.every((u) => doute(mises[u])) && forcer !== "au-sort") return fait("chute", "carton-timide", null);
  if (n >= 3 && yeuxFermesFaux.length === 1 && justes.length >= n - justes.length && forcer !== "au-sort")
    return fait("chute", "tout-perdu", yeuxFermesFaux[0]);
  if (forcer === "chute") return fait("chute", null, parConfiance[n - 1] ?? null);

  return fait("au-sort", null, null);
}

/** Ce que le moment ajoute AVANT le verdict, quand il s'y joue (les tuiles posées, les trappes encore fermées). */
export function dureeAvantLeVerdict(r: RevelationDeConfiance): number {
  if (r.moment !== "avant-le-verdict") return 0;
  return PREMIERE_CONFIANCE_MS + Math.max(0, r.ordre.length - 1) * PAS_DES_CONFIANCES_MS + POP_D_UNE_CONFIANCE_MS + LECTURE_AVANT_LE_VERDICT_MS;
}

/** Quand la confiance de `u` se révèle, depuis le début de son moment ; null s'il n'y figure pas. */
export function quandSaConfianceSeRevele(r: Pick<RevelationDeConfiance, "ordre" | "vedette">, u: string): number | null {
  const k = r.ordre.indexOf(u);
  if (k < 0) return null;
  const t = PREMIERE_CONFIANCE_MS + k * PAS_DES_CONFIANCES_MS;
  return r.vedette && k === r.ordre.length - 1 ? t + SUSPENSE_AVANT_LA_VEDETTE_MS : t;
}

/** Une bulle qui claque en arrivant (plus fort pour la vedette) et s'efface avant `fin`. */
function bulle(debut: number, fin: number, t: number, vedette: boolean): { s: number; a: number; vedette: boolean } | null {
  if (t < debut || t >= fin) return null;
  const d = t - debut;
  const pop = d < POP_D_UNE_CONFIANCE_MS ? 1.5 - 0.5 * doux(d / POP_D_UNE_CONFIANCE_MS) : 1 + 0.05 * Math.exp(-(d - POP_D_UNE_CONFIANCE_MS) / 90) * Math.cos((d - POP_D_UNE_CONFIANCE_MS) / 40);
  const a = Math.min(1, d / 90) * (1 - prog(t, fin - 400, 400));
  return { s: pop * (vedette ? 1.45 : 1), a, vedette };
}

/** Les instants du moment de la confiance dans la question, posés par le projecteur. */
export interface TempsDeLaConfiance {
  r: RevelationDeConfiance;
  /** Quand le moment commence : le début du prélude, la pose des figures, ou la chute. */
  debut: number;
  /** Quand le sort de chacun se joue à l'écran (la plaque juste ou fausse) : null pour un silence. */
  sort: (u: string) => number | null;
}

/** La fin du moment : la bulle s'efface avant que la suite ne commence. */
function finDuMoment(c: TempsDeLaConfiance): number {
  switch (c.r.moment) {
    case "avant":
      return c.debut + PRELUDE_DE_CONFIANCE_MS;
    case "avant-le-verdict":
      return c.debut + dureeAvantLeVerdict(c.r);
    case "chute":
      return c.debut + DUREE_DE_LA_CHUTE_MS;
    case "au-sort":
      return c.debut;
  }
}

/** Ce que la chute montre : la vedette, ou toute la table quand personne n'en est une (le carton timide). */
const enChute = (c: TempsDeLaConfiance, u: string) => c.r.moment === "chute" && (c.r.vedette === null || c.r.vedette === u);

/**
 * Quand la confiance de `u` devient visible — sur la plaque, ensuite, pour
 * de bon. Null : elle ne se montre pas (un silence).
 */
export function quandSaConfianceEstConnue(c: TempsDeLaConfiance, u: string): number | null {
  const sort = c.sort(u);
  if (sort === null) return null;
  if (enChute(c, u)) return c.debut + (c.r.vedette ? 0 : PREMIERE_CONFIANCE_MS);
  if (c.r.moment === "avant" || c.r.moment === "avant-le-verdict") {
    const k = quandSaConfianceSeRevele(c.r, u);
    if (k !== null) return c.debut + k;
  }
  return sort;
}

/**
 * La bulle de confiance de `u` à l'instant t : son échelle, sa présence, si
 * c'est la vedette, et si elle dit déjà ce que la confiance a rapporté ou
 * coûté (une fois son sort joué). Deux temps : sa révélation, à son moment,
 * puis au sort — sauf quand le sort EST la révélation (au sort, en chute).
 */
export function bulleDeConfianceA(
  c: TempsDeLaConfiance,
  u: string,
  t: number,
): { s: number; a: number; vedette: boolean; effet: boolean } | null {
  const sort = c.sort(u);
  if (sort === null) return null;
  const vedette = c.r.vedette === u;
  if (enChute(c, u)) {
    const b = bulle(quandSaConfianceEstConnue(c, u)!, finDuMoment(c), t, vedette);
    return b && { ...b, effet: true };
  }
  if (c.r.moment === "avant" || c.r.moment === "avant-le-verdict") {
    const k = quandSaConfianceSeRevele(c.r, u);
    const b = k === null ? null : bulle(c.debut + k, finDuMoment(c), t, vedette);
    if (b) return { ...b, effet: false };
  }
  // Au sort : la bulle reparaît avec ce que la confiance a fait. La chute de quelqu'un d'autre n'y change rien.
  const b = bulle(sort, sort + BULLE_AU_SORT_MS, t, false);
  return b && { ...b, effet: true };
}

/** L'accroche du moment, en grand : sa présence et son échelle, et si sa seconde ligne est venue. Null hors de son temps. */
export function accrocheA(c: TempsDeLaConfiance, t: number): { a: number; s: number; suite: boolean } | null {
  if (!c.r.histoire) return null;
  const debut = c.debut + (c.r.moment === "chute" ? 450 : 150);
  const fin = finDuMoment(c) - 150;
  if (t < debut || t >= fin) return null;
  const d = t - debut;
  const s = d < 300 ? 1.6 - 0.6 * doux(d / 300) : 1 + 0.04 * Math.exp(-(d - 300) / 110) * Math.cos((d - 300) / 45);
  return { a: Math.min(1, d / 120) * (1 - prog(t, fin - 300, 300)), s, suite: d >= 900 };
}

/** Le projecteur sur la vedette, pendant son moment : de 0 à 1. */
export function projecteurDeConfianceA(c: TempsDeLaConfiance, t: number): number {
  const v = c.r.vedette;
  if (!v || c.r.moment === "au-sort") return 0;
  const quand = quandSaConfianceEstConnue(c, v);
  if (quand === null) return 0;
  return doux(prog(t, quand - 450, 400)) * (1 - prog(t, finDuMoment(c) - 450, 400));
}

/**
 * Quelle formule de l'accroche dire, parmi celles de sa situation (lib/i18n,
 * `arene.accroche`) : un tour qui avance d'un cran à chaque question de la
 * partie qui a déjà raconté la même histoire. Toutes les formules passent donc
 * avant qu'une revienne, et deux parties ne partent pas de la même (la graine
 * vient de la partie). Le même nombre sur tous les écrans : le projecteur est
 * commun. Le prendre modulo le nombre de formules.
 */
export function tourDeLAccroche(
  histoire: HistoireDeConfiance,
  precedentes: QuestionAuProjecteur[],
  joueurs: string[],
  graine: string,
): number {
  if (!histoire) return 0;
  const deja = precedentes.filter((l) => revelationDeConfiance(l, joueurs).histoire === histoire).length;
  return (graineDe(`${graine}:${histoire}`) % 997) + deja;
}

/** Largeur d'une bulle de confiance, en unités de la salle, à l'échelle 1. */
export const LARGEUR_D_UNE_BULLE = 82;

/**
 * Où poser les bulles de confiance sans qu'elles se cachent : sur une tuile
 * chargée, trois figures se serrent, et leurs bulles s'empilaient (Tony, au
 * banc, 14 décembre 2026). Les bulles voisines — trop proches en largeur, à
 * peu près à la même hauteur — se rangent côte à côte, au-dessus du groupe,
 * centrées sur lui. Rend une place par bulle, dans l'ordre reçu.
 */
export function placesDesBulles(bulles: { x: number; y: number; s: number }[]): { x: number; y: number }[] {
  const HAUTEUR_D_UNE_BULLE = 70;
  // Chaque bulle commence seule ; deux groupes dont des bulles se recouvrent — une fois étalés —
  // n'en font plus qu'un. En deux dimensions : une bulle de la rangée du dessous, à la même
  // abscisse, ne coupe pas le groupe du dessus (elle le coupait, rangée par abscisse seule).
  let groupes = bulles.map((_, i) => [i]);
  const etale = (g: number[]) => {
    const tries = [...g].sort((i, j) => bulles[i].x - bulles[j].x);
    const pas = LARGEUR_D_UNE_BULLE * Math.max(...g.map((i) => bulles[i].s));
    const milieu = g.reduce((m, i) => m + bulles[i].x, 0) / g.length;
    const haut = Math.min(...g.map((i) => bulles[i].y));
    const places = new Map<number, { x: number; y: number }>();
    tries.forEach((i, k) => places.set(i, { x: milieu + (k - (g.length - 1) / 2) * pas, y: g.length > 1 ? haut : bulles[i].y }));
    return places;
  };
  for (let fusion = true; fusion; ) {
    fusion = false;
    const places = groupes.map(etale);
    cherche: for (let a = 0; a < groupes.length; a++)
      for (let b = a + 1; b < groupes.length; b++)
        for (const [i, p] of places[a])
          for (const [j, q] of places[b]) {
            const pas = LARGEUR_D_UNE_BULLE * Math.max(bulles[i].s, bulles[j].s);
            if (Math.abs(p.x - q.x) < pas && Math.abs(p.y - q.y) < HAUTEUR_D_UNE_BULLE) {
              groupes = [...groupes.filter((_, k) => k !== a && k !== b), [...groupes[a], ...groupes[b]]];
              fusion = true;
              break cherche;
            }
          }
  }
  const resultat: { x: number; y: number }[] = [];
  for (const g of groupes) for (const [i, p] of etale(g)) resultat[i] = p;
  return resultat;
}

/* ---------------------------------------------------------------------------
   LA FÊTE DU VERDICT — l'onde et les confettis (Tony, 1er décembre 2026 :
   « rajoute des effets sympas »)
   --------------------------------------------------------------------------- */

/** Combien de confettis jaillissent de la bonne tuile. */
export const CONFETTIS = 30;
/** Ce que vit un confetti, de son jaillissement à sa disparition. */
export const VIE_D_UN_CONFETTI_MS = 1_900;
/** Ce que met l'onde à s'élargir et à s'éteindre. */
export const ONDE_MS = 700;
/** La pesanteur des confettis, en unités par seconde au carré. */
const PESANTEUR = 900;

/** Un tirage de 0 à 1, toujours le même pour le même confetti : les écrans voient la même fête. */
function tirage(k: number, graine: number): number {
  const x = Math.sin(k * 127.1 + graine * 311.7) * 43_758.5453;
  return x - Math.floor(x);
}

/**
 * L'onde qui part de la bonne tuile au verdict : son rayon (de 0 à 1, en
 * largeur de tuile) et sa présence. Rien avant le verdict : rien ne s'y devine.
 */
export function ondeA(plan: PlanDArene, t: number): { r: number; a: number } | null {
  const d = t - plan.verdict;
  if (d < 0 || d >= ONDE_MS) return null;
  const p = d / ONDE_MS;
  return { r: 1 - (1 - p) ** 3, a: 1 - p };
}

/**
 * Le confetti `k` à l'instant t, depuis le centre de la bonne tuile : il
 * jaillit en gerbe vers le haut, retombe sous la pesanteur en tournoyant, et
 * s'efface en fin de vie. Null avant le verdict, et après.
 */
export function confettiA(plan: PlanDArene, k: number, t: number): { dx: number; dy: number; rot: number; a: number; couleur: number } | null {
  const d = t - plan.verdict - 60 - tirage(k, 1) * 120;
  if (d < 0 || d >= VIE_D_UN_CONFETTI_MS) return null;
  const s = d / 1000;
  // Une gerbe vers le haut, ouverte de ±70° autour de la verticale.
  const angle = -Math.PI / 2 + (tirage(k, 2) - 0.5) * ((140 * Math.PI) / 180);
  const vitesse = 420 + tirage(k, 3) * 380;
  const frein = Math.exp(-s * 1.6);
  const dx = Math.cos(angle) * vitesse * (1 - frein) / 1.6 + Math.sin(d / 140 + k) * 10;
  const dy = Math.sin(angle) * vitesse * (1 - frein) / 1.6 + 0.5 * PESANTEUR * s * s * 0.45;
  const a = 1 - Math.max(0, (d - VIE_D_UN_CONFETTI_MS * 0.7) / (VIE_D_UN_CONFETTI_MS * 0.3));
  return { dx, dy, rot: d * (0.4 + tirage(k, 4) * 0.8) * (k % 2 ? 1 : -1), a, couleur: k % 4 };
}

/* ---------------------------------------------------------------------------
   L'ENTRÉE DE LA QUESTION ET DE SES RÉPONSES
   --------------------------------------------------------------------------- */

/**
 * L'ENTRÉE (Tony, 30 novembre 2026, « un truc joliment graphique au reveal du
 * texte de la question et des réponses ») : les mots de l'énoncé tombent l'un
 * après l'autre, puis les tuiles sortent de la question et tombent à leur
 * place, s'écrasent en touchant et soulèvent une couronne de grains.
 *
 * Tout tient AVANT le premier départ des figures (`DEBUT_DES_TUILES_MS`,
 * 700 ms) : l'entrée n'allonge ni la question ni la frise que compte le
 * serveur.
 */

/** Ce que met un mot à tomber. */
export const CHUTE_D_UN_MOT_MS = 250;
/** Les mots tombent dans les 420 premières millisecondes, quel que soit leur nombre. */
const ETALEMENT_DES_MOTS_MS = 420;

/** Les morceaux de l'énoncé, espaces compris, et quand chaque mot commence à tomber. */
export function motsDeLEnonce(texte: string): { mot: string; retard: number }[] {
  const morceaux = texte.split(/(\s+)/).filter((m) => m !== "");
  const n = morceaux.filter((m) => m.trim()).length;
  const pas = Math.min(45, ETALEMENT_DES_MOTS_MS / Math.max(1, n));
  let k = 0;
  return morceaux.map((mot) => ({ mot, retard: mot.trim() ? pas * k++ : pas * Math.max(0, k - 1) }));
}

/**
 * L'ENTRÉE DES TUILES, REFAITE (Tony, 2 décembre 2026 : la chute, l'écrasement
 * et la poussière, « c'est pas très joli, c'est pas bien fait ») : chacune
 * paraît à son tour, monte de quelques unités jusqu'à sa place en grandissant
 * à peine, et s'y pose sans rebond. Rien n'éclabousse.
 */
const SORTIE_DES_TUILES_MS = 60;
const PAS_DES_TUILES_MS = 60;
export const ARRIVEE_D_UNE_TUILE_MS = 300;
/** D'où elle monte, sous sa place. */
const MONTEE_D_UNE_TUILE = 22;

const sortDoucement = (p: number) => 1 - (1 - p) ** 3;

/** La tuile `k` (dans l'ordre de l'écran) à l'instant t : son décalage vertical, son échelle, sa présence. */
export function entreeDeTuileA(k: number, t: number): { dy: number; s: number; a: number } {
  const sortie = SORTIE_DES_TUILES_MS + k * PAS_DES_TUILES_MS;
  if (t < sortie) return { dy: MONTEE_D_UNE_TUILE, s: 0.94, a: 0 };
  const p = Math.min(1, (t - sortie) / ARRIVEE_D_UNE_TUILE_MS);
  const e = sortDoucement(p);
  return p >= 1 ? { dy: 0, s: 1, a: 1 } : { dy: MONTEE_D_UNE_TUILE * (1 - e), s: 0.94 + 0.06 * e, a: Math.min(1, p * 1.6) };
}

/* ---------------------------------------------------------------------------
   LES SITUATIONS RIGOLOTES
   --------------------------------------------------------------------------- */

/**
 * LES SITUATIONS RIGOLOTES (Tony, 30 novembre 2026 : « quand une personne a
 * bon face à toutes les autres, ça crée des situations marrantes »). La forme
 * de la table, croisée avec les mises : une seule par question, la plus drôle,
 * qui s'affiche en grand au verdict. Une table sans histoire n'en a pas.
 *
 * Les textes passent par le nom de la personne : jamais d'accord au masculin.
 */
export interface Situation {
  cle: "coup-de-bol" | "contre-tous" | "hecatombe" | "carton" | "tout-perdu" | "a-cote" | "troupeau";
  titre: string;
  detail: string;
  /** Les figures que l'affiche met en avant. */
  qui: string[];
  /** La couleur de l'affiche. */
  ton: "or" | "vert" | "rouge" | "blanc";
  /** L'emoji qui pleut autour d'elle. */
  emoji: string;
  /**
   * Rare : elle a son affiche et sa pluie d'emoji. Les autres n'ont que le
   * halo sur les personnes qu'elles nomment — sur le film du 30/11, une
   * affiche à 7 questions sur 9 ne surprenait plus (Tony : « réserve aux
   * rares »).
   */
  rare: boolean;
}

/** Les situations qui méritent l'affiche : une voix contre toute la table, personne, ou tout le monde. */
const RARES: ReadonlySet<Situation["cle"]> = new Set(["coup-de-bol", "contre-tous", "hecatombe", "carton"]);

export function situationDe(plan: PlanDArene, m: TextesDArene = fr.multi.arene): Situation | null {
  const s = situationBruteDe(plan, m);
  return s && { ...s, rare: RARES.has(s.cle) };
}

const noms = (us: string[], et: string) =>
  us.length <= 1 ? us.map(playerName).join("") : `${us.slice(0, -1).map(playerName).join(", ")}${et}${playerName(us[us.length - 1])}`;

function situationBruteDe(plan: PlanDArene, m: TextesDArene): Omit<Situation, "rare"> | null {
  const enJeu = plan.figures.filter((f) => f.choix && !f.parti);
  const justes = enJeu.filter((f) => f.juste);
  const faux = enJeu.filter((f) => !f.juste);
  const yeuxFermesFaux = faux.filter((f) => f.mise === "certain");
  // La forme des seules personnes restées à la table, et non `plan.forme`, qui
  // compte aussi celles parties en route : seule bonne réponse, celle d'une
  // personne partie, et « contre toute la table » cherchait en vain qui
  // l'avait trouvée — le projecteur tombait sur « Ça a cassé » (enquête du
  // 2 décembre 2026).
  const parTuile = new Map<string, number>();
  for (const f of faux) parTuile.set(f.choix!, (parTuile.get(f.choix!) ?? 0) + 1);
  const forme = formeDe({ repondants: enJeu.length, justes: justes.length, troupeau: Math.max(0, ...parTuile.values()) });
  switch (forme) {
    case "contre-tous": {
      const h = justes[0];
      if (h.mise === "low" || h.mise === "unsure")
        return { cle: "coup-de-bol", titre: m.coupDeBol, detail: m.coupDeBolDetail(playerName(h.username)), qui: [h.username], ton: "vert", emoji: "🍀" };
      return {
        cle: "contre-tous",
        titre: m.contreTous(playerName(h.username)),
        detail: h.mise === "certain" ? m.contreTousYeuxFermes : m.contreTousDetail,
        qui: [h.username],
        ton: "or",
        emoji: h.mise === "certain" ? "🎯" : "✨",
      };
    }
    case "hecatombe":
      return {
        cle: "hecatombe",
        titre: m.hecatombe,
        detail: yeuxFermesFaux.length >= 2 ? m.personneYeuxFermes(yeuxFermesFaux.length) : m.personne,
        qui: yeuxFermesFaux.map((f) => f.username),
        ton: "rouge",
        emoji: "💀",
      };
    case "carton":
      return { cle: "carton", titre: m.carton, detail: m.cartonDetail, qui: justes.map((f) => f.username), ton: "vert", emoji: "🎉" };
  }
  if (yeuxFermesFaux.length && justes.length >= faux.length)
    return {
      cle: "tout-perdu",
      titre: m.toutPerdu,
      detail: m.toutPerduDetail(noms(yeuxFermesFaux.map((f) => f.username), m.et)),
      qui: yeuxFermesFaux.map((f) => f.username),
      ton: "rouge",
      emoji: "💸",
    };
  if (forme === "mouton-noir")
    return { cle: "a-cote", titre: m.aCote, detail: m.aCoteDetail(playerName(faux[0].username)), qui: [faux[0].username], ton: "blanc", emoji: "🙈" };
  if (forme === "troupeau") {
    const parTuile = new Map<string, string[]>();
    for (const f of faux) parTuile.set(f.choix!, [...(parTuile.get(f.choix!) ?? []), f.username]);
    const [tuile, troupe] = [...parTuile].sort((a, b) => b[1].length - a[1].length)[0];
    return { cle: "troupeau", titre: m.troupeau, detail: m.troupeauDetail(troupe.length, tuile), qui: troupe, ton: "blanc", emoji: "🐑" };
  }
  return null;
}

/**
 * Le suspense, AVANT le verdict : il ne lit que ce que tout le monde voit —
 * combien de figures sur chaque tuile (RIEN NE S'Y DEVINE). Des figures posées
 * au verdict.
 */
export function suspenseDe(plan: PlanDArene, t: number, m: TextesDArene = fr.multi.arene): { texte: string; qui: string[] } | null {
  if (t < plan.finPose || t >= plan.verdict) return null;
  if (plan.isolee) return { texte: m.isolee, qui: [plan.isolee] };
  if (plan.camps) return { texte: m.camps, qui: [] };
  return null;
}

const AFFICHE_APRES_LE_VERDICT_MS = 500;
const CLAQUE_MS = 300;

/** L'affiche à l'instant t : sa présence, son échelle (elle claque en arrivant) et sa rotation. */
export function afficheA(plan: PlanDArene, t: number): { a: number; s: number; rot: number } {
  const debut = plan.verdict + AFFICHE_APRES_LE_VERDICT_MS;
  const fin = (plan.course ? plan.course.depart : plan.fin) - 300;
  if (t < debut) return { a: 0, s: 1, rot: 0 };
  const d = t - debut;
  const claque = d < CLAQUE_MS ? 1.7 - 0.7 * doux(d / CLAQUE_MS) : 1 + 0.06 * Math.exp(-(d - CLAQUE_MS) / 90) * Math.cos((d - CLAQUE_MS) / 35);
  const a = Math.min(1, d / 120) * (1 - prog(t, fin - 300, 300));
  return { a, s: claque, rot: -5 + 2 * Math.exp(-d / 200) };
}
