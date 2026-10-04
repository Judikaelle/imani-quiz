"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { enregistrerMesStatsAction } from "@/app/actions";
import {
  ajouterBotAction,
  avancerRevealAction,
  choisirAvatarMultiAction,
  lancerPartieAction,
  miserMultiAction,
  quitterPartieAction,
  repondreMultiAction,
  retirerBotAction,
} from "@/app/multi/actions";
import { RevealMulti } from "@/components/multi/reveal-multi";
import { AvatarPicker, CodeCard } from "@/components/quiz/duel-menu";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { MusiqueDuDuel } from "@/components/quiz/musique-du-duel";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { ExpliquerSignalements } from "@/components/signalement/expliquer-signalements";
import { useMesSignalements } from "@/components/signalement/use-mes-signalements";
import { TourDeQuestion } from "@/components/quiz/tour-de-question";
import { TutoDesPoints } from "@/components/quiz/tuto-des-points";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { useResultatsDeFin } from "@/components/quiz/use-resultats-de-fin";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { useFinDeChargement } from "@/components/ui/attente";
import { AVATAR_KEY, avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { caractereDe, estBot } from "@/lib/multi/bots";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import { MULTI_MAX_JOUEURS, MULTI_MIN_JOUEURS } from "@/lib/multi/regles";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { consequenceDuDepart } from "@/lib/multi/regles";
import { NAV_BACK } from "@/lib/nav/transition";
import type { Confidence } from "@/lib/quiz/confidence";
import { useSondage } from "@/lib/reseau/sondage";

/**
 * La salle d'une partie à plusieurs : le salon, les questions, le classement.
 *
 * Les questions se jouent avec le même panneau que le duel (TourDeQuestion) ;
 * ce qui change, c'est tout ce qui parle des autres — un bandeau de figures
 * au lieu d'un adversaire, un hôte qui lance au lieu de deux « prêts », et un
 * classement au lieu du projecteur, qui se retravaille à part.
 */
export function MultiPlay({
  partieId,
  username,
  resultsBadge,
  resultsFooter,
  abandonAction,
  onRevealDone,
  lienNouvellePartie = "/multi",
}: {
  partieId: string;
  username: string;
  /** Affiché juste sous le titre du classement — les Playoffs y montrent l'issue de la manche. */
  resultsBadge?: ReactNode;
  /** Remplace le lien « Nouvelle partie » par défaut — les Playoffs y mènent à la manche suivante. */
  resultsFooter?: ReactNode;
  /** Remplace le quitterPartieAction par défaut — les Playoffs quittent le match entier, pas la seule manche. */
  abandonAction?: (partieId: string) => void | Promise<void>;
  /** Une fois le projecteur de CETTE manche joué — les Playoffs attendent ça avant d'afficher le score courant. */
  onRevealDone?: () => void;
  /** Où mène « Nouvelle partie » — les Playoffs y ramènent aux Playoffs, pas à la partie rapide. */
  lienNouvellePartie?: string;
}) {
  const [etat, setEtat] = useState<EtatDePartie | null>(null);
  const [sortieDemandee, setSortieDemandee] = useState(false);
  /** Le projecteur quitté pour soi seul : les autres le regardent encore. */
  const [projecteurQuitte, setProjecteurQuitte] = useState(false);
  const statsEnvoyeesRef = useRef(false);

  /*
   * Le classement et le récapitulatif, réclamés UNE fois — même raison qu'en
   * duel : ils ne changent plus une fois la partie finie, et le sondage, qui
   * continue pendant le projecteur, n'a pas à les porter chaque seconde.
   */
  const fini = etat?.status === "finished";
  // Gardés même s'ils arrivent lentement — voir useResultatsDeFin : un
  // classement arrivé plus d'une seconde après sa demande était jeté, et
  // l'écran de fin restait en chargement.
  const resultats = useResultatsDeFin<Pick<EtatDePartie, "classement" | "recap">>(
    `/api/multi/${partieId}?resultats=1`,
    fini,
    etat,
    (recu) => {
      const r = recu as EtatDePartie;
      return r.recap && r.classement ? { classement: r.classement, recap: r.recap } : null;
    },
  );

  const moiDansLaPartie = etat?.joueurs.find((j) => j.username === username);
  const projecteurFini = !!etat && (etat.revealIndex >= etat.totalQuestions || projecteurQuitte);
  // Plus rien à suivre : la partie est close, on l'a quittée, ou le projecteur
  // est fini et le classement reçu. Pendant le projecteur, on sonde encore —
  // c'est ainsi que la question suivante arrive chez tout le monde.
  const idle =
    etat?.status === "abandoned" || !!moiDansLaPartie?.abandonne || (fini && projecteurFini && resultats !== null);
  const { horsLigne, panneServeur, rafraichir } = useSondage<EtatDePartie>(`/api/multi/${partieId}`, setEtat, !idle);

  // Re-signale à chaque rendu tant que le projecteur est fini ; l'appelant
  // (les Playoffs, qui accumulent une Map par manche jouée) est idempotent —
  // moins cher ici qu'une référence à mémoriser.
  useEffect(() => {
    if (fini && projecteurFini) onRevealDone?.();
  }, [fini, projecteurFini, onRevealDone]);

  // Déclaré ici seulement quand la partie se joue seule — la règle qu'avait
  // l'écran du duel. Dans des Playoffs, la manche finie ne dit rien du match, qui
  // continue : la déclarer « plus en cours » laissait quitter le match entre
  // deux manches sans confirmation, et sans que le serveur l'apprenne.
  const autonome = abandonAction === undefined;
  const hote = etat?.hostUsername === username;
  const restantsSiJePars = (etat?.joueurs ?? []).filter((j) => !j.abandonne && j.username !== username).map((j) => j.username);
  const depart = etat ? consequenceDuDepart(etat.status, hote, restantsSiJePars) : null;
  useEffect(() => {
    if (!autonome) return;
    setPartieEnCours(statutEnJeu(etat?.status), depart);
    return () => setPartieEnCours(false);
  }, [autonome, etat?.status, depart]);

  // Une relance après un geste, par le sondage lui-même et non une requête à
  // part : la réponse lente de l'une écrasait la plus récente de l'autre (voir
  // gardeDeFraicheur).
  const poll = rafraichir;

  const envoyer = useCallback(
    (geste: Promise<unknown>, quoi: string) =>
      geste.then(poll).catch((e: unknown) => rapporterErreur(e, `partie à plusieurs — ${quoi}`)),
    [poll],
  );

  const playFx = useEffetsDuJeu();
  const elapsedMs = useHorlogePartagee(etat?.questionElapsedMs ?? null, etat?.currentIndex ?? 0, 250);

  const choisirAvatar = useCallback(
    (id: string) => {
      try {
        window.localStorage.setItem(AVATAR_KEY, id);
      } catch {
        /* stockage refusé : le choix vaut quand même pour cette partie */
      }
      envoyer(choisirAvatarMultiAction(partieId, id), "choisir sa figure");
    },
    [partieId, envoyer],
  );

  // Le verdict du serveur traverse le relevé : `.then(poll)` le remplaçait par
  // le résultat du relevé, et TourDeQuestion ne pouvait plus retirer la tuile
  // d'une réponse refusée.
  const repondre = useCallback(
    (questionId: string, label: string, atMs: number) =>
      repondreMultiAction(partieId, questionId, label, atMs).then(async (retenue) => {
        await poll();
        return retenue;
      }),
    [partieId, poll],
  );
  const miser = useCallback(
    (questionId: string, value: Confidence, atMs: number) =>
      envoyer(miserMultiAction(partieId, questionId, value, atMs), "poser sa certitude"),
    [partieId, envoyer],
  );
  const avancer = useCallback(
    (depuis: number) => envoyer(avancerRevealAction(partieId, depuis), "avancer le projecteur"),
    [partieId, envoyer],
  );

  // L'historique de chacun, comme après un duel : le serveur relit ses
  // réponses corrigées et ne les range qu'une fois, même si l'on revient sur
  // cet écran — voir lib/stats/envoi.ts. Le drapeau d'ici n'évite que de lui
  // redemander à chaque rendu.
  useEffect(() => {
    if (!resultats?.recap || statsEnvoyeesRef.current) return;
    statsEnvoyeesRef.current = true;
    enregistrerMesStatsAction(partieId).catch(() => {});
  }, [resultats, partieId]);

  // Les données arrivées, on sort de l'attente — sous le voile si elle s'est
  // vue (components/ui/attente.ts).
  const chargementFini = useFinDeChargement(
    etat !== null && !(etat.status === "finished" && (!resultats?.recap || !resultats.classement)),
  );

  const enveloppe = (contenu: ReactNode) => (
    <div className="relative z-10">
      <MusiqueDuDuel auMenu={etat?.status === "waiting"} />
      <BandeauHorsLigne visible={horsLigne} panneServeur={panneServeur} />
      {contenu}
    </div>
  );

  if (!etat || !chargementFini) return enveloppe(<LoadingScreen />);

  const quitter = () => {
    setSortieDemandee(false);
    envoyer(Promise.resolve((abandonAction ?? quitterPartieAction)(partieId)), "quitter");
  };
  const moi = etat.joueurs.find((j) => j.username === username);

  if (etat.status === "abandoned" || moi?.abandonne) {
    return enveloppe(
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="mb-4 text-sm text-muted-foreground">
          {moi?.abandonne ? "Tu as quitté cette partie." : "Cette partie s'est arrêtée."}
        </p>
        <Link href={lienNouvellePartie} transitionTypes={[NAV_BACK]} className="text-sm underline">
          Nouvelle partie
        </Link>
      </div>,
    );
  }

  if (etat.status === "waiting") {
    return enveloppe(
      <Salon etat={etat} username={username} onPickAvatar={choisirAvatar} playFx={playFx} envoyer={envoyer} partieId={partieId} />,
    );
  }

  if (etat.status === "finished") {
    if (!resultats?.recap || !resultats.classement) return enveloppe(<LoadingScreen />);
    if (!projecteurFini) {
      return enveloppe(
        <RevealMulti
          etat={etat}
          recap={resultats.recap}
          username={username}
          playFx={playFx}
          onAvancer={avancer}
          onVoirClassement={() => setProjecteurQuitte(true)}
        />,
      );
    }
    return enveloppe(
      <Classement
        etat={{ ...etat, ...resultats }}
        partieId={partieId}
        username={username}
        badge={resultsBadge}
        footer={resultsFooter}
      />,
    );
  }

  const autres = etat.joueurs.filter((j) => j.username !== username && !j.abandonne);
  const attendus = autres.filter((j) => !j.aMise).map((j) => playerName(j.username));

  return enveloppe(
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
      autresEngages={etat.autresEngages}
      repondre={repondre}
      miser={miser}
      playFx={playFx}
      contexte="partie à plusieurs"
      signalement={{ mode: "multi", partieId }}
      attente={
        attendus.length === 0
          ? "Tout le monde a terminé…"
          : attendus.length === 1
            ? `En attente de ${attendus[0]}…`
            : `En attente des ${attendus.length} autres…`
      }
      statut={<BandeauDesJoueurs joueurs={etat.joueurs} username={username} />}
      sortie={
        sortieDemandee ? (
          <span className="flex items-center gap-2 text-xs">
            {/* Ce que ça coûte, dit comme la barre système le dit : la même
                règle, `consequenceDuDepart`. Le texte était écrit en dur — « la
                partie continue sans toi » — alors qu'à deux, ou seul face à des
                bots, elle s'arrête. */}
            <span className="font-black" style={{ color: "var(--candy-lose-texte)" }}>
              {depart ?? "Tu la quittes ; elle continue sans toi."}
            </span>
            <button
              type="button"
              onClick={quitter}
              className="candy-btn px-2.5 py-1 text-xs text-white"
              style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
            >
              Quitter
            </button>
            <button type="button" data-gamepad-default="" onClick={() => setSortieDemandee(false)} className="candy-btn bg-card px-2.5 py-1 text-xs">
              Continuer
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setSortieDemandee(true)} className="text-xs underline">
            Quitter
          </button>
        )
      }
    />,
  );
}

/**
 * Où en sont les autres, sans rien dire de leurs réponses : une figure par
 * joueur, et une pastille — grise tant qu'il réfléchit, bleue quand il a
 * choisi, verte quand il s'est engagé.
 */
function BandeauDesJoueurs({ joueurs, username }: { joueurs: JoueurVu[]; username: string }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2" aria-label="Les joueurs">
      {joueurs.map((j) => {
        const etatDuJoueur = j.abandonne ? "a quitté" : j.aMise ? "a terminé" : j.aRepondu ? "s'évalue" : "réfléchit";
        return (
          <li
            key={j.username}
            data-joueur={j.username}
            title={`${playerName(j.username)} ${etatDuJoueur}`}
            aria-label={`${playerName(j.username)} ${etatDuJoueur}`}
            className={`relative flex size-9 items-center justify-center rounded-full border-[3px] bg-card text-lg ${
              j.abandonne ? "opacity-30" : ""
            }`}
            style={{ borderColor: j.username === username ? "var(--candy-gold)" : "var(--border)" }}
          >
            {avatarEmoji(j.avatar)}
            {!j.abandonne && (
              <span
                aria-hidden="true"
                className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card ${
                  j.aMise ? "bg-emerald-500" : j.aRepondu ? "duel-pulse bg-sky-500" : "duel-pulse bg-muted-foreground/50"
                }`}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Salon({
  etat,
  username,
  onPickAvatar,
  playFx,
  envoyer,
  partieId,
}: {
  etat: EtatDePartie;
  username: string;
  onPickAvatar: (id: string) => void;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  envoyer: (geste: Promise<unknown>, quoi: string) => Promise<unknown>;
  partieId: string;
}) {
  const router = useRouter();
  const hote = etat.hostUsername === username;
  const moi = etat.joueurs.find((j) => j.username === username);
  const assez = etat.joueurs.length >= MULTI_MIN_JOUEURS;
  const [sortieDemandee, setSortieDemandee] = useState(false);
  // Sorti du salon, on n'en fait plus partie : la salle répondrait « interdit »
  // à chaque sondage, et l'écran afficherait une coupure qui n'en est pas une.
  // On retourne donc à l'écran d'où l'on vient.
  const quitterLeSalon = () =>
    envoyer(quitterPartieAction(partieId), "quitter le salon").then(() =>
      router.push("/multi", { transitionTypes: [NAV_BACK] }),
    );

  // La dernière figure choisie sur cet appareil, proposée d'emblée — comme au duel.
  useEffect(() => {
    if (moi?.avatar) return;
    let retenue: string | null = null;
    try {
      retenue = window.localStorage.getItem(AVATAR_KEY);
    } catch {
      /* stockage refusé */
    }
    if (retenue) onPickAvatar(retenue);
  }, [moi?.avatar, onPickAvatar]);

  const places = Array.from({ length: MULTI_MAX_JOUEURS }, (_, i) => etat.joueurs[i] ?? null);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center gap-8 px-10 py-8">
      <div className="ui-arrivee flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
          Salon
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border-2 border-border px-3 py-1">{etat.totalQuestions} questions</span>
          <span className="rounded-full border-2 border-border px-3 py-1">{etat.timerSeconds} s par question</span>
          <span className="rounded-full border-2 border-border px-3 py-1">
            {etat.joueurs.length}/{MULTI_MAX_JOUEURS} joueurs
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
                borderColor: j ? (j.username === username ? "var(--candy-gold)" : "var(--candy-p1)") : "var(--border)",
                background: j ? "color-mix(in srgb, var(--candy-p1) 12%, var(--card))" : "color-mix(in srgb, var(--card) 45%, transparent)",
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
                  onClick={() => envoyer(retirerBotAction(partieId, j.username), "retirer un bot")}
                  aria-label={`Retirer ${playerName(j.username)}`}
                  className="text-[0.65rem] font-bold underline"
                >
                  Retirer
                </button>
              )}
              {j?.username === etat.hostUsername && (
                <span className="rounded-full border-2 px-2 py-0.5 text-[0.6rem] font-black uppercase tracking-widest" style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}>
                  Hôte
                </span>
              )}
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-center gap-6 text-center">
          <CodeCard code={etat.code} />
          {/* Des bots pour compléter la table — ou jouer seul. */}
          {hote && etat.joueurs.length < MULTI_MAX_JOUEURS && (
            <button
              type="button"
              onClick={() => envoyer(ajouterBotAction(partieId), "ajouter un bot")}
              className="candy-btn bg-card px-4 py-2 text-sm"
            >
              🤖 Ajouter un bot
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-5 text-center">
        <AvatarPicker chosen={moi?.avatar ?? null} onPick={onPickAvatar} />

        {hote ? (
          <button
            type="button"
            disabled={!assez}
            data-gamepad-default=""
            onClick={() => {
              playFx("commit");
              envoyer(lancerPartieAction(partieId), "lancer la partie");
            }}
            className="ui-arrivee candy-btn px-12 py-5 text-2xl text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {assez ? "Lancer la partie" : "En attente d'une deuxième personne…"}
          </button>
        ) : (
          <p className="duel-pulse text-lg font-black">
            {playerName(etat.hostUsername)} lance la partie quand tout le monde est là…
          </p>
        )}

        <p className="max-w-md text-xs text-muted-foreground">
          Questions muettes&nbsp;: ni bonne réponse, ni score. Tout se dévoile au classement.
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

/** Les trois marches, dans l'ordre où l'œil les attend : deuxième, premier, troisième. */
const PODIUM = [
  { place: 1, hauteur: "h-20", teinte: "var(--candy-gold)" },
  { place: 0, hauteur: "h-28", teinte: "var(--candy-gold)" },
  { place: 2, hauteur: "h-14", teinte: "var(--candy-gold)" },
] as const;
const MEDAILLES = ["🥇", "🥈", "🥉"];

function Classement({
  etat,
  partieId,
  username,
  badge,
  footer,
}: {
  etat: EtatDePartie;
  partieId: string;
  username: string;
  badge?: ReactNode;
  footer?: ReactNode;
}) {
  const classement = etat.classement ?? [];
  const avatarDe = (u: string) => etat.joueurs.find((j) => j.username === u)?.avatar ?? null;
  const partis = new Set(etat.joueurs.filter((j) => j.abandonne).map((j) => j.username));
  const monRang = classement.find((l) => l.username === username)?.rang;
  const signalees = new Set((useMesSignalements(partieId) ?? []).map((s) => s.questionId));

  return (
    <div className="mx-auto w-full max-w-4xl px-10 pb-16 pt-[max(5vh,4.5rem)]">
      <h1 className="ui-arrivee candy-title mb-2 text-center text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
        {monRang === 1 ? "Victoire !" : "Classement"}
      </h1>
      {monRang !== undefined && (
        <p className={`text-center text-sm font-bold text-muted-foreground ${badge ? "mb-4" : "mb-8"}`}>
          {monRang === 1 ? "En tête" : `${monRang}ᵉ place`} sur {classement.length}.
        </p>
      )}
      {badge && <div className="mb-8 flex justify-center">{badge}</div>}

      <div className="mb-10 flex items-end justify-center gap-3">
        {PODIUM.map(({ place, hauteur, teinte }) => {
          const l = classement[place];
          if (!l) return null;
          return (
            <div key={l.username} className="duel-rise flex w-28 flex-col items-center gap-2" style={{ animationDelay: `${place * 150}ms` }}>
              <span className="text-5xl leading-none">{avatarEmoji(avatarDe(l.username))}</span>
              <span className="w-full truncate text-center text-sm font-black">{playerName(l.username)}</span>
              <div
                className={`candy-card flex w-full ${hauteur} flex-col items-center justify-center`}
                style={{ background: `color-mix(in srgb, ${teinte} ${40 - place * 10}%, var(--card))` }}
              >
                <span className="text-2xl leading-none">{MEDAILLES[l.rang - 1] ?? l.rang}</span>
                <span className="font-mono text-lg font-black">{l.points}</span>
              </div>
            </div>
          );
        })}
      </div>

      <table className="candy-card w-full overflow-hidden text-sm" aria-label="Classement complet">
        <thead>
          <tr className="text-left text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
            <th className="px-4 py-3">Rang</th>
            <th className="px-4 py-3">Joueur</th>
            <th className="px-4 py-3 text-right">Points</th>
            <th className="px-4 py-3 text-right">Justes</th>
            <th className="px-4 py-3 text-right">Temps moyen</th>
          </tr>
        </thead>
        <tbody>
          {classement.map((l) => (
            <tr
              key={l.username}
              data-classement={l.username}
              className="border-t-2 border-accent"
              style={l.username === username ? { background: "color-mix(in srgb, var(--candy-gold) 14%, transparent)" } : undefined}
            >
              <td className="px-4 py-2.5 font-mono font-black">{l.rang}</td>
              <td className="px-4 py-2.5 font-bold">
                <span className="mr-2">{avatarEmoji(avatarDe(l.username))}</span>
                {playerName(l.username)}
                {partis.has(l.username) && <span className="ml-2 text-xs text-muted-foreground">(a quitté)</span>}
              </td>
              <td className="px-4 py-2.5 text-right font-mono font-black">{l.points}</td>
              <td className="px-4 py-2.5 text-right font-mono">
                {l.correct}/{etat.totalQuestions}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                {l.averageMs === null ? "—" : `${(l.averageMs / 1000).toFixed(1)} s`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {etat.recap && <CahierDeClasse recap={etat.recap} classement={classement} avatarDe={avatarDe} />}

      {/* Le détail : la bonne réponse, et qui l'a trouvée. */}
      {etat.recap && (
        <ol className="mt-10 flex flex-col gap-3">
          {etat.recap.map((ligne, i) => {
            const trouve = classement.filter((l) => ligne.reponses[l.username]?.correct);
            return (
              <li key={ligne.question.id} className="candy-panel p-4">
                <div className="mb-1 flex items-center justify-between gap-3">
                  <p className="text-xs font-black text-muted-foreground">Question {i + 1}</p>
                  {/* C'est ici qu'on voit la bonne réponse — donc ici qu'on
                      s'aperçoit qu'elle est fausse. La clé suit l'état lu au
                      serveur : une relecture remonte le bouton à jour. */}
                  <BoutonSignaler
                    key={`${ligne.question.id}-${signalees.has(ligne.question.id)}`}
                    questionId={ligne.question.id}
                    mode={etat.modeDeJeu === "royale" ? "royale" : "multi"}
                    partieId={partieId}
                    initialement={signalees.has(ligne.question.id)}
                  />
                </div>
                <p className="mb-2 font-bold">{ligne.question.question}</p>
                <p className="mb-2 text-sm">
                  Réponse&nbsp;: <span className="font-black" style={{ color: "var(--candy-win)" }}>{ligne.question.answer}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {trouve.length === 0
                    ? "Personne ne l'a trouvée."
                    : `Trouvée par ${trouve.map((l) => playerName(l.username)).join(", ")}.`}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      <ExpliquerSignalements partieId={partieId} />

      <div className="mt-10 flex justify-center">
        {footer ?? (
          <Link
            href="/multi"
            transitionTypes={[NAV_BACK]}
            data-gamepad-default=""
            className="candy-btn px-8 py-4 text-lg text-white"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            Nouvelle partie
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * Le cahier de classe : une ligne par joueur, une colonne par question, une
 * gommette par case. Toute la partie d'un coup d'œil — les séries, les trous,
 * la question qui a piégé tout le monde.
 */
function CahierDeClasse({
  recap,
  classement,
  avatarDe,
}: {
  recap: NonNullable<EtatDePartie["recap"]>;
  classement: NonNullable<EtatDePartie["classement"]>;
  avatarDe: (u: string) => string | null;
}) {
  return (
    <div className="candy-card mt-10 overflow-x-auto p-5">
      <h2 className="mb-3 text-[0.7rem] font-black uppercase tracking-[0.2em] text-muted-foreground">Le cahier de classe</h2>
      <table className="border-separate border-spacing-1.5" aria-label="Qui a eu quoi, question par question">
        <thead>
          <tr>
            <th />
            {recap.map((l, i) => (
              <th key={l.question.id} scope="col" className="text-[0.65rem] font-black text-muted-foreground">
                Q{i + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {classement.map((j, ligne) => (
            <tr key={j.username}>
              <th scope="row" className="whitespace-nowrap pr-3 text-left text-sm font-bold">
                <span className="mr-1.5">{avatarEmoji(avatarDe(j.username))}</span>
                {playerName(j.username)}
              </th>
              {recap.map((l, colonne) => {
                const r = l.reponses[j.username];
                return (
                  <td
                    key={l.question.id}
                    data-case={r ? (r.correct ? "juste" : "faux") : "vide"}
                    title={r ? `${r.choice ?? ""} — ${r.correct ? "juste" : "faux"}` : "Sans réponse"}
                    className="multi-gommette size-9 rounded-lg text-center text-sm font-black"
                    style={{
                      animationDelay: `${colonne * 120 + ligne * 30}ms`,
                      background: r
                        ? r.correct
                          ? "color-mix(in srgb, var(--candy-win) 32%, var(--card))"
                          : "color-mix(in srgb, var(--candy-lose) 26%, var(--card))"
                        : "color-mix(in srgb, var(--foreground) 6%, transparent)",
                    }}
                  >
                    {r ? (r.correct ? "✓" : "✗") : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
