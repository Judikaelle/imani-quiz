"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { finDuChrono, teinteDuChrono } from "@/lib/apparence";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { type DuelSound } from "@/components/quiz/duel-sounds";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { BoutonSignaler } from "@/components/signalement/bouton-signaler";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";
import { texteDuChrono } from "@/lib/a11y/announce";
import { annonceDeQuestion } from "@/lib/a11y/annonces-de-question";
import { AnnonceVivante } from "@/components/quiz/annonce-vivante";
import { ignorerLaRepetition, useFocusDEntree } from "@/components/quiz/use-focus-d-entree";
import { useDansLaVue } from "@/components/quiz/use-dans-la-vue";
import { useEcranEtroit } from "@/components/quiz/use-ecran-etroit";
import type { PlayableQuestion } from "@/lib/duel/etat";
import { caracteresTapes, depuisDebutDeLecture, lectureDe, momentDuDepart } from "@/lib/duel/lecture";
import { etatDuTour } from "@/lib/duel/tour";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { melange } from "@/lib/quiz/melange";
import { ordreDesTuiles } from "@/lib/multi/ordre-des-tuiles";
import { LETTRES_DES_PROPOSITIONS } from "@/lib/quiz/lettres";
import { tailleDEnonce, tailleDeProposition } from "@/lib/quiz/typo";
import type { ModeDeSignalement } from "@/lib/signalements/regles";
import { BadgeDeSaignee, SangDeLaBarre, VignetteDeSaignee } from "@/components/quiz/saignee";
import { couchesDeSaignee, SAIGNEE_PAR_DEFAUT } from "@/lib/animations";
import { etatDeSaignee } from "@/lib/duel/saignee-ecran";
import { type EntreeDeSaisie, entreeDuClic } from "@/lib/multi/trajet";
import { readSaignee } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/** Une note par proposition, dans l'ordre où elles s'affichent : parcourir les réponses joue une gamme. */
const PICK_TONES: DuelSound[] = ["pick", "pick2", "pick3", "pick4"];

/**
 * Une question en cours de jeu : le décompte, l'énoncé qui s'écrit, les
 * propositions, la certitude qui engage.
 *
 * Sorti de duel-play.tsx quand le mode Multijoueur est arrivé : les deux
 * jouent la question exactement de la même façon, et deux copies de ces trois
 * cents lignes auraient fini par diverger — une barre qui se fige ici et pas
 * là, une saignée annoncée dans un mode seulement. Ce qui diffère entre les
 * deux se passe en props : ce qu'on dit des autres joueurs, et à qui
 * s'envoient les gestes.
 *
 * PLUS DE BOUTON « QUITTER » DANS L'EN-TÊTE (10 octobre 2026, Pierre) : on
 * quitte par le bouton d'accueil ou le menu de pause (Échap, Start), qui
 * demandent confirmation et préviennent le serveur (components/ui/system-bar.tsx).
 */
export function TourDeQuestion({
  question,
  mode,
  timerSeconds,
  elapsedMs,
  horlogeConnue,
  currentIndex,
  totalQuestions,
  myAnswered,
  myStaked,
  autresEngages,
  repondre,
  miser,
  playFx,
  statut,
  attente,
  contexte,
  chronoDebug,
  sansCertitude: sansCertitudeDemandee = false,
  lettres = false,
  margeDeFermetureMs,
  horsJeu = false,
  signalement,
  surOrdreDesChoix,
  sansAnnonce = false,
  centre = false,
  spectateur = false,
  ordreCommun = false,
  departAPlusieurs = false,
}: {
  question: PlayableQuestion | null;
  mode: "qcm" | "libre";
  timerSeconds: number;
  /** Le temps écoulé depuis le départ de la question, ancré sur l'horloge du serveur. */
  elapsedMs: number;
  /** Faux tant que le serveur n'a pas daté le départ : le décompte ne parle pas avant. */
  horlogeConnue: boolean;
  currentIndex: number;
  /**
   * Omise, le compteur perd son « /M » : pensé pour la royale, où le tampon
   * rallonge la liste en cours de partie — un total afficherait « 4/50 » et
   * la barre reculerait sous les yeux du joueur. La jauge du mode, là, c'est
   * `statut` (« N en lice »), pas ce compteur.
   */
  totalQuestions?: number;
  myAnswered: boolean;
  myStaked: boolean;
  /** Les autres se sont tous engagés : ma certitude fera tourner la question, inutile de rêvasser. */
  autresEngages: boolean;
  /**
   * Envoie la proposition. Un rejet retire la tuile peinte : le serveur n'a
   * rien reçu. Une résolution à `false` aussi : il l'a reçue et ne l'a pas
   * retenue — voir repondreMulti.
   *
   * `entree` dit ce qui a choisi : souris, doigt, clavier ou manette. Seule la
   * royale s'en sert, pour rejouer le trajet de chacun à la révélation.
   */
  repondre: (questionId: string, label: string, atMs: number, entree: EntreeDeSaisie) => Promise<unknown>;
  /** Envoie la certitude. L'appelant s'occupe de son échec. */
  miser: (questionId: string, value: Confidence, atMs: number) => void;
  playFx: (sound: DuelSound, volume?: number) => void;
  /** Ce qu'on dit des autres joueurs, dans l'en-tête. */
  statut: ReactNode;
  /** Ce qu'on attend une fois engagé : « En attente de Pierre… ». */
  attente: string;
  /** Le nom de la salle dans le journal d'erreurs. */
  contexte: string;
  /** Le chrono de mise au point, s'il est demandé — il a besoin des instants des deux clics. */
  chronoDebug?: (clics: { reponseMs: number | null; certitudeMs: number | null }) => ReactNode;
  /**
   * La royale ne mise pas de certitude : ni le panneau qui la recueille, ni
   * les deux phrases qui n'existent qu'à cause de lui — la saignée en points
   * (la royale n'en a pas) et « la question reste ouverte » (elle ferme au
   * chrono, voir `margeDeFermetureMs`). Sans certitude, ni l'une ni l'autre
   * n'a de sens : les deux s'éteignent avec elle plutôt que d'ouvrir une
   * quatrième prop pour dire deux fois la même chose.
   */
  sansCertitude?: boolean;
  /**
   * Une lettre de couleur devant chaque proposition — A, B, C, D —, comme sur
   * les cases de la trappe qui la suit : le Battle Royale (11 octobre 2026).
   */
  lettres?: boolean;
  /**
   * Ferme les propositions cette avance sur l'échéance — voir la docstring
   * de `etatDuTour` (lib/duel/tour.ts), qui porte la même valeur. Omise, rien
   * ne change : le verrou reste celui d'aujourd'hui, sur la certitude et la
   * phase seules.
   */
  margeDeFermetureMs?: number;
  /**
   * Plus de vie en royale : la question se regarde, elle ne se joue plus.
   * Les propositions restent à l'écran — on suit la partie — mais fermées,
   * et une phrase dit pourquoi. Voir `horsJeu` dans lib/duel/tour.ts.
   */
  horsJeu?: boolean;
  /**
   * De quoi signaler la question à l'écran : le mode et la partie qui
   * rangeront le signalement. Omis, pas de drapeau — le debug monte ce
   * composant hors de toute partie.
   */
  signalement?: { mode: ModeDeSignalement; partieId: string };
  /**
   * Reçoit l'ordre dans lequel CET écran a mélangé les propositions. La
   * trappe de la royale le reprend : ses cases sont rangées dans l'ordre que
   * le joueur a encore en tête, et le mélange est propre à chaque appareil.
   */
  surOrdreDesChoix?: (questionId: string, ordre: string[]) => void;
  /**
   * Rien sous l'énoncé pendant sa lecture. Le Multijoueur y avait un
   * présentateur, une figure qui annonçait la question dans une bulle (0.64.0) ;
   * Pierre le trouvait trop distrayant, et l'a fait retirer sans rien mettre à
   * sa place (30 octobre 2026). La royale garde sa ligne.
   */
  sansAnnonce?: boolean;
  /**
   * Le bloc de jeu au milieu de l'écran, et le drapeau « Signaler » dans le
   * coin bas droit (Tony, 11 décembre 2026 : tout le bas de l'écran restait
   * vide). Le Multijoueur seulement : la royale aligne la question sur ses
   * colonnes de figures.
   */
  centre?: boolean;
  /**
   * L'écran télé (lib/multi/ecran-tele.ts) : la question se montre, elle ne se
   * joue pas. Propositions en pleine lumière mais inertes, ni certitude ni
   * saignée — personne ne joue sur cet écran, les téléphones le font.
   */
  spectateur?: boolean;
  /**
   * Le même ordre des propositions sur tous les écrans, tiré de la question
   * (ordreDesTuiles). Avec une télé, on lit les tuiles en haut et on touche
   * en bas : « la deuxième » doit être la même sur la télé et sur le téléphone.
   */
  ordreCommun?: boolean;
  /**
   * Une table de 2 à 8 : son départ s'annonce — « Préparez-vous… », 3, 2, 1,
   * la phrase de la confiance (`momentDuDepart`). Le serveur l'a daté plus tôt
   * d'autant (`AVANCE_DU_DEPART_MS`) ; la Royale garde ses seuls chiffres.
   */
  departAPlusieurs?: boolean;
}) {
  const t = useT();
  const etroit = useEcranEtroit();
  // La télé ne s'engage jamais : ni certitude à poser, ni saignée à montrer.
  const sansCertitude = sansCertitudeDemandee || spectateur;
  const answeringRef = useRef(false);
  /**
   * Le temps de lecture de CETTE question, déduit de son énoncé.
   *
   * La même fonction pure tourne côté serveur pour dater le départ (voir
   * lancerPartie et arbitrerPartie, lib/multi) : les deux tombent donc sur le même instant
   * sans avoir à se le dire, et le chrono part quand l'énoncé a fini d'être
   * lu — pas trois secondes après son apparition, quelle que soit sa longueur.
   *
   * shortcut: qui lit dans une autre langue que celle de la partie voit le décompte de la
   * première question décalé d'autant que son énoncé est plus long (une seconde au plus) ;
   * l'énoncé finit de s'écrire au même instant pour tout le monde.
   */
  const lectureMs = lectureDe(question?.question ?? "");
  // Le départ : « Préparez-vous… », 3, 2, 1, la phrase de la confiance
  // (Tony, 22/12) — ou les seuls chiffres hors d'une partie à plusieurs.
  const depart = horlogeConnue ? momentDuDepart(elapsedMs, currentIndex === 0, lectureMs, departAPlusieurs) : null;
  // Un son par chiffre du décompte, sur le changement de chiffre. La voix est
  // le seul repère commun aux deux joueurs avant que la question n'arrive.
  const countdownLeft = depart?.type === "chiffre" ? depart.chiffre : 0;
  const spokenRef = useRef(0);
  useEffect(() => {
    if (countdownLeft <= 0 || countdownLeft > 3 || spokenRef.current === countdownLeft) return;
    spokenRef.current = countdownLeft;
    playFx(`count${countdownLeft}` as DuelSound);
  }, [countdownLeft, playFx]);
  const phraseJoueeRef = useRef(false);
  useEffect(() => {
    if (depart?.type !== "phrase" || phraseJoueeRef.current) return;
    phraseJoueeRef.current = true;
    playFx("stinger");
  }, [depart?.type, playFx]);

  const shuffledChoices = useMemo(() => {
    if (!question?.choices) return null;
    return ordreCommun ? ordreDesTuiles(question.choices, question.id) : melange(question.choices);
  }, [question?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- reshuffle only when the question itself changes, not on every poll

  useEffect(() => {
    if (question && shuffledChoices) surOrdreDesChoix?.(question.id, shuffledChoices);
    // L'ordre ne change qu'avec la question ; la flèche, elle, est recréée à
    // chaque rendu de l'appelant.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.id, shuffledChoices]);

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
  // I've staked (a bare boolean in the state each game serves — see
  // lib/multi/etat.ts) never *what*, so the value itself has to be
  // remembered locally to keep showing it once committed.
  const [stake, setStake] = useState<{ questionId: string; value: Confidence; atMs: number } | null>(null);
  const myStake = stake && stake.questionId === question?.id ? stake.value : null;

  /**
   * L'engagement, tel que l'écran le connaît — sans attendre le serveur.
   *
   * `myStaked` revient de la base, et il met un aller-retour complet à
   * arriver : `miser`, l'écriture de `confidence`, puis le relevé suivant.
   * Mesuré à 202, 203 et 204 ms. Pendant ce trou, l'écran invitait à
   * recliquer une proposition sur une question DÉJÀ engagée ; ce second clic
   * reposait `pick`, le panneau de certitude se remontait — et `myStaked`
   * arrivait juste après pour verrouiller ses cinq tuiles, qui ne se
   * rouvraient plus de la question. Chromium y tombait (il replace un clic en
   * 48 ms), Firefox non : d'où un défaut qui ne se voyait que sur un moteur.
   *
   * `myStake` est déjà daté de la question en cours — même raison que `pick`
   * plus haut — donc le verrou ne fuit pas sur la question suivante.
   */
  const engage = myStaked || myStake !== null;

  // A pick can be changed for as long as the clock runs; it's the certainty
  // rating that commits it. The clock keeps running throughout, so changing
  // your mind costs speed rather than being free — the timestamp sent with
  // each change is the one that counts.
  const recordAnswer = useCallback(
    (label: string, tone: DuelSound = "pick", entree: EntreeDeSaisie = "clavier") => {
      if (!question || answeringRef.current) return;
      answeringRef.current = true;
      // Le temps est mesuré ici, à l'instant du clic, et annoncé au serveur
      // qui le borne (voir tempsRetenu dans lib/duel/chrono.ts). Chronométré
      // à la réception, il faisait payer sa latence à chaque joueur. Le
      // navigateur ne sait toujours pas si la réponse est bonne — et n'a
      // aucune raison de le savoir avant le reveal.
      const answeredAtMs = Math.max(0, Math.round(elapsedMs));
      playFx(tone);
      setPick({ questionId: question.id, label, atMs: answeredAtMs });
      // Retirer la tuile peinte plutôt que de laisser l'écran affirmer une
      // réponse que le serveur n'a pas — la certitude se poserait dessus et ne
      // noterait rien.
      const retirer = () =>
        setPick((prec) => (prec?.questionId === question.id && prec.label === label ? null : prec));
      repondre(question.id, label, answeredAtMs, entree)
        .then((retenue) => {
          // Le serveur a répondu qu'il ne retenait pas ce clic — trop tard, le
          // plus souvent, dans la dernière demi-seconde. Ce n'est pas une
          // panne : rien à rapporter, seulement à ne pas mentir.
          if (retenue === false) retirer();
        })
        .catch((e: unknown) => {
          // L'envoi n'est pas arrivé : le serveur n'a rien de ce clic.
          retirer();
          rapporterErreur(e, `${contexte} — répondre`);
        })
        // Le verrou se relevait dans le `.then`, et un rejet le sautait : il
        // restait mis pour toute la partie, les propositions restaient
        // cliquables et ne faisaient plus rien.
        .finally(() => {
          answeringRef.current = false;
        });
    },
    [repondre, contexte, question, elapsedMs, playFx],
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
      if (!autresEngages) window.setTimeout(() => playFx("waiting", 0.55), 700);
      miser(question.id, value, stakedAtMs);
    },
    [miser, question, playFx, elapsedMs, autresEngages],
  );

  const handleAnswer = useCallback(
    (choice: string, index: number, entree: EntreeDeSaisie) =>
      recordAnswer(choice, PICK_TONES[index % PICK_TONES.length], entree),
    [recordAnswer],
  );
  const handleFreeAnswer = useCallback(() => {
    if (!question || !freeText.trim()) return;
    recordAnswer(freeText.trim());
  }, [recordAnswer, question, freeText]);

  // Tout ce que l'écran déduit du temps écoulé vit dans lib/duel/tour.ts,
  // où c'est vérifiable : ces huit valeurs décidaient de ce qu'on voit et de
  // ce qu'on peut faire, depuis le corps d'un rendu, sans un test.
  const {
    phase,
    timeUp,
    reste: running,
    secondesRestantes,
    saignee: saigneeEnCours,
    verrouille: locked,
  } = etatDuTour({
    elapsedMs,
    timerSeconds: timerSeconds,
    lectureMs,
    premiere: currentIndex === 0,
    engage,
    margeDeFermetureMs,
    horsJeu,
  });
  /*
   * LA SAIGNÉE, MONTRÉE QUI COULE. Passé le chrono sans certitude, le score
   * saigne ; la phrase qui le chiffre reste, et le réglage choisit ce qui la
   * montre en plus — le compteur, la vignette, la barre (lib/animations.ts).
   * Le score est caché jusqu'à la fin en Duel comme en Multijoueur : pas de
   * pièces ici. Rien de tout ça en royale, qui ferme au chrono.
   */
  const choixDeSaignee = useReglage(readSaignee, SAIGNEE_PAR_DEFAUT);
  const couches = couchesDeSaignee(choixDeSaignee, false);
  const saigneeVisible = !sansCertitude && timeUp && !engage ? etatDeSaignee(elapsedMs - timerSeconds * 1000) : null;

  // L'énoncé s'écrit pendant la lecture, comme au projecteur, et reste
  // entier ensuite : le chrono n'a pas à courir sur une phrase incomplète.
  const enonce = question?.question ?? "";
  const tapes = phase === "reponse" ? enonce.length : caracteresTapes(enonce, depuisDebutDeLecture(elapsedMs, lectureMs));

  /*
   * Au clavier, le focus suit les étapes de la question comme le curseur de
   * la manette : sur les propositions quand elles arrivent, sur la
   * certitude quand on a choisi (voir lib/a11y/focus-d-entree.ts).
   */
  useFocusDEntree(sansCertitude || engage ? null : myPick !== null || myAnswered ? "certitude" : phase === "reponse" ? "propositions" : null, `${question?.id}`);
  // Et à la souris, sur un écran bas ou zoomé : ce qu'il faut atteindre vient dans la vue.
  useDansLaVue(
    engage ? null : !sansCertitude && (myPick !== null || myAnswered) ? "certitude" : phase === "reponse" && !myPick ? "propositions" : null,
    `${question?.id}`,
  );
  return (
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
       *
       * `centre` (Multijoueur, 11 décembre 2026) ne revient PAS sur cette
       * leçon : le bloc reste ancré par le haut, rien ne le recentre quand
       * l'énoncé s'allonge ou que la certitude paraît. Seul l'ancrage
       * descend, de la moitié de ce qui reste une fois ôtés 34 rem — la
       * hauteur d'un bloc complet (en-tête, barre, énoncé de deux lignes,
       * quatre propositions, certitude, attente), mesurée à 1600 × 900. Un
       * bloc complet tombe ainsi au milieu, et sur un écran bas on retrouve
       * la marge d'avant.
       */
      className={`mx-auto w-full max-w-5xl px-10 pb-12 max-sm:px-4 max-sm:pt-16 ${
        centre ? "pt-[max(4.5rem,calc((100dvh_-_34rem)/2))]" : "pt-[max(5vh,4.5rem)]"
      }`}
    >
      {/* Le décompte, par-dessus tout : la partie ne commence plus sur un
          changement d'écran mais sur un départ annoncé. */}
      {depart && (
        <div
          data-decompte={depart.type === "chiffre" ? depart.chiffre : depart.type}
          className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
        >
          {depart.type === "annonce" ? (
            <span key="annonce" className="ui-arrivee flex w-full max-w-[min(92vw,60rem)] flex-col items-center gap-3 px-6 text-center">
              <span className="candy-word text-5xl leading-none sm:text-6xl lg:text-7xl" style={{ ["--candy-tone" as string]: "var(--candy-magic)" }}>
                {t.quiz.preparezVous}
              </span>
              <span
                className="depart-ca-va-partir candy-word text-4xl leading-none sm:text-5xl lg:text-6xl"
                style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}
              >
                {t.quiz.caVaPartir}
              </span>
            </span>
          ) : depart.type === "chiffre" ? (
            <span
              key={depart.chiffre}
              className="ui-arrivee candy-word text-[10rem] leading-none"
              style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}
            >
              {depart.chiffre}
            </span>
          ) : (
            <span key="phrase" className="ui-arrivee flex w-full max-w-[min(92vw,60rem)] flex-col items-center gap-5 px-6 text-center">
              <span className="candy-word text-4xl leading-none sm:text-5xl lg:text-6xl" style={{ ["--candy-tone" as string]: "var(--candy-gold)" }}>
                {t.quiz.ayezConfiance}
              </span>
              <span
                className="depart-clin-d-oeil candy-word text-4xl leading-none sm:text-5xl lg:text-6xl"
                style={{ ["--candy-tone" as string]: "var(--candy-win)" }}
              >
                {t.quiz.soyezHonnetes}
              </span>
            </span>
          )}
        </div>
      )}
      <TimeAnnouncer actif={!engage && phase === "reponse"} secondsLeft={secondesRestantes} saignee={!sansCertitude} />
      {/* La question et ses propositions, à l'oreille : rien ne les annonçait,
          et le chrono partait sans un mot (voir lib/a11y/annonces-de-question.ts). */}
      <AnnonceVivante
        texte={
          question
            ? annonceDeQuestion({
                phase,
                numero: currentIndex + 1,
                total: totalQuestions,
                enonce: question.question,
                propositions: mode === "libre" ? null : shuffledChoices,
              }, t)
            : ""
        }
      />
      {chronoDebug?.({
        reponseMs: mine?.atMs ?? null,
        certitudeMs: stake && stake.questionId === question?.id ? stake.atMs : null,
      })}
      {/*
       * L'en-tête et la barre arrivent avec la question, pas avant : pendant
       * le « 3, 2, 1 », ils attendaient seuls à l'écran, la barre pleine et
       * les joueurs alignés, sur une question qui n'existait pas encore —
       * Pierre, le 31 octobre 2026. Une fois là, ils restent d'une question
       * à l'autre.
       */}
      {phase !== "decompte" && (
        <>
          <div className="ui-arrivee mb-4 flex items-center justify-between gap-4 text-sm text-muted-foreground max-sm:mb-2">
            <span className="flex items-center gap-2.5">
              {/* « 2/5 », sans le mot « Question » (0.77.0, Tony). Le numéro
                  était parti avec le mot : il ne restait que « /5 », et les
                  parcours, qui lisaient « Question n/5 », ne voyaient plus la
                  partie avancer. Ils lisent désormais `data-question` : le
                  texte peut changer sans les casser. Le lecteur d'écran, lui,
                  entend encore « Question » : le mot n'est caché qu'à l'œil. */}
              <span data-question={currentIndex + 1}>
                <span className="sr-only">{t.quiz.question} </span>
                {currentIndex + 1}
                {totalQuestions !== undefined && <>/{totalQuestions}</>}
              </span>
              {/* Le drapeau, un clic et rien à écrire : la raison se donne à la
                  fin de la partie, quand plus rien ne presse. */}
              {signalement && question && (
                centre && !etroit ? (
                  /* Dans le coin bas droit, avec les autres gestes hors de la
                     partie (accueil, réglages, langue) : collé au compteur, il
                     était dans la zone où l'on répond. La légende de la
                     manette occupe ce coin quand une manette est active — le
                     drapeau monte alors au-dessus d'elle.

                     Sauf sur un téléphone (22 décembre 2026) : la rangée des
                     confiances y descend jusqu'au bas de l'écran, et le coin
                     tombait sur « Les yeux fermés ». Là, en haut, à côté du
                     compteur, il est loin du pouce qui répond. */
                  <DansLeCoin>
                    <BoutonSignaler questionId={question.id} mode={signalement.mode} partieId={signalement.partieId} />
                  </DansLeCoin>
                ) : (
                  <BoutonSignaler questionId={question.id} mode={signalement.mode} partieId={signalement.partieId} />
                )
              )}
            </span>
            {/* Ni score, ni juste ou faux : tout est gardé pour la fin. On
                montre seulement où en sont les autres — sauf pendant la saignée,
                où le compteur prend leur place : c'est lui qu'on regarde. */}
            {saigneeVisible && couches.badge ? <BadgeDeSaignee etat={saigneeVisible} /> : statut}
          </div>
          {/* No figure: a countdown in seconds turns the question into a maths
              problem you also have to read. The bar alone says how much is
              left, and turns red when it stops being comfortable. */}
          {saigneeVisible && couches.vignette && <VignetteDeSaignee etat={saigneeVisible} />}
          {/* Un parent `relative` : la barre qui saigne pose son sang par-dessus,
              et sa goutte déborde dessous. */}
          <div className="ui-arrivee relative mb-4 max-sm:mb-3">
            <div
              role="progressbar"
              aria-label={t.commun.tempsRestant}
              data-fige={engage ? "" : undefined}
              aria-valuemin={0}
              aria-valuemax={timerSeconds}
              aria-valuenow={secondesRestantes}
              aria-valuetext={texteDuChrono(secondesRestantes, { saignee: !sansCertitude, engage }, t)}
              className="h-4 w-full overflow-hidden rounded-full border-[3px] border-foreground/15"
              style={{ background: "color-mix(in srgb, var(--foreground) 8%, transparent)" }}
            >
              <div
                className={`h-full rounded-full transition-all duration-200 ease-linear ${finDuChrono(running) && !engage ? "duel-pulse" : ""}`}
                data-chrono-fin={finDuChrono(running) && !engage ? "" : undefined}
                style={{
                  // Une fois la certitude posée, la barre se fige pleine et verte :
                  // le chrono ne court plus pour ce joueur, et une barre qui
                  // continue de descendre lui ferait croire le contraire.
                  width: `${(engage ? 1 : running) * 100}%`,
                  backgroundColor: engage ? "var(--candy-win)" : teinteDuChrono(running),
                  opacity: engage ? 0.45 : 1,
                }}
              />
            </div>
            {saigneeVisible && couches.barre && <SangDeLaBarre etat={saigneeVisible} />}
          </div>
        </>
      )}
      {question && phase !== "decompte" && (
        <div key={question.id} className="duel-rise">
          {/* La question dans sa propre carte, comme au reveal : c'est le
              sujet de l'écran, et un simple paragraphe la laissait flotter
              au-dessus des propositions sans rien affirmer. */}
          {/* Plus serrée sur un écran bas — à 200 %, 1280 × 720 n'offre que
              360 de haut : la grille des propositions doit tenir dessous. */}
          <div className="ui-arrivee candy-card mb-5 px-8 py-7 max-sm:mb-3 max-sm:px-5 max-sm:py-4 [@media(max-height:480px)]:mb-3 [@media(max-height:480px)]:py-4">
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
            sansAnnonce ? null : (
              <p className="py-6 text-center text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
                {tapes < enonce.length ? t.quiz.lectureDeLaQuestion : t.quiz.reponsesArrivent}
              </p>
            )
          ) : mode === "libre" ? (
            <div data-dans-la-vue="propositions" className="mb-4 flex gap-2">
              <input
                value={freeText}
                disabled={locked}
                onChange={(e) => setFreeText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleFreeAnswer()}
                placeholder={t.quiz.taReponse}
                className="flex-1 rounded-full border-[3px] border-foreground/15 bg-card px-5 py-3 text-base font-semibold outline-none transition focus:border-foreground/35 disabled:opacity-50"
                style={myPick ? { borderColor: "var(--candy-p1)" } : undefined}
              />
              <button
                type="button"
                disabled={locked || !freeText.trim()}
                onClick={handleFreeAnswer}
                className="candy-btn px-5 py-3 text-base text-[var(--candy-ink)] disabled:opacity-50"
                style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
              >
                {t.commun.valider}
              </button>
            </div>
          ) : (
            <div data-dans-la-vue="propositions" className="mb-5 grid gap-3 max-sm:mb-3 max-sm:gap-2 sm:grid-cols-2">
              {shuffledChoices?.map((choice, i) => (
                <button
                  key={choice}
                  type="button"
                  disabled={locked || spectateur}
                  aria-disabled={spectateur || undefined}
                  onClick={(e) =>
                    !spectateur && handleAnswer(choice, i, entreeDuClic({ isTrusted: e.isTrusted, detail: e.detail, pointerType: (e.nativeEvent as PointerEvent).pointerType }))
                  }
                  // Points d'accroche des parcours de bout en bout : le
                  // libellé d'une proposition change à chaque question, et
                  // s'accrocher aux classes ferait casser les tests à la
                  // moindre retouche de style.
                  data-testid="proposition"
                  onKeyDown={ignorerLaRepetition}
                  // La première proposition, tant qu'on n'a pas répondu.
                  // Ensuite la cible passe à la certitude, sans quoi le
                  // curseur resterait sur une réponse déjà donnée alors que
                  // c'est la certitude qui fait avancer le duel.
                  data-gamepad-default={i === 0 && !myAnswered && !spectateur ? "" : undefined}
                  // Le choix se dit autrement qu'en couleur. Rien d'autre ne
                  // le disait : en royale, choisir ne ferme rien — les
                  // propositions restent ouvertes jusqu'à l'échéance —, et qui
                  // joue avec un lecteur d'écran n'avait pas de quoi savoir
                  // quelle réponse venait de partir. Le parcours au clavier de
                  // la royale s'en sert pour savoir qu'Entrée a répondu.
                  aria-pressed={choice === myPick}
                  className={`ui-arrivee candy-btn block w-full break-words px-6 py-5 text-left max-sm:px-5 max-sm:py-3 [@media(max-height:480px)]:py-3 disabled:cursor-default ${tailleDeProposition(
                    choice,
                  )} ${
                    choice === myPick
                      ? "text-[var(--candy-ink)]"
                      : locked && !spectateur
                        ? "bg-card/40 opacity-50"
                        : "bg-card"
                  }`}
                  style={{
                    animationDelay: `${i * 70}ms`,
                    ...(lettres && LETTRES_DES_PROPOSITIONS[i] ? { ["--lettre" as string]: LETTRES_DES_PROPOSITIONS[i].teinte } : {}),
                    ...(choice === myPick ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" } : {}),
                  }}
                >
                  {/* La lettre est un contenu de style, hors du texte : le libellé
                      de la proposition reste ce qu'il est, pour les lecteurs
                      d'écran comme pour les parcours qui le lisent. */}
                  <span className={lettres ? "proposition-lettre" : undefined} data-lettre={lettres ? LETTRES_DES_PROPOSITIONS[i]?.lettre : undefined}>
                    {choice}
                  </span>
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
           {!sansCertitude && (myPick !== null || myAnswered) && (
             <div data-dans-la-vue="certitude" className="ui-arrivee candy-panel mb-4 p-4 max-sm:p-2">
               {/* Le chrono ne s'arrête pas à la réponse : il court jusqu'à
                  l'engagement, et ce qui dépasse se paie. Le dire ici, et
                  chiffrer la perte pendant qu'elle court — une saignée
                  silencieuse ne se découvrirait qu'au projecteur, trop tard
                  pour en faire quoi que ce soit. */}
               {!engage && timeUp && (
                 <p className="mb-3 text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
                   {t.quiz.chaqueSecondeCoute(saigneeEnCours)}
                 </p>
               )}
              {/* Big targets: this is the one click that commits the answer
                  and moves the duel on, and it's made under the pressure of
                  the other player waiting. */}
              <div className="grid grid-cols-5 gap-2 max-sm:gap-1">
                {CONFIDENCE_OPTIONS.map((opt, i) => {
                  const chosen = myStake === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid="certitude"
                  onKeyDown={ignorerLaRepetition}
                      // Une fois la réponse donnée, c'est ici que tout se
                      // joue : la certitude engage la question et la clôt.
                      data-gamepad-default={i === 0 ? "" : undefined}
                      disabled={engage}
                      onClick={() => rateAnswer(opt.value)}
                      // Le survol accuse réception du geste avant le vrai
                      // clic : cinq grandes tuiles qu'on parcourt du regard
                      // méritent de répondre au passage.
                      onPointerEnter={() => !engage && playFx("option", 0.5)}
                      style={{
                        animationDelay: `${i * 80}ms`,
                        ...(chosen ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" } : {}),
                      }}
                      className={`ui-arrivee candy-btn flex flex-col items-center gap-1.5 px-1.5 py-4 max-sm:gap-1 max-sm:px-0.5 max-sm:py-2 disabled:cursor-default ${
                        chosen ? "text-[var(--candy-ink)]" : engage ? "bg-card/40 opacity-50" : "bg-card"
                      }`}
                    >
                      <span className="text-3xl leading-none max-sm:text-2xl">{opt.emoji}</span>
                      <span className="text-center text-[calc(0.7rem*var(--echelle-texte,1))] font-extrabold leading-tight max-sm:text-[calc(0.6rem*var(--echelle-texte,1))] sm:text-xs">{t.commun.certitudes[opt.value]}</span>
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
              tuto et le journal.

              Rien de tout ça en royale (`sansCertitude`) : ni la saignée en
              points (le mode n'en a pas) ni « la question reste ouverte »
              (elle ferme au chrono côté serveur, voir `margeDeFermetureMs`
              plus haut) ne sont vraies là-bas — la phrase se tairait sur un
              mensonge plus discret, pas moins faux. */}
          {!sansCertitude && timeUp && !myAnswered && !engage ? (
            <p className="mt-3 text-xs font-black" style={{ color: "var(--candy-lose-texte)" }}>
              {t.quiz.tempsEcouleOuverte(saigneeEnCours)}
            </p>
          ) : horsJeu && phase === "reponse" ? (
            <p className="mt-3 text-xs font-black uppercase tracking-widest text-muted-foreground" data-hors-jeu="">
              {t.quiz.horsJeu}
            </p>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              {spectateur || (!sansCertitude && engage) ? attente : " "}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const rienAEcouter = () => () => {};

/**
 * Un drapeau dans le coin bas droit de l'ÉCRAN, rendu dans `body`.
 *
 * Un simple `fixed` ne suffisait pas : la question arrive dans un bloc animé
 * (`duel-rise`, `ui-arrivee`), et un ancêtre qui porte un `transform` devient
 * le repère des `fixed` qu'il contient. Mesuré le 11 décembre 2026 : le
 * drapeau se posait à 344 px du bord droit, au coin du bloc et non de l'écran.
 *
 * Rendu seulement côté client (`useSyncExternalStore`, faux au serveur) :
 * `document` n'existe pas au rendu serveur.
 *
 * La légende de la manette occupe ce coin quand une manette est active
 * (gamepad-navigator.tsx) : le drapeau monte alors au-dessus d'elle.
 */
function DansLeCoin({ children }: { children: ReactNode }) {
  const client = useSyncExternalStore(rienAEcouter, () => true, () => false);
  if (!client) return null;
  return createPortal(
    <div data-signaler-du-coin="" className="fixed right-4 bottom-4 z-40 [html[data-gamepad=on]_&]:bottom-16">
      {children}
    </div>,
    document.body,
  );
}
