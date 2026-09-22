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
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { AVATAR_KEY } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { ChronoDebug } from "@/components/debug/chrono-debug";
import { TourDeQuestion } from "@/components/quiz/tour-de-question";
import { slugsDeMatieres } from "@/lib/quiz/matieres";
import { NAV_BACK } from "@/lib/nav/transition";
import type { DuelState, RevealVote } from "@/lib/duel/queries";
import type { Confidence } from "@/lib/quiz/confidence";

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

  // Les deux gestes du tour, tels que le panneau de question les envoie.
  // Le panneau garde pour lui ce qu'on a cliqué et quand ; la salle, elle,
  // sait à qui l'envoyer.
  const repondre = useCallback(
    (questionId: string, label: string, atMs: number) =>
      submitDuelAnswerAction(duelId, questionId, label, atMs).then(poll),
    [duelId, poll],
  );
  const miser = useCallback(
    (questionId: string, value: Confidence, atMs: number) =>
      envoyer(setDuelConfidenceAction(duelId, questionId, value, atMs), "poser sa certitude"),
    [duelId, envoyer],
  );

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
    body = (
      <TourDeQuestion
        question={etat.question}
        mode={etat.mode}
        timerSeconds={etat.timerSeconds}
        elapsedMs={elapsedMs}
        horlogeConnue={etat.questionElapsedMs !== null}
        currentIndex={etat.currentIndex}
        totalQuestions={etat.totalQuestions}
        myAnswered={etat.myAnswered}
        myStaked={etat.myStaked}
        autresEngages={etat.opponentStaked}
        repondre={repondre}
        miser={miser}
        playFx={playFx}
        contexte="salle de duel"
        attente={`En attente de ${playerName(opponentUsername)}…`}
        chronoDebug={
          chronoDebug
            ? ({ reponseMs, certitudeMs }: { reponseMs: number | null; certitudeMs: number | null }) => (
                <ChronoDebug state={etat} elapsedMs={elapsedMs} clicReponseMs={reponseMs} clicCertitudeMs={certitudeMs} />
              )
            : undefined
        }
        statut={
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
        }
        sortie={
          sortieDemandee ? (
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
          )
        }
      />
    );
  }

  return enveloppe(body);
}
