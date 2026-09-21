import { formatSeconds } from "@/components/quiz/reveal/format";
import type { RevealMood } from "@/lib/duel/reveal-script";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";

/** Colour and background the script's mood asks for. */
export const MOOD: Record<RevealMood, { tone: string; wash: string }> = {
  normal: { tone: "var(--candy-gold)", wash: "transparent" },
  muted: { tone: "var(--muted-foreground)", wash: "transparent" },
  duel: { tone: "var(--candy-p1)", wash: "color-mix(in srgb, var(--candy-p1) 7%, transparent)" },
  fall: { tone: "var(--candy-lose)", wash: "color-mix(in srgb, var(--candy-lose) 8%, transparent)" },
  luck: { tone: "var(--candy-win)", wash: "color-mix(in srgb, var(--candy-win) 8%, transparent)" },
  swing: { tone: "var(--candy-magic)", wash: "color-mix(in srgb, var(--candy-magic) 9%, transparent)" },
};

/**
 * La teinte de la scène à cet instant — transparente tant que le verdict
 * n'est pas tombé.
 *
 * L'ambiance d'une carte vient de son scénario, et le scénario se déduit du
 * résultat : rouge quand un pari a échoué, vert quand les deux ont eu de la
 * chance, violet sur un renversement. Peinte dès l'ouverture, elle donnait la
 * couleur de la question avant qu'on ait lu l'énoncé — le projecteur
 * annonçait sa fin sur son premier temps.
 *
 * C'est la première des règles qu'on s'est données : rien de ce qui découle
 * du résultat ne paraît avant le résultat. Le nom du temps fort obéissait
 * déjà à la même, et les macarons par leur contexte (voir lib/reveal/contexte.ts).
 *
 * La couche porte une transition de 700 ms : la teinte ne s'allume donc pas
 * d'un coup au verdict, elle monte avec lui.
 */
export function teinteDeLaScene(mood: RevealMood, verdictDonne: boolean): string {
  return verdictDonne ? MOOD[mood].wash : "transparent";
}

/**
 * Ce que le jeu dit quand les deux ont deviné juste. Plusieurs formules,
 * pour que le sticker ne se répète pas d'une partie à l'autre.
 */
const LUCK_LINES = [
  { title: "Cul béni", subtitle: "Deux fois au hasard, deux fois juste." },
  { title: "Sacrée veine", subtitle: "Personne ne savait. Tout le monde a bon." },
  { title: "Cul bordé de nouilles", subtitle: "Le hasard vous doit une fière chandelle." },
];

/**
 * Tire une variante à partir d'une chaîne plutôt qu'au hasard.
 *
 * Math.random() donnerait deux formules différentes sur les deux écrans, qui
 * regardent pourtant le même sticker au même instant. L'identifiant de la
 * question sert donc de graine : même question, même phrase, des deux côtés.
 */
function pickFor<T>(seed: string, options: T[]): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return options[Math.abs(h) % options.length];
}

/**
 * The headline for a script, if it earns one.
 *
 * `joker` marks the reversals — a claim that turned on the person who made
 * it. It's the only place the card gets the emblem, which is what keeps the
 * emblem meaning something.
 */
export function titleFor(
  id: string,
  me: string,
  them: string,
  mineOk: boolean | null,
  theirsOk: boolean | null,
  myMs: number | null,
  theirMs: number | null,
  afterMine: number,
  afterTheirs: number,
  myRank: number,
  theirRank: number,
  seed: string,
): { title: string; subtitle: string; tone: string; joker: boolean; cote?: "mien" | "sien" } | null {
  const gap = myMs !== null && theirMs !== null ? Math.abs(myMs - theirMs) : null;

  switch (id) {
    case "desert":
      return { title: "Personne", subtitle: "Ni d'un côté, ni de l'autre. On passe.", tone: "var(--muted-foreground)", joker: false };
    case "desert-2":
      return { title: "Personne", subtitle: "Deux réponses, deux fois à côté.", tone: "var(--muted-foreground)", joker: false };
    case "silence":
      // Personne n'a rien tenté. C'est devenu le cas le plus coûteux du
      // barème : se taire ne rapporte plus rien, et le chrono continue de
      // prendre sur ce qu'on a.
      return { title: "Le silence", subtitle: "Personne n'a tenté. La question passe, et elle coûte.", tone: "var(--muted-foreground)", joker: false };
    case "forfait": {
      const absent = mineOk === null ? me : them;
      return { title: "Forfait", subtitle: `${absent} a laissé filer.`, tone: "var(--candy-lose)", joker: false };
    }
    case "double-faute":
      return { title: "Double faute", subtitle: "Belle assurance de part et d'autre. Et deux fois à côté.", tone: "var(--candy-lose)", joker: true };
    case "aucun-ne-cede":
      return {
        title: "Personne ne cède",
        subtitle: gap !== null ? `${formatSeconds(gap)} pour départager.` : "Le chrono tranche.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    case "extremes": {
      if (mineOk === theirsOk) {
        return mineOk
          ? { title: "Même résultat", subtitle: "Un savoir d'un côté, une intuition de l'autre.", tone: "var(--candy-p1)", joker: false }
          : { title: "Personne", subtitle: "Ni le doute, ni la certitude.", tone: "var(--muted-foreground)", joker: false };
      }
      // Celui qui doutait a-t-il eu raison ? C'est le retournement le plus net
      // du jeu, et le seul autre à mériter le joker.
      const iDoubted = myRank < theirRank;
      const doubterWon = iDoubted ? mineOk === true : theirsOk === true;
      return doubterWon
        ? { title: "Humiliation", subtitle: "Le doute avait raison contre la certitude.", tone: "var(--candy-magic)", joker: true }
        : { title: "Sans trembler", subtitle: "Annoncé les yeux fermés, et tenu.", tone: "var(--candy-win)", joker: false };
    }
    case "pari-perdu": {
      const loser = mineOk === false ? me : them;
      // Le sticker se colle du côté de celui qui a perdu son pari : mes colonnes
      // sont à gauche, celles de l'adversaire à droite.
      return { title: "Pari perdu", subtitle: `${loser} l'annonçait. Raté.`, tone: "var(--candy-lose)", joker: true, cote: mineOk === false ? "mien" : "sien" };
    }
    case "la-chatte": {
      const line = pickFor(seed, LUCK_LINES);
      return { ...line, tone: "var(--candy-win)", joker: true };
    }
    case "meme-mise": {
      const opt = CONFIDENCE_OPTIONS[myRank];
      return {
        title: "Même mise",
        subtitle: opt ? `${opt.emoji} ${opt.label}, pour les deux.` : "Les deux annoncent pareil.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    }
    case "photo-finish-2":
      return {
        title: "Photo-finish",
        subtitle: "Même seconde, même mise. Rien ne les sépare.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    case "photo-finish":
      return {
        title: "Photo-finish",
        subtitle: gap !== null ? `${formatSeconds(gap)} d'écart. Rien ne les sépare.` : "Rien ne les sépare.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    case "depassement": {
      const ahead = afterMine > afterTheirs ? me : them;
      const margin = Math.abs(afterMine - afterTheirs);
      return {
        title: `${ahead} passe devant`,
        subtitle: `${margin} point${margin > 1 ? "s" : ""} d'avance.`,
        tone: "var(--candy-magic)",
        joker: false,
      };
    }
    case "verdict": {
      if (afterMine === afterTheirs) return { title: "Égalité", subtitle: "Tout est à refaire.", tone: "var(--candy-gold)", joker: false };
      const winner = afterMine > afterTheirs ? me : them;
      const margin = Math.abs(afterMine - afterTheirs);
      return {
        title: `${winner} l'emporte`,
        subtitle: `${margin} point${margin > 1 ? "s" : ""} d'écart.`,
        tone: "var(--candy-gold)",
        joker: false,
      };
    }
    default:
      return null;
  }
}
