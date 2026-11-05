import { MATCH_THEME_MODES, type MatchThemeMode } from "@/lib/duel/match-format";

/**
 * Les derniers réglages d'un salon, gardés sur l'appareil.
 *
 * La configuration et le salon ne font plus qu'un écran (Pierre, le
 * 30 octobre 2026) : « Multijoueur » ouvre directement un salon, et il s'ouvre
 * réglé comme le précédent — on rejoue presque toujours la même partie, et la
 * régler à nouveau à chaque fois était tout le travail de l'écran disparu.
 *
 * Sur l'appareil, et non sur le compte : c'est une commodité, pas un état
 * qu'il faille retrouver ailleurs. Illisible ou absent, on repart des défauts.
 */
export interface ReglagesDuMultijoueur {
  /** « rapide », ou le nombre de manches des Playoffs. */
  format: "rapide" | number;
  questions: number;
  questionsParManche: number;
  temps: number;
  bots: number;
  theme: string | null;
  themeMode: MatchThemeMode;
  /** Le programme manuel des Playoffs, une entrée par manche. */
  themes: string[];
}

export interface ReglagesDeLaRoyale {
  temps: number;
  vies: number;
  bots: number;
  theme: string | null;
}

export const DEFAUTS_DU_MULTIJOUEUR: ReglagesDuMultijoueur = {
  format: "rapide",
  questions: 10,
  questionsParManche: 5,
  temps: 15,
  bots: 0,
  theme: null,
  themeMode: "all",
  themes: [],
};

export const DEFAUTS_DE_LA_ROYALE: ReglagesDeLaRoyale = { temps: 15, vies: 3, bots: 0, theme: null };

const CLES = { multi: "tricky-salon-multi", royale: "tricky-salon-royale" } as const;

const nombre = (v: unknown, defaut: number) => (typeof v === "number" && Number.isFinite(v) ? v : defaut);
const matiere = (v: unknown, defaut: string | null) => (typeof v === "string" || v === null ? v : defaut);

/** Ce qu'on a lu, ramené à une forme sûre : une valeur d'un autre type reprend son défaut. */
export function multijoueurDepuis(brut: unknown): ReglagesDuMultijoueur {
  const r = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const d = DEFAUTS_DU_MULTIJOUEUR;
  return {
    format: r.format === "rapide" ? "rapide" : typeof r.format === "number" ? r.format : d.format,
    questions: nombre(r.questions, d.questions),
    questionsParManche: nombre(r.questionsParManche, d.questionsParManche),
    temps: nombre(r.temps, d.temps),
    bots: nombre(r.bots, d.bots),
    theme: matiere(r.theme, d.theme),
    themeMode: (MATCH_THEME_MODES as readonly unknown[]).includes(r.themeMode) ? (r.themeMode as MatchThemeMode) : d.themeMode,
    themes: Array.isArray(r.themes) ? r.themes.filter((t): t is string => typeof t === "string") : d.themes,
  };
}

export function royaleDepuis(brut: unknown): ReglagesDeLaRoyale {
  const r = (brut && typeof brut === "object" ? brut : {}) as Record<string, unknown>;
  const d = DEFAUTS_DE_LA_ROYALE;
  return { temps: nombre(r.temps, d.temps), vies: nombre(r.vies, d.vies), bots: nombre(r.bots, d.bots), theme: matiere(r.theme, d.theme) };
}

function lire(cle: string): unknown {
  try {
    const texte = window.localStorage.getItem(cle);
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

function ecrire(cle: string, valeur: unknown) {
  try {
    window.localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // Stockage refusé (navigation privée, quota) : le prochain salon partira des défauts.
  }
}

export const lireReglagesDuMultijoueur = () => multijoueurDepuis(lire(CLES.multi));
export const lireReglagesDeLaRoyale = () => royaleDepuis(lire(CLES.royale));

export function garderReglagesDuMultijoueur(changes: Partial<ReglagesDuMultijoueur>) {
  ecrire(CLES.multi, { ...lireReglagesDuMultijoueur(), ...changes });
}

export function garderReglagesDeLaRoyale(changes: Partial<ReglagesDeLaRoyale>) {
  ecrire(CLES.royale, { ...lireReglagesDeLaRoyale(), ...changes });
}
