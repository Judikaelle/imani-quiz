import type { DuelSound } from "@/components/quiz/duel-sounds";
import { type Confidence, CONFIDENCE_RANK } from "@/lib/quiz/confidence";
import { REGLAGE_ACTIF, type ReglageTemps } from "@/lib/reveal/reglage";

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
  /**
   * Le réglage d'où sort `ms`, en notation pointée — « question »,
   * « pariPerdu.verdict ».
   *
   * Le Banc s'en sert pour montrer ce qu'un curseur va changer : sans elle il
   * devrait redeviner la correspondance depuis `add`, et les deux dériveraient
   * au premier temps ajouté. C'est le scénario qui sait d'où vient son
   * nombre ; il le dit.
   */
  cle: CleDeTemps;
}

/**
 * Les temps que le projecteur sait mesurer.
 *
 * Ils nomment CE QU'UN TEMPS POSE — une mise, deux mises, le verdict — et non
 * le scénario qui l'emploie. Deux scénarios avaient les leurs en propre, le
 * pari perdu et les extrêmes : eux seuls déroulaient les joueurs séparément,
 * donc eux seuls avaient besoin de temps à eux. Depuis que chaque scénario a
 * son ordre de dévoilement, ils le font tous — dix-sept curseurs pour deux
 * récits seraient devenus soixante-dix-huit pour treize.
 */
export type CleDeTemps =
  | "question"
  | "mise"
  | "misesEnsemble"
  | "reponse"
  | "reponsesEnsemble"
  | "verdict"
  | "points"
  | "frise"
  | "courbe"
  | "courbeDepassement"
  | "dernierAppel";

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
  /**
   * Les deux ont-ils dit la même chose ?
   *
   * `null` quand l'un des deux s'est tu, ou quand la partie est d'avant la
   * colonne qui garde les réponses. Deux erreurs identiques et deux erreurs
   * différentes ne sont pas la même scène : la première est une question
   * piégeuse, la seconde deux joueurs perdus chacun de son côté.
   */
  memeChoix: boolean | null;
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
function withChartStep(
  script: RevealScript,
  last: boolean,
  leadChanged: boolean,
  temps: ReglageTemps,
): RevealScript {
  if (script.steps.some((s) => s.add.chart)) return script;
  // La dernière question la déroule et la garde ; un dépassement la fait
  // surgir plus brièvement, puis elle se replie.
  //
  // Elle n'était posée que par le scénario « dépassement », qui est le
  // DERNIER servi : un renversement qui était aussi un pari perdu ou une même
  // mise n'avait pas de courbe, alors que c'est précisément là qu'elle a
  // quelque chose à montrer. Elle suit donc l'événement et non le récit qui
  // l'entoure — même raisonnement que la frise des temps juste au-dessus.
  const cle = last ? ("courbe" as const) : ("courbeDepassement" as const);
  if (!last && !leadChanged) return script;
  const steps: RevealStep[] = [
    ...script.steps,
    { ms: temps[cle], cle, add: { chart: true }, sound: { name: last ? "rollup" : "cheer" } },
  ];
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
function withTimelineStep(script: RevealScript, bothRight: boolean, temps: ReglageTemps): RevealScript {
  if (!bothRight || script.steps.some((s) => s.add.timeline)) return script;
  const avant = script.steps.findIndex((s) => s.add.points);
  if (avant === -1) return script;
  const steps = [...script.steps];
  // Long, parce que c'est une course : les deux coureurs partent ensemble et
  // chacun s'arrête à son temps de réponse. Deux secondes et demie ne
  // laissaient voir qu'un résultat ; il faut le temps de croire à l'autre.
  steps.splice(avant, 0, { ms: temps.frise, cle: "frise", add: { timeline: true }, sound: { name: "tick" } });
  return { ...script, steps, totalMs: steps.reduce((n, s) => n + s.ms, 0) };
}

/**
 * « Dernière question ! », annoncé avant la dernière.
 *
 * Un temps muet en tête du scénario, le temps que le sticker passe : sans lui
 * il se poserait par-dessus l'énoncé en train de s'écrire, et on lirait deux
 * choses à la fois. Le sticker n'ajoute rien à l'écran — c'est un silence, et
 * c'est ce qui lui donne son poids.
 *
 * `stingerAfter` désigne un rang dans les temps : le décaler d'un cran est le
 * prix d'un temps ajouté en tête, et l'oublier ferait tomber le sticker du
 * scénario une case trop tôt.
 */
function withLastCallStep(script: RevealScript, last: boolean, temps: ReglageTemps): RevealScript {
  if (!last) return script;
  const steps: RevealStep[] = [{ ms: temps.dernierAppel, cle: "dernierAppel", add: {} }, ...script.steps];
  return {
    ...script,
    steps,
    lastCall: true,
    stingerAfter: script.stingerAfter === null ? null : script.stingerAfter + 1,
    totalMs: steps.reduce((n, s) => n + s.ms, 0),
  };
}

/**
 * Les six éléments d'un récit de question, numérotés comme au document.
 *
 * « 1 » est l'énoncé, « 2 » et « 3 » les deux annonces, « 4 » et « 5 » les
 * deux réponses, « 6 » le verdict. « Premier » et « second » sont des RÔLES et
 * non des côtés : chez « Le pari perdu », le premier est celui qui s'est
 * avancé ; partout ailleurs c'est celui qui regarde.
 *
 * Que ce soit le spectateur qui passe en premier n'est pas un défaut de
 * symétrie : c'est ce qu'il sait déjà. Dévoiler sa propre carte d'abord ne lui
 * apprend rien — et garde pour la fin la seule chose qu'il ignore.
 */
export type ElementDuRecit =
  | "question"
  | "misePremier"
  | "miseSecond"
  | "reponsePremier"
  | "reponseSecond"
  | "verdict";

/** Un temps : ce qui se pose ensemble — le « + » du document. */
export type TempsDuRecit = readonly ElementDuRecit[];

/** L'ordre de dévoilement, de gauche à droite. */
export type OrdreDuRecit = readonly TempsDuRecit[];

/** Ce qu'un élément allume à l'écran, une fois le rôle attribué à un côté. */
function aPoser(element: ElementDuRecit, premierEstMoi: boolean): Partial<RevealShown> {
  switch (element) {
    case "question": return { question: true };
    case "misePremier": return premierEstMoi ? { stakeA: true } : { stakeB: true };
    case "miseSecond": return premierEstMoi ? { stakeB: true } : { stakeA: true };
    case "reponsePremier": return premierEstMoi ? { bubbleA: true } : { bubbleB: true };
    case "reponseSecond": return premierEstMoi ? { bubbleB: true } : { bubbleA: true };
    case "verdict": return { answer: true };
  }
}

/**
 * Le temps qu'un temps demande, d'après ce qu'il pose.
 *
 * Total par construction : un temps mêlé — une mise et une réponse ensemble,
 * qu'aucun récit ne demande aujourd'hui — prend le temps du plus tardif de ce
 * qu'il contient, plutôt que de n'en trouver aucun.
 */
export function cleDuTemps(temps: TempsDuRecit): CleDeTemps {
  if (temps.includes("question")) return "question";
  if (temps.includes("verdict")) return "verdict";
  const reponses = temps.filter((e) => e === "reponsePremier" || e === "reponseSecond").length;
  if (reponses > 0) return reponses > 1 ? "reponsesEnsemble" : "reponse";
  return temps.length > 1 ? "misesEnsemble" : "mise";
}

/**
 * Ce qu'on entend sur un temps.
 *
 * Une mise qui tombe seule est un événement — elle se pose avec son bruit.
 * Une réponse n'en fait pas : on la lit, et c'est le verdict qui la tranche.
 */
function sonDuTemps(groupe: TempsDuRecit, verdict: DuelSound): RevealStep["sound"] {
  if (groupe.includes("question")) return { name: "next" };
  if (groupe.includes("verdict")) return { name: verdict };
  if (groupe.some((e) => e === "misePremier" || e === "miseSecond")) return { name: "boing" };
  return undefined;
}

/** Ce que raconte un scénario, avant qu'on en fasse des temps. */
interface Recit {
  id: string;
  /** Montré aux joueurs — il nomme ce que la question s'est révélée être. */
  label: string;
  mood: RevealMood;
  ordre: OrdreDuRecit;
  /** Qui tient le rôle du premier. Le spectateur, sauf récit qui désigne quelqu'un. */
  premierEstMoi?: boolean;
  /**
   * Multiplie les temps de ce récit, l'énoncé excepté.
   *
   * Deux récits le demandent, et deux seulement : « Le duel serré » est une
   * question de vitesse et doit s'entendre comme telle, « La dernière » est le
   * seul moment où allonger est un instrument. Partout ailleurs, un récit qui
   * voudrait son propre tempo demande d'abord pourquoi.
   */
  tempo?: number;
  /** Le son du verdict — ce qu'on entend quand les capsules se peignent. */
  verdict: DuelSound;
}

/**
 * Le récit, mis en temps.
 *
 * Le décompte n'est pas dans l'ordre du document : il ne fait pas partie du
 * dévoilement, il en est la conséquence, et il ferme tous les récits sans
 * exception. La course des temps et la courbe s'y glissent ensuite, selon
 * l'événement et non selon le récit — voir withTimelineStep et withChartStep.
 *
 * Le carton-titre tombe sur le temps du verdict, et cela ne se règle pas : il
 * porte le nom du temps fort, qui découle du résultat. L'annoncer avant serait
 * la fuite que tout ce fichier s'emploie à fermer.
 */
function raconter(recit: Recit, temps: ReglageTemps, pointsSound: DuelSound): RevealScript {
  const premierEstMoi = recit.premierEstMoi ?? true;
  const tempo = recit.tempo ?? 1;
  const steps: RevealStep[] = recit.ordre.map((groupe) => {
    const cle = cleDuTemps(groupe);
    const add: Partial<RevealShown> = {};
    for (const element of groupe) Object.assign(add, aPoser(element, premierEstMoi));
    // L'énoncé garde sa durée : c'est une frappe, pas un temps de récit, et
    // l'accélérer rendrait la question illisible sur les récits rapides.
    const ms = cle === "question" ? temps.question : Math.round(temps[cle] * tempo);
    return { ms, cle, add, sound: sonDuTemps(groupe, recit.verdict) };
  });
  steps.push({
    ms: Math.round(temps.points * tempo),
    cle: "points",
    add: { points: true },
    sound: { name: pointsSound },
  });
  return build(
    recit.id,
    recit.label,
    recit.mood,
    steps,
    recit.ordre.findIndex((groupe) => groupe.includes("verdict")),
  );
}

// --- Les ordres de dévoilement, un par récit ------------------------------
//
// C'est la colonne « ce qu'on veut » du document, telle quelle. Rien d'autre
// ne décide de l'ordre : un récit qu'on veut raconter autrement se change ici,
// sur une ligne, sans toucher au moteur. Un test les fige tous
// (lib/duel/reveal-ordre.test.ts), sans quoi un temps déplacé changerait le
// récit sans rien casser de visible.
//
// Quand le document ne nomme pas l'énoncé, il est en tête : une question qu'on
// n'a pas lue ne se raconte pas. Deux récits le déplacent exprès — « Double
// faute » et « La dernière » posent les mises AVANT l'énoncé, parce que chez
// eux l'enjeu précède la question.

const Q = "question" as const;
const M1 = "misePremier" as const;
const M2 = "miseSecond" as const;
const R1 = "reponsePremier" as const;
const R2 = "reponseSecond" as const;
const V = "verdict" as const;

/** « Le désert » — 1, 4, 5, 2, 3, 6. La chute avant la petitesse de la mise. */
const DESERT: OrdreDuRecit = [[Q], [R1], [R2], [M1], [M2], [V]];
/** « Le désert 2 » — 1, 4, 2, 5, 3, 6. Deux réponses différentes, deux blagues distinctes. */
const DESERT_DEUX: OrdreDuRecit = [[Q], [R1], [M1], [R2], [M2], [V]];
/** « Double faute » — 2, 3, 1, 4, 5, 6. Le bluff d'abord, pour que le ridicule dure. */
const DOUBLE_FAUTE: OrdreDuRecit = [[M1], [M2], [Q], [R1], [R2], [V]];
/** « Le pari perdu » — 2, 4, 5, 6, 3. La mise de l'autre en dernier : c'est la leçon. */
const PARI_PERDU: OrdreDuRecit = [[Q], [M1], [R1], [R2], [V], [M2]];
/** « Tout les oppose » — 2, 3, 4, 5, 6. L'écart des annonces est l'histoire. */
const EXTREMES: OrdreDuRecit = [[Q], [M1], [M2], [R1], [R2], [V]];
/** « Aucun ne cède » — 2, 4, 3, 5, 6. Duel alterné, mise et réponse, coup par coup. */
const ALTERNE: OrdreDuRecit = [[Q], [M1], [R1], [M2], [R2], [V]];
/** « La chatte » — 4, 5, 2, 3, 6. La réussite d'abord, le doute ensuite. */
const CHATTE: OrdreDuRecit = [[Q], [R1], [R2], [M1], [M2], [V]];
/** « Le duel serré » — 4, 5, 6, 2, 3. Les mises après le verdict : la vitesse est le sujet. */
const SERRE: OrdreDuRecit = [[Q], [R1], [R2], [V], [M1], [M2]];
/** « Le duel serré 2 » — 2+3, 4+5, 6. Tout à égalité : seul le verdict départage. */
const SERRE_EGAL: OrdreDuRecit = [[Q], [M1, M2], [R1, R2], [V]];
/** « Même mise » — 2+3, 4, 5, 6. Les mises jumelles ensemble : l'égalité est le message. */
const MEME_MISE: OrdreDuRecit = [[Q], [M1, M2], [R1], [R2], [V]];
/** « La dernière » — 2, 3, 1, 4, 5, 6. Tout sur la ligne. */
const DERNIERE: OrdreDuRecit = [[M1], [M2], [Q], [R1], [R2], [V]];
/** Le déroulé ordinaire — 1, 2, 3, 4, 5, 6. */
const ORDINAIRE: OrdreDuRecit = [[Q], [M1], [M2], [R1], [R2], [V]];
/** Le silence à deux — 1, 6, 2+3, 4+5. Il n'y a rien à révéler : on montre le vide. */
const SILENCE: OrdreDuRecit = [[Q], [V], [M1, M2], [R1, R2]];
/** Le forfait — 1, 6, 2, 4, 5. Celui qui a tenté passe en premier ; l'autre n'a pas de mise. */
const FORFAIT: OrdreDuRecit = [[Q], [V], [M1], [R1], [R2]];

/**
 * Chooses how this question gets told.
 *
 * Les récits sont essayés dans l'ordre de ce corps, et LE PREMIER QUI
 * RECONNAÎT SON CAS GAGNE : un renversement qui est aussi un pari perdu se
 * raconte donc comme un pari perdu. L'ordre est une hiérarchie de récits, pas
 * une liste.
 *
 * Deux places s'écartent de la numérotation du document, faute de quoi les
 * deux récits en question ne seraient jamais servis : « Le désert 2 » passe
 * avant « Le désert », dont il est un cas particulier, et « Le duel serré 2 »
 * avant « Le duel serré », pour la même raison. Ils restent APRÈS « Aucun ne
 * cède » et « La chatte », qui ont un récit plus riche à raconter que la
 * coïncidence — c'est déjà pourquoi « Même mise » est essayé tard.
 *
 * Derived only from facts both clients already have, so both compute the same
 * script without anything extra crossing the wire.
 */
export function revealScript(f: RevealFacts, temps: ReglageTemps = REGLAGE_ACTIF.temps): RevealScript {
  const bothRight = f.correctA === true && f.correctB === true;
  const neitherRight = f.correctA === false && f.correctB === false;
  const gap = f.msA !== null && f.msB !== null ? Math.abs(f.msA - f.msB) : null;
  const rA = rank(f.stakeA);
  const rB = rank(f.stakeB);
  // Une série qui se poursuit sonne autrement qu'un point isolé.
  const onARun = (f.correctA === true || f.correctB === true) && (rA >= 2 || rB >= 2);
  const pointsSound: DuelSound = onARun ? "sparkle" : "coin";

  /** Chaque branche se termine par là ; seule la dernière question y gagne la courbe. */
  // L'ordre compte : le sticker d'annonce s'ajoute en tête, donc en dernier —
  // les deux autres se placent par rapport à des rangs qu'il décale.
  const finish = (script: RevealScript) =>
    withLastCallStep(withChartStep(withTimelineStep(script, bothRight, temps), f.last, f.leadChanged, temps), f.last, temps);

  const dire = (recit: Recit) => finish(raconter(recit, temps, pointsSound));

  // --- Le silence. Personne n'a tenté : il n'y a rien à révéler, et le
  // projecteur prenait pourtant ses temps pleins pour une carte vide. C'est
  // devenu le cas le plus coûteux du barème — se taire ne rapporte plus rien
  // et la saignée continue de courir — donc le plus utile à montrer.
  const muetA = f.correctA === null;
  const muetB = f.correctB === null;
  if (muetA && muetB) {
    return dire({ id: "silence", label: "Le silence", mood: "muted", ordre: SILENCE, verdict: "wrong" });
  }

  // --- Le forfait : l'un a répondu, l'autre a laissé filer. Celui qui a tenté
  // passe en premier — l'autre n'a ni mise ni réponse, et c'est ce vide qui
  // est la scène.
  if (muetA || muetB) {
    return dire({
      id: "forfait",
      label: "Le forfait",
      mood: "fall",
      ordre: FORFAIT,
      premierEstMoi: !muetA,
      verdict: (muetA ? f.correctB : f.correctA) ? "right" : "wrong",
    });
  }

  // --- Le désert : personne n'a trouvé.
  if (neitherRight) {
    // Deux joueurs qui s'avançaient et se trompent tous les deux, ce n'est
    // pas le même désert qu'un double haussement d'épaules.
    if (rA >= 3 && rB >= 3) {
      return dire({ id: "double-faute", label: "Double faute", mood: "fall", ordre: DOUBLE_FAUTE, verdict: "fail" });
    }
    // Deux erreurs différentes se racontent joueur par joueur ; la même erreur
    // partagée n'a qu'une chute, et les deux réponses tombent l'une derrière
    // l'autre avant qu'on regarde les mises.
    if (f.memeChoix === false) {
      return dire({ id: "desert-2", label: "Le désert", mood: "muted", ordre: DESERT_DEUX, verdict: "wrong" });
    }
    return dire({ id: "desert", label: "Le désert", mood: "muted", ordre: DESERT, verdict: "wrong" });
  }

  // --- Le pari perdu : l'un s'est avancé et s'est trompé. Sa mise ouvre, sa
  // réponse suit, celle de l'autre fait attendre le verdict — et la mise de
  // l'autre tombe après, en guise de leçon.
  const boldWrong = (rA >= 3 && f.correctA === false && f.correctB) || (rB >= 3 && f.correctB === false && f.correctA);
  if (boldWrong) {
    return dire({
      id: "pari-perdu",
      label: "Le pari perdu",
      mood: "fall",
      ordre: PARI_PERDU,
      premierEstMoi: rA >= 3 && f.correctA === false,
      verdict: "fail",
    });
  }

  // --- Les extrêmes : l'un annonce au hasard, l'autre les yeux fermés. La
  // paire la plus parlante de l'échelle, quel que soit le résultat — on
  // dévoile donc les deux annonces avant tout, l'une après l'autre.
  if (Math.abs(rA - rB) >= 3 && rA >= 0 && rB >= 0) {
    return dire({
      id: "extremes",
      label: "Tout les oppose",
      mood: "swing",
      ordre: EXTREMES,
      premierEstMoi: rA > rB,
      verdict: bothRight || f.correctA || f.correctB ? "right" : "wrong",
    });
  }

  // --- Aucun ne cède : les deux se sont avancés et les deux ont tenu. La
  // surenchère se mime — mise, réponse, mise, réponse.
  if (bothRight && rA >= 3 && rB >= 3) {
    return dire({ id: "aucun-ne-cede", label: "Aucun ne cède", mood: "duel", ordre: ALTERNE, verdict: "right" });
  }

  // --- La chatte : les deux au hasard, les deux justes. Les dés roulent.
  if (bothRight && rA <= 1 && rB <= 1) {
    return dire({ id: "la-chatte", label: "La chatte", mood: "luck", ordre: CHATTE, verdict: "right" });
  }

  // --- Le duel serré : les deux ont bon à moins d'une seconde.
  if (bothRight && gap !== null && gap < 1000) {
    // Même mise en plus de la même seconde : plus rien ne les sépare avant le
    // verdict, et les deux colonnes tombent donc par paires.
    if (rA === rB) {
      return dire({ id: "photo-finish-2", label: "Le duel serré", mood: "duel", ordre: SERRE_EGAL, verdict: "right" });
    }
    // Un tempo à part, et c'est le seul avec « La dernière » : la vitesse est
    // le sujet de ce récit, elle doit s'entendre dans son rythme.
    return dire({ id: "photo-finish", label: "Le duel serré", mood: "duel", ordre: SERRE, tempo: 0.65, verdict: "right" });
  }

  // --- Même mise : les deux ont annoncé exactement le même niveau de
  // certitude. Vérifié après les récits ci-dessus — plusieurs d'entre eux sont
  // eux-mêmes souvent des mises égales et ont plus à raconter que la simple
  // coïncidence.
  if (rA === rB && rA >= 0) {
    return dire({
      id: "meme-mise",
      label: "Même mise",
      mood: "duel",
      ordre: MEME_MISE,
      verdict: bothRight || f.correctA || f.correctB ? "right" : "wrong",
    });
  }

  // --- La dernière, et le dépassement. La courbe, elle, est posée par
  // withChartStep — elle suit l'événement et non le récit, sans quoi un
  // renversement qui serait aussi un pari perdu n'en aurait pas.
  if (f.last) {
    return dire({
      id: "verdict",
      label: "La dernière",
      mood: "swing",
      ordre: DERNIERE,
      tempo: 1.25,
      verdict: bothRight || f.correctA ? "right" : "wrong",
    });
  }
  if (f.leadChanged) {
    return dire({
      id: "depassement",
      label: "Le dépassement",
      mood: "swing",
      ordre: ALTERNE,
      verdict: bothRight || f.correctA ? "right" : "wrong",
    });
  }

  // --- Le déroulé ordinaire.
  return dire({ id: "standard", label: "", mood: "normal", ordre: ORDINAIRE, verdict: f.correctA || f.correctB ? "right" : "wrong" });
}

/** Cumulative start time of each step, plus one past the end. */
export function stepBoundaries(script: RevealScript): number[] {
  const out = [0];
  for (const s of script.steps) out.push(out[out.length - 1] + s.ms);
  return out;
}

/**
 * Le temps du scénario où un bloc paraît — zéro s'il est là depuis le début,
 * `null` si ce scénario ne le montre jamais.
 *
 * Deux blocs s'animent sur une durée à eux : la course des temps et le
 * décompte qui s'écrit terme à terme. Tant qu'ils partaient de leur montage —
 * une boucle d'images pour l'une, un délai d'animation CSS pour l'autre — le
 * Banc ne pouvait pas se placer dedans : on voyait le début en arrivant, puis
 * l'état final, et rien entre les deux. Soit 36 % de la durée d'une question,
 * précisément les deux blocs dont il règle le rythme.
 *
 * Leur donner leur propre départ suffit : le reste est une soustraction.
 */
export function debutDe(script: RevealScript, quoi: keyof RevealShown): number | null {
  const rang = script.steps.findIndex((s) => s.add[quoi]);
  if (rang < 0) return null;
  return stepBoundaries(script)[rang];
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
