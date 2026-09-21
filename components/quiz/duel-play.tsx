"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitSession } from "@/app/actions";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { useSondage } from "@/lib/reseau/sondage";
import { readTempo } from "@/lib/settings";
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
import { MusiqueDuDuel } from "@/components/quiz/musique-du-duel";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { DuelResults } from "@/components/quiz/duel-results";
import { DuelReveal } from "@/components/quiz/duel-reveal";
import { type DuelSound, useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";
import { AVATAR_KEY } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { ChronoDebug } from "@/components/debug/chrono-debug";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { caracteresTapes, chiffreDuDecompte, depuisDebutDeLecture, lectureDe } from "@/lib/duel/lecture";
import { etatDuTour } from "@/lib/duel/tour";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import { melange } from "@/lib/quiz/melange";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import { NAV_BACK } from "@/lib/nav/transition";
import type { DuelState, RevealVote } from "@/lib/duel/queries";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";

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
  const [revealWatched, setRevealWatched] = useState(recapDirect);
  /**
   * Le geste de sortie, demandé deux fois.
   *
   * Abandonner met fin au duel des DEUX joueurs et ne se rattrape pas : la
   * partie passe à « abandonné », et l'autre y perd son projecteur et son
   * récapitulatif. C'était un lien souligné de douze pixels, entre le compteur
   * de questions et la barre de temps, et un clic suffisait.
   */
  const [sortieDemandee, setSortieDemandee] = useState(false);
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

  /**
   * Un geste envoyé au serveur, et ce qu'on fait s'il n'arrive pas.
   *
   * Six appels s'écrivaient `.then(poll)` tout court. Un rejet — coupure,
   * serveur qui redémarre — remontait alors jusqu'à `unhandledrejection`, et
   * le journal l'enregistrait sous « promesse non gérée » : la trace d'un
   * chunk minifié, sans un mot sur ce que le joueur avait tenté. `poll`, juste
   * au-dessus, avait son `try/catch` depuis toujours ; le soin s'arrêtait à la
   * frontière de la fonction.
   *
   * On ne l'avale pas pour autant : l'échec part au journal sous le nom du
   * geste. La bannière de coupure, elle, dit déjà l'essentiel au joueur.
   */
  const envoyer = useCallback(
    (geste: Promise<unknown>, quoi: string) =>
      geste.then(poll).catch((e: unknown) => rapporterErreur(e, `salle de duel — ${quoi}`)),
    [poll],
  );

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

  /**
   * Le temps de la question, servi en DURÉE par le serveur et ancré ici.
   *
   * On comparait `questionStartedAtMs` — une date absolue du serveur — au
   * `Date.now()` de la machine. Tout en dépendait : la phase, le décompte, la
   * frappe, la barre, le verrou des propositions, et le temps annoncé en
   * retour. Une pendule fausse décalait le tout, et dans le mauvais sens elle
   * achetait de la vitesse : `tempsRetenu` garde le plus petit des deux, donc
   * une horloge en retard annonçait un temps plus court que le vrai.
   *
   * Même horloge que le projecteur, qui ne s'y prenait pas ainsi et disait
   * pourquoi — seuls comptent les écarts entre deux lectures d'une MÊME
   * horloge. Quatre battements par seconde suffisent à une barre.
   */
  const elapsedMs = useHorlogePartagee(state?.questionElapsedMs ?? null, state?.currentIndex ?? 0, 250);
  /**
   * Le temps de lecture de CETTE question, déduit de son énoncé.
   *
   * La même fonction pure tourne côté serveur pour dater le départ (voir
   * setDuelReady et refereeDuel) : les deux tombent donc sur le même instant
   * sans avoir à se le dire, et le chrono part quand l'énoncé a fini d'être
   * lu — pas trois secondes après son apparition, quelle que soit sa longueur.
   */
  const lectureMs = lectureDe(state?.question?.question ?? "");

  // Le choix part au serveur — l'adversaire doit voir la figure — et reste sur
  // l'appareil pour être reproposé au duel suivant.
  const pickAvatar = useCallback(
    (id: string) => {
      try {
        window.localStorage.setItem(AVATAR_KEY, id);
      } catch {
        /* stockage refusé : le choix vaut quand même pour cette partie */
      }
      envoyer(setDuelAvatarAction(duelId, id), "choisir sa figure");
    },
    [duelId, envoyer],
  );

  const finishReveal = useCallback(() => setRevealWatched(true), []);
  const voteReveal = useCallback(
    (vote: RevealVote) => {
      envoyer(voteDuelRevealAction(duelId, vote), "avancer le projecteur");
    },
    [duelId, envoyer],
  );
  const skipRevealTo = useCallback(
    (versMs: number) => {
      envoyer(skipDuelRevealBeatsAction(duelId, versMs), "dérouler la carte");
    },
    [duelId, envoyer],
  );
  const startReveal = useCallback(() => {
    // Le rythme de CET appareil, qui devient celui de la partie : c'est le
    // geste de lancement qui le pose, et les deux écrans le suivent ensuite.
    envoyer(startDuelRevealAction(duelId, readTempo()), "lancer le projecteur");
  }, [duelId, envoyer]);

  // Les bruitages sont déclarés ici, avant les fonctions qui les jouent : un
  // `const` référencé avant sa déclaration est dans sa zone morte, et
  // useCallback le capture au rendu.
  //
  // La musique, elle, a son composant — MusiqueDuDuel — avec ses pistes, son
  // thème de menu et ses deux lecteurs. Elle ne regarde pas le duel.
  //
  // Les bruitages sont lus au montage : l'écran Options n'est pas atteignable
  // sans quitter cette page, leur valeur ne peut donc pas changer sous nous.
  const playFx = useEffetsDuJeu();

  // Un son par chiffre du décompte, sur le changement de chiffre. La voix est
  // le seul repère commun aux deux joueurs avant que la question n'arrive.
  const countdownLeft =
    playing && state?.questionElapsedMs !== null && state?.currentIndex === 0
      ? chiffreDuDecompte(elapsedMs, true, lectureMs)
      : 0;
  const spokenRef = useRef(0);
  useEffect(() => {
    if (countdownLeft <= 0 || countdownLeft > 3 || spokenRef.current === countdownLeft) return;
    spokenRef.current = countdownLeft;
    playFx(`count${countdownLeft}` as DuelSound);
  }, [countdownLeft, playFx]);

  const shuffledChoices = useMemo(() => {
    if (!state?.question?.choices) return null;
    return melange(state.question.choices);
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
      const answeredAtMs = Math.max(0, Math.round(elapsedMs));
      playFx(tone);
      setPick({ questionId: question.id, label, atMs: answeredAtMs });
      submitDuelAnswerAction(duelId, question.id, label, answeredAtMs)
        .then(poll)
        .catch((e: unknown) => {
          // L'envoi n'est pas arrivé : le serveur n'a rien de ce clic. Retirer
          // la tuile peinte plutôt que de laisser l'écran affirmer une réponse
          // qui n'existe pas — la certitude se poserait dessus et ne noterait
          // rien.
          setPick((prec) => (prec?.questionId === question.id && prec.label === label ? null : prec));
          rapporterErreur(e, "salle de duel — répondre");
        })
        // Le verrou se relevait dans le `.then`, et un rejet le sautait : il
        // restait mis pour toute la partie, les propositions restaient
        // cliquables et ne faisaient plus rien.
        .finally(() => {
          answeringRef.current = false;
        });
    },
    [duelId, poll, question, elapsedMs, playFx],
  );

  const rateAnswer = useCallback(
    (value: Confidence) => {
      if (!question) return;
      playFx("commit");
      // C'est ce clic qui date le tour : il ferme la question, et c'est lui
      // que le projecteur fait courir. Mesuré ici, borné côté serveur.
      const stakedAtMs = Math.max(0, Math.round(elapsedMs));
      setStake({ questionId: question.id, value, atMs: stakedAtMs });
      // La rêverie ne se déclenche que si l'attente commence réellement :
      // quand l'autre a déjà terminé, la question tourne aussitôt.
      if (!state?.opponentStaked) window.setTimeout(() => playFx("waiting", 0.55), 700);
      envoyer(setDuelConfidenceAction(duelId, question.id, value, stakedAtMs), "poser sa certitude");
    },
    [duelId, envoyer, question, playFx, elapsedMs, state?.opponentStaked],
  );

  const handleAnswer = useCallback(
    (choice: string, index: number) => recordAnswer(choice, PICK_TONES[index % PICK_TONES.length]),
    [recordAnswer],
  );
  const handleFreeAnswer = useCallback(() => {
    if (!question || !freeText.trim()) return;
    recordAnswer(freeText.trim());
  }, [recordAnswer, question, freeText]);

  // Ce qu'on rend dans tous les cas : la musique, la bannière de coupure, et
  // le corps du moment. L'écran de chargement sortait ici en court-circuit, et
  // la bannière était montée plus bas — donc jamais tant que le premier
  // sondage n'avait pas abouti. Ouvrir un duel hors ligne donnait un écran de
  // chargement muet, pour toujours.
  const enveloppe = (contenu: ReactNode) => (
    // `relative z-10` : le décor du duel est fixe avec un z-index de 0, et
    // sans contexte d'empilement explicite ici il passerait devant.
    //
    // Un seul, ici, pour tous les écrans du duel. Les phases n'en posent
    // pas : un contexte d'empilement imbriqué fait composer sa boîte à part,
    // et Firefox y pose un voile gris d'environ 11 % — d'où la bande claire
    // aux bords nets que le projecteur montrait au milieu de l'écran.
    <div className="relative z-10">
      {/* Monté au-dessus des phases plutôt que dans l'écran de jeu : un
          <audio> démonté s'arrête, et la musique se coupait à la dernière
          réponse — précisément quand le projecteur commence. */}
      <MusiqueDuDuel auMenu={inMenu} />
      <BandeauHorsLigne visible={horsLigne} />
      {contenu}
    </div>
  );

  if (!etat || (etat.status === "finished" && !etat.results)) return enveloppe(<LoadingScreen />);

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
          envoyer(setDuelReadyAction(duelId), "se mettre en place");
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
    // Tout ce que l'écran déduit du temps écoulé vit dans lib/duel/tour.ts,
    // où c'est vérifiable : ces huit valeurs décidaient de ce qu'on voit et de
    // ce qu'on peut faire, depuis le corps d'un rendu, sans un test.
    const {
      phase,
      decompte: countdown,
      timeUp,
      reste: running,
      secondesRestantes,
      saignee: saigneeEnCours,
      verrouille: locked,
    } = etatDuTour({
      elapsedMs,
      timerSeconds: etat.timerSeconds,
      lectureMs,
      premiere: etat.currentIndex === 0,
      engage: etat.myStaked,
    });
    // L'énoncé s'écrit pendant la lecture, comme au projecteur, et reste
    // entier ensuite : le chrono n'a pas à courir sur une phrase incomplète.
    const enonce = etat.question?.question ?? "";
    const tapes = phase === "reponse" ? enonce.length : caracteresTapes(enonce, depuisDebutDeLecture(elapsedMs, lectureMs));

    body = (
      <div
        /*
         * Assez de marge haute pour passer sous la barre système, qui est fixe
         * en haut à droite et descend jusqu'à 56 px.
         *
         * Mesuré à 1280 de large : la colonne de jeu s'arrête à 1112 et le
         * panneau des réglages commence à 1080 — « Quitter » était recouvert
         * sur presque toute sa largeur, et le clic allait au réglage du
         * volume. La colonne du duel est la plus large du jeu (max-w-5xl) ;
         * l'entraînement, plus étroit, passait à côté.
         */
        /*
         * En haut, et non centré verticalement.
         *
         * Le centrage a été essayé le 18 septembre et retiré le 21 : en jeu,
         * l'œil part chercher la question là où elle était à la manche
         * précédente, et elle avait bougé — la hauteur du bloc change avec la
         * longueur de l'énoncé et le nombre de propositions.
         */
        className="mx-auto w-full max-w-5xl px-10 pb-12 pt-[max(5vh,4.5rem)]"
      >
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
            elapsedMs={elapsedMs}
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
          {sortieDemandee ? (
            <span className="flex items-center gap-2 text-xs">
              <span className="font-black" style={{ color: "var(--candy-lose)" }}>
                {/* Dire ce que ça coûte à l'autre, et pas seulement à soi :
                    c'est la seule information qui manque au moment du clic. */}
                La partie s&apos;arrête pour vous deux.
              </span>
              <button
                type="button"
                onClick={() => envoyer(Promise.resolve((abandonAction ?? abandonDuelAction)(duelId)), "abandonner")}
                className="candy-btn px-2.5 py-1 text-xs text-white"
                style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
              >
                Abandonner
              </button>
              <button
                type="button"
                data-gamepad-default=""
                onClick={() => setSortieDemandee(false)}
                className="candy-btn bg-card px-2.5 py-1 text-xs"
              >
                Continuer
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setSortieDemandee(true)} className="text-xs underline">
              Quitter
            </button>
          )}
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
                depuisMs={phase === "reponse" ? Number.MAX_SAFE_INTEGER : depuisDebutDeLecture(elapsedMs, lectureMs)}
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

            {/* Passé le chrono sans avoir répondu, la saignée court — et c'est
                précisément là qu'elle était invisible : la phrase qui la
                chiffre vit dans le panneau de certitude, qui n'existe pas tant
                qu'on n'a rien choisi. On voyait « Temps écoulé », on croyait la
                question finie, et on perdait des points sans rien en savoir.

                La question reste jouable : le dire, sinon l'écran contredit le
                tuto et le journal. */}
            {timeUp && !myAnswered && !etat.myStaked ? (
              <p className="mt-3 text-xs font-black" style={{ color: "var(--candy-lose)" }}>
                Temps écoulé, mais la question reste ouverte — chaque seconde coûte&nbsp;: −{saigneeEnCours} pt
                {saigneeEnCours > 1 ? "s" : ""} pour l&rsquo;instant.
              </p>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                {etat.myStaked ? `En attente de ${playerName(opponentUsername)}…` : " "}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return enveloppe(body);
}
