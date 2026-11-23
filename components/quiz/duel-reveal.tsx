"use client";

import { enTexte } from "@/lib/apparence";
import { useEffect, useRef, useState } from "react";
import { DuelChart } from "@/components/quiz/duel-chart";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { MOOD, teinteDeLaScene, titleFor } from "@/components/quiz/reveal/headline";
import { Decompte } from "@/components/quiz/reveal/decompte";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { PlayerColumn } from "@/components/quiz/reveal/player-column";
import { type BlocReglable, REGLAGE_ACTIF, type PlacementBloc, type ReglageReveal, stylePlacement, variablesDuReveal } from "@/lib/reveal/reglage";
import { Cahier } from "@/components/quiz/reveal/cahier";
import { PART_DU_MACARON } from "@/lib/reveal/cahier";
import { CoucheDeMacarons } from "@/components/quiz/reveal/macarons";
import { RevealGate } from "@/components/quiz/reveal/reveal-gate";
import { ScoreBoard } from "@/components/quiz/reveal/score-board";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { TimeDuel } from "@/components/quiz/reveal/time-duel";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { playerName } from "@/lib/duel/display";
import { explicationCourte } from "@/lib/quiz/explication";
import { remDEnonce, styleDeBonneReponse } from "@/lib/quiz/typo";
import { rythmeDuProjecteur } from "@/lib/duel/rythme";
import { facteurDeTempo, readRevealAuto, readTempo, writeRevealAuto } from "@/lib/settings";
import { caracteresTapes } from "@/lib/duel/lecture";
import type { DuelResultRow, DuelState, RevealVote } from "@/lib/duel/etat";
import { activeGroup, debutDe, revealScript, shownAt, stepAt, stepBoundaries } from "@/lib/duel/reveal-script";
import { justesRevelees } from "@/lib/reveal/comptes";
import { contextesDuProjecteur } from "@/lib/reveal/contexte";
import { apresDecollement, cleDeDecollement, empiler } from "@/lib/reveal/decollement";
import { classeDEntree } from "@/lib/reveal/entrees";
import { rareteDuSticker } from "@/lib/reveal/rarete";
import { macaronsRendus } from "@/lib/reveal/macarons";
import { CONFIDENCE_RANK } from "@/lib/quiz/confidence";

/**
 * End-of-duel reveal, run once the duel is over and nothing has been shown
 * yet — neither player learnt during the game whether any answer was right.
 *
 * Two things drive it. Its *pace* comes from one server-side clock, so both
 * screens are on the same beat: timed from each client's own arrival, whoever
 * polled first started up to a second early and stayed that far ahead. Its
 * *shape* comes from lib/duel/reveal-script.ts, which tells each question
 * differently depending on what happened — a question both players missed no
 * longer takes as long as one that turned the duel around.
 *
 * The chapter components (StakeCard, Bubble, PointsBreakdown, TimeDuel,
 * Stinger, ScoreBoard, RecapRail, RevealGate) and the narrative copy
 * (titleFor/MOOD in ./reveal/headline) live under components/quiz/reveal/ —
 * this file is only the orchestration: which chapter is in the spotlight,
 * the question's typing effect, and wiring the shared clock to the script.
 */
/** Le sticker qui annonce la dernière question. Son titre sert aussi de clé de décollement. */
const DERNIERE_QUESTION = "Dernière question !";

/**
 * Le décalage propre à une carte empilée, par-dessus le placement réglé.
 *
 * Une vraie pile d'autocollants ne les pose jamais exactement les uns sur
 * les autres : chacun ajoute son propre angle et son propre écart, sinon on
 * ne verrait jamais que le dernier posé.
 */
function placementEmpile(base: PlacementBloc, rang: number): PlacementBloc {
  const signe = rang % 2 === 0 ? 1 : -1;
  return {
    ...base,
    dx: base.dx + signe * rang * 1.5,
    dy: base.dy + rang * 1.2,
    rotation: base.rotation + signe * (3 + (rang % 4) * 2.5),
  };
}

export function DuelReveal({
  state,
  isHost,
  myUsername,
  opponentUsername,
  onStart,
  onVote,
  onSkipTo,
  onDone,
  playFx,
  elapsedMsImpose,
  stickerImpose,
  sansCommandes,
  reglage: reglageDonne,
}: {
  /**
   * Ce que le projecteur lit d'un duel, et rien de plus.
   *
   * Énuméré plutôt que pris en bloc : le banc d'essai fabrique cet état sans
   * base de données, et un type complet l'aurait obligé à inventer vingt
   * champs dont le projecteur ne fait rien — ou à passer par une conversion
   * forcée, qui aurait caché le jour où il se met à en lire un de plus.
   */
  state: Pick<
    DuelState,
    | "results"
    | "revealIndex"
    | "revealElapsedMs"
    | "revealTempo"
    | "myRevealVote"
    | "opponentRevealVote"
    | "hostAvatar"
    | "guestAvatar"
  >;
  isHost: boolean;
  myUsername: string;
  opponentUsername: string | null;
  onStart: () => void;
  onVote: (vote: RevealVote) => void;
  /** Porte le projecteur à ce temps de scénario, pour les deux écrans. */
  onSkipTo: (versMs: number) => void;
  onDone: () => void;
  playFx: (name: DuelSound, gain?: number) => void;
  /**
   * Le temps du scénario, imposé de l'extérieur — pour le banc d'essai.
   *
   * En partie, ce temps vient de l'horloge partagée : le serveur donne un
   * point d'ancrage et l'horloge murale fait le reste, pour que les deux
   * écrans voient la même chose au même instant. Le banc, lui, se fait
   * défiler : il faut pouvoir poser la scène à un temps choisi et l'y laisser.
   *
   * L'horloge partagée continue de tourner dans le vide quand cette prop est
   * posée. C'est voulu : détourner sa valeur ici coûte une ligne, alors que
   * la débrancher demanderait de toucher à l'ancrage sur le serveur, qui est
   * la pièce la plus délicate du temps réel.
   */
  elapsedMsImpose?: number;
  /** Garde le sticker à l'écran pendant qu'on le règle. Banc seulement. */
  stickerImpose?: boolean;
  /** Cache les commandes de partie : le banc a son propre transport. */
  sansCommandes?: boolean;
  /**
   * Le profil à appliquer, ou celui que le jeu sert.
   *
   * Le jeu n'en passe pas : il sert le profil commité, comme le journal des
   * nouveautés, et non un réglage qu'on pourrait changer sous les joueurs au
   * milieu d'un duel. Le banc, lui, en essaie un autre.
   *
   * Le profil entier et non sa seule apparence : depuis qu'il porte aussi les
   * placements et les animations, trois props auraient dit trois fois la même
   * chose — « voici le réglage en cours ».
   */
  reglage?: ReglageReveal;
}) {
  const reglage = reglageDonne ?? REGLAGE_ACTIF;
  /*
   * Le timing de la frappe et des stickers, pris sur le réglage REÇU.
   *
   * Ces trois nombres se lisaient hors du composant, sur le profil livré :
   * `const { … } = REGLAGE_ACTIF.stickers` au niveau du module. En partie cela
   * ne se voyait pas — c'est le même profil. Au banc d'essai, si : on tournait
   * « un sticker à l'écran », « avant la frappe », « durée de la frappe », le
   * profil changeait, et la scène ne bougeait pas. Trois curseurs pour rien,
   * c'est-à-dire pire que trois curseurs absents.
   */
  const {
    frappeDebutMs: TYPING_START_MS,
    frappeFenetreMs: TYPING_WINDOW_MS,
    fenetreMs: STINGER_MS,
  } = reglage.stickers;
  const apparence = reglage.apparence;
  const placements = reglage.placements;
  const results = state.results ?? [];
  const index = Math.min(state.revealIndex, Math.max(0, results.length - 1));
  const row: DuelResultRow | undefined = results[index];
  const horloge = useHorlogePartagee(state.revealElapsedMs, state.revealIndex);
  /**
   * Le rythme, réglé sur l'appareil (voir readTempo dans lib/settings.ts).
   *
   * Plutôt que de reconstruire le scénario avec des durées multipliées, on
   * divise l'horloge : un facteur inférieur à 1 la fait courir plus vite, donc
   * les temps passent plus tôt. Le scénario reste le même de part et d'autre,
   * seule sa lecture change — et `onSkipTo`, qui parle au serveur en temps
   * réel, remultiplie.
   */
  /*
   * Le rythme de la partie, et non celui de l'appareil.
   *
   * Il divisait une horloge PARTAGÉE : entre « Rapide » (0,62) et « Posé »
   * (1,4), l'un lisait deux fois plus loin dans la carte que l'autre au même
   * instant. Et comme la carte tourne sur la demande de l'hôte, quand SON
   * écran a fini, l'autre en perdait la fin — à chaque carte.
   *
   * Figé au montage, comme avant : la cadence ne change pas sous les yeux de
   * celui qui regarde. Le réglage de l'appareil reste le repli, pour le banc
   * d'essai et les duels d'avant la colonne.
   */
  const [facteur] = useState(() => facteurDeTempo(rythmeDuProjecteur(state.revealTempo, readTempo())));
  /**
   * Enchaîner les cartes sans les relancer.
   *
   * Dix questions, c'est neuf fois « Question suivante » pour voir une
   * séquence qui se déroule toute seule entre deux clics. Le réglage est
   * retenu sur l'appareil : qui le veut le veut à chaque duel.
   */
  const [auto, setAuto] = useState(readRevealAuto);
  // Le rythme ne s'applique pas à un temps imposé : le curseur du banc est
  // déjà exprimé dans le temps du scénario, et le diviser ferait mentir la
  // graduation qu'on lit juste en dessous.
  const elapsedMs = elapsedMsImpose ?? horloge / facteur;
  const lastCue = useRef("");
  // Un sticker décollé au clic ne doit pas réapparaître tant que sa fenêtre
  // court : on retient de QUELLE carte il s'agit plutôt qu'un simple booléen,
  // sinon le second sticker d'une même question naîtrait déjà décollé.
  //
  // Sa question fait partie de son identité — voir lib/reveal/decollement.ts.
  // Le titre seul se répète d'une question à l'autre, et décoller « Personne »
  // à la deuxième effaçait le « Personne » de la septième.
  //
  // UN ENSEMBLE, ET NON UNE SEULE CARTE. Sur la dernière question, DEUX
  // stickers coexistent — l'annonce « Dernière question ! » et le verdict — et
  // ils se partageaient cet emplacement unique : décoller le second effaçait
  // la mémoire du premier, dont la fenêtre se rouvrait aussitôt, qui se
  // déchirait, ce qui effaçait le second… un cycle de 1 200 ms, sans fin, et
  // la partie n'avançait plus puisque l'enchaînement automatique s'arrête sur
  // la dernière carte. Les clés portent déjà leur question : rien à purger.
  const [decolles, setDecolles] = useState<ReadonlySet<string>>(() => new Set());

  /**
   * L'horloge est-elle imposée ? Alors c'est le banc d'essai qui la tient.
   *
   * Deux comportements en dépendent, et les nommer ensemble évite de les
   * découvrir séparément : les stickers ne s'y décollent pas, et les macarons
   * n'y sont pas dessinés — le banc pose sa propre couche, qu'on attrape à la
   * souris. Sans cela il y en avait deux à l'écran, celle du brouillon dans le
   * cadre et celle du profil livré par-dessus toute la page.
   */
  const dansLeBanc = elapsedMsImpose !== undefined;

  /**
   * Une horloge imposée ne décolle rien.
   *
   * Décoller est un geste du temps qui passe : la carte s'en va, et la suite
   * arrive. Au banc d'essai, le temps ne passe pas — on se place dessus. Un
   * sticker décollé y disparaissait donc pour toujours, même en revenant
   * avant son apparition, et il fallait recharger la page pour le revoir. Or
   * c'est un clic qui le décolle, et cliquer un bloc est justement le geste
   * qui ouvre ses réglages : on perdait ce qu'on venait d'ouvrir.
   *
   * Là-bas, c'est donc la frise qui décide, seule. La déchirure elle-même se
   * regarde dans l'onglet Animations, qui existe pour ça.
   */
  const decollable = !dansLeBanc;

  /**
   * Ce qu'on vient de demander, avant que le serveur ne le confirme.
   *
   * Le vote met un aller-retour à revenir dans l'état, et pendant ce temps
   * l'écran croyait n'avoir rien demandé : deux appuis rapprochés sur l'espace
   * envoyaient deux fois « la suite », et la seconde demande, arrivée après la
   * résolution de la première, faisait sauter une carte entière. On retient
   * donc la demande sur place, attachée au rang de la carte pour qu'elle
   * s'oublie d'elle-même à la suivante.
   */
  const [demande, setDemande] = useState<{ index: number; vote: RevealVote } | null>(null);
  const monVote = state.myRevealVote ?? (demande?.index === state.revealIndex ? demande.vote : null);
  const demander = (vote: RevealVote) => {
    if (monVote === vote) return;
    setDemande({ index: state.revealIndex, vote });
    onVote(vote);
  };

  useEffect(() => {
    if (results.length === 0 || state.revealIndex >= results.length) onDone();
  }, [results.length, state.revealIndex, onDone]);

  const me = playerName(myUsername);
  const them = playerName(opponentUsername);

  const pointsOf = (r: DuelResultRow, mineSide: boolean) => (isHost === mineSide ? r.hostPoints : r.guestPoints);
  const totalOf = (r: DuelResultRow | undefined, mineSide: boolean) =>
    r ? (isHost === mineSide ? r.hostTotal : r.guestTotal) : 0;
  const correctsOf = (mineSide: boolean) =>
    results.map((r) => (isHost === mineSide ? r.hostCorrect : r.guestCorrect));
  const minePoints = results.map((r) => pointsOf(r, true));
  const theirPoints = results.map((r) => pointsOf(r, false));

  /*
   * Les totaux viennent du barème, ils ne se refont pas ici.
   *
   * Ils s'additionnaient à partir des points de chaque question — sans la
   * saignée, qui se prélève sur le score et non sur la question. Le tableau
   * montait donc plus vite que le vrai score, la courbe avec lui, et le
   * dernier sticker pouvait couronner qui avait perdu : 62 à 44 au
   * projecteur, 41 à 44 au récapitulatif, l'écran d'après.
   *
   * Un cumul, posé par scorePlayer, servi par l'état. Voir DuelResultRow.
   */
  const beforeMine = totalOf(results[index - 1], true);
  const beforeTheirs = totalOf(results[index - 1], false);
  const afterMine = totalOf(row, true);
  const afterTheirs = totalOf(row, false);
  const leadChanged =
    Math.sign(beforeMine - beforeTheirs) !== Math.sign(afterMine - afterTheirs) &&
    Math.sign(afterMine - afterTheirs) !== 0 &&
    (beforeMine > 0 || beforeTheirs > 0);

  const myCorrect = row ? (isHost ? row.hostCorrect : row.guestCorrect) : null;
  const theirCorrect = row ? (isHost ? row.guestCorrect : row.hostCorrect) : null;
  const myStake = row ? (isHost ? row.hostConfidence : row.guestConfidence) : null;
  const theirStake = row ? (isHost ? row.guestConfidence : row.hostConfidence) : null;
  const myMs = row ? (isHost ? row.hostMs : row.guestMs) : null;
  const theirMs = row ? (isHost ? row.guestMs : row.hostMs) : null;
  const myBreakdown = row ? (isHost ? row.hostBreakdown : row.guestBreakdown) : null;
  const theirBreakdown = row ? (isHost ? row.guestBreakdown : row.hostBreakdown) : null;
  const last = index === results.length - 1;

  const script = revealScript({
    stakeA: myStake,
    stakeB: theirStake,
    correctA: myCorrect,
    correctB: theirCorrect,
    msA: myMs,
    msB: theirMs,
    // `null` quand l'un des deux s'est tu, ou quand la partie date d'avant la
    // colonne : le scénario retombe alors sur le désert d'un seul tenant.
    memeChoix:
      row.hostChoice === null || row.guestChoice === null ? null : row.hostChoice === row.guestChoice,
    leadChanged,
    last,
  }, reglage.temps);
  /*
   * Ce que le Banc donne aux deux blocs qui ont leur propre durée.
   *
   * La course et le décompte s'animaient depuis leur montage — une boucle
   * d'images pour l'une, un délai CSS pour l'autre. En partie c'est ce qu'il
   * faut : aucun minuteur à synchroniser, et les deux écrans montent le bloc
   * au même temps du scénario. Au Banc, le temps ne passe pas — on se place
   * dessus — et ces 36 % de la durée d'une question ne se laissaient pas
   * regarder autrement qu'au début et à la fin.
   *
   * Rien en partie, où `null` rend aux deux leur horloge à eux.
   */
  const depuisLe = (quoi: "timeline" | "points") => {
    if (!dansLeBanc) return null;
    const debut = debutDe(script, quoi);
    return debut === null ? null : elapsedMs - debut;
  };
  // Le tempo de l'appareil n'a pas cours sous une horloge imposée : la frise du
  // Banc est graduée dans le temps du scénario, et un bloc qui le multiplierait
  // ne tomberait plus sur sa propre graduation.
  const facteurDuRythme = dansLeBanc ? 1 : facteur;
  const stepIndex = stepAt(script, elapsedMs);
  const shown = shownAt(script, stepIndex);
  const bounds = stepBoundaries(script);

  // One sound per step, on the transition rather than on every render. Keyed
  // by question too, or moving on would replay whatever the last one ended on.
  useEffect(() => {
    if (!row) return;
    const key = `${row.question.id}:${stepIndex}`;
    if (lastCue.current === key) return;
    lastCue.current = key;
    const cue = script.steps[stepIndex]?.sound;
    if (cue) playFx(cue.name, cue.gain);
  }, [stepIndex, row, script, playFx]);

  /*
   * Le sticker d'annonce et « Dernière question ! », remontés ici — avant le
   * retour anticipé qui suit (`if (!row) return null`) — parce que le nouvel
   * empilement a besoin d'un état, et les crochets de React n'ont pas le
   * droit de dépendre d'un retour conditionnel qui les précède.
   */
  // Le sticker d'annonce occupe le temps muet que le scénario lui réserve en
  // tête (withLastCallStep). On le décolle comme les autres, et il ne revient
  // pas : l'ensemble des décollées retient sa carte, question comprise.
  const cleDe = (titre: string) => cleDeDecollement(row.question.id, titre);
  const estDecollee = (titre: string) => decolles.has(cleDe(titre));
  const decoller = (titre: string) => setDecolles((avant) => apresDecollement(avant, cleDe(titre)));
  const headlineCard = titleFor(
    script.id,
    me,
    them,
    myCorrect,
    theirCorrect,
    myMs,
    theirMs,
    afterMine,
    afterTheirs,
    myStake ? CONFIDENCE_RANK[myStake] : -1,
    theirStake ? CONFIDENCE_RANK[theirStake] : -1,
    row.question.id,
  );
  /** Quand la fenêtre du sticker d'annonce s'ouvre — l'origine de son animation. */
  const debutDuSticker = script.stingerAfter === null ? 0 : bounds[script.stingerAfter + 1];
  /**
   * Le sticker reste posé, quelle que soit la frise — au Banc seulement.
   *
   * Sa fenêtre dure cinq secondes de scénario, et son animation moins encore :
   * pour en régler la place ou la teinte, il fallait reposer la frise dessus
   * après chaque curseur touché. Coché, il ne bouge plus et se montre à une
   * image où on le voit entier.
   */
  const stickerFige = dansLeBanc && stickerImpose === true;
  const dureeAnimStinger = reglage.animations.stinger.dureeMs;
  /**
   * La fenêtre effective ne se ferme jamais avant que l'animation d'entrée
   * n'ait fini de jouer — sinon la carte disparaissait en plein milieu de son
   * fondu au lieu de le terminer, ce qui est le bug que ce réglage venait de
   * révéler. « Indéfiniment » l'empêche même de se refermer.
   */
  const fenetreEffectiveMs = reglage.stickers.dureeIllimitee ? Infinity : Math.max(STINGER_MS, dureeAnimStinger);
  // « Dernière question ! » est une annonce, pas un sticker de jeu : elle se
  // décolle toujours toute seule, « indéfiniment » ou non. Restée collée, elle
  // couvrirait la dernière question pendant qu'elle se déroule.
  const finDuDernierAppelMs = Math.max(bounds[1], dureeAnimStinger);
  /**
   * Deux façons de fermer la fenêtre, TOUTES DEUX bornées sur la même
   * fenêtre effective — jamais plus courte que l'animation.
   *
   * Au Banc, l'horloge ne joue jamais vraiment : `depuisMs` fige l'animation
   * sur une image, et se placer hors fenêtre doit rester réversible — revenir
   * en arrière doit faire réapparaître la carte, comme avant. La fermeture y
   * reste donc une pure comparaison sur `elapsedMs`, sans jamais toucher à
   * l'ensemble des décollées : c'est la fenêtre trop courte, floutée par le plancher
   * ci-dessus, qui provoquait le décrochage net qu'on nous a signalé — une
   * carte à pleine opacité qui disparaît d'un cran de curseur à l'autre.
   *
   * En vraie partie, l'horloge tourne pour de bon, et le plancher seul ne
   * suffit pas à garantir qu'aucun décalage d'un rendu à l'autre ne coupe la
   * carte en plein fondu. La carte y reste donc MONTÉE au-delà de la
   * fenêtre, et c'est `expire` qui la fait se décoller proprement — jamais un
   * démontage direct, qui est le bug d'origine.
   */
  const lastCallOpen =
    !!script.lastCall &&
    (dansLeBanc ? stickerFige || elapsedMs < finDuDernierAppelMs : true) &&
    !estDecollee(DERNIERE_QUESTION);
  const lastCallExpire = !dansLeBanc && elapsedMs >= finDuDernierAppelMs;
  const stingerOpen =
    !lastCallOpen &&
    script.stingerAfter !== null &&
    headlineCard !== null &&
    (dansLeBanc
      ? stickerFige || (elapsedMs >= debutDuSticker && elapsedMs < debutDuSticker + fenetreEffectiveMs)
      : elapsedMs >= debutDuSticker) &&
    !estDecollee(headlineCard.title);
  const stickerExpire = !dansLeBanc && elapsedMs >= debutDuSticker + fenetreEffectiveMs;
  /** L'image à laquelle figer la carte : au milieu de son palier, là où elle est entière. */
  const imageFigee = dureeAnimStinger * 0.4;

  /**
   * L'empilement : les stickers non décollés RESTENT d'une question à
   * l'autre et s'accumulent, au lieu que le suivant remplace le précédent.
   *
   * Une carte entre dans la pile une fois pour toutes, dès que sa fenêtre
   * s'ouvre — le filtre `some` en fait un ajout idempotent, donc l'effet peut
   * s'exécuter à chaque tic de l'horloge sans jamais dupliquer une carte.
   * Elle n'en ressort que décollée, jamais toute seule : chaque carte
   * empilée vaut donc, de fait, une durée illimitée.
   */
  /** Les cartes décollées de la pile, retenues sur-le-champ — voir l'effet ci-dessous. */
  const decolleesDeLaPile = useRef(new Set<string>());
  const [pile, setPile] = useState<readonly { id: string; title: string; subtitle: string; tone: string; joker: boolean; cote?: "mien" | "sien" }[]>([]);
  // Un délai nul sort l'écriture de l'état de l'effet lui-même — même schéma
  // que le décollage automatique du sticker — pour ne pas modifier un état
  // React en plein rendu.
  useEffect(() => {
    if (!reglage.stickers.empileALaQuestion) return;
    if (!headlineCard) return;
    if (!(stickerFige || elapsedMs >= debutDuSticker)) return;
    const id = cleDeDecollement(row.question.id, headlineCard.title);
    const carte = { id, ...headlineCard };
    const minuteur = window.setTimeout(() => {
      // Une carte décollée n'y rentre plus — voir empiler. La liste est lue
      // dans une référence, et non dans l'état : un minuteur programmé juste
      // avant le décollement se déclenchait avant que React ait pris la
      // nouvelle liste en compte, et remettait la carte avec l'ancienne.
      // Le même tableau quand rien ne change : en rendre un neuf à chaque tic
      // relançait le rendu du projecteur en continu, et une navigation — une
      // transition, donc moins urgente — n'arrivait plus jamais à passer :
      // le bouton du menu ne faisait plus rien.
      setPile((avant) => empiler(avant, carte, decolleesDeLaPile.current));
    }, 0);
    return () => window.clearTimeout(minuteur);
  }, [reglage.stickers.empileALaQuestion, headlineCard, stickerFige, elapsedMs, debutDuSticker, row.question.id]);

  if (!row || state.revealIndex >= results.length) return null;
  if (state.revealElapsedMs === null) {
    return <RevealGate total={results.length} onStart={onStart} onDone={onDone} />;
  }

  const mood = MOOD[script.mood];
  const done = stepIndex >= script.steps.length - 1 && elapsedMs >= bounds[script.steps.length] - 400;
  // Le début du temps suivant. Une pression fait avancer d'un temps et d'un
  // seul : d'abord la question, puis les mises, puis les réponses… Tout
  // afficher d'un coup escamotait précisément ce que le projecteur raconte.
  const prochainTemps = bounds[Math.min(stepIndex + 1, script.steps.length)];

  // La série de chacun, telle qu'on a le droit de la connaître : celle des
  // questions déjà révélées, plus la question en cours une fois ses points
  // donnés. L'inclure plus tôt dirait qui a bon avant que le projecteur ne
  // l'annonce.
  // Les macarons du profil actif. La construction du contexte vit dans lib/ —
  // le Banc s'en sert aussi, et deux exemplaires auraient divergé au premier
  // macaron ajouté.
  const macarons = macaronsRendus(
    reglage.macarons,
    contextesDuProjecteur(
      {
        correctsMien: correctsOf(true),
        correctsSien: correctsOf(false),
        index,
        justeMien: myCorrect,
        justeSien: theirCorrect,
        certitudeMien: myStake,
        certitudeSien: theirStake,
        msMien: myMs,
        msSien: theirMs,
        avantMien: beforeMine,
        avantSien: beforeTheirs,
        apresMien: afterMine,
        apresSien: afterTheirs,
        changementDeTete: leadChanged,
        derniere: last,
      },
      shown,
    ),
    activeGroup(shown),
  );

  /*
   * Quand le cahier écrit sa ligne — APRÈS la question, jamais pendant.
   *
   * C'est le choix de Pierre : le regard doit rester au milieu. La ligne
   * attend donc que le décompte soit à l'écran, puis le temps que le profil
   * lui donne, pour ne pas écrire dans la même seconde que les points.
   */
  const debutDuDecompte = debutDe(script, "points");
  const ligneDuCahierEcrite =
    shown.points && (debutDuDecompte === null || elapsedMs >= debutDuDecompte + reglage.rythmes.cahierEcritureMs);

  /*
   * Le macaron s'adapte à la feuille au lieu de lui passer en travers.
   *
   * Il garde sa taille quand il n'y a pas de cahier — sous 1440 px, la marge
   * n'en porte pas — mais au-delà il se range dans le bandeau que la feuille
   * lui réserve.
   */
  const apparenceDesMacarons = {
    ...apparence,
    macaronPx: Math.round(Math.min(apparence.macaronPx, apparence.cahierLargeurPx * PART_DU_MACARON)),
  };

  // Typed out from the shared clock, so both screens are on the same character.
  const text = row.question.question;
  // Même frappe que pendant la partie (lib/duel/lecture.ts), sur une fenêtre
  // plus large : le projecteur a le temps, la question en jeu ne l'a pas.
  const typed = caracteresTapes(text, elapsedMs, TYPING_WINDOW_MS, TYPING_START_MS);

  /*
   * L'entrée choisie au Banc pour un bloc, et la clé qui la rejoue.
   *
   * Sans clé, un bloc toujours à l'écran — le tableau, les colonnes — ne
   * jouerait son entrée qu'une fois pour tout le projecteur. La clé change
   * avec la carte ET avec l'entrée, pour qu'un nouveau choix au Banc se voie
   * aussitôt. Aucune clé tant qu'aucune entrée n'est choisie : le bloc garde
   * exactement la vie qu'il avait.
   */
  const entree = (bloc: BlocReglable) => classeDEntree(reglage.entrees[bloc]);
  const cleDEntree = (bloc: BlocReglable) =>
    reglage.entrees[bloc] ? `${row.question.id}:${reglage.entrees[bloc]}` : undefined;

  return (
    <>
      {/* La teinte d'ambiance, sur toute la scène.
          Elle était posée sur la colonne de contenu : sur un écran large, elle
          dessinait un rectangle plus clair au milieu, aux bords nets, au lieu
          de colorer le duel. Une couche plein cadre, au-dessus du décor
          (z-index 0) et sous le contenu (z-index 10), fait ce qui était voulu.

          Elle n'arrive qu'au verdict : la couleur d'une carte se déduit de son
          scénario, donc du résultat. Voir teinteDeLaScene. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] transition-colors duration-700"
        style={{ background: teinteDeLaScene(script.mood, shown.answer) }}
      />
      {/* Pas de `relative z-10` ici : l'enveloppe de l'écran du duel en posait déjà un,
          et un second contexte d'empilement plein écran fait composer sa boîte
          à part — sous Firefox, un voile gris d'environ 11 % apparaît sur elle
          seule, avec une arête nette à la limite de la colonne. */}
      {/* Point d'accroche des parcours : ils déroulent la carte à l'espace et
          doivent savoir quand elle est au bout. Rien ne le dit plus à l'écran
          depuis que le bouton d'étape a disparu. */}
      {/* Les durées et les courbes du profil descendent d'ici : les règles de
          `app/globals.css` les lisent en `var()`, avec la valeur d'origine en
          repli. Rien à changer dans la feuille de style pour régler une
          animation, et rien ne bouge tant qu'aucun profil n'est posé. */}
      {/*
        Le rognage est à l'ÉCRAN, la colonne est dedans.
        Les deux tenaient sur le même élément : la colonne de lecture — large
        d'un millier de pixels, centrée — coupait aussi tout ce qui en
        sortait. Un bloc qu'on déplace depuis le Banc butait donc contre elle,
        alors que la scène est bien plus large : les macarons vivent dans les
        marges, et un énoncé poussé de vingt pour cent y a toute la place.
        Séparés, un bloc peut sortir de la colonne et n'est plus coupé que par
        le bord de l'écran, qui est la seule limite vraie.
      */}
      <div className={`${sansCommandes ? "h-full" : "h-dvh"} w-full overflow-hidden`}>
      <div
        data-reveal={done ? "fini" : "en-cours"}
        // `h-full` au banc, `h-dvh` en partie : là-bas la hauteur vient du
        // cadre de référence (seize par neuf), et prendre celle de la fenêtre
        // ferait croire au projecteur qu'il a la hauteur du navigateur — sa
        // colonne dépassait alors le cadre, qui en rognait le bas.
        className={`mx-auto flex h-full w-full max-w-5xl flex-col px-10 py-4`}
        style={variablesDuReveal(reglage)}
      >
      {lastCallOpen && (
        <Stinger
              entree={reglage.entrees.stickers}
              vinyle={reglage.stickers.vinyle}
          key={DERNIERE_QUESTION}
          rarete={rareteDuSticker(reglage.stickers.rarete, cleDe(DERNIERE_QUESTION))}
          title={DERNIERE_QUESTION}
          subtitle="Tout se joue ici."
          tone="var(--candy-gold)"
          joker={false}
          playFx={playFx}
          placement={placements.stickers}
          decollable={decollable}
          // Sa fenêtre s'ouvre en tête de scénario : le temps écoulé EST son âge.
          depuisMs={stickerFige ? imageFigee : dansLeBanc ? elapsedMs : undefined}
          expire={lastCallExpire}
          onTear={() => decoller(DERNIERE_QUESTION)}
        />
      )}

      {/* Deux branches, pas une réécriture : l'empilement en est une à côté,
          et le chemin d'une seule carte remplacée à chaque question reste
          entier quand `empileALaQuestion` est faux. */}
      {reglage.stickers.empileALaQuestion
        ? pile.map((carte, rang) => (
            <Stinger
              entree={reglage.entrees.stickers}
              vinyle={reglage.stickers.vinyle}
              key={carte.id}
              rarete={rareteDuSticker(reglage.stickers.rarete, carte.id)}
              title={carte.title}
              subtitle={carte.subtitle}
              tone={carte.tone}
              joker={carte.joker}
              cote={carte.cote}
              playFx={playFx}
              placement={placementEmpile(placements.stickers, rang)}
              decollable={decollable}
              depuisMs={dansLeBanc ? imageFigee : undefined}
              // En partie, elle reste à l'écran si le projecteur se termine
              // sans qu'on l'ait décollée — voir lib/stickers/planche.ts.
              persistant={dansLeBanc ? undefined : carte.id}
              onTear={() => {
                // Retenue comme décollée, sans quoi l'empilement la remettrait
                // au tic suivant. Sa propre clé, et non celle de la question à
                // l'écran : une carte empilée peut venir d'une question passée.
                decolleesDeLaPile.current.add(carte.id);
                setPile((avant) => avant.filter((c) => c.id !== carte.id));
              }}
            />
          ))
        : stingerOpen &&
          headlineCard && (
            <Stinger
              entree={reglage.entrees.stickers}
              vinyle={reglage.stickers.vinyle}
              key={headlineCard.title}
              // La graine est celle du décollement : la question et le titre,
              // que les deux écrans partagent — ils tirent donc la même rareté.
              rarete={rareteDuSticker(reglage.stickers.rarete, cleDe(headlineCard.title))}
              title={headlineCard.title}
              subtitle={headlineCard.subtitle}
              tone={headlineCard.tone}
              joker={headlineCard.joker}
              cote={headlineCard.cote}
              playFx={playFx}
              placement={placements.stickers}
              decollable={decollable}
              depuisMs={stickerFige ? imageFigee : dansLeBanc ? elapsedMs - debutDuSticker : undefined}
              expire={stickerExpire}
              persistant={dansLeBanc ? undefined : cleDe(headlineCard.title)}
              onTear={() => decoller(headlineCard.title)}
            />
          )}

      {/* `data-bloc` : des repères inertes, posés pour le banc d'essai, qui
          s'en sert pour savoir quel réglage un clic désigne. Ils ne changent
          rien au jeu — aucun style, aucun comportement — et les poser ici
          évite au banc de deviner des positions à l'écran, qui bougent d'un
          temps à l'autre. */}
      <div
        key={cleDEntree("tableau")}
        data-bloc="tableau"
        className={entree("tableau") || undefined}
        style={{ fontSize: `${apparence.scoreTexte}rem`, ...stylePlacement(placements.tableau) }}
      >
      <ScoreBoard
        mine={shown.points ? afterMine : beforeMine}
        theirs={shown.points ? afterTheirs : beforeTheirs}
        me={me}
        them={them}
        gainedMine={pointsOf(row, true)}
        gainedTheirs={pointsOf(row, false)}
        showGains={shown.points}
        justesMine={justesRevelees(correctsOf(true), index, shown.points)}
        justesTheirs={justesRevelees(correctsOf(false), index, shown.points)}
      />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        {/* Un seul bouton, celui qui fait avancer la partie. Dérouler les
            temps d'une carte se fait à l'espace (ou à la croix) : c'est un
            geste qu'on répète, il n'a pas à occuper une cible à l'écran. */}
        {sansCommandes ? null : isHost ? (
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => demander("suite")}
            data-gamepad-default=""
            // A la manette, A y valide la carte au lieu de la couper : voir
            // use-gamepad-navigation.ts.
            data-gamepad-valider=""
            className={`candy-btn px-5 py-2 text-sm text-[var(--candy-ink)] ${done ? "duel-pop" : ""}`}
            style={{
              background: "var(--candy-win)",
              borderColor: "var(--candy-win-deep)",
              // Tant que la carte se déroule, le bouton est là mais en
              // retrait : il coupe ce qui reste à voir, ce n'est pas le geste
              // qu'on propose en premier.
              opacity: done ? 1 : 0.55,
            }}
          >
            {last ? "Voir le résultat" : "Question suivante ›"}
          </button>
          {/* La bascule est ici, contre le bouton qu'elle remplace : c'est là
              qu'on se dit « encore un clic ». */}
          <button
            type="button"
            aria-pressed={auto}
            onClick={() => {
              const suite = !auto;
              setAuto(suite);
              writeRevealAuto(suite);
            }}
            title={auto ? "Le projecteur enchaîne tout seul" : "Enchaîner les cartes sans les relancer"}
            className="candy-btn flex items-center gap-1.5 px-3 py-2 text-xs"
            style={
              auto
                ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                : { background: "var(--card)" }
            }
          >
            <span
              aria-hidden="true"
              className={`inline-block size-2 rounded-full ${auto ? "duel-pulse" : ""}`}
              style={{ background: auto ? "var(--candy-ink)" : "var(--muted-foreground)" }}
            />
            Auto
          </button>
          </div>
        ) : (
          // L'invité ne fait pas avancer le projecteur : quelqu'un doit donner
          // le rythme d'une séance qu'on regarde à deux, et c'est celui qui a
          // lancé la partie. Le dire, plutôt que de laisser un bouton absent
          // faire croire à un écran figé.
          <span className="duel-rise text-xs text-muted-foreground">
            <span className="duel-pulse mr-1.5 inline-block size-2 rounded-full bg-sky-500 align-middle" />
            {done ? `${them} lit… la suite viendra de lui.` : `${them} donne le rythme`}
          </span>
        )}
        <div className="flex items-center gap-1.5">
          {/* Le nom du temps fort n'apparaît qu'une fois la bonne réponse
              donnée. Affiché d'emblée, il vendait la mèche : lire « Le désert »
              avant même de voir les réponses, c'est savoir que personne n'a
              trouvé — et le projecteur n'a plus rien à révéler. */}
          {script.label && shown.answer && (
            <span className="duel-rise mr-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-widest" style={{ color: enTexte(mood.tone) }}>
              {script.label}
            </span>
          )}
          {script.steps.map((_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: les temps n'ont pas d'autre identité que leur rang
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${i <= stepIndex ? "w-4 bg-foreground" : "w-2 bg-border"}`}
            />
          ))}
          {/* Nommé : « 3/3 » s'écrit aussi dans le bilan, pour une matière
              réussie de bout en bout, et un parcours qui viserait le texte
              seul tomberait sur deux éléments. */}
          <span
            data-testid="compteur-cartes"
            className="ml-1.5 text-xs tabular-nums text-muted-foreground"
          >
            {index + 1}/{results.length}
          </span>
        </div>
      </div>

      {/* La scène, fixe. Chaque temps ajoute une information et n'en retire
          aucune : la question reste posée, les deux colonnes se remplissent
          côte à côte, la bonne réponse s'installe entre elles.

          C'est l'inverse de la version précédente, où un seul chapitre
          occupait le centre puis cédait la place au suivant en se réduisant à
          une pastille de rappel. On voyait bien l'information en grand, mais
          elle filait se ranger, et comparer les deux joueurs demandait de
          relire ailleurs ce qu'on venait de voir. */}
      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3">
        {/* Une enveloppe pour le placement, et non l'élément lui-même :
            `duel-curtain` anime déjà sa `transform`, et poser la nôtre
            dessus, c'est lui prendre la propriété des mains. */}
        <div data-bloc="enonce" className="shrink-0" style={stylePlacement(placements.enonce)}>
        <div
          key={`${row.question.id}:${reglage.entrees.enonce}`}
          className={`${entree("enonce") || "duel-curtain"} candy-card px-6 py-4`}
          style={{ borderRadius: `${apparence.blocRayon}rem` }}
        >
          {row.question.image && typed >= text.length && (
            // eslint-disable-next-line @next/next/no-img-element -- illustration distante (Wikimedia), pas un asset local optimisable
            <img src={row.question.image} alt="" className="duel-rise mx-auto mb-3 max-h-28 w-auto rounded-xl border-[3px] border-foreground/15 object-contain" />
          )}
          {/* L'échelle de l'énoncé se pose sur l'enveloppe : la machine à
              écrire ne prend qu'une classe, et lui ajouter un style pour ce
              seul usage aurait élargi son contrat sans raison.

              Elle DÉCROÎT avec la longueur (remDEnonce). Un `line-clamp-3`
              coupait les questions fleuves au bout de trois lignes, points de
              suspension compris : on rejouait une question dont on ne pouvait
              pas lire la fin. Rapetisser vaut mieux que tronquer. */}
          <div style={{ fontSize: `${remDEnonce(text) * apparence.enonceTexte}rem` }}>
          <MachineAEcrire
            texte={text}
            depuisMs={elapsedMs}
            fenetreMs={TYPING_WINDOW_MS}
            debutMs={TYPING_START_MS}
            imposee={dansLeBanc}
            className="text-center font-extrabold leading-snug break-words"
          />
          </div>
        </div>
        </div>

        {/* shrink-0 : les colonnes prennent la hauteur de leur contenu, et
            non une part égale de la scène. Étirées, elles laissaient un
            grand vide entre la réponse et la ligne de points, et volaient
            à la courbe la place dont elle a besoin au dernier temps.

            Le placement porte sur les trois colonnes d'un bloc : les déplacer
            séparément décollerait la bonne réponse d'entre les deux joueurs,
            qui est tout ce que cette rangée raconte. */}
        <div
          className="grid shrink-0 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)_minmax(0,1fr)]"
          style={stylePlacement(placements.colonnes)}
        >
          <PlayerColumn
            key={cleDEntree("colonnes")}
            entree={reglage.entrees.colonnes}
            entreeCapsule={reglage.entrees.capsule}
            who={me}
            avatar={isHost ? state.hostAvatar : state.guestAvatar}
            tone={apparence.couleurMien}
            apparence={apparence}
            placementCapsule={placements.capsule}
            side="left"
            stake={myStake}
            choice={isHost ? row.hostChoice : row.guestChoice}
            correct={shown.answer ? myCorrect : null}
            showStake={shown.stakeA}
            showChoice={shown.bubbleA}
          />

          <div
            key={cleDEntree("reponse")}
            data-bloc="reponse"
            className={`${entree("reponse")} candy-card flex min-w-0 flex-col items-center justify-center gap-3 overflow-hidden px-5 py-4 text-center`}
            style={stylePlacement(placements.reponse)}
          >
            <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.25em] text-muted-foreground">La bonne réponse</p>
            {shown.answer ? (
              <>
                {/* Le corps suit la longueur : le corpus mêle des réponses
                    d'un mot et des définitions de deux cents caractères, et
                    les secondes remplissaient la carte entière au corps des
                    premières, poussant le décompte hors de l'écran. On
                    rapetisse plutôt qu'on ne tronque — une réponse coupée ne
                    se vérifie plus, et c'est ce qu'on vient lire. */}
                <p
                  className={`duel-sweep max-w-full break-words ${styleDeBonneReponse(row.question.answer)}`}
                  style={{ color: "var(--candy-win-texte)" }}
                >
                  {row.question.answer}
                </p>
                {/* La description seule, sans sa source : le projecteur n'est
                    pas l'écran où l'on vérifie — c'est « Mes erreurs » qui
                    garde le texte entier et son lien.

                    `max-w-full` en plus : dans une colonne flex centrée, un
                    enfant prend sa largeur de contenu, et une adresse sans
                    coupure la poussait hors du cadre. C'est cette contrainte
                    qui contient, `break-words` seul n'y suffisait pas. */}
                {explicationCourte(row.question.explanation) && (
                  <p className="duel-rise line-clamp-4 max-w-full break-words text-xs leading-relaxed text-muted-foreground">
                    {explicationCourte(row.question.explanation)}
                  </p>
                )}
              </>
            ) : (
              <span className="duel-pulse text-4xl text-muted-foreground" aria-hidden="true">?</span>
            )}
          </div>

          <PlayerColumn
            key={cleDEntree("colonnes")}
            entree={reglage.entrees.colonnes}
            entreeCapsule={reglage.entrees.capsule}
            who={them}
            avatar={isHost ? state.guestAvatar : state.hostAvatar}
            tone={apparence.couleurSien}
            apparence={apparence}
            placementCapsule={placements.capsule}
            side="right"
            stake={theirStake}
            choice={isHost ? row.guestChoice : row.hostChoice}
            correct={shown.answer ? theirCorrect : null}
            showStake={shown.stakeB}
            showChoice={shown.bubbleB}
          />
        </div>

        {/* Le décompte, sous les colonnes et non dedans : deux additions à la
            même hauteur se comparent d'un regard. */}
        {shown.points && (
          <Decompte
            key={cleDEntree("decompte")}
            entree={reglage.entrees.decompte}
            mien={myBreakdown}
            sien={theirBreakdown}
            me={me}
            them={them}
            avatarMien={isHost ? state.hostAvatar : state.guestAvatar}
            avatarSien={isHost ? state.guestAvatar : state.hostAvatar}
            facteur={facteurDuRythme}
            apparence={apparence}
            placement={placements.decompte}
            rythmes={reglage.rythmes}
            depuisMs={depuisLe("points")}
          />
        )}

        {/* Enveloppes de placement, comme pour l'énoncé : le banc les rend
            cliquables, et un réglage qui ne déplacerait rien serait pire que
            pas de réglage. */}
        {shown.timeline && myMs !== null && theirMs !== null && (
          <div key={cleDEntree("frise")} data-bloc="frise" className={entree("frise") || undefined} style={stylePlacement(placements.frise)}>
          <TimeDuel
            myMs={myMs}
            theirMs={theirMs}
            limitMs={myBreakdown?.limitMs ?? theirBreakdown?.limitMs ?? Math.max(myMs, theirMs)}
            me={me}
            them={them}
            avatarMien={isHost ? state.hostAvatar : state.guestAvatar}
            avatarSien={isHost ? state.guestAvatar : state.hostAvatar}
            // Le point de vitesse est repris du décompte plutôt que recalculé :
            // la frise ne peut pas désigner quelqu'un que le barème n'a pas payé.
            vainqueur={myBreakdown?.speedBonus ? me : theirBreakdown?.speedBonus ? them : null}
            graine={row.question.id}
            depuisMs={depuisLe("timeline")}
            facteur={facteurDuRythme}
            rythmes={reglage.rythmes}
            apparence={apparence}
          />
          </div>
        )}

        {/* Le graphique en bandeau, et non plus en chapitre plein écran : il
            occupait la moitié de l'écran pour deux points sur dix questions. */}
        {shown.chart && (
          <div
            key={cleDEntree("courbe")}
            data-bloc="courbe"
            className={`${entree("courbe")} flex min-h-0 flex-1 flex-col`}
            style={stylePlacement(placements.courbe)}
          >
          <DuelChart
            mine={minePoints}
            theirs={theirPoints}
            me={me}
            them={them}
            upTo={index + 1}
            className="ui-arrivee candy-panel min-h-0 flex-1 px-4 py-3"
            apparence={apparence}
          />
          </div>
        )}
      </div>

        {/* En bas à droite, et en bouton plutôt qu'en lien souligné : c'est
            une sortie qu'on cherche du regard quand on l'a décidé, pas une
            note de bas de page. */}
        <div className={`mt-2 flex justify-end${sansCommandes ? " hidden" : ""}`}>
          <button
            type="button"
            onClick={() => demander("recap")}
            disabled={monVote === "recap"}
            className="candy-btn bg-card px-4 py-2 text-xs disabled:opacity-60"
          >
            {monVote === "recap" ? "En attente…" : "Passer au récapitulatif ›"}
          </button>
        </div>
      </div>
      </div>

      {/* L'espace et la croix de la manette font avancer le projecteur sans
          viser un bouton : c'est une séquence qu'on regarde, pas un formulaire
          qu'on remplit. Le geste est le même que le bouton principal. */}
      {/* Les macarons du profil. Leur côté et leur place viennent du
          catalogue : par défaut les marges, à gauche le joueur et à droite
          l'adversaire — le même côté que leurs colonnes.

          Pas au banc : il pose la sienne, qu'on attrape à la souris. */}
      {/* Le cahier, sous les macarons : un macaron vivant se lit alors comme
          collé sur la feuille. Il ne relit que `results` — rien n'est accumulé,
          donc reculer la frise du Banc le fait reculer avec elle. */}
      <Cahier
        faits={{
          results,
          index,
          isHost,
          ligneEnCoursEcrite: ligneDuCahierEcrite,
          defs: reglage.macarons,
        }}
        apparence={apparence}
        placement={placements.cahier}
        // Au Banc la scène est posée dans une boîte mise à l'échelle, où
        // `100vw` vaut la fenêtre réelle : un seuil en largeur d'écran y
        // mentirait, et le bloc serait irréglable. Même issue que les macarons.
        dans={dansLeBanc ? "cadre" : "ecran"}
      />

      {!dansLeBanc && (
        <CoucheDeMacarons macarons={macarons} placement={placements.macarons} apparence={apparenceDesMacarons} question={row.question.id} />
      )}

      {/* Sans raccourci au banc : l'espace y avance déjà le curseur, et les
          deux gestes se disputeraient la même touche. */}
      {/* La dernière carte garde son clic : « Voir le résultat » emmène les
          deux joueurs au récapitulatif, et cette sortie-là se décide. */}
      <AvanceAutomatique
        actif={auto && !sansCommandes && isHost && done && !last && monVote !== "suite"}
        attenteMs={PAUSE_AVANT_LA_SUITE_MS * facteur}
        onAvancer={() => demander("suite")}
      />

      {sansCommandes ? null : (
      <RaccourciValider
        onValider={() => {
          if (!done) onSkipTo(prochainTemps * facteur);
          // Dérouler la carte est à tout le monde — on ne fait qu'accélérer
          // ce qui allait arriver. Passer à la suivante est à l'hôte.
          else if (isHost) demander("suite");
        }}
      />
      )}

      {sansCommandes ? null : (
        <AttenteDuel
          moi={monVote === "recap" ? "recap" : null}
          eux={state.opponentRevealVote === "recap" ? "recap" : null}
          them={them}
          onVote={demander}
        />
      )}
    </>
  );
}

/**
 * Le temps qu'on laisse à la dernière ligne avant d'enchaîner.
 *
 * `done` tombe quatre cents millisecondes avant la fin du scénario, pour que
 * le bouton s'anime pendant que ça se termine : enchaîner à cet instant
 * couperait la fin de la carte.
 *
 * Multipliée par le rythme comme tout le reste du projecteur : à « Rapide »
 * cette respiration serait la seule chose à garder sa longueur, et elle
 * pèserait d'autant plus lourd que le reste s'est raccourci.
 */
const PAUSE_AVANT_LA_SUITE_MS = 1_400;

/**
 * Enchaîne la carte suivante, quand on a demandé à ne plus cliquer.
 *
 * Un composant à part pour la même raison que RaccourciValider : le geste
 * dépend de valeurs calculées après les retours anticipés du projecteur, où
 * un crochet ne peut pas descendre — mais un enfant peut y monter.
 *
 * Le minuteur s'arme quand la carte est finie et se désarme dès qu'elle
 * tourne : rien ne s'accumule, et couper la bascule en cours de route annule
 * l'avance en attente.
 */
function AvanceAutomatique({
  actif,
  attenteMs,
  onAvancer,
}: {
  actif: boolean;
  attenteMs: number;
  onAvancer: () => void;
}) {
  const dernier = useRef(onAvancer);
  useEffect(() => {
    dernier.current = onAvancer;
  });

  useEffect(() => {
    if (!actif) return;
    const id = window.setTimeout(() => dernier.current(), attenteMs);
    return () => window.clearTimeout(id);
  }, [actif, attenteMs]);

  return null;
}

/**
 * L'espace, l'entrée et la croix de la manette, reliés au geste principal.
 *
 * Un composant à part parce que les raccourcis se déclarent dans un effet, et
 * que le geste dépend de valeurs calculées après les retours anticipés du
 * projecteur : les crochets ne peuvent pas descendre là où le geste est connu,
 * mais un enfant peut y monter.
 */
function RaccourciValider({ onValider }: { onValider: () => void }) {
  const dernier = useRef(onValider);
  // Rafraîchi dans un effet et non pendant le rendu : le geste change à chaque
  // temps du projecteur, et l'écouteur, lui, n'est posé qu'une fois.
  useEffect(() => {
    dernier.current = onValider;
  });

  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      // Un bouton déjà sous le curseur reçoit son propre clic du navigateur :
      // s'en mêler ferait jouer le geste deux fois.
      const cible = e.target as HTMLElement | null;
      if (cible?.closest("button, a, input, select, textarea")) return;
      e.preventDefault();
      dernier.current();
    };
    const aLaManette = () => dernier.current();
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:valider", aLaManette);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:valider", aLaManette);
    };
  }, []);

  return null;
}

/**
 * La fenêtre d'attente sur le récapitulatif.
 *
 * Filer au récapitulatif escamote ce que l'autre n'a peut-être pas fini de
 * lire, et ne se rattrape pas : les deux doivent le vouloir. Cette fenêtre dit
 * où en est l'autre, et propose le même geste à qui ne s'est pas encore
 * prononcé — pour qu'attendre ne soit jamais la seule option offerte.
 *
 * L'avance d'une carte à l'autre, elle, n'attend personne : elle appartient à
 * l'hôte, et rien ne s'affiche ici pour elle.
 */
function AttenteDuel({
  moi,
  eux,
  them,
  onVote,
}: {
  moi: RevealVote | null;
  eux: RevealVote | null;
  them: string;
  onVote: (vote: RevealVote) => void;
}) {
  if (!moi && !eux) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
      <div className="ui-arrivee candy-card pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm shadow-lg">
        {moi && (
          <span className="flex items-center gap-2">
            <span className="duel-pulse inline-block size-2 rounded-full bg-emerald-500" />
            Tu demandes le récapitulatif.
          </span>
        )}
        {eux ? (
          <span className="font-black" style={{ color: "var(--candy-gold)" }}>
            {them} demande le récapitulatif.
          </span>
        ) : (
          <span className="text-muted-foreground">En attente de {them}…</span>
        )}
        {/* Ce que l'autre a demandé, proposé tel quel : accepter sa demande
            doit être un geste, pas une recherche du bon bouton derrière la
            fenêtre. */}
        {!moi && eux && (
          <button
            type="button"
            onClick={() => onVote(eux)}
            data-gamepad-default=""
            className="candy-btn px-4 py-1.5 text-xs text-[var(--candy-ink)]"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            D&apos;accord, le récapitulatif
          </button>
        )}
      </div>
    </div>
  );
}
