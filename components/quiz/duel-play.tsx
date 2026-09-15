"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitSession } from "@/app/actions";
import { amplitudeFor, useMasterVolume, useMusicVolume } from "@/lib/audio";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { useSondage } from "@/lib/reseau/sondage";
import { readFxEnabled, readFxVolume } from "@/lib/settings";
import {
  abandonDuelAction,
  voteDuelRevealAction,
  setDuelAvatarAction,
  setDuelConfidenceAction,
  setDuelReadyAction,
  skipDuelRevealBeatsAction,
  startDuelRevealAction,
  submitDuelAnswerAction,
} from "@/app/duel/actions";
import { DuelMenu } from "@/components/quiz/duel-menu";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { DuelResults } from "@/components/quiz/duel-results";
import { DuelReveal } from "@/components/quiz/duel-reveal";
import { type DuelSound, useDuelSounds } from "@/components/quiz/duel-sounds";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";
import { AVATAR_KEY } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { ChronoDebug } from "@/components/debug/chrono-debug";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { caracteresTapes, chiffreDuDecompte, depuisDebutDeLecture, phaseDeQuestion } from "@/lib/duel/lecture";
import { saigneePour } from "@/lib/duel/scoring";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import { NAV_BACK } from "@/lib/nav/transition";
import type { DuelState, RevealVote } from "@/lib/duel/queries";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";

/** Fisher-Yates, same as lib/quiz/queries.ts's shuffled — duplicated here since that one isn't meant for client bundles (pulls in the db layer via its neighbors). */
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Une note par proposition, dans l'ordre où elles s'affichent : parcourir les réponses joue une gamme. */
const PICK_TONES: DuelSound[] = ["pick", "pick2", "pick3", "pick4"];

export function DuelPlay({
  duelId,
  username,
  resultsBadge,
  resultsFooter,
  abandonAction,
  onRevealDone,
  lobbyCode,
  chronoDebug = false,
  recapDirect = false,
}: {
  duelId: string;
  username: string;
  /** Affiche le chrono de mise au point — réservé à une partie ouverte depuis le mode debug. */
  chronoDebug?: boolean;
  /** Saute le projecteur et ouvre le récapitulatif — le mode debug s'en sert pour n'observer que l'écran de fin. */
  recapDirect?: boolean;
  /** Shown right under the "Victoire"/"Défaite" title on the results screen — the Best of X match room uses this to make the round's outcome and the match score unmistakable, right where the player is already looking. */
  resultsBadge?: ReactNode;
  /** Replaces the results screen's default "Nouveau duel" link — the Best of X match room uses this to lead into the next round. */
  resultsFooter?: ReactNode;
  /** Replaces the default abandonDuelAction — the match room abandons the whole match, not just this round. */
  abandonAction?: (duelId: string) => void | Promise<void>;
  /** Fired once this duel's reveal has been played out — the match room waits for it before showing the running score. */
  onRevealDone?: () => void;
  /**
   * Le code à partager, quand ce n'est pas celui de ce duel-ci.
   *
   * Une manche de Playoffs est une duel_session comme une autre et porte donc
   * son propre code — mais ce n'est pas celui qui fait entrer quelqu'un dans
   * le match. Le salon affichait ce code de manche, que « Rejoindre des
   * Playoffs » ne trouvait évidemment pas : il cherche dans duel_match.
   */
  lobbyCode?: string;
}) {
  const [state, setState] = useState<DuelState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [revealWatched, setRevealWatched] = useState(recapDirect);
  const answeringRef = useRef(false);
  const statsSubmittedRef = useRef(false);

  // The reveal is shared, so polling has to outlive the duel itself — it's
  // how one player's "question suivante" reaches the other's screen. It stops
  // once there is nothing left that either side can change.
  const revealDone = state?.status === "finished" && (revealWatched || state.revealIndex >= state.totalQuestions);
  const idle = state?.status === "abandoned" || revealDone;

  // Ce que la barre système ne peut pas deviner de l'adresse : la partie
  // tourne-t-elle encore ? Déclaré ici seulement quand ce duel se joue seul —
  // dans un match, c'est DuelMatchPlay qui possède la réponse, une manche
  // pouvant être finie alors que le match continue.
  const autonome = abandonAction === undefined;
  useEffect(() => {
    if (!autonome) return;
    setPartieEnCours(statutEnJeu(state?.status));
    return () => setPartieEnCours(false);
  }, [autonome, state?.status]);
  // Re-fires on every render while revealDone holds; the match room's handler
  // is idempotent (it adds to a Set), which is cheaper than memoising a
  // one-shot ref here.
  useEffect(() => {
    if (revealDone) onRevealDone?.();
  }, [revealDone, onRevealDone]);
  // The countdown, on the other hand, is only meaningful while a question is
  // open; left running it re-renders this component four times a second
  // behind the reveal for nothing.
  const playing = state?.status === "playing";
  // Le menu a sa propre musique ; les deux ne doivent jamais se chevaucher.
  const inMenu = state?.status === "waiting";

  // Une relance à la demande, après une action : le sondage a son propre
  // rythme, mais on n'attend pas la seconde suivante pour voir son geste
  // pris en compte.
  const poll = useCallback(async () => {
    try {
      const res = await fetch(`/api/duel/${duelId}`);
      if (res.ok) setState(await res.json());
    } catch {
      // Le sondage régulier s'occupe de la coupure et le dit à l'écran ;
      // ici, il n'y a rien à faire de plus que de ne pas casser.
    }
  }, [duelId]);

  const { horsLigne } = useSondage<DuelState>(`/api/duel/${duelId}`, setState, !idle);

  /*
   * Le détail de fin de partie, réclamé UNE fois.
   *
   * Il pèse 91 % de l'état — les questions avec leur solution, le barème, le
   * détail par question — et ne change plus une fois la partie finie. Le
   * sondage ne le porte donc plus : on le demande au moment où le duel se
   * termine, et on le garde. Deux mégaoctets d'octets identiques par
   * projecteur et par joueur en moins.
   */
  const [resultats, setResultats] = useState<Pick<DuelState, "results" | "summary"> | null>(null);
  const fini = state?.status === "finished";
  /** Une demande à la fois : le sondage relance l'effet chaque seconde. */
  const demandeRef = useRef(false);
  useEffect(() => {
    if (!fini || resultats || demandeRef.current) return;
    demandeRef.current = true;
    let vivant = true;
    // `no-store` : cette réponse dépend de l'instant, et une réponse gardée
    // d'avant la fin de partie ne porterait aucun résultat.
    fetch(`/api/duel/${duelId}?resultats=1`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((recu: DuelState | null) => {
        // On ne retient que ce qui en porte vraiment. Retenir une réponse
        // vide fermerait la porte : l'état serait « demandé », et l'écran
        // attendrait un détail qui ne viendrait jamais.
        if (vivant && recu?.results) setResultats({ results: recu.results, summary: recu.summary });
      })
      .catch(() => {
        // Le sondage continue ; le prochain tour redemandera.
      })
      .finally(() => {
        demandeRef.current = false;
      });
    return () => {
      vivant = false;
    };
    // `state` en dépendance : c'est le sondage qui rythme les reprises, une
    // par seconde au plus, et elles s'arrêtent dès que le détail est là.
  }, [fini, resultats, duelId, state]);

  /** L'état complet, tel que les écrans de fin l'attendent. */
  const etat = useMemo(() => (state && resultats ? { ...state, ...resultats } : state), [state, resultats]);

  // Local tick for a smooth countdown between polls — the timer's source of
  // truth stays questionStartedAtMs from the server either way.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [playing]);

  // Le choix part au serveur — l'adversaire doit voir la figure — et reste sur
  // l'appareil pour être reproposé au duel suivant.
  const pickAvatar = useCallback(
    (id: string) => {
      try {
        window.localStorage.setItem(AVATAR_KEY, id);
      } catch {
        /* stockage refusé : le choix vaut quand même pour cette partie */
      }
      setDuelAvatarAction(duelId, id).then(poll);
    },
    [duelId, poll],
  );

  const finishReveal = useCallback(() => setRevealWatched(true), []);
  const voteReveal = useCallback(
    (vote: RevealVote) => {
      voteDuelRevealAction(duelId, vote).then(poll);
    },
    [duelId, poll],
  );
  const skipRevealTo = useCallback(
    (versMs: number) => {
      skipDuelRevealBeatsAction(duelId, versMs).then(poll);
    },
    [duelId, poll],
  );
  const startReveal = useCallback(() => {
    startDuelRevealAction(duelId).then(poll);
  }, [duelId, poll]);

  // Volume and sound effects are declared here, ahead of the callbacks that
  // fire them — a `const` referenced before its declaration is in its
  // temporal dead zone, and useCallback captures it as the component renders.
  //
  // The slider position (not the amplitude — see toAmplitude) is remembered
  // across duels as a preference. Guarded for SSR, where these initialisers
  // also run. Stored under its own key: the old one held a raw amplitude,
  // which under the current curve would read as a much louder position than
  // it was set to.
  // Les dosages viennent des Options ; le volume principal, de la barre
  // système. La salle de duel ne porte plus ses propres curseurs : ils
  // occupaient le haut de l'écran de jeu et faisaient double emploi.
  const level = useMusicVolume();
  const master = useMasterVolume();
  // Les bruitages sont lus au montage : l'écran Options n'est pas atteignable
  // sans quitter cette page, leur valeur ne peut donc pas changer sous nous.
  const [fxOn] = useState(readFxEnabled);
  const [fxLevel] = useState(readFxVolume);
  const playFx = useDuelSounds(fxOn, fxLevel);

  // Un son par chiffre du décompte, sur le changement de chiffre. La voix est
  // le seul repère commun aux deux joueurs avant que la question n'arrive.
  const countdownLeft =
    playing && state?.questionStartedAtMs && state.currentIndex === 0
      ? chiffreDuDecompte(now - state.questionStartedAtMs, true)
      : 0;
  const spokenRef = useRef(0);
  useEffect(() => {
    if (countdownLeft <= 0 || countdownLeft > 3 || spokenRef.current === countdownLeft) return;
    spokenRef.current = countdownLeft;
    playFx(`count${countdownLeft}` as DuelSound);
  }, [countdownLeft, playFx]);

  const shuffledChoices = useMemo(() => {
    if (!state?.question?.choices) return null;
    return shuffle(state.question.choices);
  }, [state?.question?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- reshuffle only when the question itself changes, not on every poll

  useEffect(() => {
    if (fini && resultats && !statsSubmittedRef.current) {
      statsSubmittedRef.current = true;
      // Composées ici, et non au fil des réponses : le navigateur ne sait
      // plus si une réponse était bonne — il ne reçoit plus la solution
      // pendant la partie. Le serveur, lui, l'a corrigée, et la renvoie avec
      // les résultats, où l'information ne décide plus de rien. La certitude
      // part au passage, ce que l'ancienne version ne faisait pas.
      const jeSuisHote = state?.hostUsername === username;
      const miennes = (resultats.results ?? []).map((r) => ({
        questionId: r.question.id,
        correct: (jeSuisHote ? r.hostCorrect : r.guestCorrect) ?? false,
        confidence: (jeSuisHote ? r.hostConfidence : r.guestConfidence) ?? undefined,
      }));
      // Les statistiques sont un à-côté : la partie est finie et le reveal
      // se joue sur les tables duel_*. Une base indisponible ne doit pas
      // remonter en rejet non capturé au milieu de l'écran de fin.
      // Les statistiques se rangent par thème, et une liste de matières n'en
      // est pas un : une partie multi-matières compte pour la culture générale.
      const matieres = slugsDeMatieres(state?.theme ?? null);
      submitSession(matieres.length === 1 ? matieres[0] : "culture-generale", miennes).catch(() => {});
    }
  }, [fini, resultats, state?.theme, state?.hostUsername, username]);

  const question = state?.question;
  const myAnswered = state?.myAnswered ?? false;
  const questionStartedAtMs = state?.questionStartedAtMs ?? null;
  const [freeText, setFreeText] = useState("");

  // Keyed by question id rather than reset by an effect: a poll can deliver
  // the next question in the same tick as my own answer, and a
  // reset-on-change effect would leave the previous value showing for a frame.
  // `atMs` records when the pick was committed, so the header can show how
  // long it actually took rather than only what is left.
  const [pick, setPick] = useState<{ questionId: string; label: string; atMs: number } | null>(null);
  const mine = pick && pick.questionId === question?.id ? pick : null;
  const myPick = mine?.label ?? null;

  // Same reasoning as `pick` above: the server only ever confirms *that*
  // I've staked (state.myStaked, a bare boolean — see DuelState in
  // lib/duel/queries.ts) never *what*, so the value itself has to be
  // remembered locally to keep showing it once committed.
  const [stake, setStake] = useState<{ questionId: string; value: Confidence; atMs: number } | null>(null);
  const myStake = stake && stake.questionId === question?.id ? stake.value : null;

  // A pick can be changed for as long as the clock runs; it's the certainty
  // rating that commits it. The clock keeps running throughout, so changing
  // your mind costs speed rather than being free — the timestamp sent with
  // each change is the one that counts.
  const recordAnswer = useCallback(
    (label: string, tone: DuelSound = "pick") => {
      if (!question || answeringRef.current) return;
      answeringRef.current = true;
      // Le temps est mesuré ici, à l'instant du clic, et annoncé au serveur
      // qui le borne (voir tempsRetenu dans lib/duel/queries.ts). Chronométré
      // à la réception, il faisait payer sa latence à chaque joueur. Le
      // navigateur ne sait toujours pas si la réponse est bonne — et n'a
      // aucune raison de le savoir avant le reveal.
      const answeredAtMs = questionStartedAtMs ? Date.now() - questionStartedAtMs : 0;
      playFx(tone);
      setPick({ questionId: question.id, label, atMs: answeredAtMs });
      submitDuelAnswerAction(duelId, question.id, label, answeredAtMs).then(() => {
        answeringRef.current = false;
        poll();
      });
    },
    [duelId, poll, question, questionStartedAtMs, playFx],
  );

  const rateAnswer = useCallback(
    (value: Confidence) => {
      if (!question) return;
      playFx("commit");
      // C'est ce clic qui date le tour : il ferme la question, et c'est lui
      // que le projecteur fait courir. Mesuré ici, borné côté serveur.
      const stakedAtMs = questionStartedAtMs ? Date.now() - questionStartedAtMs : 0;
      setStake({ questionId: question.id, value, atMs: stakedAtMs });
      // La rêverie ne se déclenche que si l'attente commence réellement :
      // quand l'autre a déjà terminé, la question tourne aussitôt.
      if (!state?.opponentStaked) window.setTimeout(() => playFx("waiting", 0.55), 700);
      setDuelConfidenceAction(duelId, question.id, value, stakedAtMs).then(poll);
    },
    [duelId, poll, question, playFx, questionStartedAtMs, state?.opponentStaked],
  );

  const handleAnswer = useCallback(
    (choice: string, index: number) => recordAnswer(choice, PICK_TONES[index % PICK_TONES.length]),
    [recordAnswer],
  );
  const handleFreeAnswer = useCallback(() => {
    if (!question || !freeText.trim()) return;
    recordAnswer(freeText.trim());
  }, [recordAnswer, question, freeText]);

  // Background music — off by default, only shown at all once a track
  // actually exists in public/audio/duel/ (see app/api/duel/tracks). Random
  // order, reshuffled each time the playlist loops back to the start.
  const [tracks, setTracks] = useState<string[]>([]);
  // Le thème du menu : une seule piste, en boucle, distincte du fond des
  // questions. Déposer un fichier dans public/audio/duel-menu/ suffit.
  const [menuTrack, setMenuTrack] = useState<string | null>(null);
  const menuAudioRef = useRef<HTMLAudioElement>(null);
  // Les navigateurs refusent le son tant qu'aucun geste n'a eu lieu sur la
  // page. Ce drapeau bascule au premier clic et relance les deux lecteurs,
  // qui savent déjà lequel des deux doit sonner.
  const [unlocked, setUnlocked] = useState(false);
  const [playOrder, setPlayOrder] = useState<string[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  // Slider position (not amplitude — see toAmplitude), remembered across
  // duels as a preference. Guarded for SSR, where this initializer also runs.
  // Stored under its own key: the old one held a raw amplitude, which under
  // the new curve would read as a much louder position than it was set to.
  const audioRef = useRef<HTMLAudioElement>(null);
  // Read by the playback effect, which must not re-run every time the slider
  // moves — restarting a track on each drag step would be worse than the
  // volume being briefly wrong.
  // Lu par l'effet de lecture, qui ne doit pas se rejouer à chaque cran du
  // curseur : redémarrer une piste à chaque pas serait pire qu'un volume
  // brièvement faux.
  const levelRef = useRef(level);
  useEffect(() => {
    levelRef.current = level;
  }, [level]);

  // `volume` isn't a recognized JSX prop for <audio> in React's DOM typings
  // (despite React supporting it at runtime) — set imperatively instead.
  // Also re-applied once `tracks` arrives, since the element only mounts then.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = amplitudeFor(level);
  }, [level, master, tracks]);

  useEffect(() => {
    fetch("/api/duel/tracks")
      .then((res) => (res.ok ? res.json() : { tracks: [] }))
      .then((data: { tracks?: string[]; menu?: string[] }) => {
        setTracks(data.tracks ?? []);
        // Un thème de menu tiré au hasard : deux parties d'affilée n'ouvrent
        // pas sur la même musique.
        const menu = data.menu ?? [];
        setMenuTrack(menu.length ? menu[Math.floor(Math.random() * menu.length)] : null);
      });
  }, []);

  // La liste de lecture se constitue à l'arrivée des pistes — la musique étant
  // allumée d'emblée, il n'y a plus de clic pour la déclencher. Dérivée du
  // rendu plutôt que posée par un effet : un setState synchrone dans un effet
  // provoquerait un second rendu pour rien.
  const order = playOrder.length ? playOrder : tracks;

  // Premier geste sur la page : les navigateurs y autorisent enfin le son.
  useEffect(() => {
    if (unlocked) return;
    const unlock = () => setUnlocked(true);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [unlocked]);

  // Le duel s'ouvre en musique : c'est un jeu, pas un formulaire. On la coupe
  // en descendant le volume — principal ou musique — jusqu'au silence.
  const musicOn = amplitudeFor(level) > 0;

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    // Re-applied here, and again on loadeddata below, rather than trusting the
    // effect that watches `level`: a track starts playing on a source that was
    // just swapped in, and the first moments would otherwise come out at
    // whatever volume the element happened to carry — full, in practice.
    el.volume = amplitudeFor(levelRef.current);
    if (musicOn && !inMenu) el.play().catch(() => {});
    else el.pause();
  }, [musicOn, trackIndex, inMenu, unlocked, level, master]);

  // Le thème du menu s'arrête dès que la partie commence — sans quoi les deux
  // musiques se chevaucheraient, l'élément du menu survivant à son écran.
  useEffect(() => {
    const el = menuAudioRef.current;
    if (!el) return;
    el.volume = amplitudeFor(levelRef.current);
    if (inMenu && musicOn) el.play().catch(() => {});
    else el.pause();
  }, [inMenu, musicOn, unlocked, level, master]);

  const handleTrackEnded = useCallback(() => {
    if (trackIndex + 1 >= order.length) {
      setPlayOrder(shuffle(tracks));
      setTrackIndex(0);
    } else {
      setTrackIndex((i) => i + 1);
    }
  }, [trackIndex, order.length, tracks]);

  // Le détail de fin de partie arrive par un appel à part — il ne voyage plus
  // à chaque sondage. Tant qu'il n'est pas là, le projecteur n'a rien à
  // dérouler : on attend, plutôt que de le monter sur une liste vide.
  if (!etat || (etat.status === "finished" && !etat.results)) return <LoadingScreen />;


  const isHost = username === etat.hostUsername;
  const opponentUsername = isHost ? etat.guestUsername : etat.hostUsername;

  let body: ReactNode;

  if (etat.status === "waiting") {
    const myReady = isHost ? etat.hostReady : etat.guestReady;
    const theirReady = isHost ? etat.guestReady : etat.hostReady;
    body = (
      <DuelMenu
        myAvatar={isHost ? etat.hostAvatar : etat.guestAvatar}
        theirAvatar={isHost ? etat.guestAvatar : etat.hostAvatar}
        onPickAvatar={pickAvatar}
        code={lobbyCode ?? etat.code}
        me={playerName(username)}
        them={opponentUsername ? playerName(opponentUsername) : null}
        myReady={myReady}
        theirReady={theirReady}
        totalQuestions={etat.totalQuestions}
        mode={etat.mode}
        timerSeconds={etat.timerSeconds}
        onReady={() => {
          playFx("commit");
          setDuelReadyAction(duelId).then(poll);
        }}
      />
    );
  } else if (etat.status === "abandoned") {
    body = (
      <div className="mx-auto max-w-md px-6 py-10 text-center">
        <p className="mb-4 text-sm text-muted-foreground">Ce duel a été abandonné.</p>
        <Link href="/" transitionTypes={[NAV_BACK]} className="text-sm underline">
          Nouveau duel
        </Link>
      </div>
    );
  } else if (etat.status === "finished") {
    // The reveal first, then the figures.
    body =
      revealWatched || etat.revealIndex >= etat.totalQuestions ? (
        <DuelResults
          state={etat}
          isHost={isHost}
          myUsername={username}
          opponentUsername={opponentUsername}
          playFx={playFx}
          badge={resultsBadge}
          footer={resultsFooter}
        />
      ) : (
        <DuelReveal
          state={etat}
          isHost={isHost}
          myUsername={username}
          opponentUsername={opponentUsername}
          onStart={startReveal}
          onVote={voteReveal}
          onSkipTo={skipRevealTo}
          onDone={finishReveal}
          playFx={playFx}
        />
      );
  } else {
    const elapsedMs = etat.questionStartedAtMs ? now - etat.questionStartedAtMs : 0;
    // Le départ est daté en avance côté serveur : tant que le temps écoulé est
    // négatif, on est dans le décompte, et le chrono de la question n'a pas
    // encore commencé.
    // Réservé à la première question, comme l'est déjà le décompte sonore
    // (countdownLeft plus haut). Depuis que le départ est arrondi à la
    // seconde supérieure, le temps écoulé est brièvement négatif entre deux
    // questions aussi — sans cette garde, un « 1 » clignoterait à chaque
    // passage et verrouillerait les réponses le temps de s'afficher.
    const phase = phaseDeQuestion(elapsedMs, etat.currentIndex === 0);
    const countdown = chiffreDuDecompte(elapsedMs, etat.currentIndex === 0);
    // L'énoncé s'écrit pendant la lecture, comme au projecteur, et reste
    // entier ensuite : le chrono n'a pas à courir sur une phrase incomplète.
    const enonce = etat.question?.question ?? "";
    const tapes = phase === "reponse" ? enonce.length : caracteresTapes(enonce, depuisDebutDeLecture(elapsedMs));
    const limitMs = etat.timerSeconds * 1000;
    const timeUp = elapsedMs >= limitMs;
    // The clock never stops: picking an answer doesn't buy any time, so
    // hesitating between two options is paid for in speed bonus.
    const running = Math.min(1, Math.max(0, 1 - elapsedMs / limitMs));
    // Picking stays open until the rating commits it, or the clock closes it.
    const locked = etat.myStaked || timeUp || phase !== "reponse";
    // La barre dit le temps qui reste à qui la voit ; ceci le dit aux autres.
    // Une fois la réponse engagée, plus rien à annoncer : le chrono ne décide
    // plus de rien pour ce joueur.
    const secondesRestantes = Math.max(0, Math.ceil((limitMs - Math.max(0, elapsedMs)) / 1000));
    // Ce que le retard a déjà coûté, tant que la certitude n'est pas posée.
    const saigneeEnCours = etat.myStaked ? 0 : saigneePour(Math.max(0, elapsedMs - limitMs));

    body = (
      <div className="mx-auto w-full max-w-5xl px-10 pb-12 pt-[5vh]">
        {/* Le décompte, par-dessus tout : la partie ne commence plus sur un
            changement d'écran mais sur un départ annoncé. */}
        {countdown > 0 && (
          <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
            <span
              key={countdown}
              className="duel-boing candy-word text-[10rem] leading-none"
              style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}
            >
              {countdown}
            </span>
          </div>
        )}
        {!etat.myStaked && phase === "reponse" && <TimeAnnouncer secondsLeft={secondesRestantes} />}
        {chronoDebug && (
          <ChronoDebug
            state={etat}
            now={now}
            clicReponseMs={mine?.atMs ?? null}
            clicCertitudeMs={stake && stake.questionId === question?.id ? stake.atMs : null}
          />
        )}
        <div className="mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <span>
            Question {etat.currentIndex + 1}/{etat.totalQuestions}
          </span>
          {/* No running score, and no right/wrong — everything is held back for
              the reveal at the end. All that's shown is whether the opponent
              has committed to an answer yet. */}
          <span className="flex items-center gap-1.5 text-xs">
            <span
              className={`inline-block size-2 rounded-full transition ${
                etat.opponentStaked
                  ? "bg-emerald-500"
                  : etat.opponentAnswered
                    ? "duel-pulse bg-sky-500"
                    : "duel-pulse bg-muted-foreground/50"
              }`}
            />
            {playerName(opponentUsername)}{" "}
            {etat.opponentStaked ? "a terminé" : etat.opponentAnswered ? "s'évalue…" : "réfléchit…"}
          </span>
          <button
            type="button"
            onClick={() => (abandonAction ?? abandonDuelAction)(duelId)}
            className="text-xs underline"
          >
            Quitter
          </button>
        </div>
        {/* No figure: a countdown in seconds turns the question into a maths
            problem you also have to read. The bar alone says how much is
            left, and turns red when it stops being comfortable. */}
        <div
          role="progressbar"
          aria-label="Temps restant"
          data-fige={etat.myStaked ? "" : undefined}
          aria-valuemin={0}
          aria-valuemax={etat.timerSeconds}
          aria-valuenow={secondesRestantes}
          aria-valuetext={`${secondesRestantes} seconde${secondesRestantes > 1 ? "s" : ""}`}
          className="mb-4 h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
          style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
        >
          <div
            className={`h-full rounded-full transition-all duration-200 ease-linear ${running < 0.25 && !etat.myStaked ? "duel-pulse" : ""}`}
            style={{
              // Une fois la certitude posée, la barre se fige pleine et verte :
              // le chrono ne court plus pour ce joueur, et une barre qui
              // continue de descendre lui ferait croire le contraire.
              width: `${(etat.myStaked ? 1 : running) * 100}%`,
              background: etat.myStaked
                ? "var(--candy-win)"
                : running < 0.25
                  ? "var(--candy-lose)"
                  : "var(--candy-p1)",
              opacity: etat.myStaked ? 0.45 : 1,
            }}
          />
        </div>
        {question && phase !== "decompte" && (
          <div key={question.id} className="duel-rise">
            {/* La question dans sa propre carte, comme au reveal : c'est le
                sujet de l'écran, et un simple paragraphe la laissait flotter
                au-dessus des propositions sans rien affirmer. */}
            <div className="duel-drop candy-card mb-5 px-8 py-7">
              {question.image && (
                // eslint-disable-next-line @next/next/no-img-element -- remote illustration (Wikimedia), not an optimizable local asset
                <img
                  src={question.image}
                  alt=""
                  className="mb-3 max-h-48 w-auto rounded-xl border-[3px] border-foreground/15 object-contain"
                />
              )}
              {/* Écrit lettre à lettre, par le composant du projecteur : la
                  question se révèle de la même façon des deux côtés. L'énoncé
                  arrive avant les propositions, et on a le temps de le lire
                  avant que le chrono ne parte. */}
              <MachineAEcrire
                texte={question.question}
                // Figé à la fin une fois le chrono parti : la frappe raconte
                // la lecture, elle n'a plus rien à dire ensuite.
                depuisMs={phase === "reponse" ? Number.MAX_SAFE_INTEGER : depuisDebutDeLecture(elapsedMs)}
                className={`break-words font-extrabold leading-snug ${tailleDEnonce(question.question)}`}
              />
            </div>

            {/* Les propositions n'arrivent qu'avec le chrono. Réservées à la
                phase de réponse et non simplement grisées : les voir pendant
                la lecture, c'est déjà commencer à choisir, et l'énoncé
                n'aurait plus l'écran pour lui. */}
            {phase !== "reponse" ? (
              <p className="py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
                {tapes < enonce.length ? "Lecture de la question…" : "Les réponses arrivent…"}
              </p>
            ) : etat.mode === "libre" ? (
              <div className="mb-4 flex gap-2">
                <input
                  value={freeText}
                  disabled={locked}
                  onChange={(e) => setFreeText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFreeAnswer()}
                  placeholder="Ta réponse…"
                  className="flex-1 rounded-full border-[3px] border-foreground/15 bg-card px-5 py-3 text-base font-semibold outline-none transition focus:border-foreground/35 disabled:opacity-50"
                  style={myPick ? { borderColor: "var(--candy-p1)" } : undefined}
                />
                <button
                  type="button"
                  disabled={locked || !freeText.trim()}
                  onClick={handleFreeAnswer}
                  className="candy-btn px-5 py-3 text-base text-white disabled:opacity-50"
                  style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
                >
                  Valider
                </button>
              </div>
            ) : (
              <div className="mb-5 grid gap-3 sm:grid-cols-2">
                {shuffledChoices?.map((choice, i) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={locked}
                    onClick={() => handleAnswer(choice, i)}
                    // Points d'accroche des parcours de bout en bout : le
                    // libellé d'une proposition change à chaque question, et
                    // s'accrocher aux classes ferait casser les tests à la
                    // moindre retouche de style.
                    data-testid="proposition"
                    // La première proposition, tant qu'on n'a pas répondu.
                    // Ensuite la cible passe à la certitude, sans quoi le
                    // curseur resterait sur une réponse déjà donnée alors que
                    // c'est la certitude qui fait avancer le duel.
                    data-gamepad-default={i === 0 && !myAnswered ? "" : undefined}
                    className={`duel-drop candy-btn block w-full break-words px-6 py-5 text-left disabled:cursor-default ${tailleDeProposition(
                      choice,
                    )} ${
                      choice === myPick
                        ? "text-white"
                        : locked
                          ? "bg-card/40 opacity-50"
                          : "bg-card"
                    }`}
                    style={{
                      animationDelay: `${i * 70}ms`,
                      ...(choice === myPick ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" } : {}),
                    }}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            )}

            {/* The rating comes after the answer and outside the clock. Made
                to race the timer it measures how fast a button can be
                clicked; given its own moment it measures what it's for —
                what you claimed before you knew.
                Stays on screen once staked instead of disappearing — same
                treatment as the question and the chosen answer above: it
                doesn't vanish until the next question replaces it, it just
                locks in on whichever tile was picked. */}
            {/* `myPick` et non `myAnswered` : le premier est local, le second
                revient du serveur au relevé suivant. Attendre la confirmation
                laissait jusqu'à une seconde de vide entre le clic sur une
                proposition et l'apparition de la certitude — un temps mort
                pile au moment où le jeu demande d'agir vite. */}
            {(myPick !== null || myAnswered) && (
              <div className="duel-drop candy-panel mb-4 p-4">
                <p className="mb-1 text-sm font-medium">
                  {etat.myStaked ? "Certitude enregistrée." : timeUp ? "Le temps imparti est passé." : "Tu peux encore changer d'avis."}
                </p>
                {/* Le chrono ne s'arrête pas à la réponse : il court jusqu'à
                    l'engagement, et ce qui dépasse se paie. Le dire ici, et
                    chiffrer la perte pendant qu'elle court — une saignée
                    silencieuse ne se découvrirait qu'au projecteur, trop tard
                    pour en faire quoi que ce soit. */}
                <p
                  className={`mb-3 text-xs ${!etat.myStaked && timeUp ? "font-black" : "text-muted-foreground"}`}
                  style={!etat.myStaked && timeUp ? { color: "var(--candy-lose)" } : undefined}
                >
                  {etat.myStaked
                    ? `En attente de ${playerName(opponentUsername)}…`
                    : timeUp
                      ? `Chaque seconde coûte maintenant : −${saigneeEnCours} pt${saigneeEnCours > 1 ? "s" : ""} pour l'instant.`
                      : "Quelle confiance donnes-tu à ta réponse ? C’est ce choix qui la valide, et le chrono court jusque-là."}
                </p>
                {/* Big targets: this is the one click that commits the answer
                    and moves the duel on, and it's made under the pressure of
                    the other player waiting. */}
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {CONFIDENCE_OPTIONS.map((opt, i) => {
                    const chosen = myStake === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        data-testid="certitude"
                        // Une fois la réponse donnée, c'est ici que tout se
                        // joue : la certitude engage la question et la clôt.
                        data-gamepad-default={i === 0 ? "" : undefined}
                        disabled={etat.myStaked}
                        onClick={() => rateAnswer(opt.value)}
                        // Le survol accuse réception du geste avant le vrai
                        // clic : cinq grandes tuiles qu'on parcourt du regard
                        // méritent de répondre au passage.
                        onPointerEnter={() => !etat.myStaked && playFx("option", 0.5)}
                        style={{
                          animationDelay: `${i * 80}ms`,
                          ...(chosen ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" } : {}),
                        }}
                        className={`duel-boing candy-btn flex flex-col items-center gap-1.5 px-1.5 py-4 disabled:cursor-default ${
                          chosen ? "text-white" : etat.myStaked ? "bg-card/40 opacity-50" : "bg-card"
                        }`}
                      >
                        <span className="text-3xl leading-none">{opt.emoji}</span>
                        <span className="text-center text-[0.7rem] font-extrabold leading-tight sm:text-xs">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-3 text-xs text-muted-foreground">
              {timeUp && !myAnswered
                ? "Temps écoulé — pas de réponse pour toi."
                : etat.myStaked
                  ? `En attente de ${playerName(opponentUsername)}…`
                  : " "}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    // `relative z-10` : le décor du duel est fixe avec un z-index de 0, et
    // sans contexte d'empilement explicite ici il passerait devant.
    //
    // Un seul, ici, pour tous les écrans du duel. Les phases n'en reposent
    // pas : un contexte d'empilement imbriqué fait composer sa boîte à part,
    // et Firefox y pose un voile gris d'environ 11 % — d'où la bande claire
    // aux bords nets que le projecteur montrait au milieu de l'écran.
    <div className="relative z-10">
      {/* Mounted above the phases rather than inside the playing screen: an
          <audio> element that unmounts stops playing, and the music used to
          cut out the moment the last question was answered — precisely when
          the reveal starts and the sound is doing the most work. */}
      {/* Les lecteurs, sans interface : les réglages sont dans les Options et
          dans la barre système, jamais posés au milieu de la partie. */}
      {menuTrack && (
        <audio
          ref={menuAudioRef}
          src={menuTrack}
          loop
          onLoadedData={(e) => {
            e.currentTarget.volume = amplitudeFor(levelRef.current);
          }}
        />
      )}
      {(tracks.length > 0 || menuTrack) && (
        <audio
          ref={audioRef}
          src={order[trackIndex]}
          onLoadedData={(e) => {
            e.currentTarget.volume = amplitudeFor(levelRef.current);
          }}
          onEnded={handleTrackEnded}
        />
      )}
      <BandeauHorsLigne visible={horsLigne} />
      {body}
    </div>
  );
}
