import type { DuelSound } from "@/components/quiz/duel-sounds";
import { type Confidence, CONFIDENCE_RANK } from "@/lib/quiz/confidence";

/**
 * What is on screen at a given moment of a question's reveal.
 *
 * Everything is monotonic — a beat only ever adds — so the visible set is the
 * union of every step up to the current one. That keeps a step's declaration
 * to the one or two things it introduces.
 */
export interface RevealShown {
  question: boolean;
  /** The certainty each player declared, revealed one side at a time or together. */
  stakeA: boolean;
  stakeB: boolean;
  /** What each actually answered. */
  bubbleA: boolean;
  bubbleB: boolean;
  /** The correct answer, and with it the red/green verdict on the bubbles. */
  answer: boolean;
  /** Points, their breakdown, and the scoreboard moving. */
  points: boolean;
  /** The "when did you answer" timeline — only where the clock is the story. */
  timeline: boolean;
  /** The score curve surfacing mid-reveal, not just at the end. */
  chart: boolean;
}

export interface RevealStep {
  ms: number;
  add: Partial<RevealShown>;
  /** Fired once, on entering this step. */
  sound?: { name: DuelSound; gain?: number };
}

export type RevealMood = "normal" | "muted" | "duel" | "fall" | "luck" | "swing";

export interface RevealScript {
  id: string;
  /** Shown to the players — it names what kind of question this turned out to be. */
  label: string;
  mood: RevealMood;
  steps: RevealStep[];
  /** Index into `steps` after which the title card fires, or null for no card. */
  stingerAfter: number | null;
  /** La dernière question du duel s'annonce, sur son premier temps. */
  lastCall?: boolean;
  totalMs: number;
}

/** `side` A is always the viewer; B is the opponent. */
export interface RevealFacts {
  stakeA: Confidence | null;
  stakeB: Confidence | null;
  correctA: boolean | null;
  correctB: boolean | null;
  msA: number | null;
  msB: number | null;
  /** Did the standings change hands on this question? */
  leadChanged: boolean;
  /** Last question of the duel. */
  last: boolean;
}

const rank = (c: Confidence | null) => (c ? CONFIDENCE_RANK[c] : -1);

function build(id: string, label: string, mood: RevealMood, steps: RevealStep[], stingerAfter: number | null): RevealScript {
  return { id, label, mood, steps, stingerAfter, totalMs: steps.reduce((n, s) => n + s.ms, 0) };
}

/**
 * La courbe termine la DERNIÈRE question, et elle seule.
 *
 * Elle closait chaque question, ce qui lui donnait la moitié de l'écran pour
 * deux points sur dix questions, et forçait la scène à lui réserver une place
 * dont elle n'avait presque jamais l'usage. C'est un résumé : il n'a de sens
 * qu'une fois toutes les questions passées, et il a alors la place de
 * s'afficher pour de bon.
 *
 * Appliqué après coup plutôt que dans chaque scénario : les branches
 * s'arrêtent dès qu'elles reconnaissent leur cas, et n'ont pas à se soucier
 * chacune de poser ce dernier temps.
 */
function withChartStep(script: RevealScript, last: boolean): RevealScript {
  if (!last || script.steps.some((s) => s.add.chart)) return script;
  const steps: RevealStep[] = [...script.steps, { ms: 4200, add: { chart: true }, sound: { name: "rollup" } }];
  return { ...script, steps, totalMs: steps.reduce((n, s) => n + s.ms, 0) };
}

/**
 * La frise des temps, dès que les deux ont juste.
 *
 * C'est le seul cas où le chrono décide quelque chose : le point de vitesse
 * ne tombe que là. Deux scénarios la posaient déjà — aucun ne cède, le duel
 * serré — mais les autres laissaient ce point apparaître dans le décompte
 * sans qu'on ait vu d'où il venait. Elle est donc ajoutée ici plutôt que dans
 * chaque branche : les branches s'arrêtent dès qu'elles reconnaissent leur
 * cas, et n'ont pas à se souvenir d'une règle qui vaut pour toutes.
 *
 * Elle se glisse juste avant le décompte des points, qu'elle explique.
 */
function withTimelineStep(script: RevealScript, bothRight: boolean): RevealScript {
  if (!bothRight || script.steps.some((s) => s.add.timeline)) return script;
  const avant = script.steps.findIndex((s) => s.add.points);
  if (avant === -1) return script;
  const steps = [...script.steps];
  // Long, parce que c'est une course : les deux coureurs partent ensemble et
  // chacun s'arrête à son temps de réponse. Deux secondes et demie ne
  // laissaient voir qu'un résultat ; il faut le temps de croire à l'autre.
  steps.splice(avant, 0, { ms: 5400, add: { timeline: true }, sound: { name: "tick" } });
  return { ...script, steps, totalMs: steps.reduce((n, s) => n + s.ms, 0) };
}

/**
 * « Dernière question ! », annoncé avant la dernière.
 *
 * Un temps muet en tête du scénario, le temps que le carton passe : sans lui
 * il se poserait par-dessus l'énoncé en train de s'écrire, et on lirait deux
 * choses à la fois. Le carton n'ajoute rien à l'écran — c'est un silence, et
 * c'est ce qui lui donne son poids.
 *
 * `stingerAfter` désigne un rang dans les temps : le décaler d'un cran est le
 * prix d'un temps ajouté en tête, et l'oublier ferait tomber le carton du
 * scénario une case trop tôt.
 */
function withLastCallStep(script: RevealScript, last: boolean): RevealScript {
  if (!last) return script;
  const steps: RevealStep[] = [{ ms: 2400, add: {} }, ...script.steps];
  return {
    ...script,
    steps,
    lastCall: true,
    stingerAfter: script.stingerAfter === null ? null : script.stingerAfter + 1,
    totalMs: steps.reduce((n, s) => n + s.ms, 0),
  };
}

/**
 * Chooses how this question gets told.
 *
 * The seven beats used to run in the same order at the same pace whatever had
 * happened, so a question both players missed took as long as one that turned
 * the duel around. Each script below redistributes order, duration and
 * emphasis; the mood is a hint the component uses for colour and motion.
 *
 * Derived only from facts both clients already have, so both compute the same
 * script without anything extra crossing the wire.
 */
export function revealScript(f: RevealFacts): RevealScript {
  const bothRight = f.correctA === true && f.correctB === true;
  const neitherRight = f.correctA === false && f.correctB === false;
  const gap = f.msA !== null && f.msB !== null ? Math.abs(f.msA - f.msB) : null;
  const rA = rank(f.stakeA);
  const rB = rank(f.stakeB);

  const question: RevealStep = { ms: 6200, add: { question: true }, sound: { name: "next" } };
  // Une série qui se poursuit sonne autrement qu'un point isolé.
  const onARun = (f.correctA === true || f.correctB === true) && (rA >= 2 || rB >= 2);
  const pointsSound: DuelSound = onARun ? "sparkle" : "coin";

  /** Chaque branche se termine par là ; seule la dernière question y gagne la courbe. */
  // L'ordre compte : le carton d'annonce s'ajoute en tête, donc en dernier —
  // les deux autres se placent par rapport à des rangs qu'il décale.
  const finish = (script: RevealScript) =>
    withLastCallStep(withChartStep(withTimelineStep(script, bothRight), f.last), f.last);

  // --- Le désert : personne n'a trouvé. Quatre temps au lieu de sept.
  // C'est le script qui protège le rythme de tous les autres : un échec
  // partagé n'a pas de récit, il n'a pas à durer.
  if (neitherRight) {
    // Deux joueurs qui s'avançaient et se trompent tous les deux, ce n'est
    // pas le même désert qu'un double haussement d'épaules.
    const bothBold = rA >= 3 && rB >= 3;
    return finish(build(
      bothBold ? "double-faute" : "desert",
      bothBold ? "Double faute" : "Le désert",
      bothBold ? "fall" : "muted",
      [
        { ms: 4200, add: { question: true }, sound: { name: "next" } },
        { ms: 1600, add: { stakeA: true, stakeB: true, bubbleA: true, bubbleB: true } },
        { ms: 2200, add: { answer: true }, sound: { name: bothBold ? "fail" : "wrong", gain: 0.8 } },
        { ms: 1400, add: { points: true } },
      ],
      2,
    ));
  }

  // --- Le pari perdu : l'un s'est avancé et s'est trompé. Le temps se
  // suspend sur lui — sa carte reste seule à l'écran, puis s'effondre.
  const boldWrong = (rA >= 3 && f.correctA === false && f.correctB) || (rB >= 3 && f.correctB === false && f.correctA);
  if (boldWrong) {
    const boldIsA = rA >= 3 && f.correctA === false;
    return finish(build(
      "pari-perdu",
      "Le pari perdu",
      "fall",
      [
        question,
        { ms: 3000, add: boldIsA ? { stakeA: true } : { stakeB: true }, sound: { name: "boing" } },
        { ms: 1800, add: boldIsA ? { bubbleA: true } : { bubbleB: true } },
        { ms: 2400, add: { answer: true }, sound: { name: "fail" } },
        { ms: 2000, add: boldIsA ? { stakeB: true, bubbleB: true } : { stakeA: true, bubbleA: true }, sound: { name: "right", gain: 0.8 } },
        { ms: 1900, add: { points: true }, sound: { name: pointsSound } },
      ],
      3,
    ));
  }

  // --- Les extrêmes : l'un annonce au hasard, l'autre les yeux fermés. La
  // paire la plus parlante de l'échelle, quel que soit le résultat — on
  // dévoile donc les deux annonces avant tout, l'une après l'autre.
  if (Math.abs(rA - rB) >= 3 && rA >= 0 && rB >= 0) {
    return finish(build(
      "extremes",
      "Tout les oppose",
      "swing",
      [
        question,
        { ms: 2400, add: rA > rB ? { stakeA: true } : { stakeB: true }, sound: { name: "boing" } },
        { ms: 2400, add: rA > rB ? { stakeB: true } : { stakeA: true }, sound: { name: "boing" } },
        { ms: 1800, add: { bubbleA: true, bubbleB: true } },
        { ms: 2200, add: { answer: true }, sound: { name: bothRight || f.correctA || f.correctB ? "right" : "wrong" } },
        { ms: 1800, add: { points: true }, sound: { name: pointsSound } },
      ],
      4,
    ));
  }

  // --- Aucun ne cède : les deux se sont avancés et les deux ont tenu. Le
  // chrono est alors la seule chose qui reste à départager.
  if (bothRight && rA >= 3 && rB >= 3) {
    return finish(build(
      "aucun-ne-cede",
      "Aucun ne cède",
      "duel",
      [
        question,
        { ms: 2200, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
        { ms: 1800, add: { bubbleA: true, bubbleB: true } },
        { ms: 2200, add: { answer: true }, sound: { name: "right" } },
        { ms: 2800, add: { timeline: true }, sound: { name: "tick" } },
        { ms: 1800, add: { points: true }, sound: { name: pointsSound } },
      ],
      3,
    ));
  }

  // --- La chatte : les deux au hasard, les deux justes. Les dés roulent.
  if (bothRight && rA <= 1 && rB <= 1) {
    return finish(build(
      "la-chatte",
      "La chatte",
      "luck",
      [
        question,
        { ms: 2600, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
        { ms: 1800, add: { bubbleA: true, bubbleB: true } },
        { ms: 2400, add: { answer: true }, sound: { name: "right" } },
        { ms: 2000, add: { points: true }, sound: { name: pointsSound } },
      ],
      3,
    ));
  }

  // --- Le duel serré : les deux ont bon à moins d'une seconde. Tout arrive
  // en miroir, rien ne les départage jusqu'à la frise des temps.
  if (bothRight && gap !== null && gap < 1000) {
    return finish(build(
      "photo-finish",
      "Le duel serré",
      "duel",
      [
        question,
        { ms: 2200, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
        { ms: 1900, add: { bubbleA: true, bubbleB: true } },
        { ms: 2200, add: { answer: true }, sound: { name: "right" } },
        { ms: 3000, add: { timeline: true }, sound: { name: "tick" } },
        { ms: 1900, add: { points: true }, sound: { name: pointsSound } },
      ],
      3,
    ));
  }

  // --- Même mise : les deux ont annoncé exactement le même niveau de
  // certitude. Vérifié après les six scénarios ci-dessus — plusieurs
  // d'entre eux (aucun-ne-cède, la chatte) sont eux-mêmes souvent des mises
  // égales et ont un récit plus riche à raconter que la simple coïncidence.
  // Les deux mises tombent dans le même temps, pas l'une après l'autre comme
  // le déroulé ordinaire : c'est ce qui rend visible d'un coup qu'elles sont
  // identiques plutôt que de le laisser se remarquer en passant.
  const confidenceTie = rA === rB && rA >= 0;
  if (confidenceTie) {
    return finish(build(
      "meme-mise",
      "Même mise",
      "duel",
      [
        question,
        { ms: 2600, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
        { ms: 1800, add: { bubbleA: true, bubbleB: true } },
        { ms: 2200, add: { answer: true }, sound: { name: bothRight || f.correctA || f.correctB ? "right" : "wrong" } },
        { ms: 1800, add: { points: true }, sound: { name: pointsSound } },
      ],
      1,
    ));
  }

  // --- Le dépassement : la tête change. Seul script qui *ajoute* un temps —
  // le graphe, normalement réservé à la fin, surgit pour dessiner le
  // croisement, puis se replie.
  if (f.leadChanged || f.last) {
    return finish(build(
      f.last ? "verdict" : "depassement",
      f.last ? "La dernière" : "Le dépassement",
      "swing",
      [
        question,
        { ms: 2600, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
        { ms: 2200, add: { bubbleA: true, bubbleB: true } },
        { ms: 2000, add: { answer: true }, sound: { name: bothRight || f.correctA ? "right" : "wrong" } },
        { ms: 1800, add: { points: true }, sound: { name: pointsSound } },
        { ms: 3200, add: { chart: true }, sound: { name: "cheer" } },
      ],
      4,
    ));
  }

  // --- Le déroulé ordinaire.
  //
  // Les deux annonces tombent ensemble, les deux réponses aussi. Elles se
  // dévoilaient une par une, ce qui faisait sept temps pour une question sans
  // histoire particulière : sur dix questions, on passait son temps à relancer
  // sans que le découpage dise quoi que ce soit. Les scénarios qui *racontent*
  // une asymétrie — le pari perdu, les extrêmes — gardent la leur : chez eux,
  // l'ordre est le récit.
  return finish(build(
    "standard",
    "",
    "normal",
    [
      question,
      { ms: 2600, add: { stakeA: true, stakeB: true }, sound: { name: "boing" } },
      { ms: 2200, add: { bubbleA: true, bubbleB: true } },
      { ms: 2000, add: { answer: true }, sound: { name: f.correctA || f.correctB ? "right" : "wrong" } },
      { ms: 1800, add: { points: true }, sound: { name: pointsSound } },
    ],
    3,
  ));
}

/** Cumulative start time of each step, plus one past the end. */
export function stepBoundaries(script: RevealScript): number[] {
  const out = [0];
  for (const s of script.steps) out.push(out[out.length - 1] + s.ms);
  return out;
}

/** Which step is running at `elapsedMs`, clamped to the last one. */
export function stepAt(script: RevealScript, elapsedMs: number): number {
  const at = stepBoundaries(script);
  let i = 0;
  while (i < script.steps.length - 1 && elapsedMs >= at[i + 1]) i++;
  return i;
}

/** Everything introduced up to and including `index`. */
export function shownAt(script: RevealScript, index: number): RevealShown {
  const shown: RevealShown = {
    question: false,
    stakeA: false,
    stakeB: false,
    bubbleA: false,
    bubbleB: false,
    answer: false,
    points: false,
    timeline: false,
    chart: false,
  };
  for (let i = 0; i <= index && i < script.steps.length; i++) Object.assign(shown, script.steps[i].add);
  return shown;
}

/**
 * The five on-screen "chapters" a reveal moves through — question,
 * confiance, réponse, tableau, graphe. Every script above orders its steps
 * along this same sequence of subjects even though the fields inside each
 * step differ (pari-perdu reveals stakeB alone, then bubbleB alone, before
 * stakeA+bubbleA together) — this is what lets a single UI collapse any
 * script's steps into the same five stages without knowing which script is
 * running.
 */
export type RevealGroup = 0 | 1 | 2 | 3 | 4;

const GROUP_OF: Record<keyof RevealShown, RevealGroup> = {
  question: 0,
  stakeA: 1,
  stakeB: 1,
  bubbleA: 2,
  bubbleB: 2,
  answer: 2,
  timeline: 2,
  points: 3,
  chart: 4,
};

/**
 * The furthest chapter reached so far. `shown` is monotonic (a field once
 * true never turns back off), so this is simply the highest group among the
 * fields currently true — no need to know which step or script produced it.
 */
export function activeGroup(shown: RevealShown): RevealGroup {
  let g: RevealGroup = 0;
  for (const key of Object.keys(GROUP_OF) as (keyof RevealShown)[]) {
    if (shown[key] && GROUP_OF[key] > g) g = GROUP_OF[key];
  }
  return g;
}
