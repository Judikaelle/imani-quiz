/**
 * La musique qui s'efface sous un son de situation.
 *
 * Un compresseur en sidechain n'existe pas pour un élément `<audio>`, et la
 * musique ne passe pas par le contexte Web Audio des effets. Mais le jeu sait
 * exactement quand il joue un son et combien de temps il dure : il lui suffit
 * de baisser la musique à ce moment-là, plus franchement qu'un compresseur et
 * sans retard. 20 ms pour descendre, tenue pendant le son, 0,4 s pour revenir.
 *
 * Un petit magasin, comme le volume principal : les effets et la musique
 * vivent dans des composants sans ancêtre commun.
 */

/** Combien chaque son baisse la musique, en dB. Les clics d'interface ne baissent rien. */
export const DUCK_DB: Partial<Record<string, number>> = {
  right: -6,
  wrong: -6,
  stinger: -6,
  sparkle: -4,
  rollup: -4,
  fail: -10,
  cheer: -10,
  win: -12,
};

export const DUCK_ATTACK = 0.02;
export const DUCK_RELEASE = 0.4;

type Duck = { start: number; length: number; db: number };

let ducks: Duck[] = [];
const listeners = new Set<() => void>();

const now = () => (typeof performance === "undefined" ? Date.now() : performance.now()) / 1000;

/** Le gain d'un seul creux à l'instant `t` (secondes), en dB. */
export function duckDbAt(d: Duck, t: number): number {
  const since = t - d.start;
  if (since < 0) return 0;
  if (since < d.length) return d.db * Math.min(1, since / DUCK_ATTACK);
  const back = (since - d.length) / DUCK_RELEASE;
  return back >= 1 ? 0 : d.db * (1 - back) * Math.min(1, d.length / DUCK_ATTACK);
}

/** Le gain linéaire de la musique à l'instant `t` : le creux le plus profond l'emporte. */
export function duckGain(t = now()): number {
  let db = 0;
  for (const d of ducks) db = Math.min(db, duckDbAt(d, t));
  return 10 ** (db / 20);
}

/** Vrai tant qu'un creux est en cours (ou n'est pas encore revenu). */
export function ducking(t = now()): boolean {
  ducks = ducks.filter((d) => t < d.start + d.length + DUCK_RELEASE);
  return ducks.length > 0;
}

/**
 * Baisse la musique sous le son `name`, qui dure `seconds` et sort à
 * `amplitude`. Un son muet — les effets descendus à zéro — ne baisse rien.
 */
export function duckFor(name: string, seconds: number, amplitude = 1, t = now()): void {
  const db = DUCK_DB[name];
  if (!db || amplitude <= 0) return;
  ducks.push({ start: t, length: seconds, db });
  for (const l of listeners) l();
}

/** Prévient quand un creux commence ; rend de quoi se désabonner. */
export function onDuck(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
