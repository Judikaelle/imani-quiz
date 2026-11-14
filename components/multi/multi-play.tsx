"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { enregistrerMesStatsAction } from "@/app/actions";
import {
  avancerRevealAction,
  changerDeFormatAction,
  choisirAvatarMultiAction,
  lancerPartieAction,
  miserMultiAction,
  modifierReglagesAction,
  reglerLesBotsAction,
  repondreMultiAction,
  retirerBotAction,
} from "@/app/multi/actions";
import { RevealMulti } from "@/components/multi/reveal-multi";
import { BandeauDeLAlbum } from "@/components/album/bandeau-de-l-album";
import { SalonDePartie } from "@/components/multi/salon-de-partie";
import { tuileDesBots, tuileDuFormat, tuileDuTemps } from "@/components/multi/tuiles-du-salon";
import { COULEURS_DES_MODES } from "@/components/quiz/portes-de-jeu";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { useEnvoyer } from "@/components/multi/use-envoyer";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { MusiqueDuDuel } from "@/components/quiz/musique-du-duel";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { ExpliquerSignalements } from "@/components/signalement/expliquer-signalements";
import { useMesSignalements } from "@/components/signalement/use-mes-signalements";
import { TourDeQuestion } from "@/components/quiz/tour-de-question";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { useResultatsDeFin } from "@/components/quiz/use-resultats-de-fin";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { useFinDeChargement } from "@/components/ui/attente";
import { FigureDuJoueur } from "@/components/figure/figure";
import { playerName } from "@/lib/duel/display";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import { estBot } from "@/lib/multi/bots";
import { garderReglagesDuMultijoueur } from "@/lib/multi/derniers-reglages";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { MULTI_MAX_JOUEURS } from "@/lib/multi/regles";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { consequenceDuDepart } from "@/lib/multi/regles";
import { NAV_BACK } from "@/lib/nav/transition";
import { noterOrdreVu } from "@/lib/multi/ordre-des-tuiles";
import { lectureDeLaQuestion } from "@/lib/multi/fin-de-partie";
import { AstuceEnValeur } from "@/components/quiz/astuce-en-valeur";
import { ExplicationSourcee } from "@/components/quiz/explication-sourcee";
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
  themes = [],
}: {
  partieId: string;
  username: string;
  /** Les matières qu'on peut choisir au salon ; vide pour une démonstration, et pour une manche de Playoffs. */
  themes?: ThemeWithCount[];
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
  const router = useRouter();
  /** Un refus du salon à dire — un format qui ne peut plus changer. */
  const [refusDuSalon, setRefusDuSalon] = useState<string | null>(null);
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

  // Une relance après un geste, par le sondage lui-même : voir useEnvoyer.
  const poll = rafraichir;
  const envoyer = useEnvoyer("partie à plusieurs", poll);

  const playFx = useEffetsDuJeu();
  const elapsedMs = useHorlogePartagee(etat?.questionElapsedMs ?? null, etat?.currentIndex ?? 0, 250);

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
    const nomDe = (slug: string) => themes.find((t) => t.slug === slug)?.name;
    return enveloppe(
      <SalonDePartie
        surtitre="Salon"
        titre="Partie rapide"
        accroche="De deux à huit, les mêmes questions en même temps."
        teinte={COULEURS_DES_MODES.multi.teinte}
        tuiles={[
          tuileDuFormat("rapide", async (f) => {
            if (f === "rapide") return;
            garderReglagesDuMultijoueur({ format: Number(f) });
            setRefusDuSalon(null);
            const change = await changerDeFormatAction({ genre: "partie", id: partieId }, Number(f));
            if ("refus" in change) setRefusDuSalon(change.refus);
            else router.replace(change.ou);
          }),
          {
            cle: "questions",
            nom: "Questions",
            etiquette: "Questions",
            options: CRANS.questions,
            valeur: etat.totalQuestions,
            note: "dans la partie",
            regler: (v) => {
              garderReglagesDuMultijoueur({ questions: Number(v) });
              return modifierReglagesAction(partieId, { count: Number(v) }).then(poll);
            },
          },
          tuileDuTemps(etat.timerSeconds, (v) => {
            garderReglagesDuMultijoueur({ temps: v });
            return modifierReglagesAction(partieId, { timerSeconds: v }).then(poll);
          }),
          tuileDesBots("multi", etat.joueurs.filter((j) => estBot(j.username)).length, (v) => {
            garderReglagesDuMultijoueur({ bots: v });
            return reglerLesBotsAction(partieId, v).then(poll);
          }),
        ]}
        matieres={
          themes.length > 0
            ? {
                resume: libelleDesMatieres(etat.theme, nomDe),
                editeur: (
                  <MatieresPicker
                    themes={themes}
                    value={etat.theme}
                    etiquette="Matières"
                    onChange={(theme) => {
                      garderReglagesDuMultijoueur({ theme });
                      void modifierReglagesAction(partieId, { theme }).then(poll);
                    }}
                  />
                ),
              }
            : undefined
        }
        erreur={refusDuSalon}
        joueurs={etat.joueurs}
        hostUsername={etat.hostUsername}
        username={username}
        code={etat.code}
        plafond={MULTI_MAX_JOUEURS}
        retirerBot={(bot) => envoyer(retirerBotAction(partieId, bot), "retirer un bot")}
        choisirFigure={(id) => envoyer(choisirAvatarMultiAction(partieId, id), "choisir sa figure")}
        playFx={playFx}
        lancement={{
          libelle: "Lancer la partie",
          quoi: "la partie",
          teinte: "victoire",
          onLancer: () => envoyer(lancerPartieAction(partieId), "lancer la partie"),
        }}
        tuto
      />,
    );
  }

  if (etat.status === "finished") {
    if (!resultats?.recap || !resultats.classement) return enveloppe(<LoadingScreen />);
    if (!projecteurFini) {
      return enveloppe(
        <RevealMulti
          partieId={partieId}
          etat={etat}
          recap={resultats.recap}
          classement={resultats.classement}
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
      sansAnnonce
      // Le projecteur rejouera la question dans l'ordre où je l'ai vue
      // (lib/multi/ordre-des-tuiles.ts).
      surOrdreDesChoix={(questionId, ordre) => noterOrdreVu(partieId, questionId, ordre)}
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
            <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-[1.4em]" vivante={!j.abandonne} />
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

/** Les trois marches, dans l'ordre où l'œil les attend : deuxième, premier, troisième. */
const PODIUM = [
  { place: 1, hauteur: "h-20", teinte: "var(--candy-gold)" },
  { place: 0, hauteur: "h-28", teinte: "var(--candy-gold)" },
  { place: 2, hauteur: "h-14", teinte: "var(--candy-gold)" },
] as const;
// Le podium, dans les emojis de Firefox : 🥇🥈🥉 n'y existent pas.
const MEDAILLES = ["🏆", "🏅", "🎖️"];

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
      <BandeauDeLAlbum partieId={partieId} />

      <div className="mb-10 flex items-end justify-center gap-3">
        {PODIUM.map(({ place, hauteur, teinte }) => {
          const l = classement[place];
          if (!l) return null;
          return (
            <div key={l.username} className="duel-rise flex w-28 flex-col items-center gap-2" style={{ animationDelay: `${place * 150}ms` }}>
              <span className="text-5xl leading-none">
                <FigureDuJoueur avatar={avatarDe(l.username)} joueur={l.username} className="block size-[1.2em]" />
              </span>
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
                <span className="mr-2">
                  <FigureDuJoueur avatar={avatarDe(l.username)} joueur={l.username} className="inline-block size-[1.2em] align-[-0.25em]" />
                </span>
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

      {/* Le détail : la bonne réponse, la mienne, et qui s'est trompé sur quoi.
          Une question ratée se voit d'un coup d'œil, à son liseré rouge. */}
      {etat.recap && (
        <ol className="mt-10 flex flex-col gap-3">
          {etat.recap.map((ligne, i) => {
            const lu = lectureDeLaQuestion(
              ligne,
              classement.map((l) => l.username),
              username,
            );
            const q = ligne.question;
            return (
              <li
                key={q.id}
                data-question-de-fin={lu.moi ? (lu.moi.correct ? "juste" : "fausse") : "muette"}
                className="candy-panel p-4"
                style={lu.moi && !lu.moi.correct ? { borderColor: "var(--candy-lose)" } : undefined}
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <p className="text-xs font-black text-muted-foreground">Question {i + 1}</p>
                  {/* C'est ici qu'on voit la bonne réponse — donc ici qu'on
                      s'aperçoit qu'elle est fausse. La clé suit l'état lu au
                      serveur : une relecture remonte le bouton à jour. */}
                  <BoutonSignaler
                    key={`${q.id}-${signalees.has(q.id)}`}
                    questionId={q.id}
                    mode={etat.modeDeJeu === "royale" ? "royale" : "multi"}
                    partieId={partieId}
                    initialement={signalees.has(q.id)}
                  />
                </div>
                <p className="mb-2 font-bold">{q.question}</p>
                <div className="mb-2 flex flex-wrap gap-x-8 gap-y-1 text-sm">
                  <span>
                    Réponse&nbsp;: <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>{q.answer}</span>
                  </span>
                  {lu.moi ? (
                    <span data-ma-reponse="">
                      Ta réponse&nbsp;:{" "}
                      <span className="font-black" style={{ color: lu.moi.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                        {lu.moi.choice ?? "—"} {lu.moi.correct ? "✓" : "✗"}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Tu n&apos;as pas répondu.</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {lu.trouvee.length === 0
                    ? "Personne ne l'a trouvée."
                    : `Trouvée par ${lu.trouvee.map((u) => (u === username ? "toi" : playerName(u))).join(", ")}.`}
                </p>
                {lu.ratee.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Raté par{" "}
                    {lu.ratee.map((x, k) => (
                      <span key={x.username}>
                        {k > 0 ? ", " : ""}
                        <span className="font-bold text-foreground">{playerName(x.username)}</span>{" "}
                        <span style={{ color: "var(--candy-lose-texte)" }}>« {x.choice ?? "—"} »</span>
                      </span>
                    ))}
                    .
                  </p>
                )}
                {/* De quoi retenir la bonne : l'astuce d'abord, comme dans les Questions de l'Historique. */}
                {q.mnemonic && (
                  <p className="mt-3 text-sm font-bold">
                    <span className="mr-1.5" aria-hidden="true">
                      💡
                    </span>
                    <AstuceEnValeur texte={q.mnemonic} />
                  </p>
                )}
                {q.explanation && (
                  <div className="mt-2">
                    <ExplicationSourcee texte={q.explanation} />
                  </div>
                )}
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
            className="candy-btn px-8 py-4 text-lg text-[var(--candy-ink)]"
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
                <span className="mr-1.5">
                  <FigureDuJoueur avatar={avatarDe(j.username)} joueur={j.username} className="inline-block size-[1.2em] align-[-0.25em]" />
                </span>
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
