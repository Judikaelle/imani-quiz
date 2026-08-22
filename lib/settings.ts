/**
 * Les préférences gardées sur l'appareil.
 *
 * Elles vivaient en trois exemplaires — duel-play.tsx, menu-music.tsx et
 * duel-menu.tsx lisaient chacun leurs clés à la main — ce qui allait tant
 * qu'aucun écran ne les réglait toutes. L'écran Options le fait, d'où ce
 * point unique : les clés et les valeurs par défaut sont ici, et nulle part
 * ailleurs.
 *
 * Pas de contexte React ni de store : ce sont des réglages qu'on lit au
 * montage et qu'on écrit à la volée, et localStorage est déjà la source de
 * vérité entre deux visites.
 */
import { AVATAR_KEY } from "@/lib/duel/avatars";

export const SETTINGS_KEYS = {
  musicVolume: "duel-music-volume-full",
  fxEnabled: "duel-fx",
  fxVolume: "duel-fx-level",
  /** Masque le code du salon à l'écran, sans désactiver le bouton copier. */
  hideCode: "duel-hide-code",
  /** Figure proposée d'emblée dans le salon. La clé vient d'avatars.ts : deux littéraux identiques finissent toujours par diverger. */
  avatar: AVATAR_KEY,
} as const;

/** Les bruitages sont plus forts que la musique par défaut : des ponctuations brèves, pas un fond continu. */
export const SETTINGS_DEFAULTS = { musicVolume: 1, fxEnabled: true, fxVolume: 0.75, hideCode: false };

/** Les initialiseurs de `useState` tournent aussi au rendu serveur, où `window` n'existe pas. */
function stored(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    // Stockage refusé (navigation privée, réglage du navigateur) : les
    // valeurs par défaut sont un repli parfaitement jouable.
    return null;
  }
}

function write(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* même raison qu'au-dessus */
  }
}

/** Un volume est une position de curseur entre 0 et 1 — hors de cet intervalle, la valeur est ignorée. */
function readVolume(key: string, fallback: number): number {
  const value = Number(stored(key));
  return value > 0 && value <= 1 ? value : fallback;
}

export const readMusicVolume = () => readVolume(SETTINGS_KEYS.musicVolume, SETTINGS_DEFAULTS.musicVolume);
export const writeMusicVolume = (v: number) => write(SETTINGS_KEYS.musicVolume, String(v));

export const readFxVolume = () => readVolume(SETTINGS_KEYS.fxVolume, SETTINGS_DEFAULTS.fxVolume);
export const writeFxVolume = (v: number) => write(SETTINGS_KEYS.fxVolume, String(v));

/** Seul "off" désactive : une clé absente vaut « activé », comme avant l'existence de ce réglage. */
export const readFxEnabled = () => stored(SETTINGS_KEYS.fxEnabled) !== "off";
export const writeFxEnabled = (on: boolean) => write(SETTINGS_KEYS.fxEnabled, on ? "on" : "off");

/**
 * La figure proposée d'emblée dans le salon.
 *
 * Le choix reste par partie (voir lib/duel/avatars.ts) : ceci n'est que la
 * proposition, pour ne pas avoir à rechoisir à chaque duel.
 */
export const readAvatar = () => stored(SETTINGS_KEYS.avatar);
export const writeAvatar = (id: string) => write(SETTINGS_KEYS.avatar, id);

export const readHideCode = () => stored(SETTINGS_KEYS.hideCode) === "1";
export const writeHideCode = (hidden: boolean) => write(SETTINGS_KEYS.hideCode, hidden ? "1" : "0");
