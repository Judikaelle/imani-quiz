"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  ajouterBotAction,
  choisirAvatarMultiAction,
  lancerPartieAction,
  quitterPartieAction,
  repondreMultiAction,
  retirerBotAction,
} from "@/app/multi/actions";
import { AvatarPicker, CodeCard } from "@/components/quiz/duel-menu";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { MusiqueDuDuel } from "@/components/quiz/musique-du-duel";
import { ExpliquerSignalements } from "@/components/signalement/expliquer-signalements";
import { TourDeQuestion } from "@/components/quiz/tour-de-question";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { ColonnesDeRoyale } from "@/components/royale/colonnes-de-royale";
import { GrilleDeRoyale } from "@/components/royale/grille-de-royale";
import { RevelationDeRoyale } from "@/components/royale/revelation-de-royale";
import { aLHeure, retard } from "@/components/royale/a-l-heure";
import { PassageDeRoyale } from "@/components/royale/passage";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { useFinDeChargement } from "@/components/ui/attente";
import { PASSAGE_PAR_DEFAUT } from "@/lib/animations";
import { AVATAR_KEY, avatarEmoji } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import type { PlayableQuestion } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import { rapporterErreur } from "@/lib/erreurs/rapport";
import { caractereDe, estBot } from "@/lib/multi/bots";
import type { EtatDePartie } from "@/lib/multi/etat";
import { consequenceDuDepart, MULTI_MIN_JOUEURS, plafondDe } from "@/lib/multi/regles";
import type { ChargeDeRoyale, ReponseDeRoyale, ResolutionDeTour } from "@/lib/multi/resolution";
import {
  departDeRevelation,
  passageDEntree,
  passageDeSortie,
  PROFILS_DE_PASSAGE,
  revelationEnCours,
} from "@/lib/multi/passages";
import {
  CADENCE_DU_BALAYAGE_MS,
  DUREE_DE_REVELATION_MS,
  dureeDuBalayage,
  MARGE_DE_CHARNIERE_MS,
  type RangDeRoyale,
} from "@/lib/multi/royale";
import {
  ancreDeRoyale,
  deboutSiJePars,
  type EcranDeRoyale,
  ecranDeRoyale,
  effetDeLaCharge,
  type FigureDeRoyale,
  figuresDeRoyale,
  type LigneDeGrilleRoyale,
  type PalierDeRoyale,
  palierDeRoyale,
  prochainDelaiDeRoyalePourCharge,
  sondageDeRoyaleActif,
  tableDeRoyale,
  tempsDeFinDeRoyale,
  tempsDeRoyale,
  tourDeRoyale,
  urlDeRoyale,
} from "@/lib/multi/royale-ecran";
import { poursuite } from "@/lib/multi/royale-scene";
import { setPartieEnCours } from "@/lib/nav/partie";
import { NAV_BACK } from "@/lib/nav/transition";
import { useSondageAuxCharnieres } from "@/lib/reseau/charnieres";
import { readPassage } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * Le battement de l'horloge de la royale.
 *
 * Plus fin que les 250 ms du Multijoueur, et pour une raison précise : la
 * grille fait tomber un avatar toutes les 250 ms (`CADENCE_DU_BALAYAGE_MS`), et
 * échantillonner au même pas ferait tomber les figures par paquets irréguliers
 * selon la phase. Cent millisecondes laissent au pire un dixième de seconde
 * d'écart sur chaque chute, ce qui ne se voit pas — et restent dix fois moins
 * de rendus que le battement par défaut du crochet.
 */
const PERIODE_DE_ROYALE_MS = 100;

/** Sans résolution en main : la même liste vide d'un rendu à l'autre, pour la mémoïsation. */
const AUCUN_ORDRE: string[] = [];

/**
 * LA SOURCE DE L'ÉCRAN : une résolution de tour, ou l'état vivant, JAMAIS LES
 * DEUX.
 *
 * C'est exactement `EffetDeCharge` moins son `ignorer`, et ce n'est pas un
 * hasard : `effetDeLaCharge` décide, et l'écran range son verdict tel quel. En
 * tenir deux séparément demanderait de se souvenir d'effacer l'un en posant
 * l'autre — et un état de salon oublié sous une partie en cours ferait, entre
 * autres, rejouer la musique du menu pendant le jeu.
 */
type SourceDeRoyale = { quoi: "resolution"; resolution: ResolutionDeTour } | { quoi: "etat"; etat: EtatDePartie } | null;

/**
 * Ce que l'écran garde de la question au moment où sa résolution arrive.
 *
 * Le passage d'entrée tient fermé jusqu'à sa bascule, et pendant qu'il se
 * ferme on voit encore la question qui vient de finir — or la charge qui
 * arrive porte déjà la question SUIVANTE. Sans ce gel, l'écran sous le rideau
 * sauterait à la grille avant qu'il soit fermé. Figé à l'arrivée, rendu sous
 * la même clé que la question vivante : React garde l'instance, la tuile
 * choisie reste peinte.
 */
interface GelDeQuestion {
  question: PlayableQuestion | null;
  index: number;
  timerSeconds: number;
  figures: FigureDeRoyale[];
  palier: PalierDeRoyale;
  enLice: number;
  mesVies: number;
  elapsedMs: number;
}

/** L'arrivée d'une résolution, telle que ce joueur l'a vécue. */
interface EntreeDeRoyale {
  /** Le tour résolu. */
  tour: number;
  /** Depuis la fin du chrono, à l'arrivée — le repère du passage d'entrée. */
  arriveeMs: number;
  /** L'ancre de l'horloge une fois la charge reçue : de quoi continuer à compter. */
  ancreMs: number;
  gel: GelDeQuestion | null;
  /** L'ordre dans lequel CET écran a montré les propositions, s'il est connu. */
  ordre: string[] | null;
}

/**
 * Une charge reçue hors d'une question — au retour d'un onglet, après le salon :
 * pas de chrono dont elle suivrait la fin, donc pas de passage. Assez grand
 * pour tomber au-delà de toute tenue (`passageDEntree` bascule alors sans
 * rien fermer), assez petit pour rester un entier sûr une fois additionné.
 */
const ARRIVEE_HORS_QUESTION = 1_000_000_000;

/** Une couche de la scène : un écran, et s'il part ou arrive au travelling. */
interface Couche {
  cle: string;
  contenu: ReactNode;
  role?: "part" | "arrive";
  depuisMs?: number;
  /** La durée du fondu, au travelling : celle de son profil, jamais écrite deux fois. */
  dureeMs?: number;
}

/**
 * Les écrans de la royale, chacun sous sa clé.
 *
 * LA CLÉ EST CE QUI GARDE UN ÉCRAN VIVANT d'un rendu à l'autre, et c'est tout
 * l'intérêt : la question figée sous le passage garde son instance, et au
 * travelling deux écrans cohabitent le temps d'un fondu — celui qui part posé
 * en absolu par-dessus celui qui arrive.
 */
function ScenesDeRoyale({ couches }: { couches: Couche[] }) {
  return (
    <div className="royale-scenes">
      {couches.map((c) => (
        <div
          key={c.cle}
          ref={aLHeure(c.role ?? "", retard(c.depuisMs ?? 0))}
          data-scene={c.cle}
          className={c.role === "part" ? "royale-scenes__part" : c.role === "arrive" ? "royale-scenes__arrive" : undefined}
          style={c.role && c.dureeMs !== undefined ? { animationDuration: `${c.dureeMs}ms` } : undefined}
        >
          {c.contenu}
        </div>
      ))}
    </div>
  );
}

/**
 * La salle d'un Battle Royale : le salon, les questions, la fin.
 *
 * Voisin de `MultiPlay` et non un mode de celui-ci : ce qui change n'est pas
 * l'affichage d'une question — c'est le même `TourDeQuestion` — mais le
 * TRANSPORT. Ici on ne parle au serveur qu'aux charnières, une fois par
 * question, et la charge reçue porte le tour entier plus la question suivante.
 * Tout ce qui décide vit dans `lib/multi/royale-ecran.ts`, `passages.ts` et
 * `royale-scene.ts`, où un test peut mordre ; ce fichier n'est que le dessin.
 *
 * UN SEUL CROCHET DE SONDAGE POUR LE SALON ET LA PARTIE. Deux qu'on
 * démonterait au passage `waiting → playing` recréeraient exactement la course
 * que le numéro de génération de `demarrerSondage` a été écrit pour tuer, et ce
 * dépôt a déjà payé ce défaut une fois. Le crochet est donc monté
 * inconditionnellement, et c'est son quatrième argument qui l'endort.
 */
export function RoyalePlay({ partieId, username }: { partieId: string; username: string }) {
  const [source, setSource] = useState<SourceDeRoyale>(null);
  const [sortieDemandee, setSortieDemandee] = useState(false);
  /**
   * Quitter, vu de cet onglet seulement.
   *
   * Le serveur marque bien `abandonne`, mais aux charnières on ne relit pas
   * l'état vivant : la prochaine charge sera une résolution, qui ne dit pas
   * « tu es parti » à l'écran (`ecranDeRoyale` lit cette sortie sur
   * `etat.joueurs`, et il n'y aura pas d'état). Sans ce drapeau, on resterait
   * sur la question qu'on vient de quitter jusqu'à la fin de la partie.
   */
  const [jaiQuitte, setJaiQuitte] = useState(false);
  /**
   * La dernière résolution arrivée, et ce qu'on a vu à son arrivée.
   *
   * Posée par le crochet de sondage — un événement, pas un effet. C'est d'elle
   * que partent le passage d'entrée et la révélation : chez chacun à son
   * heure, et non sur l'horloge du serveur, parce qu'un non-meneur reçoit sa
   * charge avec 700 à 2 700 ms de retard.
   */
  const [entree, setEntree] = useState<EntreeDeRoyale | null>(null);
  /** L'ordre dans lequel chaque question a été montrée ici — relu à l'arrivée de sa résolution. */
  const ordres = useRef(new Map<string, string[]>());
  const passageId = useReglage(readPassage, PASSAGE_PAR_DEFAUT);
  const profil = PROFILS_DE_PASSAGE[passageId];
  const playFx = useEffetsDuJeu();

  const etat = source?.quoi === "etat" ? source.etat : null;
  const resolution = source?.quoi === "resolution" ? source.resolution : null;

  // Le drapeau local court-circuite l'aiguillage, et lui seul : `ecranDeRoyale`
  // ne connaît que ce que le serveur a dit, ce qui est ce qui le rend testable.
  const ecran: EcranDeRoyale = jaiQuitte ? { quoi: "sortie", parti: true } : ecranDeRoyale(etat, resolution, username);
  // Mémoïsées : l'horloge redessine cet écran dix fois par seconde, et ni la
  // table ni les figures ne changent entre deux relevés — sinon à la grille,
  // par `resolues`. Voir ColonnesDeRoyale.
  const table = useMemo(() => tableDeRoyale(etat, resolution, username), [etat, resolution, username]);
  // On sort du chargement sous le voile, s'il s'est vu (components/ui/attente.ts).
  const chargementFini = useFinDeChargement(!(ecran.quoi === "chargement" && !ecran.fin));

  // UNE SEULE ANCRE D'HORLOGE POUR LE TOUR — voir `ancreDeRoyale`. Le chrono de
  // la question et l'avancement du balayage sont le même temps à un décalage
  // constant près ; deux horloges seraient deux vérités qui dérivent.
  const { cle, ancreMs, decalageMs } = ancreDeRoyale(etat, resolution);
  // L'horloge s'arrête une fois le classement final à l'écran : plus rien n'y
  // dépend du temps, et elle battait sans fin — cinquante lignes redessinées
  // dix fois par seconde, aussi longtemps qu'on restait sur l'écran de fin.
  // Posé au rendu d'après celui qui découvre le classement (plus bas).
  const [classementPose, setClassementPose] = useState(false);
  const elapsedMs = useHorlogePartagee(ancreMs, cle, classementPose ? null : PERIODE_DE_ROYALE_MS);

  // La grille se joue sur CETTE horloge, jamais sur un compteur d'intervalles :
  // au retour d'un onglet gelé, le premier claque sur le bon avatar, le second
  // rejouerait tout le balayage en accéléré.
  //
  // `balayageElapsedMs = horloge + decalage` est l'inverse exact de la formule
  // qui le date dans resolution.ts — d'où une seule ancre pour les deux temps.
  // Une figure se résout quand le projecteur de la poursuite la touche
  // (`poursuite`) ; sans résolution en main, `ordre` est vide et tout le monde
  // est révélé, ce qui est juste — il n'y a rien à révéler.
  const balayageElapsedMs = elapsedMs + decalageMs;
  const ordre = resolution?.ordre ?? AUCUN_ORDRE;
  const cadenceMs = resolution?.cadenceMs ?? CADENCE_DU_BALAYAGE_MS;
  const resolues = poursuite(balayageElapsedMs, ordre.length, cadenceMs).resolues;
  const figures = useMemo(() => figuresDeRoyale(table.grille, ordre, resolues), [table.grille, ordre, resolues]);
  const dureeBalayageMs = dureeDuBalayage(ordre.length);

  /*
   * LE PASSAGE D'ENTRÉE — de la fin du chrono vers la bonne réponse.
   *
   * Deux sources pour son horloge, qui ne se chevauchent pas : tant que la
   * question affichée a passé son chrono sans résolution en main, on compte
   * depuis cette fin ; une fois la résolution arrivée, on continue sur
   * l'horloge de la charge, à partir de l'instant d'arrivée. La révélation
   * est posée à la bascule, sous le passage qui se rouvre, et ne part qu'une
   * fois celui-ci entièrement rouvert.
   */
  const limiteMs = ecran.quoi === "question" ? ecran.timerSeconds * 1_000 : 0;
  const depuisFinCourante = ecran.quoi === "question" && ancreMs !== null ? elapsedMs - limiteMs : null;
  const chronoTombe = depuisFinCourante !== null && depuisFinCourante >= 0;
  const entreeEnMain = entree !== null && resolution !== null && resolution.tour === entree.tour ? entree : null;
  const tEntree = chronoTombe
    ? depuisFinCourante
    : entreeEnMain
      ? entreeEnMain.arriveeMs + (elapsedMs - entreeEnMain.ancreMs)
      : null;
  const passageEntree =
    tEntree === null ? null : passageDEntree(profil, tEntree, chronoTombe || !entreeEnMain ? null : entreeEnMain.arriveeMs);
  const laRevelationCourt =
    passageEntree !== null && tEntree !== null && revelationEnCours(passageEntree, tEntree, DUREE_DE_REVELATION_MS);
  const gel = !chronoTombe && entreeEnMain?.gel && passageEntree && !passageEntree.basculee ? entreeEnMain.gel : null;
  const departDeLaRevelation = passageEntree ? departDeRevelation(passageEntree) : null;
  const revelationDansMs = departDeLaRevelation !== null && tEntree !== null ? departDeLaRevelation - tEntree : 0;

  // LE PASSAGE DE SORTIE — de la grille vers la question suivante, joué entier
  // avant l'instant connu où la grille finit : il a fini de se rouvrir quand la
  // lecture de la question commence.
  const passageSortie =
    resolution?.suite.quoi === "question" && dureeBalayageMs > 0
      ? passageDeSortie(profil, balayageElapsedMs - dureeBalayageMs)
      : null;

  /*
   * LES CINQ TEMPS D'UNE QUESTION : le décompte, la révélation, la grille, la
   * lecture, la réponse. La décision est pure et testée (`tempsDeRoyale`) ; ici
   * on ne fait que la lire.
   */
  const temps = tempsDeRoyale({
    elapsedMs,
    balayageElapsedMs,
    dureeBalayageMs,
    lectureMs: lectureDe(ecran.quoi === "question" ? (ecran.question?.question ?? "") : ""),
    revelationEnCours: laRevelationCourt,
    // La question se pose sous le passage à sa bascule, et attend d'être
    // découverte pour commencer.
    grilleCedeAvantMs: passageSortie?.basculeMs != null ? -passageSortie.basculeMs : 0,
  });

  // Le classement final posé, l'horloge peut s'arrêter : voir classementPose.
  // Ajusté pendant le rendu, comme le veut React pour un état dérivé d'un
  // autre ; il ne repasse à faux que si un relevé rouvre la partie.
  const classementAffiche =
    ecran.quoi === "fin" &&
    tempsDeFinDeRoyale({ balayageElapsedMs, dureeBalayageMs, revelationEnCours: laRevelationCourt }) === "classement";
  if (classementAffiche !== classementPose) setClassementPose(classementAffiche);

  // La forme des tuiles suit le nombre encore en lice, jamais le plafond : c'est
  // ce qui fait grandir les figures à mesure que le champ se vide.
  const palier = palierDeRoyale(table.enLice);

  // Mon sort sur le tour qui vient de fermer : il porte mon choix, mon verdict,
  // et s'il m'a sortie du jeu. C'est ce que la région vivante annonce.
  const monSort = resolution?.sorts.find((sort) => sort.username === username) ?? null;

  const tour = tourDeRoyale(etat, resolution);
  // Des flèches nues, et non des `useCallback` : le crochet les range dans une
  // référence remise à jour à chaque rendu (voir charnieres.ts), précisément
  // pour ne pas redémarrer son sondage — et un sondage qui redémarre rate
  // toutes ses charnières.
  const { horsLigne, panneServeur } = useSondageAuxCharnieres<ReponseDeRoyale>(
    (echecs) => urlDeRoyale(partieId, tour, echecs),
    (recu) => {
      const effet = effetDeLaCharge(recu, ecran);
      if (effet.quoi === "ignorer") return;
      // C'est ICI que commence le passage vers la réponse : à l'arrivée de la
      // charge chez CE joueur. Le crochet appelle cette flèche depuis sa
      // boucle de sondage, donc poser un état y est un événement, pas un effet.
      if (effet.quoi === "resolution") {
        const r = effet.resolution;
        const enQuestion = ecran.quoi === "question" && ancreMs !== null;
        setEntree({
          tour: r.tour,
          arriveeMs: enQuestion ? elapsedMs - limiteMs : ARRIVEE_HORS_QUESTION,
          ancreMs: ancreDeRoyale(null, r).ancreMs ?? 0,
          gel:
            enQuestion && ecran.quoi === "question"
              ? {
                  question: ecran.question,
                  index: ecran.index,
                  timerSeconds: ecran.timerSeconds,
                  figures,
                  palier,
                  enLice: table.enLice,
                  mesVies: table.mesVies,
                  elapsedMs,
                }
              : null,
          ordre: ordres.current.get(r.questionId) ?? null,
        });
      }
      setSource(effet);
    },
    (recu: ChargeDeRoyale) => prochainDelaiDeRoyalePourCharge(recu, partieId, username),
    sondageDeRoyaleActif(ecran),
  );

  // Ce que partir coûterait, pour la confirmation de la barre système. Les
  // survivants se lisent sur la grille, qui vient indifféremment de la
  // résolution ou de l'état — c'est tout l'intérêt de `tableDeRoyale`.
  const hote = etat?.hostUsername === username;
  const enJeu = ecran.quoi === "salon" || ecran.quoi === "question";
  const depart = enJeu
    ? consequenceDuDepart(
        ecran.quoi === "salon" ? "waiting" : "playing",
        hote,
        deboutSiJePars(table.grille, username),
        "royale",
      )
    : null;
  useEffect(() => {
    setPartieEnCours(enJeu, depart);
    return () => setPartieEnCours(false);
  }, [enJeu, depart]);

  const envoyer = (geste: Promise<unknown>, quoi: string) =>
    geste.catch((e: unknown) => rapporterErreur(e, `Battle Royale — ${quoi}`));

  const quitter = () => {
    setSortieDemandee(false);
    setJaiQuitte(true);
    envoyer(quitterPartieAction(partieId), "quitter");
  };

  /**
   * CE QUE PERDRE UNE VIE DISAIT À UN LECTEUR D'ÉCRAN : rien. Les cœurs de la
   * jauge sont `aria-hidden`, la grille est décorative, et aucune région vivante
   * n'existait sur ce trajet — on sortait du jeu sans qu'un mot soit prononcé.
   *
   * Le texte ne change qu'une fois par tour, donc la région n'annonce qu'une
   * fois : c'est `monSort` qui le porte, pas le rendu.
   */
  const annonce = !monSort
    ? ""
    : monSort.elimineIci
      ? "Tu sors du jeu. Tu peux rester regarder la suite."
      : monSort.juste
        ? `Bonne réponse. Il reste ${table.enLice} en lice.`
        : `Tu perds une vie. Il t'en reste ${table.mesVies}.`;

  // Le passage à peindre par-dessus, et, pour l'iris, sur quoi se refermer.
  const moiSelecteur = `[data-figure="${username.replace(/["\\]/g, "\\$&")}"]`;
  const passageAPeindre =
    passageEntree?.phase != null
      ? {
          etat: passageEntree,
          cible:
            passageEntree.phase === "ouvre"
              ? ["[data-proposition-revelee][data-mien]", "[data-titre-revelation]"]
              : [`[data-colonne] ${moiSelecteur} [data-boite]`, `[data-colonne] ${moiSelecteur}`],
        }
      : passageSortie?.phase != null
        ? {
            etat: passageSortie,
            cible:
              passageSortie.phase === "ouvre"
                ? [`[data-colonne] ${moiSelecteur} [data-boite]`, `[data-colonne] ${moiSelecteur}`]
                : [`[data-royale-grille] ${moiSelecteur} [data-boite]`],
          }
        : null;

  const enveloppe = (couches: Couche[]) => (
    <div className="relative z-10">
      <MusiqueDuDuel auMenu={ecran.quoi === "salon"} />
      <BandeauHorsLigne visible={horsLigne} panneServeur={panneServeur} />
      <p role="status" aria-live="polite" className="sr-only">
        {annonce}
      </p>
      <ScenesDeRoyale couches={couches} />
      {passageAPeindre && <PassageDeRoyale id={passageId} etat={passageAPeindre.etat} cible={passageAPeindre.cible} />}
    </div>
  );

  /** Une question à l'écran — vivante, ou figée sous le passage. */
  const sceneDeQuestion = (d: {
    question: PlayableQuestion | null;
    index: number;
    timerSeconds: number;
    figures: FigureDeRoyale[];
    palier: PalierDeRoyale;
    enLice: number;
    mesVies: number;
    elapsedMs: number;
  }): Couche => ({
    cle: `q-${d.index}`,
    contenu: (
      <ColonnesDeRoyale figures={d.figures} monUsername={username} palier={d.palier}>
        <TourDeQuestion
          question={d.question}
          mode={etat?.mode ?? "qcm"}
          timerSeconds={d.timerSeconds}
          elapsedMs={d.elapsedMs}
          horlogeConnue={ancreMs !== null}
          currentIndex={d.index}
          /* Pas de `totalQuestions` : le tampon rallonge la liste en cours de
             partie, un « 4/50 » ferait reculer la barre sous les yeux du
             joueur. La jauge du mode est le `statut` ci-dessous. */
          myAnswered={false}
          myStaked={false}
          autresEngages={false}
          /* PAS DE `.then(poll)` ICI, et c'est la moitié du trafic du mode : un
             relevé après chaque réponse, c'est cinquante requêtes de plus par
             question — exactement ce que les charnières viennent supprimer.
             MAIS LA PROMESSE DOIT CONTINUER DE REJETER : `TourDeQuestion`
             retire la tuile peinte sur un rejet, et sans ça l'écran
             affirmerait une réponse que le serveur n'a pas reçue — dans ce mode,
             une vie. C'est pour ça que l'action est rendue TELLE QUELLE, sans
             `.catch` : le seul `catch` est celui de `TourDeQuestion`. */
          repondre={(questionId, label, atMs) => repondreMultiAction(partieId, questionId, label, atMs)}
          /* Jamais appelée : `sansCertitude` retire le panneau qui la
             déclenche, et la royale ne mise pas de certitude. */
          miser={() => {}}
          playFx={playFx}
          contexte="Battle Royale"
          signalement={{ mode: "royale", partieId }}
          attente=""
          sansCertitude
          /* Les propositions se ferment un souffle AVANT l'échéance. Le serveur
             ne tolère que cent millisecondes de retard (TOLERANCE_D_ARRIVEE_MS)
             et refuse tout écoulé au-delà : un clic parti à l'heure mais
             arrivé plus tard coûterait une vie. La constante est celle de la
             charnière, et c'est l'écran qui la connaît — `lib/duel/tour.ts`
             reste générique. */
          margeDeFermetureMs={MARGE_DE_CHARNIERE_MS}
          /* Plus de vie : on regarde, on ne répond plus. Le serveur refusait
             déjà la réponse (`repondreMulti`), mais en silence — la tuile se
             peignait, et rien ne disait qu'elle ne comptait pas. */
          horsJeu={d.mesVies <= 0}
          surOrdreDesChoix={(questionId, ordreMontre) => {
            ordres.current.set(questionId, ordreMontre);
          }}
          statut={<JaugeDeRoyale enLice={d.enLice} mesVies={d.mesVies} />}
          sortie={
            sortieDemandee ? (
              <span className="flex items-center gap-2 text-xs">
                {/* La même règle que la barre système (`consequenceDuDepart`) :
                    le texte en dur promettait que la royale continue, même
                    quand partir la terminait. */}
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
      </ColonnesDeRoyale>
    ),
  });

  const sceneDeRevelation = (r: ResolutionDeTour): Couche => ({
    cle: `rev-${r.tour}`,
    contenu: (
      <RevelationDeRoyale
        solution={r.solution}
        parChoix={r.parChoix}
        monChoix={monSort?.choix ?? null}
        repondants={r.sorts.filter((sort) => sort.aRepondu).length}
        ordreAffiche={entreeEnMain?.ordre ?? null}
        departDansMs={revelationDansMs}
      />
    ),
  });

  const sceneDeGrille = (r: ResolutionDeTour): Couche => ({
    cle: `grille-${r.tour}`,
    contenu: (
      <GrilleDeRoyale
        figures={figures}
        monUsername={username}
        solution={r.solution}
        parChoix={r.parChoix}
        repondants={r.sorts.filter((sort) => sort.aRepondu).length}
        enLiceAvant={r.ordre.length}
        enLiceApres={table.enLice}
        ordre={r.ordre}
        balayageElapsedMs={balayageElapsedMs}
        cadenceMs={cadenceMs}
      />
    ),
  });

  /** L'écran du moment, selon ce que le serveur a dit et où en est l'horloge. */
  const sceneCourante = (): Couche => {
    switch (ecran.quoi) {
      case "chargement":
        /*
         * LA ROUE GÉNÉRIQUE AU MOMENT LE PLUS IMPORTANT DU MODE. Une partie finie
         * dont la résolution finale n'est pas en main traverse cet écran juste
         * avant le couronnement : on y voyait la même roue qu'au chargement d'une
         * page, c'est-à-dire un écran de non-jeu posé exactement là où il ne
         * fallait pas. Le temps d'attente n'a pas changé — ce qu'on y montre, si.
         */
        return {
          cle: ecran.fin ? "chargement-fin" : "chargement",
          contenu: ecran.fin ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 text-center">
              <span
                className="royale-fini candy-title leading-none"
                style={{ fontSize: "clamp(2.4rem, 9vw, 5rem)", color: "var(--candy-gold)" }}
              >
                C&apos;est fini
              </span>
              <p className="text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
                On compte les survivantes…
              </p>
            </div>
          ) : (
            <LoadingScreen />
          ),
        };

      case "sortie":
        return {
          cle: "sortie",
          contenu: (
            <div className="mx-auto max-w-md px-6 py-16 text-center">
              <p className="mb-4 text-sm text-muted-foreground">
                {ecran.parti ? "Tu as quitté cette royale." : "Cette royale s'est arrêtée."}
              </p>
              <Link href="/royale" transitionTypes={[NAV_BACK]} className="text-sm underline">
                Nouvelle royale
              </Link>
            </div>
          ),
        };

      case "salon":
        return {
          cle: "salon",
          contenu: (
            <SalonDeRoyale
              etat={ecran.etat}
              username={username}
              playFx={playFx}
              envoyer={envoyer}
              partieId={partieId}
              onQuitter={() => setJaiQuitte(true)}
            />
          ),
        };

      case "fin": {
        // La bonne réponse de la dernière question se dit aussi, avant le
        // classement : c'est souvent elle qui a décidé de tout. Puis le
        // dernier balayage — la dernière élimination, le vainqueur debout —,
        // que le serveur prépare et que l'écran sautait (`tempsDeFinDeRoyale`).
        const tempsDeFin = tempsDeFinDeRoyale({ balayageElapsedMs, dureeBalayageMs, revelationEnCours: laRevelationCourt });
        if (tempsDeFin === "revelation" && resolution) return sceneDeRevelation(resolution);
        if (tempsDeFin === "grille" && resolution) return sceneDeGrille(resolution);
        return {
          cle: "fin",
          contenu: (
            <FinDeRoyale
              vainqueurs={ecran.vainqueurs}
              classement={ecran.classement}
              grille={table.grille}
              username={username}
              partieId={partieId}
            />
          ),
        };
      }

      case "question": {
        /*
         * TROIS ÉCRANS DANS UNE SEULE FORME, et non trois formes d'`EcranDeRoyale`.
         *
         * `ecranDeRoyale` reste une fonction de ce que le SERVEUR a dit, ce qui est
         * ce qui la rend testable : elle ne reçoit pas d'horloge. Or le passage
         * révélation → grille → question est une affaire de millisecondes, relue à
         * chaque battement. Le découpage vit donc dans `tempsDeRoyale`, pur et
         * testé lui aussi, et la branche ne fait que le lire.
         */
        if (temps === "decompte") {
          /*
           * TROIS SECONDES QUI EXISTAIENT DANS LA DATE ET PAS À L'ÉCRAN. Le
           * serveur les réserve devant la première question (`salle.ts`), mais
           * la royale n'avait aucune phase pour les montrer : huit secondes
           * s'écoulaient entre le clic « Lancer » et le premier geste jouable,
           * sans rien qui compte.
           */
          const lectureMs = lectureDe(ecran.question?.question ?? "");
          const reste = Math.max(1, Math.ceil((-elapsedMs - lectureMs) / 1_000));
          return {
            cle: "decompte",
            contenu: (
              <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
                <span
                  key={reste}
                  className="royale-compte candy-title leading-none"
                  style={{ fontSize: "clamp(5rem, 22vw, 11rem)", color: "var(--candy-gold)" }}
                >
                  {reste}
                </span>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
                  {table.enLice} en lice
                </p>
              </div>
            ),
          };
        }
        if (temps === "revelation" && resolution) return sceneDeRevelation(resolution);
        if (temps === "grille" && resolution) return sceneDeGrille(resolution);
        return sceneDeQuestion({
          question: ecran.question,
          index: ecran.index,
          timerSeconds: ecran.timerSeconds,
          figures,
          palier,
          enLice: table.enLice,
          mesVies: table.mesVies,
          elapsedMs,
        });
      }
    }
  };

  /*
   * LES COUCHES : l'écran du moment, sauf sous le passage d'entrée tant qu'il
   * n'a pas basculé — on y garde la question qui vient de finir —, et au
   * travelling, où l'écran qui part fond dans celui qui arrive.
   */
  const couches = (): Couche[] => {
    if (!chargementFini) return [{ cle: "chargement", contenu: <LoadingScreen /> }];
    if (gel) return [sceneDeQuestion(gel)];
    const courante = sceneCourante();
    if (passageId === "travelling") {
      if (passageEntree?.phase === "ouvre" && passageEntree.basculee && entreeEnMain?.gel && tEntree !== null) {
        // Le fondu part de la bascule et finit à la réouverture — et non du
        // début de la phase : une charge tombée pendant que le passage se
        // rouvrait de lui-même aurait sauté au milieu du fondu.
        const bascule = passageEntree.basculeMs ?? tEntree;
        const d = tEntree - bascule;
        const duree = Math.max(1, (passageEntree.ouvertMs ?? bascule + profil.ouvreMs) - bascule);
        return [
          { ...sceneDeQuestion(entreeEnMain.gel), role: "part", depuisMs: d, dureeMs: duree },
          { ...courante, role: "arrive", depuisMs: d, dureeMs: duree },
        ];
      }
      if (passageSortie?.phase === "ouvre" && resolution) {
        const d = passageSortie.depuisPhaseMs;
        return [
          { ...sceneDeGrille(resolution), role: "part", depuisMs: d, dureeMs: profil.ouvreMs },
          { ...courante, role: "arrive", depuisMs: d, dureeMs: profil.ouvreMs },
        ];
      }
    }
    return [courante];
  };

  return enveloppe(couches());
}

/**
 * La jauge du mode : combien entrent dans cette question, et ce qu'il me reste.
 *
 * Remplace le « /M » du compteur de questions, qui ne veut rien dire ici. Le
 * nombre en lice est celui de la question AFFICHÉE — voir `tableDeRoyale` : il
 * se pose sur son chiffre final pendant que la grille révèle encore qui vient
 * de tomber, et c'est assumé.
 */
function JaugeDeRoyale({ enLice, mesVies }: { enLice: number; mesVies: number }) {
  return (
    <span className="flex items-center gap-3 text-xs font-black">
      <span data-en-lice={enLice}>
        {enLice} en lice
      </span>
      <span
        aria-label={`Il te reste ${mesVies} vie${mesVies > 1 ? "s" : ""}`}
        data-mes-vies={mesVies}
        style={{ color: mesVies > 0 ? "var(--candy-lose)" : "var(--muted-foreground)" }}
      >
        {mesVies > 0 ? "♥".repeat(mesVies) : "spectacle"}
      </span>
    </span>
  );
}

/**
 * Le salon d'une royale — jusqu'à cinquante places.
 *
 * LA GRILLE NE MONTRE QUE LES PLACES PRISES, et c'est le point de cette
 * refonte. Le salon du Multijoueur dessine une tuile par place, libres
 * comprises : à huit c'est une promesse (« il reste de la place »), à cinquante
 * ce sont quarante-sept cases vides qui poussent le bouton « Lancer » hors de
 * l'écran. Une ligne de texte dit la même chose sans occuper dix rangées, et la
 * grille grandit alors avec la table plutôt qu'avec le plafond.
 *
 * TUILES COMPACTES, ET PAS `text-5xl`. Cinq colonnes sur un téléphone, dix sur
 * un grand écran : cinquante figures tiennent en cinq rangées au lieu de
 * treize. L'écran défile par le haut au lieu de se centrer verticalement — un
 * salon qui se centre suppose qu'il tient dans la hauteur, ce qu'une royale
 * pleine ne fait pas.
 */
function SalonDeRoyale({
  etat,
  username,
  playFx,
  envoyer,
  partieId,
  onQuitter,
}: {
  etat: EtatDePartie;
  username: string;
  playFx: ReturnType<typeof useEffetsDuJeu>;
  envoyer: (geste: Promise<unknown>, quoi: string) => Promise<unknown>;
  partieId: string;
  onQuitter: () => void;
}) {
  const router = useRouter();
  const hote = etat.hostUsername === username;
  const moi = etat.joueurs.find((j) => j.username === username);
  const assez = etat.joueurs.length >= MULTI_MIN_JOUEURS;
  const places = plafondDe("royale");
  const restantes = places - etat.joueurs.length;
  const [sortieDemandee, setSortieDemandee] = useState(false);

  const choisirAvatar = (id: string) => {
    try {
      window.localStorage.setItem(AVATAR_KEY, id);
    } catch {
      /* stockage refusé : le choix vaut quand même pour cette partie */
    }
    envoyer(choisirAvatarMultiAction(partieId, id), "choisir sa figure");
  };

  // Sorti du salon, on n'en fait plus partie : la garde de la page renverrait
  // au prochain chargement, et le sondage ne recevrait plus que des refus. On
  // retourne donc d'où l'on vient, sans attendre.
  const quitterLeSalon = () => {
    onQuitter();
    envoyer(quitterPartieAction(partieId), "quitter le salon").then(() =>
      router.push("/royale", { transitionTypes: [NAV_BACK] }),
    );
  };

  // La dernière figure choisie sur cet appareil, proposée d'emblée — comme
  // ailleurs. Le tableau de dépendances suit `moi?.avatar` : une fois la figure
  // posée, l'effet ne repart pas.
  useEffect(() => {
    if (moi?.avatar) return;
    let retenue: string | null = null;
    try {
      retenue = window.localStorage.getItem(AVATAR_KEY);
    } catch {
      /* stockage refusé */
    }
    if (retenue) envoyer(choisirAvatarMultiAction(partieId, retenue), "choisir sa figure");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `envoyer` est recréée à chaque rendu : la suivre relancerait cet effet en boucle
  }, [moi?.avatar, partieId]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-[max(5vh,4.5rem)] sm:px-10">
      <div className="ui-arrivee flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-lose)" }}>
          Salon
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full border-2 border-border px-3 py-1">{etat.timerSeconds} s par question</span>
          <span className="rounded-full border-2 border-border px-3 py-1">
            {etat.mesVies} vie{etat.mesVies > 1 ? "s" : ""} chacun
          </span>
          <span className="rounded-full border-2 border-border px-3 py-1">
            {etat.joueurs.length}/{places} à table
          </span>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <div className="flex flex-col gap-3">
          <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10" aria-label="À table">
            {etat.joueurs.map((j, i) => (
              <li
                key={j.username}
                data-joueur={j.username}
                title={`${playerName(j.username)}${estBot(j.username) ? ` — ${caractereDe(j.username)?.role ?? "bot"}` : ""}`}
                className="ui-arrivee relative flex flex-col items-center gap-1 rounded-2xl border-[3px] px-1 py-2 text-center"
                style={{
                  // Plafonné : à cinquante, cinquante fois cinquante
                  // millisecondes feraient deux secondes et demie d'arrivée.
                  animationDelay: `${Math.min(i, 20) * 35}ms`,
                  borderColor: j.username === username ? "var(--candy-gold)" : "var(--candy-p1)",
                  background: "color-mix(in srgb, var(--candy-p1) 12%, var(--card))",
                  boxShadow: "0 4px 0 var(--candy-shadow)",
                }}
              >
                <span className="text-2xl leading-none">{avatarEmoji(j.avatar)}</span>
                <span className="w-full truncate text-[0.6rem] font-black leading-tight">{playerName(j.username)}</span>
                {j.username === etat.hostUsername && (
                  <span
                    className="text-[0.5rem] font-black uppercase tracking-widest"
                    style={{ color: "var(--candy-gold)" }}
                  >
                    Hôte
                  </span>
                )}
                {estBot(j.username) && hote && (
                  // Une croix de 24 px et non un bouton de 44 : à cinquante
                  // tuiles, un bouton à taille de doigt par bot reprendrait la
                  // hauteur que cette grille vient d'économiser. C'est un geste
                  // d'hôte à la souris, pas une action de jeu — et la cible
                  // porte son nom pour le clavier et le lecteur d'écran.
                  <button
                    type="button"
                    onClick={() => envoyer(retirerBotAction(partieId, j.username), "retirer un bot")}
                    aria-label={`Retirer ${playerName(j.username)}`}
                    className="absolute -right-1 -top-1 flex size-6 items-center justify-center rounded-full border-2 border-border bg-card text-[0.6rem] font-black"
                  >
                    ✕
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs font-bold text-muted-foreground">
            {restantes > 0
              ? `Encore ${restantes} place${restantes > 1 ? "s" : ""} — le code les ouvre à qui tu veux.`
              : "La table est pleine."}
          </p>
        </div>

        <div className="flex flex-col items-center gap-6 text-center">
          <CodeCard code={etat.code} />
          {/* Des bots pour compléter la table — ou jouer seul. Quarante-neuf
              tiennent à cette table, et c'est ce qui rend le mode éprouvable
              sans réunir cinquante personnes. */}
          {hote && restantes > 0 && (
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
        <AvatarPicker chosen={moi?.avatar ?? null} onPick={choisirAvatar} />

        {hote ? (
          <button
            type="button"
            disabled={!assez}
            data-gamepad-default=""
            onClick={() => {
              playFx("commit");
              envoyer(lancerPartieAction(partieId), "lancer la royale");
            }}
            /* L'OR, ET PLUS `--candy-lose`. Le jeton du FAUX servait d'identité au
               mode, jusqu'à peindre ce bouton exactement comme « Quitter » juste
               à côté. Le rouge est rendu au dégât ; l'or est la couleur du
               dernier debout, et la couronne du salon la porte déjà. L'encre
               sombre plutôt que du blanc : du blanc sur cet or ne passe aucun
               contraste. */
            className="ui-arrivee candy-btn px-12 py-5 text-2xl disabled:opacity-50"
            style={{ background: "var(--candy-gold)", color: "var(--candy-ink)", borderColor: "rgba(0,0,0,0.25)" }}
          >
            {assez ? "Lancer la royale" : "En attente d'une deuxième personne…"}
          </button>
        ) : (
          <p className="duel-pulse text-lg font-black">
            {playerName(etat.hostUsername)} lance la royale quand tout le monde est là…
          </p>
        )}

        <p className="max-w-md text-xs text-muted-foreground">
          Une erreur coûte une vie, le silence aussi. À zéro vie on reste à table&nbsp;: regarder la suite fait partie du
          jeu.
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
      </div>
    </div>
  );
}

/** Comment une royale s'est terminée pour quelqu'un, en toutes lettres. */
function issueDe(ligne: RangDeRoyale): string {
  if (ligne.sort === "parti") return "A quitté";
  if (ligne.sort === "debout") return "Debout";
  // « Hors jeu » plutôt qu'un participe accordé au masculin : l'interface
  // s'adresse à qui joue sans lui supposer un genre, et `inclusive.test.ts`
  // le garde désormais — sa liste ne nommait pas ce cas, et la royale est
  // passée par le trou.
  return ligne.elimineAuTour === null ? "Hors jeu" : `Question ${ligne.elimineAuTour + 1}`;
}

/**
 * La fin d'une royale : qui reste debout, puis le classement des cinquante.
 *
 * SANS PROJECTEUR, et c'est la décision de Pierre : c'est le projecteur qui
 * remettrait cinquante onglets à une requête par seconde pendant des dizaines
 * de questions, alors que le classement est une charge calculée une fois — elle
 * voyage avec la dernière résolution, et le sondage s'arrête là
 * (`sondageDeRoyaleActif`).
 *
 * L'ordre vient du serveur (`classementRoyale`) et n'est pas recalculé ici :
 * l'écran ne ferait pas mieux, et il n'a pas `elimine_au_tour`.
 */
function FinDeRoyale({
  vainqueurs,
  classement,
  grille,
  username,
  partieId,
}: {
  vainqueurs: string[];
  classement: RangDeRoyale[];
  grille: LigneDeGrilleRoyale[];
  username: string;
  partieId: string;
}) {
  const avatarDe = (u: string) => grille.find((l) => l.username === u)?.avatar ?? null;
  const jaiGagne = vainqueurs.includes(username);
  const monRang = classement.find((l) => l.username === username)?.rang;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 pb-16 pt-[max(5vh,4.5rem)] sm:px-10">
      <h1
        className="ui-arrivee candy-title mb-2 text-center text-5xl sm:text-6xl"
        style={{ color: jaiGagne ? "var(--candy-gold)" : "var(--candy-lose)" }}
      >
        {jaiGagne ? "Victoire !" : "Fin de la royale"}
      </h1>

      <p className="mb-8 text-center text-sm font-bold text-muted-foreground">
        {vainqueurs.length === 0
          ? "Personne ne reste debout."
          : vainqueurs.length === 1
            ? `${playerName(vainqueurs[0])} reste debout.`
            : `${vainqueurs.length} ex aequo, sortie à la même question.`}
        {/* Le rang 1 à part : « 1ᵉ » n'est pas un ordinal français, et le
            vainqueur passait par cette phrase comme tout le monde. */}
        {monRang === 1 && ` Tu restes en tête sur ${classement.length}.`}
        {monRang !== undefined && monRang > 1 && ` Tu finis ${monRang}ᵉ sur ${classement.length}.`}
      </p>

      {/* Les vainqueurs en grand, avant le tableau : c'est ce qu'on vient voir. */}
      <div className="mb-10 flex flex-wrap items-end justify-center gap-4">
        {vainqueurs.map((u, i) => (
          <div key={u} className="duel-rise flex w-28 flex-col items-center gap-2" style={{ animationDelay: `${i * 150}ms` }}>
            <span className="text-6xl leading-none">{avatarEmoji(avatarDe(u))}</span>
            <span className="w-full truncate text-center text-sm font-black">{playerName(u)}</span>
            <span className="text-2xl leading-none" aria-hidden="true">
              👑
            </span>
          </div>
        ))}
      </div>

      <table className="candy-card w-full overflow-hidden text-sm" aria-label="Classement de la royale">
        <thead>
          <tr className="text-left text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">
            <th className="px-4 py-3">Rang</th>
            <th className="px-4 py-3">Joueur</th>
            <th className="px-4 py-3 text-right">Fin</th>
          </tr>
        </thead>
        <tbody>
          {classement.map((l) => (
            <tr
              key={l.username}
              data-classement={l.username}
              className="border-t-2 border-accent"
              style={
                l.username === username
                  ? { background: "color-mix(in srgb, var(--candy-gold) 14%, transparent)" }
                  : undefined
              }
            >
              <td className="px-4 py-2.5 font-mono font-black">{l.rang}</td>
              <td className="px-4 py-2.5 font-bold">
                <span className="mr-2">{avatarEmoji(avatarDe(l.username))}</span>
                {playerName(l.username)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{issueDe(l)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <ExpliquerSignalements partieId={partieId} />

      <div className="mt-10 flex justify-center">
        <Link
          href="/royale"
          transitionTypes={[NAV_BACK]}
          data-gamepad-default=""
          className="candy-btn px-8 py-4 text-lg text-white"
          style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
        >
          Nouvelle royale
        </Link>
      </div>
    </div>
  );
}
