"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { abandonDuelMatchAction } from "@/app/duel/match/actions";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { useSondage } from "@/lib/reseau/sondage";
import { DuelPlay } from "@/components/quiz/duel-play";
import { DuelMatchSummary } from "@/components/quiz/duel-match-summary";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { useFinDeChargement } from "@/components/ui/attente";
import { type DuelSound, useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { knownRounds, playoffLabel, scoreOf } from "@/lib/duel/match-format";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { DuelMatchState } from "@/lib/duel/match";

/**
 * Round-tracker bar shown above the active round's DuelPlay — one pip per
 * round, coloured by who won it, and the running score.
 *
 * Neither is allowed to run ahead of the reveal. state.hostWins/guestWins
 * count every finished round the moment the server scores it, so the bar
 * used to flip to the new tally while the player was still watching the
 * reveal that was supposed to deliver it — the match spoiling its own
 * rounds. The score is recomputed here from the rounds the player can
 * legitimately know about instead.
 */
function MatchTracker({
  state,
  isHost,
  round,
  themeNames,
  revealedRounds,
}: {
  state: DuelMatchState;
  isHost: boolean;
  round: number;
  themeNames: Map<string, string>;
  /** Rounds whose reveal this player has actually watched, by round number. */
  revealedRounds: Set<number>;
}) {
  const me = isHost ? "host" : "guest";
  const decided = knownRounds(state.rounds, round, revealedRounds);
  const { mine: myWins, theirs: theirWins } = scoreOf(decided, me);
  const current = state.rounds.find((r) => r.round === round);
  const themeLabel = current?.theme ? libelleDesMatieres(current.theme, (s) => themeNames.get(s)) : "Culture générale";

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-3 px-10 pt-6 text-xs">
      <span className="candy-panel px-3 py-1 font-black uppercase tracking-wide">{playoffLabel(state.maxRounds)}</span>
      <div className="flex items-center gap-1.5">
        {state.rounds.map((r) => {
          const isDecided = decided.includes(r);
          const mineWon = isDecided && r.winner === me;
          const theirsWon = isDecided && r.winner !== "draw" && r.winner !== me;
          const isCurrent = r.round === round;
          return (
            <span
              key={r.round}
              className="flex size-6 items-center justify-center rounded-full border-2 text-[0.65rem] font-black"
              style={{
                borderColor: mineWon
                  ? "var(--candy-p1)"
                  : theirsWon
                    ? "var(--candy-p2)"
                    : isCurrent
                      ? "var(--candy-gold)"
                      : "var(--border)",
                background: mineWon ? "var(--candy-p1)" : theirsWon ? "var(--candy-p2)" : "transparent",
                color: mineWon || theirsWon ? "#fff" : "var(--muted-foreground)",
              }}
            >
              {r.round}
            </span>
          );
        })}
      </div>
      <span className="font-black">
        {myWins}–{theirWins}
      </span>
      <span className="text-muted-foreground">· Manche {round} · {themeLabel}</span>
    </div>
  );
}

/**
 * Spells out the round's outcome and the match score right where a player
 * is already looking after a round — the running score already lives in
 * MatchTracker above, but that bar is easy to miss while the results
 * screen's own "Victoire"/"Défaite" title (about this round's points, not
 * the match) is drawing the eye instead. Only rendered once the round is
 * actually decided server-side, which — since a round finishes the moment
 * both players are done, independent of anyone watching its reveal — is
 * already true by the time this screen is reachable.
 *
 * The score comes from knownRounds, like MatchTracker's. It used to read
 * state.hostWins/guestWins directly, which was correct — but only as a
 * consequence of something three files away: a new round is created
 * "waiting" and needs both players to press ready, so it cannot finish while
 * one of them is still on the previous round's results.
 *
 * That holds today and nothing here would notice if it stopped. Drop the
 * between-rounds lobby — which is exactly what handing the loser a choice of
 * theme invites — and a round runs itself to the end on timeouts alone
 * (turnDone in lib/duel/queries.ts closes an unanswered turn at the buzzer),
 * in about the time a five-question reveal takes to play. The badge would
 * then announce a score built from a round its reader never played, while
 * the tracker a few centimetres above showed the right one.
 */
function RoundBadge({ outcome, myWins, theirWins }: { outcome: "win" | "loss" | "draw"; myWins: number; theirWins: number }) {
  const tone = outcome === "win" ? "var(--candy-win)" : outcome === "loss" ? "var(--candy-lose)" : "var(--candy-gold)";
  const label = outcome === "win" ? "🏆 Manche gagnée" : outcome === "loss" ? "😔 Manche perdue" : "🤝 Manche nulle";
  return (
    <span
      className="candy-panel inline-flex items-center gap-2 px-4 py-2 text-sm font-black"
      style={{ borderColor: tone, color: tone }}
    >
      {label}
      <span className="text-muted-foreground">· Score du match {myWins}–{theirWins}</span>
    </span>
  );
}

/**
 * Sticker de transition entre deux manches.
 *
 * Passer du tableau des scores au lobby de la manche suivante était une
 * coupure sèche : le même écran de duel réapparaissait sans rien dire de ce
 * qui venait de changer. C'est aussi le moment prévu pour révéler le thème
 * — il n'existait jusqu'ici aucun endroit où le montrer, quel que soit le
 * mode de tirage choisi à la création.
 */
function RoundIntro({
  round,
  themeLabel,
  playFx,
  onDone,
}: {
  round: number;
  themeLabel: string;
  playFx: (name: DuelSound, gain?: number) => void;
  onDone: () => void;
}) {
  return (
    <div className="relative z-10 grid min-h-[60vh] place-items-center px-6 pb-16">
      <Stinger
        title={`Manche ${round}`}
        subtitle={themeLabel}
        tone="var(--candy-magic)"
        joker={false}
        playFx={playFx}
        onTear={onDone}
        autoTearMs={1400}
      />
      <p className="absolute bottom-6 text-xs font-bold text-muted-foreground">
        Décolle la carte pour enchaîner — sinon elle se décolle toute seule.
      </p>
    </div>
  );
}

export function DuelMatchPlay({
  matchId,
  username,
  themeNames: themeNamesRecord,
}: {
  matchId: string;
  username: string;
  /** Plain object, not a Map — this prop crosses the server/client boundary, and Map isn't a safe bet there. */
  themeNames: Record<string, string>;
}) {
  const themeNames = useMemo(() => new Map(Object.entries(themeNamesRecord)), [themeNamesRecord]);
  const [state, setState] = useState<DuelMatchState | null>(null);
  // La manche que CE joueur regarde. Fixée une fois à l'arrivée puis avancée
  // uniquement sur « Manche suivante ».
  const [viewRound, setViewRound] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  // Grows only — DuelPlay re-signals on every render while its reveal is
  // done, so returning `prev` unchanged is what stops the update loop.
  const [revealedRounds, setRevealedRounds] = useState<Set<number>>(() => new Set());
  const markRevealed = useCallback(
    (round: number) => setRevealedRounds((prev) => (prev.has(round) ? prev : new Set(prev).add(round))),
    [],
  );
  // Non nul le temps du sticker de transition, juste après avoir demandé la
  // manche suivante.
  const [introRound, setIntroRound] = useState<number | null>(null);
  /** Dernier statut vu par manche — sert à repérer la bascule attente → en cours. */
  const statusRef = useRef<Map<number, string>>(new Map());
  const playFx = useEffetsDuJeu();

  /**
   * Enregistre un état reçu du serveur, et fixe au passage la manche
   * regardée si ce n'est pas déjà fait.
   *
   * C'est tout le correctif du reveal manquant : l'écran suivait activeRound,
   * qui avance dès que l'arbitre crée la manche suivante — c'est-à-dire à
   * l'instant précis où la précédente se termine. Les deux joueurs étaient
   * donc téléportés sur la manche suivante sans que le reveal de celle qu'ils
   * venaient de finir soit joué, et le bouton « Manche suivante », qui porte
   * le sticker de transition, devenait inatteignable pour tout le monde.
   *
   * La manche affichée appartient maintenant au joueur : posée à l'arrivée,
   * avancée seulement quand il le demande. L'arbitre, lui, continue de
   * préparer la suite en fond.
   */
  const applyState = useCallback((data: DuelMatchState) => {
    setState(data);
    setViewRound((prev) => prev ?? data.activeRound);

    // Le sticker annonce le démarrage d'une manche, pas sa création. Il se
    // déclenche donc sur la bascule attente → en cours, c'est-à-dire quand
    // les deux joueurs se sont déclarés prêts — et non à l'ouverture du
    // salon, où l'adversaire n'est même pas encore arrivé.
    //
    // Exiger d'avoir VU l'attente juste avant est ce qui distingue un vrai
    // démarrage d'une arrivée en cours de partie ou d'un rechargement, où le
    // premier état reçu est déjà « en cours ».
    for (const round of data.rounds) {
      if (!round.status) continue;
      const before = statusRef.current.get(round.round);
      statusRef.current.set(round.round, round.status);
      if (before === "waiting" && round.status === "playing") setIntroRound(round.round);
    }
  }, []);

  // Tourne indépendamment du sondage de la manche en cours (qui s'arrête dès
  // qu'elle est réglée) : c'est lui qui laisse l'arbitre créer la manche
  // suivante pendant qu'un joueur regarde encore le projecteur de la
  // précédente.
  const { horsLigne, panneServeur } = useSondage<DuelMatchState>(
    `/api/duel/match/${matchId}`,
    applyState,
    state?.status !== "finished" && state?.status !== "abandoned",
  );

  // Le match possède la réponse pour toutes ses manches : l'une peut être
  // terminée alors qu'il en reste à jouer.
  useEffect(() => {
    setPartieEnCours(statutEnJeu(state?.status));
    return () => setPartieEnCours(false);
  }, [state?.status]);


  /*
   * Les données arrivées, on sort de l'attente — sous le voile si elle s'est
   * vue (components/ui/attente.ts). SAUF QUAND L'ÉCRAN SUIVANT EST UNE MANCHE :
   * `DuelPlay` y attend encore son premier relevé, reprend l'attente dans le
   * même rendu et la ferme de son propre voile. Deux voiles se suivaient, avec
   * « Chargement » visible entre les deux et la manche retardée d'autant.
   */
  const rondeAffichee = state?.rounds[(viewRound ?? state.activeRound) - 1];
  const versUneManche = !!state && !showSummary && !!rondeAffichee?.sessionId && introRound !== rondeAffichee.round;
  const chargementFini = useFinDeChargement(!!state && !versUneManche);

  /**
   * Ce qu'on rend dans tous les cas : la bannière de coupure, puis l'écran du
   * moment.
   *
   * Elle n'était montée que dans UNE branche sur quatre — ni au chargement, ni
   * au résumé du match, ni sur « Préparation de la manche… », qui est pourtant
   * l'écran où l'on attend le serveur. Ouvrir des Playoffs hors ligne donnait
   * un chargement muet, pour toujours. La salle de duel avait reçu ce
   * correctif la veille ; sa jumelle, non.
   */
  const enveloppe = (contenu: ReactNode) => (
    <>
      {/* Le match sonde pour son compte : c'est lui qui prévient quand la
          connexion lâche entre deux manches, là où la salle de duel s'est
          arrêtée de sonder. */}
      <BandeauHorsLigne visible={horsLigne} panneServeur={panneServeur} />
      {contenu}
    </>
  );

  if (!state || (!chargementFini && !versUneManche)) return enveloppe(<LoadingScreen />);

  const isHost = username === state.hostUsername;
  const opponentUsername = isHost ? state.guestUsername : state.hostUsername;

  if (showSummary) {
    return enveloppe(
      <DuelMatchSummary
        state={state}
        isHost={isHost}
        myUsername={username}
        opponentUsername={opponentUsername}
        themeNames={themeNames}
        playFx={playFx}
      />,
    );
  }

  const round = state.rounds[(viewRound ?? state.activeRound) - 1];

  if (!round?.sessionId) {
    return enveloppe(
      <>
        <MatchTracker
          state={state}
          isHost={isHost}
          round={viewRound ?? state.activeRound}
          themeNames={themeNames}
          revealedRounds={revealedRounds}
        />
        <div className="relative z-10 mx-auto max-w-lg px-6 py-10 text-center text-sm text-muted-foreground">
          Préparation de la manche…
        </div>
      </>,
    );
  }

  const me = isHost ? "host" : "guest";
  const roundOutcome =
    round.winner === null ? null : round.winner === "draw" ? "draw" : round.winner === me ? "win" : "loss";
  // Même règle que le bandeau : le badge n'apparaît qu'après le reveal de la
  // manche affichée, donc celle-ci compte, mais rien au-delà.
  const badgeScore = scoreOf(knownRounds(state.rounds, round.round, new Set(revealedRounds).add(round.round)), me);
  const badge = roundOutcome && (
    <RoundBadge outcome={roundOutcome} myWins={badgeScore.mine} theirWins={badgeScore.theirs} />
  );

  const nextRoundInfo = state.rounds.find((r) => r.round === round.round + 1);
  const footer =
    state.matchWinner !== null && !nextRoundInfo?.sessionId ? (
      <button
        type="button"
        onClick={() => setShowSummary(true)}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-gold)", borderColor: "var(--candy-win-deep)" }}
      >
        Voir le résultat du match 🏆
      </button>
    ) : nextRoundInfo?.sessionId ? (
      <button
        type="button"
        onClick={() => setViewRound(round.round + 1)}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        Manche suivante ▶
      </button>
    ) : (
      <p className="mt-8 text-sm text-muted-foreground">Préparation de la manche suivante…</p>
    );

  const roundThemeLabel = round.theme ? libelleDesMatieres(round.theme, (s) => themeNames.get(s)) : "Culture générale";

  return enveloppe(
    <>
      <MatchTracker
        state={state}
        isHost={isHost}
        round={round.round}
        themeNames={themeNames}
        revealedRounds={revealedRounds}
      />
      {introRound === round.round ? (
        <RoundIntro
          round={round.round}
          themeLabel={roundThemeLabel}
          playFx={playFx}
          onDone={() => setIntroRound(null)}
        />
      ) : (
        <DuelPlay
          key={round.sessionId}
          duelId={round.sessionId}
          username={username}
          lobbyCode={state.code}
          resultsBadge={badge}
          resultsFooter={footer}
          abandonAction={() => abandonDuelMatchAction(matchId)}
          onRevealDone={() => markRevealed(round.round)}
        />
      )}
    </>,
  );
}
