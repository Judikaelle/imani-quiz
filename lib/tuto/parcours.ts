import { fr } from "@/lib/i18n/fr";
import {
  DUEL_COMBO_MAX_BONUS,
  DUEL_POINTS_BASE,
  DUEL_POINTS_CORRECT,
  DUEL_SPEED_BONUS,
  SAIGNEE_INTERVAL_MS,
  comboBonus,
  saigneePour,
} from "@/lib/duel/scoring";
import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { echelleDeCertitude } from "@/lib/duel/tuto";

/**
 * Le tuto animé des points : ce qu'il raconte, et dans quel ordre.
 *
 * Depuis la maquette du 23 novembre 2026 (*Le Tuto des points*), revue avec
 * Tony le 24 : les dix scènes d'affilée étaient trop longues (6 min 40,
 * 73 bulles). Le tuto s'ouvre donc sur **le principe** seul — une idée à
 * la fois, sans un chiffre ni un emoji, l'accent sur la confiance en sa
 * réponse —, et ne propose qu'ensuite de **comprendre les
 * points** (quatre scènes), puis **les bonus** (cinq). Un seul chemin, sans
 * onglets.
 *
 * Aucun nombre n'est écrit à la main : tout se lit dans le barème, comme pour
 * le tuto en pages qu'il remplace (voir lib/duel/tuto.ts).
 */

export type IdDeScene =
  | "principe"
  | "repondre"
  | "confiance"
  | "yeux-fermes"
  | "resume"
  | "choisir"
  | "series"
  | "rapide"
  | "temps"
  | "addition";

export type IdDeParcours = "accueil" | "essentiel" | "bonus";

export interface SceneDuTuto {
  id: IdDeScene;
  titre: string;
}

export interface Parcours {
  id: IdDeParcours;
  scenes: readonly SceneDuTuto[];
}

/**
 * Un seul chemin, sans onglets (Tony, 24 novembre 2026 : « enlève les
 * onglets ») : le principe, puis les points, puis les bonus. Les parcours ne
 * servent plus qu'à dire où l'on en est, et ce que propose le bouton.
 */
export const PARCOURS: readonly Parcours[] = [
  { id: "accueil", scenes: [{ id: "principe", titre: "Le principe" }] },
  {
    id: "essentiel",
    scenes: [
      { id: "repondre", titre: `Répondre = ${DUEL_POINTS_BASE}` },
      { id: "confiance", titre: "Ta confiance" },
      { id: "yeux-fermes", titre: "Les yeux fermés" },
      { id: "resume", titre: "En résumé" },
    ],
  },
  {
    id: "bonus",
    scenes: [
      { id: "choisir", titre: "Choisir son niveau" },
      { id: "series", titre: "Les séries" },
      { id: "rapide", titre: "Le plus rapide" },
      { id: "temps", titre: "Le temps qui mord" },
      { id: "addition", titre: "Une addition complète" },
    ],
  },
];

/** Ce que montre le tuto en s'ouvrant, seul ou par son bouton. */
export const SCENE_D_OUVERTURE: IdDeScene = "principe";

/** Toutes les scènes, dans l'ordre : c'est l'ordre de « Suivant ». */
export const SCENES_DU_TUTO: readonly SceneDuTuto[] = PARCOURS.flatMap((p) => p.scenes);

export function parcoursDe(id: IdDeScene): Parcours {
  const p = PARCOURS.find((x) => x.scenes.some((s) => s.id === id));
  if (!p) throw new Error(`Scène inconnue : ${id}`);
  return p;
}

/** La scène d'après, ou rien au bout : le tuto se referme. */
export function sceneSuivante(id: IdDeScene): IdDeScene | null {
  const i = SCENES_DU_TUTO.findIndex((s) => s.id === id);
  return SCENES_DU_TUTO[i + 1]?.id ?? null;
}

/** La scène d'avant, ou rien au principe. */
export function scenePrecedente(id: IdDeScene): IdDeScene | null {
  const i = SCENES_DU_TUTO.findIndex((s) => s.id === id);
  return i > 0 ? SCENES_DU_TUTO[i - 1].id : null;
}

/** Ce que dit le bouton qui mène à la suite : il annonce ce qui vient. */
export function libelleDeSuivant(id: IdDeScene, m: Pick<(typeof fr)["multi"]["tuto"], "suivant" | "comprendre" | "lesBonus" | "compris"> = fr.multi.tuto): string {
  const p = parcoursDe(id);
  const dernier = p.scenes[p.scenes.length - 1].id === id;
  if (!dernier) return m.suivant;
  if (p.id === "accueil") return m.comprendre;
  if (p.id === "essentiel") return m.lesBonus;
  return m.compris;
}

/** Où l'on en est, dans le détail qui suit le principe : « 3/9 ». Rien au principe. */
export function etapeDe(id: IdDeScene): string | null {
  const i = SCENES_DU_TUTO.findIndex((s) => s.id === id);
  if (i <= 0) return null;
  return `${i}/${SCENES_DU_TUTO.length - 1}`;
}

/* ---------- La première visite ---------- */

/** Gardée dans le navigateur : le tuto s'est ouvert seul une fois, il ne le refera plus. */
export const CLE_TUTO_VU = "duel-tuto-points-vu";

/**
 * Le tuto doit-il s'ouvrir seul ? Seulement à qui ne l'a jamais vu.
 *
 * `stockage` vaut `null` quand le navigateur refuse le stockage : on
 * s'abstient alors, plutôt que de le rouvrir à chaque salon.
 */
export function doitSOuvrirSeul(stockage: Pick<Storage, "getItem"> | null): boolean {
  if (!stockage) return false;
  try {
    return stockage.getItem(CLE_TUTO_VU) === null;
  } catch {
    return false;
  }
}

/* ---------- Le barème, tel que les scènes le lisent ---------- */

export interface NiveauDuTuto {
  /** La valeur de la certitude, pour retrouver son nom dans la langue de qui joue. */
  value: string;
  emoji: string;
  label: string;
  /** Ce que la confiance ajoute ou retire quand c'est juste… */
  juste: number;
  /** …et quand c'est faux. */
  faux: number;
}

export interface BaremeDuTuto {
  base: number;
  juste: number;
  vite: number;
  serieMax: number;
  /** Une morsure du temps toutes les `tic` secondes. */
  tic: number;
  /** Le temps qui mord s'arrête là : la question se ferme (lib/duel/chrono.ts). */
  grace: number;
  niveaux: NiveauDuTuto[];
  /** Ce que coûtent `secondes` de retard après le chrono. */
  saignee: (secondes: number) => number;
  bonusDeSerie: (combo: number) => number;
}

export function baremeDuTuto(): BaremeDuTuto {
  return {
    base: DUEL_POINTS_BASE,
    juste: DUEL_POINTS_CORRECT,
    vite: DUEL_SPEED_BONUS,
    serieMax: DUEL_COMBO_MAX_BONUS,
    tic: SAIGNEE_INTERVAL_MS / 1000,
    grace: DUEL_STAKE_GRACE_SECONDS,
    niveaux: echelleDeCertitude().map((c) => ({ value: c.value, emoji: c.emoji, label: c.label, juste: c.juste, faux: c.faux })),
    saignee: (s) => saigneePour(s * 1000),
    bonusDeSerie: comboBonus,
  };
}
