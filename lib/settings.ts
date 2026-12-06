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
import {
  CLES_D_APPARENCE,
  DECOR_PAR_DEFAUT,
  type DecorId,
  estDecor,
  estFond,
  estTailleDeTexte,
  estTouche,
  FOND_PAR_DEFAUT,
  type FondId,
  estPolice,
  type PoliceId,
  type TailleDeTexte,
  TOUCHE_PAR_DEFAUT,
  type ToucheId,
} from "@/lib/apparence";
import { estSaignee, SAIGNEE_PAR_DEFAUT, type SaigneeId } from "@/lib/animations";
import { ARRIVEE_PAR_DEFAUT, type Arrivee, estArrivee } from "@/lib/arrivee";
import { type Rythme, rythmeRecevable } from "@/lib/solo/rythme";

export const SETTINGS_KEYS = {
  musicVolume: "duel-music-volume-full",
  fxEnabled: "duel-fx",
  fxVolume: "duel-fx-level",
  /** Masque le code du salon à l'écran, sans désactiver le bouton copier. */
  hideCode: "duel-hide-code",
  /** Cache les emotes des autres joueurs — voir emoteAMontrer, lib/figure/emotes.ts. */
  masquerEmotes: "duel-masquer-emotes",
  /** Vitesse à laquelle le projecteur déroule ses temps. */
  tempo: "duel-tempo",
  /** La dernière version dont on a ouvert le journal. Voir journalDejaVu. */
  journalVu: "duel-journal-vu",
  /** Le projecteur enchaîne ses cartes tout seul, sans qu'on ait à les relancer. */
  revealAuto: "duel-reveal-auto",
  /** L'enchaînement du projecteur du Multijoueur — voir readRevealMultiAuto. */
  revealMultiAuto: "multi-reveal-auto",
  /** Comment les éléments arrivent à l'écran — voir lib/arrivee.ts. */
  arrivee: "duel-arrivee",
  /** Comment la saignée se montre — voir lib/animations.ts. */
  saignee: "duel-saignee",
  /** Le temps de réponse et la lecture des séances d'entraînement — voir lib/solo/rythme.ts. */
  soloTemps: "duel-solo-temps",
  soloLecture: "duel-solo-lecture",
  /** L'énoncé paraît entier au lieu de s'écrire — voir readEnonceEntier. */
  enonceEntier: "duel-enonce-entier",
  /** Le fond, la touche de couleur et le décor — voir lib/apparence.ts, d'où viennent les clés. */
  ...CLES_D_APPARENCE,
} as const;

/** Les bruitages sont plus forts que la musique par défaut : des ponctuations brèves, pas un fond continu. */
export const SETTINGS_DEFAULTS = { musicVolume: 1, fxEnabled: true, fxVolume: 0.75, hideCode: false, masquerEmotes: false, revealAuto: false };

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

/**
 * Les écrans qui affichent un réglage, prévenus quand il change.
 *
 * Sans cela, un composant qui lit le stockage par `useReglage` ne verrait rien
 * bouger avant un rechargement — or l'écran Options écrit et affiche le même
 * réglage, à la même seconde.
 */
const abonnes = new Set<() => void>();

export function sAbonnerAuxReglages(prevenir: () => void): () => void {
  abonnes.add(prevenir);
  // `storage` ne prévient que les *autres* onglets : le nôtre est prévenu par
  // l'ensemble ci-dessus, l'autre par l'événement du navigateur.
  window.addEventListener("storage", prevenir);
  return () => {
    abonnes.delete(prevenir);
    window.removeEventListener("storage", prevenir);
  };
}

function write(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* même raison qu'au-dessus */
  }
  for (const prevenir of abonnes) prevenir();
}

/**
 * Un volume est une position de curseur entre 0 et 1 — hors de cet
 * intervalle, la valeur est ignorée.
 *
 * Zéro est une position valable : le rejeter revenait à remettre le son à
 * fond au rechargement chez qui l'avait coupé, ce qui est exactement le
 * contraire de ce qu'on avait demandé. D'où le test d'absence séparé —
 * `Number(null)` vaut 0, une clé jamais écrite ne doit pas passer pour un
 * silence choisi.
 */
function readVolume(key: string, fallback: number): number {
  const raw = stored(key);
  if (raw === null || raw.trim() === "") return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
}

/**
 * Émis à chaque écriture du volume de musique, pour que le lecteur déjà en
 * train de jouer s'aligne tout de suite.
 *
 * L'écran Options vit dans la même mise en page que la musique de menu : sans
 * cet avertissement, bouger le curseur ne s'entendait qu'au duel suivant.
 * `storage` n'aurait pas suffi — il ne prévient que les autres onglets.
 */
export const MUSIC_VOLUME_EVENT = "duel:music-volume";

export const readMusicVolume = () => readVolume(SETTINGS_KEYS.musicVolume, SETTINGS_DEFAULTS.musicVolume);
export const writeMusicVolume = (v: number) => {
  write(SETTINGS_KEYS.musicVolume, String(v));
  if (typeof window !== "undefined") window.dispatchEvent(new Event(MUSIC_VOLUME_EVENT));
};

export const readFxVolume = () => readVolume(SETTINGS_KEYS.fxVolume, SETTINGS_DEFAULTS.fxVolume);
export const writeFxVolume = (v: number) => write(SETTINGS_KEYS.fxVolume, String(v));

/** Seul "off" désactive : une clé absente vaut « activé », comme avant l'existence de ce réglage. */
export const readFxEnabled = () => stored(SETTINGS_KEYS.fxEnabled) !== "off";
export const writeFxEnabled = (on: boolean) => write(SETTINGS_KEYS.fxEnabled, on ? "on" : "off");

export const readHideCode = () => stored(SETTINGS_KEYS.hideCode) === "1";
export const writeHideCode = (hidden: boolean) => write(SETTINGS_KEYS.hideCode, hidden ? "1" : "0");

/**
 * Masquer les emotes des autres : une protection qu'on allume, éteinte par
 * défaut — sans elle, la salle réagit comme elle l'a toujours fait. Seul « 1 »
 * l'allume.
 */
export const readMasquerEmotes = () => stored(SETTINGS_KEYS.masquerEmotes) === "1";
export const writeMasquerEmotes = (masquer: boolean) => write(SETTINGS_KEYS.masquerEmotes, masquer ? "1" : "0");

/**
 * Le projecteur enchaîne-t-il ses cartes tout seul ?
 *
 * Réglage d'appareil, et retenu d'une partie à l'autre : qui le veut le veut
 * à chaque duel, et le redemander à chaque fois serait exactement le clic
 * qu'on cherche à supprimer.
 */
export const readRevealAuto = () => stored(SETTINGS_KEYS.revealAuto) === "1";
export const writeRevealAuto = (auto: boolean) => write(SETTINGS_KEYS.revealAuto, auto ? "1" : "0");

/**
 * Le projecteur du Multijoueur enchaîne-t-il tout seul chez son meneur ?
 *
 * OUI PAR DÉFAUT, à l'inverse du duel : il l'a toujours fait, sans bouton pour
 * l'arrêter, et le bouton « Auto » que Pierre a demandé le 10 octobre 2026 sert
 * à le couper — pas à changer ce que voit qui n'y touche pas. Une clé à part
 * pour la même raison.
 */
export const readRevealMultiAuto = () => stored(SETTINGS_KEYS.revealMultiAuto) !== "0";
export const writeRevealMultiAuto = (auto: boolean) => write(SETTINGS_KEYS.revealMultiAuto, auto ? "1" : "0");

/**
 * Le rythme du projecteur.
 *
 * Cinq temps d'environ deux secondes par question, c'est une minute et demie
 * de projecteur sur une partie de dix — confortable la première fois, long la
 * dixième. Le facteur multiplie toutes les durées : celles des temps, celle
 * de la course, celle du décompte qui s'écrit.
 *
 * Réglage d'appareil et non de partie, comme le volume. Les deux écrans
 * partagent le départ de chaque carte, pas la vitesse à laquelle ils la
 * déroulent : un joueur pressé arrive au bout avant l'autre et l'attend, et
 * tout le monde se retrouve à la carte suivante, que l'hôte déclenche. C'est
 * le prix d'un réglage personnel, et il est borné à une carte.
 */
export const TEMPOS = [
  { id: "pose", label: "Posé", facteur: 1.4 },
  { id: "normal", label: "Normal", facteur: 1 },
  { id: "rapide", label: "Rapide", facteur: 0.62 },
] as const;

export type Tempo = (typeof TEMPOS)[number]["id"];

/** Ce libellé est-il un rythme connu ? Une valeur venue de la base ou d'un appel fabriqué passe par ici. */
export const estTempo = (valeur: unknown): valeur is Tempo =>
  typeof valeur === "string" && TEMPOS.some((t) => t.id === valeur);

export const readTempo = (): Tempo => {
  const raw = stored(SETTINGS_KEYS.tempo);
  return estTempo(raw) ? raw : "normal";
};
export const writeTempo = (id: Tempo) => write(SETTINGS_KEYS.tempo, id);

/** Le multiplicateur de durée associé, avec repli sur 1 pour une valeur inconnue. */
export const facteurDeTempo = (id: Tempo): number => TEMPOS.find((t) => t.id === id)?.facteur ?? 1;

/**
 * Le journal a-t-il été ouvert depuis la dernière livraison ?
 *
 * On garde la VERSION lue et non un simple oui/non : à la livraison suivante,
 * un booléen resterait à « vu » et la pastille ne reviendrait jamais. La
 * version, elle, change à chaque fois — la comparaison suffit.
 *
 * Rendue par `useSyncExternalStore` côté menu : lire le stockage dans un état
 * initial casserait l'hydratation (voir lib/use-reglage.ts).
 */
export function journalDejaVu(): string | null {
  return stored(SETTINGS_KEYS.journalVu);
}

export function marquerJournalVu(version: string): void {
  if (journalDejaVu() === version) return;
  write(SETTINGS_KEYS.journalVu, version);
}

/**
 * L'animation d'arrivée choisie dans Options — voir lib/arrivee.ts. Une
 * valeur inconnue, ou l'ancienne clé absente, donne le posé.
 */
export const readArrivee = (): Arrivee => {
  const raw = stored(SETTINGS_KEYS.arrivee);
  return estArrivee(raw) ? raw : ARRIVEE_PAR_DEFAUT;
};
export const writeArrivee = (id: Arrivee) => write(SETTINGS_KEYS.arrivee, id);

/**
 * L'apparence choisie dans Options — voir lib/apparence.ts. Une valeur
 * inconnue, ou une clé absente, rend le défaut : bonbon nuit, or et violet,
 * friandises.
 */
export const readFond = (): FondId => {
  const raw = stored(SETTINGS_KEYS.fond);
  return estFond(raw) ? raw : FOND_PAR_DEFAUT;
};
export const writeFond = (id: FondId) => write(SETTINGS_KEYS.fond, id);

export const readTouche = (): ToucheId => {
  const raw = stored(SETTINGS_KEYS.touche);
  return estTouche(raw) ? raw : TOUCHE_PAR_DEFAUT;
};
export const writeTouche = (id: ToucheId) => write(SETTINGS_KEYS.touche, id);

export const readDecor = (): DecorId => {
  const raw = stored(SETTINGS_KEYS.decor);
  return estDecor(raw) ? raw : DECOR_PAR_DEFAUT;
};
export const writeDecor = (id: DecorId) => write(SETTINGS_KEYS.decor, id);

/**
 * L'habit de la saignée, choisi dans Options — voir lib/animations.ts. Une
 * valeur inconnue rend le défaut recommandé. (Le passage du Battle Royale se
 * choisissait ici aussi, jusqu'au 10 octobre 2026 : sa clé, « duel-passage »,
 * n'est plus lue.)
 */
export const readSaignee = (): SaigneeId => {
  const raw = stored(SETTINGS_KEYS.saignee);
  return estSaignee(raw) ? raw : SAIGNEE_PAR_DEFAUT;
};
export const writeSaignee = (id: SaigneeId) => write(SETTINGS_KEYS.saignee, id);

/**
 * Le rythme des séances d'entraînement, choisi à leur création et retenu pour
 * la suivante — y compris celles qu'on ouvre en rejouant des questions de
 * l'Historique. Une valeur inconnue rend le rythme d'avant.
 */
export const readRythmeSolo = (): Rythme => {
  // Rien de stocké reste rien : Number(null) vaudrait zéro, qui veut dire « sans limite ».
  const nombre = (cle: string) => {
    const v = stored(cle);
    return v === null || v === "" ? undefined : Number(v);
  };
  const lu = rythmeRecevable({ tempsDeReponse: nombre(SETTINGS_KEYS.soloTemps), lecture: nombre(SETTINGS_KEYS.soloLecture) });
  // Le même objet tant que rien ne change : `useReglage` compare les lectures
  // par identité, et un objet neuf à chaque lecture le ferait boucler.
  if (dernierRythme.tempsDeReponse !== lu.tempsDeReponse || dernierRythme.lecture !== lu.lecture) dernierRythme = lu;
  return dernierRythme;
};
let dernierRythme: Rythme = rythmeRecevable(undefined);
export const writeRythmeSolo = (r: Rythme) => {
  write(SETTINGS_KEYS.soloTemps, String(r.tempsDeReponse));
  write(SETTINGS_KEYS.soloLecture, String(r.lecture));
};

/**
 * La taille du texte, en pour cent — voir TAILLES_DE_TEXTE dans
 * lib/apparence.ts. Une valeur inconnue rend la taille d'origine.
 */
export const readTailleDeTexte = (): TailleDeTexte => {
  const lu = Number(stored(SETTINGS_KEYS.texte));
  return estTailleDeTexte(lu) ? lu : 100;
};
export const writeTailleDeTexte = (t: TailleDeTexte) => write(SETTINGS_KEYS.texte, String(t));

/** « Réduire les animations », dans les Options — voir lib/a11y/mouvement.ts. */
export const readMouvementReduit = () => stored(SETTINGS_KEYS.mouvement) === "reduit";
export const writeMouvementReduit = (reduit: boolean) => write(SETTINGS_KEYS.mouvement, reduit ? "reduit" : "normal");

/**
 * La police du texte, dans les Options › Accessibilité — voir POLICES dans
 * lib/apparence.ts. Une clé absente ou inconnue garde celle d'origine ;
 * « lisible », la valeur d'avant Luciole, reste Atkinson.
 */
export const readPolice = (): PoliceId => {
  const v = stored(SETTINGS_KEYS.police);
  return estPolice(v) ? v : "origine";
};
export const writePolice = (id: PoliceId) => write(SETTINGS_KEYS.police, id);

/**
 * « Énoncé affiché d'un coup », dans les Options › Accessibilité : la
 * question paraît entière au lieu de s'écrire lettre à lettre
 * (components/quiz/reveal/machine-a-ecrire.tsx). Seul l'affichage change —
 * le temps de lecture et le départ du chrono restent ceux de la partie, les
 * mêmes pour toute la table.
 */
export const readEnonceEntier = () => stored(SETTINGS_KEYS.enonceEntier) === "1";
export const writeEnonceEntier = (entier: boolean) => write(SETTINGS_KEYS.enonceEntier, entier ? "1" : "0");
