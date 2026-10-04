"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  ajouterBotMatchAction,
  choisirAvatarMatchAction,
  lancerPartieMatchAction,
  quitterPartieMatchAction,
  retirerBotMatchAction,
  lancerMancheSuivanteAction,
} from "@/app/multi/match/actions";
import { MultiPlay } from "@/components/multi/multi-play";
import { AvatarPicker, CodeCard } from "@/components/quiz/duel-menu";
import { type DuelSound, useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { TutoDesPoints } from "@/components/quiz/tuto-des-points";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { useFinDeChargement } from "@/components/ui/attente";
import { AVATAR_KEY, avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { caractereDe, estBot } from "@/lib/multi/bots";
import type { PartieMatchRoundInfo, PartieMatchState } from "@/lib/multi/match";
import { playoffLabel } from "@/lib/multi/match-format";
import {
  cadenceDuMatch,
  consequenceDuDepart,
  MULTI_MAX_JOUEURS,
  MULTI_MIN_JOUEURS,
  piedDuClassement,
  REPLI_DU_REVEAL_MS,
} from "@/lib/multi/regles";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { NAV_BACK } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import { useSondage } from "@/lib/reseau/sondage";

/**
 * Les Playoffs à plusieurs : une suite de manches (des MultiPlay ordinaires),
 * reliées par ce qu'un match ajoute par-dessus — calque de DuelMatchPlay.
 *
 * Un écart de fond, hérité de lib/multi/match.ts : une manche naît déjà en
 * cours, jamais en attente — il n'y a donc pas de bascule attente → en cours
 * à guetter pour déclencher le sticker de transition, contrairement au duel.
 * Le sticker se déclenche ici sur l'apparition de la manche elle-même.
 */

/** Les manches dont ce joueur peut légitimement connaître l'issue — même idée que knownRounds côté duel. */
function manchesConnues(rounds: PartieMatchRoundInfo[], viewing: number, revealed: Set<number>): PartieMatchRoundInfo[] {
  return rounds.filter((r) => r.winner !== null && (r.round < viewing || revealed.has(r.round)));
}

function MatchTracker({
  state,
  username,
  round,
  themeNames,
  revealedRounds,
}: {
  state: PartieMatchState;
  username: string;
  round: number;
  themeNames: Map<string, string>;
  revealedRounds: Set<number>;
}) {
  const connues = manchesConnues(state.rounds, round, revealedRounds);
  const mesVictoires = connues.filter((r) => r.winner === username).length;
  const courante = state.rounds.find((r) => r.round === round);
  const themeLabel = courante?.theme ? libelleDesMatieres(courante.theme, (s) => themeNames.get(s)) : "Culture générale";

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-3 px-10 pt-6 text-xs">
      <span className="candy-panel px-3 py-1 font-black uppercase tracking-wide">{playoffLabel(state.maxRounds)}</span>
      <div className="flex items-center gap-1.5">
        {state.rounds.map((r) => {
          const connue = connues.includes(r);
          const jaiGagne = connue && r.winner === username;
          const isCurrent = r.round === round;
          return (
            <span
              key={r.round}
              className="flex size-6 items-center justify-center rounded-full border-2 text-[0.65rem] font-black"
              style={{
                borderColor: jaiGagne ? "var(--candy-gold)" : isCurrent ? "var(--candy-p1)" : "var(--border)",
                background: jaiGagne ? "var(--candy-gold)" : "transparent",
                color: jaiGagne ? "var(--candy-ink)" : "var(--muted-foreground)",
              }}
            >
              {r.round}
            </span>
          );
        })}
      </div>
      <span className="font-black">Tes manches&nbsp;: {mesVictoires}</span>
      <span className="text-muted-foreground">· Manche {round} · {themeLabel}</span>
    </div>
  );
}

function RoundBadge({ outcome, mesVictoires }: { outcome: "win" | "loss" | "draw"; mesVictoires: number }) {
  const tone = outcome === "win" ? "var(--candy-win)" : outcome === "loss" ? "var(--candy-lose)" : "var(--candy-gold)";
  const label = outcome === "win" ? "🏆 Manche gagnée" : outcome === "loss" ? "😔 Manche perdue" : "🤝 Manche partagée";
  return (
    <span className="candy-panel inline-flex items-center gap-2 px-4 py-2 text-sm font-black" style={{ borderColor: tone, color: tone }}>
      {label}
      <span className="text-muted-foreground">· Tes manches : {mesVictoires}</span>
    </span>
  );
}

/** Sticker de transition, au moment où une manche apparaît — voir le commentaire de tête. */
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
      <Stinger title={`Manche ${round}`} subtitle={themeLabel} tone="var(--candy-magic)" joker={false} playFx={playFx} onTear={onDone} autoTearMs={1400} />
      <p className="absolute bottom-6 text-xs font-bold text-muted-foreground">
        Clique la carte pour enchaîner — sinon elle part toute seule.
      </p>
    </div>
  );
}

/**
 * Le salon du match : même habillage que Salon dans multi-play.tsx, câblé
 * sur partie_match_joueur et les actions du match plutôt que d'une partie —
 * voir le commentaire de tête sur pourquoi un match a besoin du sien.
 *
 * Recopié plutôt que factorisé avec Salon : elle n'est pas exportée et est
 * couplée à EtatDePartie. Une vraie factorisation est un chantier à part.
 */
function MatchSalon({
  matchId,
  state,
  username,
  playFx,
  envoyer,
}: {
  matchId: string;
  state: PartieMatchState;
  username: string;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  /** Celui de MultiMatchPlay : relance un sondage tout de suite après le geste. */
  envoyer: (geste: Promise<unknown>, quoi: string) => Promise<unknown>;
}) {
  const router = useRouter();
  const hote = state.hostUsername === username;
  const moi = state.joueurs.find((j) => j.username === username);
  const assez = state.joueurs.length >= MULTI_MIN_JOUEURS;
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const quitterLeSalon = () =>
    envoyer(quitterPartieMatchAction(matchId), "quitter le salon").then(() =>
      router.push("/multi/match", { transitionTypes: [NAV_BACK] }),
    );

  useEffect(() => {
    if (moi?.avatar) return;
    let retenue: string | null = null;
    try {
      retenue = window.localStorage.getItem(AVATAR_KEY);
    } catch {
      /* stockage refusé */
    }
    if (retenue) envoyer(choisirAvatarMatchAction(matchId, retenue), "choisir sa figure");
    // Une fois, à l'arrivée — pas à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moi?.avatar]);

  const choisirAvatar = (id: string) => {
    try {
      window.localStorage.setItem(AVATAR_KEY, id);
    } catch {
      /* stockage refusé : le choix vaut quand même pour ce match */
    }
    envoyer(choisirAvatarMatchAction(matchId, id), "choisir sa figure");
  };

  const places = Array.from({ length: MULTI_MAX_JOUEURS }, (_, i) => state.joueurs[i] ?? null);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center gap-8 px-10 py-8">
      <div className="ui-arrivee flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
          Salon des Playoffs
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border-2 border-border px-3 py-1">{playoffLabel(state.maxRounds)}</span>
          <span className="rounded-full border-2 border-border px-3 py-1">{state.roundQuestions} questions/manche</span>
          <span className="rounded-full border-2 border-border px-3 py-1">{state.timerSeconds} s par question</span>
          <span className="rounded-full border-2 border-border px-3 py-1">
            {state.joueurs.length}/{MULTI_MAX_JOUEURS} joueurs
          </span>
        </div>
      </div>

      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Places du salon">
          {places.map((j, i) => (
            <li
              key={j?.username ?? `libre-${i}`}
              className="ui-arrivee flex flex-col items-center gap-2 rounded-3xl border-[3px] px-3 py-5 text-center"
              style={{
                animationDelay: `${i * 50}ms`,
                borderColor: j ? (j.username === username ? "var(--candy-gold)" : "var(--candy-magic)") : "var(--border)",
                background: j ? "color-mix(in srgb, var(--candy-magic) 12%, var(--card))" : "color-mix(in srgb, var(--card) 45%, transparent)",
                boxShadow: "0 6px 0 var(--candy-shadow)",
              }}
            >
              <span className="text-5xl leading-none">{j ? avatarEmoji(j.avatar) : "❓"}</span>
              <span className="w-full truncate text-sm font-black" style={{ color: j ? undefined : "var(--muted-foreground)" }}>
                {j ? playerName(j.username) : "Libre"}
              </span>
              {j && estBot(j.username) && (
                <span className="text-[0.65rem] leading-tight text-muted-foreground">{caractereDe(j.username)?.role}</span>
              )}
              {j && estBot(j.username) && hote && (
                <button
                  type="button"
                  onClick={() => envoyer(retirerBotMatchAction(matchId, j.username), "retirer un bot")}
                  aria-label={`Retirer ${playerName(j.username)}`}
                  className="text-[0.65rem] font-bold underline"
                >
                  Retirer
                </button>
              )}
              {j?.username === state.hostUsername && (
                <span className="rounded-full border-2 px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-widest" style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}>
                  Hôte
                </span>
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-center gap-6 text-center">
          <CodeCard code={state.code} />
          {hote && state.joueurs.length < MULTI_MAX_JOUEURS && (
            <button type="button" onClick={() => envoyer(ajouterBotMatchAction(matchId), "ajouter un bot")} className="candy-btn bg-card px-4 py-2 text-sm">
              🤖 Ajouter un bot
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 text-center">
        <AvatarPicker chosen={moi?.avatar ?? null} onPick={choisirAvatar} />

        {hote ? (
          <button
            type="button"
            disabled={!assez}
            data-gamepad-default=""
            onClick={() => {
              playFx("commit");
              envoyer(lancerPartieMatchAction(matchId), "lancer les Playoffs");
            }}
            className="ui-arrivee candy-btn px-12 py-5 text-2xl text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {assez ? "Lancer les Playoffs" : "En attente d'une deuxième personne…"}
          </button>
        ) : (
          <p className="duel-pulse text-lg font-black">
            {playerName(state.hostUsername)} lance les Playoffs quand tout le monde est là…
          </p>
        )}

        <p className="max-w-md text-xs text-muted-foreground">
          Le roster de la manche 1 vaut pour tout le match&nbsp;: qui rejoint après, ce sera pour la prochaine fois.
        </p>

        {sortieDemandee ? (
          <span className="flex items-center gap-2 text-xs">
            <span className="font-black" style={{ color: "var(--candy-lose)" }}>
              {hote ? "Le salon ferme pour tout le monde." : "Tu quittes le salon."}
            </span>
            <button
              type="button"
              onClick={quitterLeSalon}
              className="candy-btn px-2.5 py-1 text-xs text-white"
              style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
            >
              Quitter
            </button>
            <button type="button" onClick={() => setSortieDemandee(false)} className="candy-btn bg-card px-2.5 py-1 text-xs">
              Rester
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setSortieDemandee(true)} className="text-xs underline">
            Quitter le salon
          </button>
        )}

        <TutoDesPoints />
      </div>
    </div>
  );
}

/**
 * Au pied du classement d'une manche : la lancer, ou attendre qu'on la lance.
 *
 * Le meneur a le bouton. Les autres voient qui l'attend — et, passé le délai
 * de repli, un bouton à leur tour : un meneur parti chercher un verre ne fige
 * pas le match (voir peutLancerMancheSuivante, qui en décide côté serveur).
 * La nouvelle manche s'affiche d'elle-même sur tous les écrans au sondage
 * suivant.
 */
function LancerLaSuite({ meneur, username, lancer }: { meneur: string | null; username: string; lancer: () => void }) {
  const [envoye, setEnvoye] = useState(false);
  const [repli, setRepli] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setRepli(true), REPLI_DU_REVEAL_MS + 1_000);
    return () => window.clearTimeout(t);
  }, []);

  const bouton = (libelle: string) => (
    <button
      type="button"
      disabled={envoye}
      onClick={() => {
        setEnvoye(true);
        lancer();
        // Si le serveur refuse (quelqu'un d'autre a lancé, ou il est trop
        // tôt), le bouton redevient cliquable : rien n'est pire qu'un bouton
        // grisé pour toujours.
        window.setTimeout(() => setEnvoye(false), 3_000);
      }}
      className="candy-btn mt-8 px-6 py-3 text-base text-white disabled:opacity-60"
      style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
    >
      {libelle}
    </button>
  );

  if (meneur === username) return bouton("Manche suivante ▶");
  return (
    <div className="flex flex-col items-center">
      <p className="mt-8 text-sm text-muted-foreground">
        {meneur ? `${playerName(meneur)} lance la manche suivante…` : "Préparation de la manche suivante…"}
      </p>
      {repli && bouton("Lancer sans attendre ▶")}
    </div>
  );
}

export function MultiMatchPlay({
  matchId,
  username,
  themeNames: themeNamesRecord,
}: {
  matchId: string;
  username: string;
  themeNames: Record<string, string>;
}) {
  const themeNames = useMemo(() => new Map(Object.entries(themeNamesRecord)), [themeNamesRecord]);
  const [state, setState] = useState<PartieMatchState | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [revealedRounds, setRevealedRounds] = useState<Set<number>>(() => new Set());
  const markRevealed = useCallback(
    (round: number) => setRevealedRounds((prev) => (prev.has(round) ? prev : new Set(prev).add(round))),
    [],
  );
  // Les manches dont le sticker de transition a déjà été montré.
  const [introShownFor, setIntroShownFor] = useState<Set<number>>(() => new Set());
  const marquerIntroVue = useCallback(
    (round: number) => setIntroShownFor((prev) => (prev.has(round) ? prev : new Set(prev).add(round))),
    [],
  );
  const playFx = useEffetsDuJeu();

  const applyState = useCallback((data: PartieMatchState) => {
    // Tout le monde suit la manche la plus récente : elle ne naît plus que
    // lorsque quelqu'un la lance depuis le classement de la précédente, que
    // tous regardent au même moment (le projecteur est partagé). Un
    // rechargement retombe donc sur l'écran où en est le match, plutôt que
    // de sauter le classement d'une manche qui vient de finir.
    setState(data);
  }, []);

  const { horsLigne, panneServeur, rafraichir } = useSondage<PartieMatchState>(
    `/api/multi/match/${matchId}`,
    applyState,
    state?.status !== "finished" && state?.status !== "abandoned",
    // Plus lent pendant qu'une manche se joue : son propre écran la sonde déjà.
    cadenceDuMatch(state) ?? undefined,
  );

  // Une relance à la demande, après un geste du salon — même raison que dans
  // MultiPlay : on n'attend pas la seconde suivante pour voir son clic pris
  // en compte. Par le sondage lui-même : voir gardeDeFraicheur.
  const poll = rafraichir;
  const envoyer = useCallback(
    (geste: Promise<unknown>, quoi: string) =>
      geste.then(poll).catch((e: unknown) => rapporterErreur(e, `salon des Playoffs — ${quoi}`)),
    [poll],
  );

  // Le match entier : c'est lui qu'on quitte, pas la manche à l'écran.
  const restantsSiJePars = (state?.joueurs ?? []).filter((j) => !j.abandonne && j.username !== username).map((j) => j.username);
  const depart = state ? consequenceDuDepart(state.status, state.hostUsername === username, restantsSiJePars) : null;
  useEffect(() => {
    setPartieEnCours(statutEnJeu(state?.status), depart);
    return () => setPartieEnCours(false);
  }, [state?.status, depart]);

  // Les données arrivées, on sort de l'attente — sous le voile si elle s'est
  // vue (components/ui/attente.ts).
  const chargementFini = useFinDeChargement(!!state);

  const enveloppe = (contenu: ReactNode) => (
    <>
      <BandeauHorsLigne visible={horsLigne} panneServeur={panneServeur} />
      {contenu}
    </>
  );

  if (!state || !chargementFini) return enveloppe(<LoadingScreen />);

  if (state.status === "abandoned") {
    return enveloppe(
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="mb-4 text-sm text-muted-foreground">Ces Playoffs se sont arrêtés.</p>
        <Link href="/multi/match" transitionTypes={[NAV_BACK]} className="text-sm underline">
          Nouveaux Playoffs
        </Link>
      </div>,
    );
  }

  if (state.status === "waiting") {
    return enveloppe(<MatchSalon matchId={matchId} state={state} username={username} playFx={playFx} envoyer={envoyer} />);
  }

  if (showSummary) {
    return enveloppe(<MultiMatchSummary state={state} username={username} themeNames={themeNames} playFx={playFx} />);
  }

  const round = state.rounds[state.activeRound - 1];

  if (!round?.partieId) {
    return enveloppe(
      <>
        <MatchTracker state={state} username={username} round={state.activeRound} themeNames={themeNames} revealedRounds={revealedRounds} />
        <div className="relative z-10 mx-auto max-w-lg px-6 py-10 text-center text-sm text-muted-foreground">Préparation de la manche…</div>
      </>,
    );
  }

  const connues = manchesConnues(state.rounds, round.round, new Set(revealedRounds).add(round.round));
  const mesVictoires = connues.filter((r) => r.winner === username).length;
  const roundOutcome: "win" | "loss" | "draw" | null =
    round.winner === null ? (round.status === "finished" || round.status === "abandoned" ? "draw" : null) : round.winner === username ? "win" : "loss";
  const badge = roundOutcome && <RoundBadge outcome={roundOutcome} mesVictoires={mesVictoires} />;

  // Le pied du classement se lit sur le SEUL relevé du match, statut de la
  // manche compris : voir piedDuClassement, et la fenêtre d'une seconde où le
  // classement était déjà là sans que le match ne le sache.
  const pied = piedDuClassement(state.matchWinner, round.status);
  const footer =
    pied === "resume" ? (
      <button
        type="button"
        onClick={() => setShowSummary(true)}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-gold)", borderColor: "var(--candy-win-deep)" }}
      >
        Voir le résultat du match 🏆
      </button>
    ) : pied === "suite" ? (
      <LancerLaSuite
        key={round.round}
        meneur={state.meneur}
        username={username}
        lancer={() => envoyer(lancerMancheSuivanteAction(matchId), "lancer la manche suivante")}
      />
    ) : (
      <p className="mt-8 text-sm text-muted-foreground">On compte les points de la manche…</p>
    );

  const roundThemeLabel = round.theme ? libelleDesMatieres(round.theme, (s) => themeNames.get(s)) : "Culture générale";

  return enveloppe(
    <>
      <MatchTracker state={state} username={username} round={round.round} themeNames={themeNames} revealedRounds={revealedRounds} />
      {!introShownFor.has(round.round) ? (
        <RoundIntro round={round.round} themeLabel={roundThemeLabel} playFx={playFx} onDone={() => marquerIntroVue(round.round)} />
      ) : (
        <MultiPlay
          key={round.partieId}
          partieId={round.partieId}
          username={username}
          resultsBadge={badge}
          resultsFooter={footer}
          abandonAction={() => quitterPartieMatchAction(matchId)}
          lienNouvellePartie="/multi/match"
          onRevealDone={() => {
            markRevealed(round.round);
            // Le match a pu ne pas encore voir la manche finir, à sa cadence
            // lente : on le relève tout de suite, pour que le pied du
            // classement propose la suite sans attendre.
            void rafraichir();
          }}
        />
      )}
    </>,
  );
}

/** Podium et détail des manches — calque de DuelMatchSummary, généralisé à N joueurs. */
function MultiMatchSummary({
  state,
  username,
  themeNames,
  playFx,
}: {
  state: PartieMatchState;
  username: string;
  themeNames: Map<string, string>;
  playFx: (name: DuelSound, gain?: number) => void;
}) {
  const vainqueurs = state.matchWinner ?? [];
  const jaiGagne = vainqueurs.length === 1 && vainqueurs[0] === username;
  const partage = vainqueurs.length > 1 && vainqueurs.includes(username);
  const perdu = vainqueurs.length > 0 && !vainqueurs.includes(username);
  const manchesJouees = state.rounds.filter((r) => r.status === "finished" || r.status === "abandoned").length;

  useEffect(() => {
    playFx(jaiGagne ? "win" : perdu ? "fail" : "rollup", jaiGagne ? 1 : 0.7);
  }, [jaiGagne, perdu, playFx]);

  useEffect(() => {
    if (!jaiGagne) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const colors = ["#2ab8e0", "#ff7ab8", "#ffc63d", "#35c86f", "#a46bff"];
      const burst = (x: number, delay: number) => {
        timers.push(setTimeout(() => confetti({ particleCount: 120, spread: 80, origin: { x, y: 0.3 }, colors, scalar: 1.2 }), delay));
      };
      burst(0.5, 0);
      burst(0.15, 220);
      burst(0.85, 440);
      burst(0.5, 700);
    });
    return () => {
      cancelled = true;
      for (const t of timers) clearTimeout(t);
    };
  }, [jaiGagne]);

  const outcome = jaiGagne ? "Victoire du match !" : partage ? "Match partagé" : perdu ? "Défaite" : "Match nul";
  // Classé par manches gagnées, sur le roster complet — y compris qui est parti en route.
  const classementDuMatch = [...state.joueurs]
    .map((j) => ({ ...j, victoires: state.wins[j.username] ?? 0 }))
    .sort((a, b) => b.victoires - a.victoires);

  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-10 py-10">
      <p className="duel-rise mb-2 text-center text-xs font-black uppercase tracking-widest text-muted-foreground">
        {playoffLabel(state.maxRounds)}
      </p>
      <h1 className="ui-arrivee candy-title mb-1 text-center text-5xl sm:text-6xl" style={{ color: jaiGagne ? "var(--candy-win)" : "var(--candy-p2)" }}>
        {outcome}
      </h1>
      <p className="duel-rise mb-8 text-center text-xs text-muted-foreground" style={{ animationDelay: "120ms" }}>
        {manchesJouees} manche{manchesJouees > 1 ? "s" : ""} jouée{manchesJouees > 1 ? "s" : ""}
      </p>

      <table className="candy-card mb-8 w-full overflow-hidden text-sm" aria-label="Classement du match">
        <thead>
          <tr className="text-left text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
            <th className="px-4 py-3">Joueur</th>
            <th className="px-4 py-3 text-right">Manches gagnées</th>
          </tr>
        </thead>
        <tbody>
          {classementDuMatch.map((j) => (
            <tr
              key={j.username}
              data-classement-match={j.username}
              className="border-t-2 border-accent"
              style={vainqueurs.includes(j.username) ? { background: "color-mix(in srgb, var(--candy-gold) 14%, transparent)" } : undefined}
            >
              <td className="px-4 py-2.5 font-bold">
                {playerName(j.username)}
                {j.abandonne && <span className="ml-2 text-xs text-muted-foreground">(a quitté)</span>}
              </td>
              <td className="px-4 py-2.5 text-right font-mono font-black">{j.victoires}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.rounds
          .filter((r) => r.partieId)
          .map((r) => {
            const tone = r.winner === username ? "var(--candy-gold)" : "var(--border)";
            return (
              <div key={r.round} className="duel-rise candy-card p-5" style={{ animationDelay: `${r.round * 80}ms`, borderColor: tone }}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black"
                    style={{ borderColor: tone, background: r.winner ? tone : "transparent", color: r.winner ? "var(--candy-ink)" : "var(--muted-foreground)" }}
                  >
                    {r.round}
                  </span>
                  <span className="truncate text-sm font-black">{r.theme ? libelleDesMatieres(r.theme, (s) => themeNames.get(s)) : "Culture générale"}</span>
                  <span className="ml-auto shrink-0 text-[0.7rem] font-black" style={{ color: tone }}>
                    {r.status === "abandoned" ? "Abandonnée" : r.winner ? playerName(r.winner) : "Partagée"}
                  </span>
                </div>
                {r.classement && (
                  <ol className="flex flex-col gap-1 text-xs text-muted-foreground">
                    {r.classement.slice(0, 3).map((l) => (
                      <li key={l.username} className={l.username === username ? "font-black text-foreground" : undefined}>
                        {l.rang}. {playerName(l.username)} — {l.points} pts
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/multi/match"
          transitionTypes={[NAV_BACK]}
          className="candy-btn px-6 py-3 text-base text-white"
          style={{ background: "var(--candy-magic)", borderColor: "var(--candy-p1-deep)" }}
        >
          Rejouer des Playoffs
        </Link>
        <Link href="/" transitionTypes={[NAV_BACK]} className="candy-btn bg-card px-6 py-3 text-base">
          Retour au menu
        </Link>
      </div>
    </div>
  );
}
