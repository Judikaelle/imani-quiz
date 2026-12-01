import { playerName } from "@/lib/duel/display";
import { fr } from "@/lib/i18n/fr";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * La course au classement : les points d'une question arrivent en vagues, une
 * cause à la fois, et le classement les court sous les yeux.
 *
 * Pierre, le 31 octobre 2026 : le classement qui évolue est le meilleur
 * moment du projecteur, « mais il faut l'améliorer globalement ». Il se
 * réordonnait d'un bloc : on voyait qui avait bougé, pas qui avait doublé qui,
 * ni pourquoi. Un pari perdu, un coup de hasard qui paie, ne se lisaient que
 * fondus dans un total.
 *
 * Désormais chaque terme du barème a sa vague, toujours dans le même ordre —
 * le retard, la réponse, les mises, le chrono, la série —, et une vague vide
 * est sautée. Toutes les barres d'une vague avancent à la même vitesse : celle
 * qui a le plus gagné court le plus longtemps, et les dépassements arrivent
 * d'eux-mêmes, au moment où ils ont lieu. Chacun est nommé ; la première prise
 * de tête passe au ralenti, une fois par question, pas davantage.
 *
 * Comme tout le projecteur, c'est une fonction du temps écoulé, sans hasard :
 * huit écrans y voient la même chose au même instant, et une page rechargée
 * retombe au bon endroit — ralenti compris.
 */

/** Ce qu'une question a rapporté à un joueur, terme à terme. Leur somme est `points`. */
export interface DetailDesPoints {
  /** La saignée, prise sur le score d'avant : zéro ou moins. */
  retard: number;
  /** La base et la bonne réponse : 10 juste, 5 faux, rien sans réponse. */
  reponse: number;
  /** Ce que la certitude a valu, de −5 à +2. */
  mise: number;
  /** Le point de vitesse. */
  chrono: number;
  /** Le bonus de série. */
  serie: number;
}

/** Le détail du barème, rangé par vague. */
export function detailDe(d: Pick<DuelPointsBreakdown, "base" | "correctBonus" | "confidenceBonus" | "speedBonus" | "comboBonus" | "saignee">): DetailDesPoints {
  return { retard: -d.saignee, reponse: d.base + d.correctBonus, mise: d.confidenceBonus, chrono: d.speedBonus, serie: d.comboBonus };
}

export type CleDeVague = keyof DetailDesPoints;

/** Les vagues, dans leur ordre. La vitesse est en points par seconde. */
export const VAGUES: readonly { cle: CleDeVague; nom: string; regle: string; vitesse: number }[] = [
  { cle: "retard", nom: "Le retard", regle: "le temps passé après le chrono", vitesse: 5 },
  { cle: "reponse", nom: "La réponse", regle: "juste +10 · faux +5", vitesse: 10 },
  { cle: "mise", nom: "Les mises", regle: "chaque mise paie ou coûte", vitesse: 5 },
  { cle: "chrono", nom: "Le chrono", regle: "la plus vive des bonnes réponses +1", vitesse: 2.5 },
  { cle: "serie", nom: "La série", regle: "+1 par bonne réponse d'affilée, 4 au plus", vitesse: 3 },
];

/** Le nom de la vague s'affiche avant que les barres ne partent. */
export const INTRO_DE_VAGUE_MS = 350;
/** Et reste un instant une fois qu'elles sont arrivées. */
export const TENUE_DE_VAGUE_MS = 450;
/** Ce que dure le passage au ralenti autour de la prise de tête. */
export const DUREE_DU_RALENTI_MS = 1_200;
/** Combien de points avant la prise de tête le ralenti commence, et combien après il finit. */
const RALENTI_AVANT = 1.5;
const RALENTI_APRES = 0.6;
/** Le pas, en points, auquel on cherche les croisements. */
const PAS = 0.01;
const EPS = 1e-9;

export type Evenement =
  | { t: number; type: "depasse"; qui: string; sur: string; /** C'est `sur` qui recule, pas `qui` qui avance. */ recule: boolean }
  | { t: number; type: "egalite"; qui: string; sur: string; /** `qui` y descend au lieu d'y monter. */ recule: boolean }
  | { t: number; type: "tete"; qui: string; /** Avait déjà mené pendant cette question. */ reprend: boolean }
  | { t: number; type: "egaliteTete"; qui: string[] };

export interface VagueDeCourse {
  cle: CleDeVague;
  nom: string;
  regle: string;
  /** Les mises que la vague des mises énonce, les plus lourdes d'abord — l'écran les met en phrase dans sa langue. */
  mises: { emoji: string; juste: boolean; delta: number }[];
  delta: Record<string, number>;
  /** Les scores quand la vague part. */
  depart: Record<string, number>;
  /** En millisecondes depuis le départ de la course. */
  debut: number;
  /** Quand les barres partent, après le nom de la vague. */
  mouvement: number;
  fin: number;
  /** Les points que parcourt la plus longue barre. */
  etendue: number;
  vitesse: number;
  /** Le ralenti, en points parcourus, et combien de fois plus lent. */
  lent: { de: number; a: number; facteur: number } | null;
  evenements: Evenement[];
}

export interface Course {
  vagues: VagueDeCourse[];
  evenements: Evenement[];
  duree: number;
  /** Le ralenti, en millisecondes depuis le départ de la course. */
  ralenti: { de: number; a: number } | null;
  /** L'ordre avant la question : il départage les égalités, à l'écran comme dans les croisements. */
  ordreAvant: string[];
  /** Le plus bas et le plus haut score de la course, pour la longueur des barres. */
  bornes: { bas: number; haut: number };
  /**
   * La bataille au temps, juste avant la vague du chrono : la course s'y
   * arrête le temps qu'elle soit courue (lib/multi/bataille-au-temps.ts).
   */
  bataille: { debut: number; fin: number } | null;
}

/**
 * Le classement d'avant la question : par score, et à égalité, dans l'ordre
 * de la table. Il départage les égalités de la course, et range les couloirs
 * de la bataille au temps.
 */
export function ordreAvantDe(avant: Record<string, number>, joueurs: string[]): string[] {
  return [...joueurs].sort((a, b) => (avant[b] ?? 0) - (avant[a] ?? 0) || joueurs.indexOf(a) - joueurs.indexOf(b));
}

/** Seul en tête, ou personne. */
function chefDe(scores: Record<string, number>, joueurs: string[]): string | null {
  const tries = [...joueurs].sort((a, b) => scores[b] - scores[a]);
  return tries.length === 1 || (tries.length > 1 && scores[tries[0]] > scores[tries[1]] + EPS) ? tries[0] : null;
}

/** Les mises de la vague : les trois plus lourdes, une seule fois chacune. */
export function misesDe(
  delta: Record<string, number>,
  reponses: Record<string, { correct: boolean; confidence: Confidence | null } | undefined>,
): VagueDeCourse["mises"] {
  const vues = new Map<string, VagueDeCourse["mises"][number]>();
  for (const [u, d] of Object.entries(delta)) {
    const r = reponses[u];
    if (!d || !r) continue;
    const emoji = CONFIDENCE_OPTIONS.find((o) => o.value === r.confidence)?.emoji ?? "";
    vues.set(`${emoji} ${r.correct} ${d}`, { emoji, juste: r.correct, delta: d });
  }
  return [...vues.values()].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 3);
}

/** Une mise en toutes lettres : « 🎯 juste +10 ». */
export function miseEnPhrase(x: VagueDeCourse["mises"][number], m: (typeof fr)["multi"]["course"] = fr.multi.course): string {
  return m.mise(x.emoji, x.juste, x.delta > 0 ? "+" : "−", Math.abs(x.delta));
}

function regleDesMises(
  delta: Record<string, number>,
  reponses: Record<string, { correct: boolean; confidence: Confidence | null } | undefined>,
): string {
  const lignes = misesDe(delta, reponses);
  return lignes.length ? lignes.map((x) => miseEnPhrase(x)).join(" · ") : VAGUES.find((v) => v.cle === "mise")!.regle;
}

/**
 * La course d'une question.
 *
 * `premiere` : avant la première question, tout le monde partageait le rang 1
 * à zéro. Les barres courent quand même, mais personne n'y « double » ni ne
 * « prend la tête » de qui que ce soit : rien n'est annoncé, rien ne ralentit.
 *
 * `partis` courent aussi — leurs silences leur coûtent —, mais aucun
 * croisement ne les nomme : on ne braque pas le projecteur sur une chaise vide.
 *
 * `bataille` : ce que dure la bataille au temps, quand il y en a une. Elle se
 * joue avant la vague du chrono, même vide — deux premiers ex æquo, personne
 * n'a le point, et la course reprend à la série.
 */
export function courseDe({
  avant,
  detail,
  reponses,
  joueurs,
  partis = [],
  premiere = false,
  bataille,
}: {
  avant: Record<string, number>;
  detail: Record<string, DetailDesPoints | undefined>;
  reponses: Record<string, { correct: boolean; confidence: Confidence | null } | undefined>;
  joueurs: string[];
  partis?: string[];
  premiere?: boolean;
  bataille?: number;
}): Course {
  const ordreAvant = ordreAvantDe(avant, joueurs);
  const idx = new Map(ordreAvant.map((u, i) => [u, i]));
  const devant = (o: Record<string, number>, i: string, j: string) => o[i] > o[j] + EPS || (Math.abs(o[i] - o[j]) <= EPS && idx.get(i)! < idx.get(j)!);
  const annonce = (u: string) => !partis.includes(u);

  const S: Record<string, number> = {};
  for (const u of joueurs) S[u] = avant[u] ?? 0;
  let bas = Math.min(...joueurs.map((u) => S[u]));
  let haut = Math.max(...joueurs.map((u) => S[u]));
  const chefAvant = chefDe(S, joueurs);
  const ontMene = new Set(chefAvant ? [chefAvant] : []);
  let ralentiPris = premiere;
  let c = 0;
  const vagues: VagueDeCourse[] = [];
  let pause: Course["bataille"] = null;

  for (const V of VAGUES) {
    if (V.cle === "chrono" && bataille !== undefined) {
      pause = { debut: c, fin: c + bataille };
      c = pause.fin;
    }
    const delta: Record<string, number> = {};
    for (const u of joueurs) delta[u] = detail[u]?.[V.cle] ?? 0;
    const etendue = Math.max(...joueurs.map((u) => Math.abs(delta[u])));
    if (etendue === 0) continue;
    const depart = { ...S };
    const scoreA = (g: number) => {
      const o: Record<string, number> = {};
      for (const u of joueurs) o[u] = depart[u] + Math.sign(delta[u]) * Math.min(Math.abs(delta[u]), g);
      return o;
    };

    // Les croisements et la tête, relevés pas à pas, en points parcourus.
    const N = Math.round(etendue / PAS);
    const bruts: (Evenement & { g: number })[] = [];
    let prec = scoreA(0);
    let dernierChef = chefDe(prec, joueurs);
    let gTete: number | null = null;
    for (let k = 1; k <= N; k++) {
      const g = Math.min(etendue, k * PAS);
      const o = scoreA(g);
      if (!premiere) {
        for (const i of joueurs) {
          for (const j of joueurs) {
            if (i === j || devant(prec, i, j) || !devant(o, i, j) || !annonce(i) || !annonce(j)) continue;
            bruts.push({ g, t: 0, type: "depasse", qui: i, sur: j, recule: delta[j] < 0 && delta[j] < delta[i] });
          }
        }
        const chef = chefDe(o, joueurs);
        if (chef && chef !== dernierChef) {
          bruts.push({ g, t: 0, type: "tete", qui: chef, reprend: ontMene.has(chef) });
          if (chef !== chefAvant && gTete === null && !ralentiPris) gTete = g;
          ontMene.add(chef);
          dernierChef = chef;
        }
      }
      prec = o;
    }
    const fin = scoreA(etendue);
    if (!premiere) {
      // Une égalité ne se dit que si elle tient jusqu'au bout de la vague.
      const dernierEcart = (i: string, j: string) => {
        let k = N;
        while (k > 0) {
          const o = scoreA((k - 1) * PAS);
          if (Math.abs(o[i] - o[j]) > EPS) break;
          k--;
        }
        return k * PAS;
      };
      for (const i of joueurs) {
        for (const j of joueurs) {
          if (idx.get(i)! >= idx.get(j)! || !annonce(i) || !annonce(j)) continue;
          if (Math.abs(fin[i] - fin[j]) > EPS || Math.abs(depart[i] - depart[j]) <= EPS) continue;
          const qui = Math.abs(delta[i]) >= Math.abs(delta[j]) ? i : j;
          bruts.push({ g: dernierEcart(i, j), t: 0, type: "egalite", qui, sur: qui === i ? j : i, recule: delta[qui] < 0 });
        }
      }
      if (!chefDe(fin, joueurs) && chefDe(depart, joueurs)) {
        const sommet = Math.max(...joueurs.map((u) => fin[u]));
        const enTete = joueurs.filter((u) => Math.abs(fin[u] - sommet) <= EPS);
        let k = N;
        while (k > 0 && !chefDe(scoreA((k - 1) * PAS), joueurs)) k--;
        bruts.push({ g: k * PAS, t: 0, type: "egaliteTete", qui: enTete });
      }
    }

    // Le ralenti : autour de la première prise de tête de la question.
    const parMs = V.vitesse / 1000;
    let lent: VagueDeCourse["lent"] = null;
    if (gTete !== null) {
      const de = Math.max(0, gTete - RALENTI_AVANT);
      const a = Math.min(etendue, gTete + RALENTI_APRES);
      lent = { de, a, facteur: Math.max(1, DUREE_DU_RALENTI_MS / ((a - de) / parMs)) };
      ralentiPris = true;
    }
    const mouvement = c + INTRO_DE_VAGUE_MS;
    const vague: VagueDeCourse = {
      cle: V.cle,
      nom: V.nom,
      regle: V.cle === "mise" ? regleDesMises(delta, reponses) : V.regle,
      mises: V.cle === "mise" ? misesDe(delta, reponses) : [],
      delta,
      depart,
      debut: c,
      mouvement,
      fin: 0,
      etendue,
      vitesse: V.vitesse,
      lent,
      evenements: [],
    };
    vague.evenements = bruts
      .map(({ g, ...e }) => ({ ...e, t: mouvement + dureeJusqua(vague, g) }) as Evenement)
      .sort((a, b) => a.t - b.t || Number(a.type === "tete") - Number(b.type === "tete"));
    vague.fin = mouvement + dureeJusqua(vague, etendue) + TENUE_DE_VAGUE_MS;
    vagues.push(vague);
    c = vague.fin;
    for (const u of joueurs) S[u] = fin[u];
    bas = Math.min(bas, ...joueurs.map((u) => S[u]));
    haut = Math.max(haut, ...joueurs.map((u) => S[u]));
  }

  const avecRalenti = vagues.find((v) => v.lent);
  return {
    vagues,
    evenements: vagues.flatMap((v) => v.evenements),
    duree: c,
    ralenti: avecRalenti?.lent
      ? { de: avecRalenti.mouvement + dureeJusqua(avecRalenti, avecRalenti.lent.de), a: avecRalenti.mouvement + dureeJusqua(avecRalenti, avecRalenti.lent.a) }
      : null,
    ordreAvant,
    bornes: { bas, haut },
    bataille: pause,
  };
}

/** Quand la bataille est à l'écran : de son début à la fin de la vague du chrono, qui la paie. */
export function batailleALEcran(course: Course): { de: number; a: number } | null {
  if (!course.bataille) return null;
  const chrono = course.vagues.find((v) => v.cle === "chrono");
  return { de: course.bataille.debut, a: chrono?.fin ?? course.bataille.fin };
}

/** Le temps qu'il faut aux barres pour parcourir `g` points, ralenti compris. */
function dureeJusqua(v: Pick<VagueDeCourse, "vitesse" | "lent">, g: number): number {
  const parMs = v.vitesse / 1000;
  const L = v.lent;
  if (!L || g <= L.de) return g / parMs;
  if (g <= L.a) return L.de / parMs + ((g - L.de) * L.facteur) / parMs;
  return L.de / parMs + ((L.a - L.de) * L.facteur) / parMs + (g - L.a) / parMs;
}

/** Les points parcourus par les barres d'une vague, `t` millisecondes après le départ de la course. */
function parcouru(v: VagueDeCourse, t: number): number {
  const x = t - v.mouvement;
  if (x <= 0) return 0;
  const parMs = v.vitesse / 1000;
  const L = v.lent;
  if (!L) return Math.min(v.etendue, x * parMs);
  const x0 = L.de / parMs;
  const x1 = x0 + ((L.a - L.de) * L.facteur) / parMs;
  if (x <= x0) return x * parMs;
  if (x <= x1) return L.de + ((x - x0) * parMs) / L.facteur;
  return Math.min(v.etendue, L.a + (x - x1) * parMs);
}

/** Les scores, `t` millisecondes après le départ de la course. Non arrondis : les barres glissent. */
export function scoresDansLaCourse(course: Course, avant: Record<string, number>, joueurs: string[], t: number): Record<string, number> {
  const s: Record<string, number> = {};
  for (const u of joueurs) s[u] = avant[u] ?? 0;
  for (const v of course.vagues) {
    if (t <= v.mouvement) break;
    const g = parcouru(v, t);
    for (const u of joueurs) s[u] += Math.sign(v.delta[u]) * Math.min(Math.abs(v.delta[u]), g);
  }
  return s;
}

/** La vague à l'écran, de l'apparition de son nom à la fin de sa tenue. */
export function vagueEnCours(course: Course, t: number): VagueDeCourse | null {
  return course.vagues.find((v) => t >= v.debut && t < v.fin) ?? null;
}

/** L'ordre à l'écran : par score, et à égalité, l'ordre d'avant la question. */
export function ordreDansLaCourse(course: Course, scores: Record<string, number>): string[] {
  const idx = (u: string) => course.ordreAvant.indexOf(u);
  return [...course.ordreAvant].sort((a, b) => (Math.abs(scores[a] - scores[b]) > EPS ? scores[b] - scores[a] : idx(a) - idx(b)));
}

/** Le dernier événement de la course, s'il est encore à lire. */
export function evenementAffiche(course: Course, t: number, dureeMs = 1_900): Evenement | null {
  let vu: Evenement | null = null;
  for (const e of course.evenements) if (e.t <= t && t < e.t + dureeMs) vu = e;
  return vu;
}

/**
 * Ma place à la fin de la course : ce que l'écran montre, et ce qui se dit.
 *
 * Deux textes, parce que l'écran parle en signes — « Tu passes 2ᵉ ▲1 » — et
 * qu'un lecteur d'écran les prononce par leur nom : « triangle noir pointant
 * vers le haut », et un exposant qu'il épelle ou qu'il tait. La phrase dite
 * compte donc les places en toutes lettres, et écrit « 2e ». C'est elle que
 * la région vivante de MonAddition annonce (audit d'accessibilité du
 * 20 novembre 2026).
 *
 * Rien quand la place d'avant manque, sauf à la première question, où il n'y
 * a pas d'avant.
 */
export function placeDansLaCourse({
  rangAvant,
  rangApres,
  premiere,
}: {
  rangAvant: number | undefined;
  rangApres: number;
  premiere: boolean;
}, m: (typeof fr)["multi"]["course"]["place"] = fr.multi.course.place): { affichee: string; fleche: string; parlee: string } | null {
  const pareil = (texte: string) => ({ affichee: texte, fleche: "", parlee: texte });
  if (premiere) return { affichee: m.pars(m.ecrit(rangApres)), fleche: "", parlee: m.pars(m.dit(rangApres)) };
  if (rangAvant === undefined) return null;
  if (rangApres < rangAvant) {
    if (rangApres === 1) return pareil(m.prendsLaTete);
    const n = rangAvant - rangApres;
    return { affichee: m.passes(m.ecrit(rangApres)), fleche: `▲${n}`, parlee: m.passesDit(m.dit(rangApres), m.places(n, true)) };
  }
  if (rangApres > rangAvant) {
    const n = rangApres - rangAvant;
    return {
      affichee: m.recules(m.ecrit(rangApres)),
      fleche: `▼${n}`,
      parlee: m.reculesDit(m.dit(rangApres), m.places(n, false)),
    };
  }
  if (rangApres === 1) return pareil(m.gardesLaTete);
  return { affichee: m.restes(m.ecrit(rangApres)), fleche: "", parlee: m.restes(m.dit(rangApres)) };
}

/** Un événement de la course, en toutes lettres, vu par `moi`. */
export function phraseDe(e: Evenement, moi: string, m: (typeof fr)["multi"]["course"]["phrases"] = fr.multi.course.phrases): string {
  const nom = (u: string) => playerName(u);
  if (e.type === "tete") return e.qui === moi ? m.teteMoi(e.reprend) : m.teteAutre(nom(e.qui), e.reprend);
  if (e.type === "egaliteTete") return m.egaliteTete(e.qui.map((u) => (u === moi ? m.toi : nom(u))).join(m.et));
  if (e.type === "egalite" && e.recule) {
    if (e.qui === moi) return m.redescendMoiAvec(nom(e.sur));
    if (e.sur === moi) return m.redescendVersMoi(nom(e.qui));
    return m.redescendAvec(nom(e.qui), nom(e.sur));
  }
  if (e.type === "egalite") {
    if (e.qui === moi) return m.revientMoiAvec(nom(e.sur));
    if (e.sur === moi) return m.revientVersMoi(nom(e.qui));
    return m.revientAvec(nom(e.qui), nom(e.sur));
  }
  if (e.recule) {
    if (e.sur === moi) return m.reculeMoi(nom(e.qui));
    return m.reculeAutre(nom(e.sur), e.qui === moi ? m.toi : nom(e.qui));
  }
  if (e.qui === moi) return m.passeMoi(nom(e.sur));
  if (e.sur === moi) return m.doubleMoi(nom(e.qui));
  return m.double(nom(e.qui), nom(e.sur));
}
