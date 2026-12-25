"use client";

import { useEtapeDArrivee } from "@/components/arrivee/etape-d-arrivee";
import { aUnHistorique } from "@/lib/auth/demo";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  avancerRevealAction,
  basculerEcranTeleAction,
  changerDeFormatAction,
  choisirAvatarMultiAction,
  emettreEmoteAction,
  lancerPartieAction,
  miserMultiAction,
  modifierReglagesAction,
  reglerLesBotsAction,
  rejouerALaTeleAction,
  repondreMultiAction,
  retirerBotAction,
  retirerDeLaTableAction,
} from "@/app/multi/actions";
import { RevealMulti } from "@/components/multi/reveal-multi";
import {
  EmotesDeLaTable,
  ManetteEnAttente,
  PaveDEmotes,
  PiedDeLaTele,
  QrDeLaTable,
  InvitationALaTele,
  ConfirmerLaSortie,
  FaireSortir,
  FinAuTelephone,
  SortiDeLaTable,
  TableDeLaTele,
  Telecommande,
  useEcranAllume,
} from "@/components/multi/ecran-tele";
import { vibrer } from "@/lib/multi/vibrations";
import { AtelierDeFigure } from "@/components/figure/atelier";
import { garderMaFigure } from "@/components/figure/ma-figure";
import { encoderFigure, figureDe } from "@/lib/figure/figure";
import { estLaTele, sonDuTelephone } from "@/lib/multi/ecran-tele";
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
import { nomDeMatiere } from "@/lib/i18n/matieres";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { MULTI_MAX_JOUEURS } from "@/lib/multi/regles";
import { setPartieEnCours, statutEnJeu } from "@/lib/nav/partie";
import { consequenceDuDepart, partieSArreteApresDepart } from "@/lib/multi/regles";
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
  const langue = useLangue();
  const t = useT();
  const m = t.multi.partie;
  const nomDeLaMatiere = (slug: string) => {
    const t = themes.find((x) => x.slug === slug);
    return t && nomDeMatiere(t.slug, t.name, langue);
  };
  /** Un refus du salon à dire — un format qui ne peut plus changer. */
  const [refusDuSalon, setRefusDuSalon] = useState<string | null>(null);
  /** Le projecteur quitté pour soi seul : les autres le regardent encore. */
  const [projecteurQuitte, setProjecteurQuitte] = useState(false);
  /** L'atelier de figure, ouvert depuis le téléphone en attente — voir ManetteEnAttente. */
  const [atelierOuvert, setAtelierOuvert] = useState(false);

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
  // Le tunnel d'arrivée (lib/arrivee/) : la première question, puis une partie finie sans l'avoir quittée.
  useEtapeDArrivee("partie", etat?.status === "playing");
  useEtapeDArrivee("fin", fini && !!moiDansLaPartie && !moiDansLaPartie.abandonne);
  const projecteurFini = !!etat && (etat.revealIndex >= etat.totalQuestions || projecteurQuitte);
  // Plus rien à suivre : la partie est close, on l'a quittée, ou le projecteur
  // est fini et le classement reçu. Pendant le projecteur, on sonde encore —
  // c'est ainsi que la question suivante arrive chez tout le monde.
  // Devant une télé, le classement sonde encore : c'est par là que « Rejouer »
  // emmène les téléphones dans la partie suivante (`partieSuivante`). Plus
  // lentement : la table peut y rester toute la soirée.
  const auClassement = fini && projecteurFini;
  const idle =
    etat?.status === "abandoned" ||
    !!moiDansLaPartie?.abandonne ||
    (auClassement && resultats !== null && !etat?.ecranTele);
  const { horsLigne, panneServeur, refuse, rafraichir } = useSondage<EtatDePartie>(`/api/multi/${partieId}`, setEtat, !idle, auClassement ? 3000 : undefined);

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
  const depart = etat ? consequenceDuDepart(etat.status, hote, restantsSiJePars, "classique", t.multi.depart) : null;
  useEffect(() => {
    if (!autonome) return;
    setPartieEnCours(statutEnJeu(etat?.status), depart);
    return () => setPartieEnCours(false);
  }, [autonome, etat?.status, depart]);

  // Une relance après un geste, par le sondage lui-même : voir useEnvoyer.
  const poll = rafraichir;
  const envoyer = useEnvoyer("partie à plusieurs", poll);

  /*
   * L'écran télé (lib/multi/ecran-tele.ts) : cet écran est-il la télé, ou un
   * téléphone qui joue devant elle ? Le son ne sort que de la télé — huit
   * téléphones qui jouent la même musique avec une seconde de décalage, c'est
   * un écho, pas une ambiance.
   */
  const tele = !!etat && estLaTele(etat, username);
  const manette = !!etat?.ecranTele && !tele;
  /** Ce téléphone tient la télécommande (chefDeTable). */
  const chef = manette && etat?.chefDeTable === username;
  /** Ce téléphone n'est plus à la table : sorti du salon (le relevé est refusé), ou de la partie. */
  const sorti = manette && etat?.status !== "abandoned" && (refuse || !!moiDansLaPartie?.abandonne);
  // Ni la télé ni les téléphones ne s'éteignent en jouant : personne ne touche
  // la télé, et on la regarde elle, pas son téléphone. Au classement, si :
  // réveillés, ils se remettent à sonder et retrouvent la partie relancée.
  useEcranAllume(!!etat?.ecranTele && !auClassement && etat.status !== "abandoned" && !sorti);
  /** Le téléphone parti qu'on s'apprête à faire sortir de la table. */
  const [aSortir, setASortir] = useState<string | null>(null);
  // « Rejouer » : la télé et chaque téléphone passent d'eux-mêmes à la partie suivante.
  const suivante = etat?.ecranTele ? etat.partieSuivante : null;
  useEffect(() => {
    if (suivante) router.replace(`/multi/${suivante}`);
  }, [suivante, router]);
  const effets = useEffetsDuJeu();
  // Devant une télé, le téléphone ne rend que le son de ses propres gestes
  // (sonDuTelephone) : la télé fait tout le reste, pour toute la table.
  const playFx = useMemo<typeof effets>(
    () => (manette ? (son, gain) => (sonDuTelephone(son) ? effets(son, gain) : undefined) : effets),
    [manette, effets],
  );
  const elapsedMs = useHorlogePartagee(etat?.questionElapsedMs ?? null, etat?.currentIndex ?? 0, 250);

  // Le verdict du serveur traverse le relevé : `.then(poll)` le remplaçait par
  // le résultat du relevé, et TourDeQuestion ne pouvait plus retirer la tuile
  // d'une réponse refusée.
  const repondre = useCallback(
    (questionId: string, label: string, atMs: number) => {
      if (manette) vibrer("reponse");
      return repondreMultiAction(partieId, questionId, label, atMs).then(async (retenue) => {
        await poll();
        return retenue;
      });
    },
    [partieId, poll, manette],
  );
  const miser = useCallback(
    (questionId: string, value: Confidence, atMs: number) => {
      if (manette) vibrer("confiance");
      return envoyer(miserMultiAction(partieId, questionId, value, atMs), "poser sa certitude");
    },
    [partieId, envoyer, manette],
  );
  const avancer = useCallback(
    (depuis: number) => envoyer(avancerRevealAction(partieId, depuis), "avancer le projecteur"),
    [partieId, envoyer],
  );
  const reagir = useCallback((emote: string) => envoyer(emettreEmoteAction(partieId, emote), "réagir"), [partieId, envoyer]);
  const rejouer = useCallback(async () => {
    const r = await rejouerALaTeleAction(partieId);
    if ("id" in r) router.replace(`/multi/${r.id}`);
    else setRefusDuSalon(r.refus);
  }, [partieId, router]);

  // Les données arrivées, on sort de l'attente — sous le voile si elle s'est
  // vue (components/ui/attente.ts).
  const chargementFini = useFinDeChargement(
    etat !== null && !(etat.status === "finished" && (!resultats?.recap || !resultats.classement)),
  );

  const enveloppe = (contenu: ReactNode) => (
    <div className="relative z-10">
      {!manette && <MusiqueDuDuel auMenu={etat?.status === "waiting"} />}
      <BandeauHorsLigne visible={horsLigne && !sorti} panneServeur={panneServeur} />
      {contenu}
    </div>
  );

  if (!etat || !chargementFini) return enveloppe(<LoadingScreen />);

  const moi = etat.joueurs.find((j) => j.username === username);

  if (sorti) return enveloppe(<SortiDeLaTable code={etat.code} enJeu={etat.status !== "waiting"} />);

  if (etat.status === "abandoned" || moi?.abandonne) {
    return enveloppe(
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="mb-4 text-sm text-muted-foreground">
          {moi?.abandonne && !manette ? m.aQuitte : m.arretee}
        </p>
        <Link href={lienNouvellePartie} transitionTypes={[NAV_BACK]} className="text-sm underline">
          {m.nouvelle}
        </Link>
      </div>,
    );
  }

  if (etat.status === "waiting" && manette) {
    const figure = figureDe(moi?.avatar ?? null, username);
    return enveloppe(
      <>
        <ManetteEnAttente
          moi={moi}
          titre={t.multi.tele.aTable}
          texte={chef ? "" : etat.chefDeTable ? t.multi.tele.lancementPar(playerName(etat.chefDeTable)) : t.multi.tele.lancement}
          joueurs={etat.joueurs.filter((j) => j.username !== username)}
          onChangerFigure={() => setAtelierOuvert(true)}
        >
          {chef && (
            <Telecommande
              etat={etat}
              onReglages={(r) => envoyer(modifierReglagesAction(partieId, r), "régler depuis la télécommande")}
              onBots={(n) => envoyer(reglerLesBotsAction(partieId, n), "régler les bots depuis la télécommande")}
              onLancer={() => envoyer(lancerPartieAction(partieId), "lancer depuis la télécommande")}
            />
          )}
        </ManetteEnAttente>
        {atelierOuvert && (
          <AtelierDeFigure
            depart={figure}
            nom={playerName(username)}
            onGarder={(f) => {
              const texte = encoderFigure(f);
              envoyer(choisirAvatarMultiAction(partieId, texte), "choisir sa figure");
              return garderMaFigure(texte);
            }}
            onFermer={() => setAtelierOuvert(false)}
          />
        )}
      </>,
    );
  }

  if (etat.status === "waiting") {
    const nomDe = nomDeLaMatiere;
    // La télé ne se propose qu'en partie rapide : une manche de Playoffs
    // hérite de la table du match (lib/multi/salle.ts, basculerEcranTele).
    // Plus un cran parmi les réglages : une carte à elle, au-dessus de la
    // table (Tony, 22 décembre 2026 : « ça ne donne pas envie de cliquer »).
    const peutPasserALaTele = autonome && hote && etat.modeDeJeu === "classique";
    const basculerLaTele = async (versLaTele: boolean) => {
      setRefusDuSalon(null);
      const r = await basculerEcranTeleAction(partieId, versLaTele);
      if ("refus" in r && r.refus === "complet") setRefusDuSalon(t.multi.tele.complet);
      return poll();
    };
    return enveloppe(
      <SalonDePartie
        surtitre={m.salon}
        titre={m.rapide}
        accroche={m.accroche}
        teinte={COULEURS_DES_MODES.multi.teinte}
        tuiles={[
          tuileDuFormat("rapide", async (f) => {
            if (f === "rapide") return;
            garderReglagesDuMultijoueur({ format: Number(f) });
            setRefusDuSalon(null);
            const change = await changerDeFormatAction({ genre: "partie", id: partieId }, Number(f));
            if ("refus" in change) setRefusDuSalon(m.refusDeFormat[change.refus] ?? change.refus);
            else router.replace(change.ou);
          }),
          {
            cle: "questions",
            nom: m.questions,
            etiquette: m.questions,
            options: CRANS.questions,
            valeur: etat.totalQuestions,
            note: m.dansLaPartie,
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
        avantLaTable={
          tele ? (
            <QrDeLaTable
              code={etat.code}
              chef={etat.chefDeTable}
              onQuitter={peutPasserALaTele ? () => void basculerLaTele(false) : undefined}
            />
          ) : peutPasserALaTele ? (
            <InvitationALaTele onEssayer={() => void basculerLaTele(true)} />
          ) : undefined
        }
        retirerLesPersonnes={tele}
        matieres={
          themes.length > 0
            ? {
                resume: libelleDesMatieres(etat.theme, nomDe, t),
                editeur: (
                  <MatieresPicker
                    themes={themes}
                    value={etat.theme}
                    etiquette={m.matieres}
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
        retirerBot={(qui) =>
          estBot(qui)
            ? envoyer(retirerBotAction(partieId, qui), "retirer un bot")
            : envoyer(retirerDeLaTableAction(partieId, qui), "faire sortir de la table")
        }
        choisirFigure={(id) => envoyer(choisirAvatarMultiAction(partieId, id), "choisir sa figure")}
        playFx={playFx}
        lancement={{
          libelle: m.lancer,
          quoi: m.laPartie,
          teinte: "victoire",
          onLancer: () => envoyer(lancerPartieAction(partieId), "lancer la partie"),
        }}
        tuto
      />,
    );
  }

  if (etat.status === "finished") {
    if (!resultats?.recap || !resultats.classement) return enveloppe(<LoadingScreen />);
    if (!projecteurFini && manette) {
      const derniere = etat.revealIndex >= etat.totalQuestions - 1;
      return enveloppe(
        <ManetteEnAttente moi={moi} titre={t.multi.tele.regardeLaTele} texte={t.multi.tele.projecteur}>
          {chef && (
            <button
              type="button"
              data-avancer-depuis-le-telephone=""
              onClick={() => avancer(etat.revealIndex)}
              className="candy-btn w-full px-6 py-4 text-xl text-[var(--candy-ink)]"
              style={{ background: "var(--candy-p1)" }}
            >
              {derniere ? t.multi.tele.voirLeClassement : t.multi.tele.questionSuivante}
            </button>
          )}
          <PaveDEmotes onEmote={reagir} />
        </ManetteEnAttente>,
      );
    }
    if (!projecteurFini) {
      return enveloppe(
        <>
        {tele && <EmotesDeLaTable joueurs={etat.joueurs} />}
        <RevealMulti
          partieId={partieId}
          etat={etat}
          recap={resultats.recap}
          classement={resultats.classement}
          username={username}
          playFx={playFx}
          onAvancer={avancer}
          onVoirClassement={() => setProjecteurQuitte(true)}
        />
        </>,
      );
    }
    // Devant une télé, le pied du classement relance la même table.
    const piedDeLaTele = etat.ecranTele ? (
      <div className="flex w-full max-w-md flex-col items-center gap-6">
        {refusDuSalon && <p className="text-sm font-bold" style={{ color: "var(--candy-lose-texte)" }}>{refusDuSalon}</p>}
        <PiedDeLaTele peutRejouer={tele || chef} chef={etat.chefDeTable} onRejouer={rejouer} />
        {manette && <PaveDEmotes onEmote={reagir} />}
      </div>
    ) : undefined;
    // Le téléphone devant une télé : pas le classement entier — il est sur
    // la télé —, seulement comment ça s'est fini pour moi.
    if (manette) {
      return enveloppe(
        <div data-manette-en-attente="" className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-8 px-5 py-16 text-center">
          <FinAuTelephone classement={resultats.classement} username={username} avatar={moi?.avatar ?? null} partieId={partieId} />
          {piedDeLaTele}
          {/* La question se signale depuis le téléphone : sa raison s'y demande aussi. */}
          <ExpliquerSignalements partieId={partieId} />
        </div>,
      );
    }
    return enveloppe(
      <>
        {tele && <EmotesDeLaTable joueurs={etat.joueurs} />}
        <Classement
          etat={{ ...etat, ...resultats }}
          partieId={partieId}
          username={username}
          badge={resultsBadge}
          footer={resultsFooter ?? piedDeLaTele}
        />
      </>,
    );
  }

  const autres = etat.joueurs.filter((j) => j.username !== username && !j.abandonne);
  const attendus = autres.filter((j) => !j.aMise).map((j) => playerName(j.username));
  const confirmerLaSortie = (
    <ConfirmerLaSortie
      cible={aSortir}
      arreteLaPartie={partieSArreteApresDepart(etat.joueurs.filter((j) => !j.abandonne && j.username !== aSortir).map((j) => j.username))}
      onFermer={() => setASortir(null)}
      onSortir={(qui) => {
        setASortir(null);
        envoyer(retirerDeLaTableAction(partieId, qui), "faire sortir de la table");
      }}
    />
  );

  if (tele) {
    return enveloppe(
      <div className="tele-question">
        <TourDeQuestion
          question={etat.question}
          mode={etat.mode}
          timerSeconds={etat.timerSeconds}
          elapsedMs={elapsedMs}
          horlogeConnue={etat.questionElapsedMs !== null}
          currentIndex={etat.currentIndex}
          totalQuestions={etat.totalQuestions}
          myAnswered={false}
          myStaked={false}
          autresEngages={etat.autresEngages}
          repondre={REPONSE_INERTE}
          miser={MISE_INERTE}
          playFx={playFx}
          contexte="écran télé"
          attente=""
          statut={<TableDeLaTele joueurs={etat.joueurs} onSortir={setASortir} />}
          sansAnnonce
          centre
          spectateur
          ordreCommun
          departAPlusieurs
        />
        {confirmerLaSortie}
      </div>,
    );
  }

  return enveloppe(
    <>
    <TourDeQuestion
      ordreCommun={etat.ecranTele}
      departAPlusieurs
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
          ? m.tousTermine
          : attendus.length === 1
            ? m.attenteDe(attendus[0])
            : m.attenteDesAutres(attendus.length)
      }
      statut={<BandeauDesJoueurs joueurs={etat.joueurs} username={username} />}
      sansAnnonce
      centre
      // Le projecteur rejouera la question dans l'ordre où je l'ai vue
      // (lib/multi/ordre-des-tuiles.ts).
      surOrdreDesChoix={(questionId, ordre) => noterOrdreVu(partieId, questionId, ordre)}
    />
    {/* Chrono écoulé, et la table attend encore : c'est là qu'un téléphone parti se
        remarque. Avant, on proposerait de sortir qui réfléchit. */}
    {chef && etat.myStaked && elapsedMs >= etat.timerSeconds * 1000 && <FaireSortir attendus={autres.filter((j) => !j.aMise && !estBot(j.username))} onSortir={setASortir} />}
    {chef && confirmerLaSortie}
    </>,
  );
}

/** La télé ne répond ni ne mise : ses propositions sont inertes (TourDeQuestion `spectateur`). */
const REPONSE_INERTE = async () => false;
const MISE_INERTE = () => {};

/**
 * Où en sont les autres, sans rien dire de leurs réponses : une figure par
 * joueur, et une pastille — grise tant qu'il réfléchit, bleue quand il a
 * choisi, verte quand il s'est engagé.
 */
function BandeauDesJoueurs({ joueurs, username }: { joueurs: JoueurVu[]; username: string }) {
  const m = useT().multi.partie;
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2" aria-label={m.laTable}>
      {joueurs.map((j) => {
        const etatDuJoueur = j.abandonne ? m.etat.quitte : j.aMise ? m.etat.termine : j.aRepondu ? m.etat.evalue : m.etat.reflechit;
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
  const m = useT().multi.partie;
  const langue = useLangue();
  const classement = etat.classement ?? [];
  const avatarDe = (u: string) => etat.joueurs.find((j) => j.username === u)?.avatar ?? null;
  const partis = new Set(etat.joueurs.filter((j) => j.abandonne).map((j) => j.username));
  const monRang = classement.find((l) => l.username === username)?.rang;
  const signalees = new Set((useMesSignalements(partieId) ?? []).map((s) => s.questionId));

  return (
    <div className="mx-auto w-full max-w-4xl px-10 pb-16 pt-[max(5vh,4.5rem)]">
      <h1 className="ui-arrivee candy-title mb-2 text-center text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
        {monRang === 1 ? m.victoire : m.classement}
      </h1>
      {monRang !== undefined && (
        <p className={`text-center text-sm font-bold text-muted-foreground ${badge ? "mb-4" : "mb-8"}`}>
          {monRang === 1 ? m.enTeteSur(classement.length) : m.placeSur(monRang, classement.length)}
        </p>
      )}
      {badge && <div className="mb-8 flex justify-center">{badge}</div>}
      <BandeauDeLAlbum partieId={partieId} lienVersLAlbum={aUnHistorique(username)} />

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

      <table className="candy-card w-full overflow-hidden text-sm" aria-label={m.classementComplet}>
        <thead>
          <tr className="text-left text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">
            <th className="px-4 py-3">{m.rang}</th>
            <th className="px-4 py-3">{m.pseudo}</th>
            <th className="px-4 py-3 text-right">{m.points}</th>
            <th className="px-4 py-3 text-right">{m.justes}</th>
            <th className="px-4 py-3 text-right">{m.tempsMoyen}</th>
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
                {partis.has(l.username) && <span className="ml-2 text-xs text-muted-foreground">{m.parti}</span>}
              </td>
              <td className="px-4 py-2.5 text-right font-mono font-black">{l.points}</td>
              <td className="px-4 py-2.5 text-right font-mono">
                {l.correct}/{etat.totalQuestions}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">
                {l.averageMs === null ? "—" : m.secondes((l.averageMs / 1000).toFixed(1).replace(".", langue === "fr" ? "," : "."))}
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
                  <p className="text-xs font-black text-muted-foreground">{m.question(i + 1)}</p>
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
                    {m.reponse} <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>{q.answer}</span>
                  </span>
                  {lu.moi ? (
                    <span data-ma-reponse="">
                      {m.taReponse}{" "}
                      <span className="font-black" style={{ color: lu.moi.correct ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
                        {lu.moi.choice ?? "—"} {lu.moi.correct ? "✓" : "✗"}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{m.pasRepondu}</span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {lu.trouvee.length === 0
                    ? m.personneTrouve
                    : m.trouveePar(lu.trouvee.map((u) => (u === username ? m.toi : playerName(u))).join(", "))}
                </p>
                {lu.ratee.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {m.rate}{" "}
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
            {m.nouvelle}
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
  const m = useT().multi.partie;
  return (
    <div className="candy-card mt-10 overflow-x-auto p-5">
      <h2 className="mb-3 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">{m.cahier}</h2>
      <table className="border-separate border-spacing-1.5" aria-label={m.cahierAria}>
        <thead>
          <tr>
            <th />
            {recap.map((l, i) => (
              <th key={l.question.id} scope="col" className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black text-muted-foreground">
                {m.q(i + 1)}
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
                    title={r ? `${r.choice ?? ""} — ${r.correct ? m.juste : m.faux}` : m.sansReponse}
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
