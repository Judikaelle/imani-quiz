"use client";

import { amplitudeFor } from "@/lib/audio";
import { readFxEnabled, readFxVolume, readMasquerEmotes } from "@/lib/settings";

/**
 * Le son des emotes : un par emote, synthétisé, sans fichier — comme les sons
 * des dessins (lib/dessins/sons.ts), dont on reprend la mécanique : un seul
 * contexte audio, une sortie dosée par « Effets sonores » (`duel-fx`), leur
 * volume et le volume principal.
 *
 * Chaque son dit l'emote plutôt qu'il ne décore : le pétard et les grelots de
 * 🎉, les « ha » qui dégringolent de 😂, la sirène qui tombe de 😱, le
 * trombone triste de 😭… Les phrases empruntent le son de la réaction qui leur
 * ressemble — « Bravo ! » applaudit, « Oups… » fait boing.
 *
 * MON emote sonne toujours, pleine. Celles des autres plus bas, et une seule
 * par ECART_ENTRE_DEUX_EMOTES_MS : à cinquante, une salle qui réagit au même
 * moment ferait un vacarme, pas une ambiance.
 */

export const ECART_ENTRE_DEUX_EMOTES_MS = 220;
/** Le niveau de la synthèse avant les réglages du joueur, et celui des autres. */
const NIVEAU = 0.5;
const NIVEAU_DES_AUTRES = 0.45;

type Recette = (a: AudioContext, s: GainNode, t: number) => void;

let audio: AudioContext | null = null;
let sortie: GainNode | null = null;
let bruit: AudioBuffer | null = null;

function eveiller(): AudioContext | null {
  try {
    if (!audio) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
      sortie = audio.createGain();
      sortie.connect(audio.destination);
      bruit = audio.createBuffer(1, Math.round(audio.sampleRate * 1), audio.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}

function enveloppe(g: GainNode, t: number, attaque: number, chute: number, vol: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + chute);
}

/** Une note : un oscillateur qui glisse de f0 à f1, dans son enveloppe. */
function note(a: AudioContext, s: AudioNode, t: number, type: OscillatorType, f0: number, f1: number, duree: number, vol: number) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + duree);
  enveloppe(g, t, Math.min(0.012, duree * 0.2), duree, vol);
  o.connect(g).connect(s);
  o.start(t);
  o.stop(t + duree + 0.05);
  return o;
}

/** Un souffle de bruit filtré, dont le filtre glisse de f0 à f1. */
function souffle(a: AudioContext, s: AudioNode, t: number, duree: number, filtre: BiquadFilterType, f0: number, f1: number, vol: number, q = 1) {
  if (!bruit) return;
  const src = a.createBufferSource();
  const fl = a.createBiquadFilter();
  const g = a.createGain();
  src.buffer = bruit;
  fl.type = filtre;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t);
  fl.frequency.exponentialRampToValueAtTime(f1, t + duree);
  enveloppe(g, t, Math.min(0.01, duree * 0.15), duree, vol);
  src.connect(fl).connect(g).connect(s);
  src.start(t, Math.random() * 0.5);
  src.stop(t + duree + 0.05);
}

const fete: Recette = (a, s, t) => {
  // Le pétard, puis des grelots qui montent.
  souffle(a, s, t, 0.12, "bandpass", 1800, 600, 0.5, 0.8);
  [784, 988, 1175, 1568].forEach((f, i) => note(a, s, t + 0.08 + i * 0.06, "triangle", f, f, 0.18, 0.13));
};
const rire: Recette = (a, s, t) => {
  // « Ha-ha-ha-ha » : quatre éclats qui dégringolent, chacun en petite vague.
  [560, 500, 450, 400].forEach((f, i) => note(a, s, t + i * 0.11, "square", f * 1.12, f, 0.08, 0.06));
};
const feu: Recette = (a, s, t) => {
  // Une flamme qui prend : un souffle qui monte, et ses crépitements.
  souffle(a, s, t, 0.55, "bandpass", 300, 2400, 0.32, 1.4);
  for (let i = 0; i < 5; i++) souffle(a, s, t + 0.08 + Math.random() * 0.35, 0.02, "highpass", 3000, 3000, 0.25);
};
const panique: Recette = (a, s, t) => {
  // La sirène qui tombe, avec son tremblement.
  const o = note(a, s, t, "sawtooth", 1100, 320, 0.5, 0.07);
  const lfo = a.createOscillator();
  const prof = a.createGain();
  lfo.frequency.value = 14;
  prof.gain.value = 40;
  lfo.connect(prof).connect(o.frequency);
  lfo.start(t);
  lfo.stop(t + 0.55);
};
const frime: Recette = (a, s, t) => {
  // Trois éclats de lumière, très hauts.
  [2093, 2637, 3136].forEach((f, i) => note(a, s, t + i * 0.07, "sine", f, f, 0.35, 0.07));
};
const pense: Recette = (a, s, t) => {
  // « Hmm… » : une note grave qui ondule et hésite à remonter.
  const o = note(a, s, t, "triangle", 196, 233, 0.6, 0.16);
  const lfo = a.createOscillator();
  const prof = a.createGain();
  lfo.frequency.value = 6;
  prof.gain.value = 6;
  lfo.connect(prof).connect(o.frequency);
  lfo.start(t);
  lfo.stop(t + 0.65);
};
const bravo: Recette = (a, s, t) => {
  // Des applaudissements : quatre claquements de bruit, pas tout à fait réguliers.
  [0, 0.11, 0.2, 0.32].forEach((d) => souffle(a, s, t + d + Math.random() * 0.02, 0.06, "bandpass", 1600, 1200, 0.45, 1.2));
};
const cache: Recette = (a, s, t) => {
  // 🙈 : un « bloup » timide, deux notes qui montent sur la pointe des pieds.
  note(a, s, t, "sine", 420, 620, 0.12, 0.16);
  note(a, s, t + 0.13, "sine", 620, 880, 0.14, 0.12);
};
const larmes: Recette = (a, s, t) => {
  // Le trombone triste : trois notes qui tombent, la dernière qui traîne.
  [
    [392, 0],
    [370, 0.22],
    [349, 0.44],
  ].forEach(([f, d]) => note(a, s, t + d, "sawtooth", f, f * 0.98, 0.2, 0.05));
  const o = note(a, s, t + 0.66, "sawtooth", 330, 300, 0.6, 0.06);
  const lfo = a.createOscillator();
  const prof = a.createGain();
  lfo.frequency.value = 5;
  prof.gain.value = 9;
  lfo.connect(prof).connect(o.frequency);
  lfo.start(t + 0.66);
  lfo.stop(t + 1.3);
};
const gg: Recette = (a, s, t) => {
  // Deux notes franches, la quinte : bien joué, on se serre la main.
  note(a, s, t, "triangle", 784, 784, 0.16, 0.16);
  note(a, s, t + 0.14, "triangle", 1175, 1175, 0.32, 0.16);
};
const eureka: Recette = (a, s, t) => {
  // « Je le savais ! » : un ding de clochette.
  for (const [f, v] of [
    [1319, 0.15],
    [2637, 0.05],
    [3951, 0.02],
  ])
    note(a, s, t, "sine", f, f, 0.8, v);
};
const ouf: Recette = (a, s, t) => {
  // Un soupir de soulagement : un souffle qui redescend.
  souffle(a, s, t, 0.45, "lowpass", 1800, 300, 0.28);
};
const oups: Recette = (a, s, t) => {
  // Le boing d'une chute pas bien grave.
  const o = note(a, s, t, "sine", 520, 180, 0.35, 0.18);
  const lfo = a.createOscillator();
  const prof = a.createGain();
  lfo.frequency.value = 18;
  prof.gain.value = 30;
  lfo.connect(prof).connect(o.frequency);
  lfo.start(t);
  lfo.stop(t + 0.4);
};

/** Le son de chaque emote, par son texte — les phrases empruntent celui d'une réaction. */
const RECETTES: Record<string, Recette> = {
  "🎉": fete,
  "😂": rire,
  "🔥": feu,
  "😱": panique,
  "😎": frime,
  "🤔": pense,
  "👏": bravo,
  "🙈": cache,
  "😭": larmes,
  GG: gg,
  "Bravo !": bravo,
  "Bien joué !": gg,
  "Je le savais !": eureka,
  "Hmm…": pense,
  "Allez !": feu,
  "Ouf !": ouf,
  "Oups…": oups,
  "Trop dur": larmes,
  "Facile !": frime,
};

/** Une emote a-t-elle son son ? (Le test du catalogue le demande à chacune.) */
export function aUnSon(texte: string): boolean {
  return texte in RECETTES;
}

let dernierDesAutres = -Infinity;

/**
 * Fait sonner une emote, si les effets sont allumés. `moi` : la mienne, pleine
 * et toujours ; sinon plus bas, et pas plus d'une toutes les 220 ms — et
 * jamais quand « Masquer les emotes des autres » est allumé. Les écrans les
 * filtrent déjà en amont (emoteAMontrer) ; ceci garde le son si l'un d'eux
 * l'oubliait.
 */
export function sonnerEmote(texte: string, moi: boolean): void {
  const recette = RECETTES[texte];
  if (!recette || !readFxEnabled()) return;
  if (!moi && readMasquerEmotes()) return;
  if (!moi) {
    const maintenant = performance.now();
    if (maintenant - dernierDesAutres < ECART_ENTRE_DEUX_EMOTES_MS) return;
    dernierDesAutres = maintenant;
  }
  const a = eveiller();
  if (!a || !sortie) return;
  try {
    // Un nœud de gain par son : le mien et ceux des autres n'ont pas le même niveau.
    const g = a.createGain();
    g.gain.value = (moi ? 1 : NIVEAU_DES_AUTRES) * NIVEAU * amplitudeFor(readFxVolume());
    g.connect(sortie);
    recette(a, g, a.currentTime + 0.02);
    setTimeout(() => g.disconnect(), 2000);
  } catch {
    /* un son perdu ne vaut pas une partie cassée */
  }
}
