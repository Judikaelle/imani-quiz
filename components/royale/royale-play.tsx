"use client";

import { useEtapeDArrivee } from "@/components/arrivee/etape-d-arrivee";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import type { Dictionnaire } from "@/lib/i18n/fr";
import { nomDeMatiere } from "@/lib/i18n/matieres";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  choisirAvatarMultiAction,
  emettreEmoteAction,
  lancerPartieAction,
  modifierReglagesAction,
  reglerLesBotsAction,
  repondreMultiAction,
  retirerBotAction,
} from "@/app/multi/actions";
import { SalonDePartie } from "@/components/multi/salon-de-partie";
import { tuileDesBots, tuileDuTemps } from "@/components/multi/tuiles-du-salon";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { COULEURS_DES_MODES } from "@/components/quiz/portes-de-jeu";
import { garderReglagesDeLaRoyale } from "@/lib/multi/derniers-reglages";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";
import { useEnvoyer } from "@/components/multi/use-envoyer";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { MusiqueDuDuel } from "@/components/quiz/musique-du-duel";
import { ExpliquerSignalements } from "@/components/signalement/expliquer-signalements";
import { TourDeQuestion } from "@/components/quiz/tour-de-question";
import { useHorlogePartagee } from "@/components/quiz/use-horloge-partagee";
import { ColonnesDeRoyale } from "@/components/royale/colonnes-de-royale";
import { JaugeDeRoyale } from "@/components/royale/jauge-de-royale";
import { TrappeDeRoyale } from "@/components/royale/trappe-de-royale";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { useFinDeChargement } from "@/components/ui/attente";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { FigureDuJoueur } from "@/components/figure/figure";
import { ajouterEmoteRecente } from "@/components/figure/emotes-recentes";
import { MenuEmotes } from "@/components/figure/menu-emotes";
import { DUREE_DE_EMOTE_MS, type EmoteEcrite, emoteAMontrer, peutEmettre } from "@/lib/figure/emotes";
import { readMasquerEmotes, SETTINGS_DEFAULTS } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";
import { playerName } from "@/lib/duel/display";
import { estBot } from "@/lib/multi/bots";
import type { PlayableQuestion } from "@/lib/duel/etat";
import { lectureDe } from "@/lib/duel/lecture";
import { annonceDuTourDeRoyale } from "@/lib/a11y/annonces-de-question";
import { prendreLesMarges } from "@/lib/stickers/planche";
import type { EtatDePartie } from "@/lib/multi/etat";
import { consequenceDuDepart, plafondDe } from "@/lib/multi/regles";
import type { ChargeDeRoyale, ReponseDeRoyale, ResolutionDeTour } from "@/lib/multi/resolution";
import {
  departDeRevelation,
  departDuVoletDEntree,
  passageDEntree,
  passageDeSortie,
  revelationEnCours,
  VOLET_D_ENTREE,
  VOLET_DE_SORTIE,
} from "@/lib/multi/passages";
import {
  dureeDeRevelation,
  dureeDuBalayage,
  gigueDeCharniere,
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
import { setPartieEnCours } from "@/lib/nav/partie";
import { NAV_BACK } from "@/lib/nav/transition";
import { useSondageAuxCharnieres } from "@/lib/reseau/charnieres";

/**
 * Le battement de l'horloge de la royale.
 *
 * Plus fin que les 250 ms du Multijoueur : les passages et les temps de la
 * question (`tempsDeRoyale`) se lisent sur cette horloge, et un quart de
 * seconde d'écart s'y verrait — un rideau qui s'ouvre en retard sur la
 * question. Cent millisecondes laissent au pire un dixième de seconde, ce qui
 * ne se voit pas, et restent dix fois moins de rendus que le battement par
 * défaut du crochet. La trappe, elle, a sa propre boucle d'animation.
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
 * sauterait à la réponse avant qu'il soit fermé. Figé à l'arrivée, rendu sous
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
  /**
   * Quand le volet d'entrée est parti, depuis la fin du chrono — calculé
   * AVANT l'arrivée, sur la résolution d'alors (`departDuVoletDEntree`).
   */
  departMs: number;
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

/** Une couche de la scène : un écran, sous sa clé. */
interface Couche {
  cle: string;
  contenu: ReactNode;
}

/**
 * Les écrans de la royale, chacun sous sa clé.
 *
 * LA CLÉ EST CE QUI GARDE UN ÉCRAN VIVANT d'un rendu à l'autre, et c'est tout
 * l'intérêt : la question figée sous le volet garde son instance, et la
 * trappe finie reste la même jusqu'au volet de sortie.
 */
function ScenesDeRoyale({ couches }: { couches: Couche[] }) {
  return (
    <div className="royale-scenes">
      {couches.map((c) => (
        <div key={c.cle} data-scene={c.cle}>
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
export function RoyalePlay({
  partieId,
  username,
  themes = [],
}: {
  partieId: string;
  username: string;
  /** Les matières qu'on peut choisir au salon ; vide pour une démonstration. */
  themes?: ThemeWithCount[];
}) {
  // Les colonnes de figures vont d'un bord à l'autre : les stickers d'une
  // partie d'avant retournent dans la pile de la barre plutôt que de couvrir
  // quelqu'un (components/stickers/planche.tsx).
  useEffect(() => prendreLesMarges(), []);
  const langue = useLangue();
  const t = useT();
  const tr = t.royale;
  const nomDeLaMatiere = (slug: string) => {
    const theme = themes.find((x) => x.slug === slug);
    return theme && nomDeMatiere(theme.slug, theme.name, langue);
  };
  const [source, setSource] = useState<SourceDeRoyale>(null);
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
  const playFx = useEffetsDuJeu();

  const etat = source?.quoi === "etat" ? source.etat : null;
  const resolution = source?.quoi === "resolution" ? source.resolution : null;

  // `ecranDeRoyale` ne connaît que ce que le serveur a dit, ce qui est ce qui
  // le rend testable. Le drapeau local « j'ai quitté » qui le court-circuitait
  // ne servait qu'au « Quitter le salon », retiré le 14 octobre 2026 : on part
  // désormais par la barre système, qui change d'écran sitôt l'abandon écrit.
  const ecran: EcranDeRoyale = ecranDeRoyale(etat, resolution, username);
  // Mémoïsées : l'horloge redessine cet écran dix fois par seconde, et ni la
  // table ni les figures ne changent entre deux relevés. Voir ColonnesDeRoyale.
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
  // Le menu des emotes, accroché à l'élément de ma figure qui l'a ouvert.
  const [menuEmote, setMenuEmote] = useState<HTMLElement | null>(null);
  // Mon emote, montrée TOUT DE SUITE chez moi : attendre le sondage (jusqu'à
  // une seconde) donnerait l'impression d'un bouton qui ne répond pas. Le
  // serveur la renvoie ensuite à l'identique, même texte, donc même bulle.
  const [monEmote, setMonEmote] = useState<string | null>(null);
  // « Masquer les emotes des autres » (Options › Affichage) : lu ici, à la
  // seule porte par où les emotes entrent dans les colonnes — bulle, geste,
  // particules et son en découlent tous.
  const masquerEmotes = useReglage(readMasquerEmotes, SETTINGS_DEFAULTS.masquerEmotes);
  const derniereEmote = useRef<EmoteEcrite>({});
  const finDeMonEmote = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(finDeMonEmote.current), []);
  const envoyerEmote = (texte: string) => {
    setMenuEmote(null);
    const maintenant = Date.now();
    // La même règle que le serveur : ce qu'il refuserait ne s'affiche pas ici non plus.
    if (!peutEmettre(derniereEmote.current, texte, maintenant)) return;
    derniereEmote.current = { emote: texte, emoteAtMs: maintenant };
    ajouterEmoteRecente(texte);
    setMonEmote(texte);
    clearTimeout(finDeMonEmote.current);
    finDeMonEmote.current = setTimeout(() => setMonEmote(null), DUREE_DE_EMOTE_MS);
    emettreEmoteAction(partieId, texte).catch(() => {
      /* hors ligne : la bulle s'est montrée ici, elle ne part pas ailleurs */
    });
  };
  const elapsedMs = useHorlogePartagee(ancreMs, cle, classementPose ? null : PERIODE_DE_ROYALE_MS);

  // La fin du tour se lit sur CETTE horloge, jamais sur un compteur
  // d'intervalles. `balayageElapsedMs = horloge + decalage` est l'inverse exact
  // de la formule qui le date dans resolution.ts — d'où une seule ancre pour
  // les deux temps.
  //
  // DEUX ÉTATS DES FIGURES, D'AVANT ET D'APRÈS LE TOUR. La trappe part de
  // celui d'avant — les colonnes de la question qu'on vient de jouer — et
  // montre elle-même qui perd une vie et qui tombe ; la question suivante
  // montre celui d'après.
  const balayageElapsedMs = elapsedMs + decalageMs;
  const ordre = resolution?.ordre ?? AUCUN_ORDRE;
  const figures = useMemo(() => figuresDeRoyale(table.grille, ordre, ordre.length), [table.grille, ordre]);
  const figuresAvant = useMemo(() => figuresDeRoyale(table.grille, ordre, 0), [table.grille, ordre]);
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
  // QUAND CE JOUEUR DEMANDERA LA CHARGE de la question en cours : la marge de
  // charnière plus sa gigue, connue d'avance — tirée du tour et de son nom,
  // comme le sondage la tire (`prochainDelaiDeRoyalePourCharge`). Le volet
  // part juste à temps pour être fermé à cet instant, au lieu de partir au
  // chrono et de tenir fermé jusqu'à 2,7 s. Sans résolution en main — la
  // première question —, la demande n'est pas datée : il part au chrono.
  const attenteDeLaCharge =
    resolution?.suite.quoi === "question"
      ? MARGE_DE_CHARNIERE_MS + gigueDeCharniere(partieId, resolution.tour + 1, username, resolution.meneur === username)
      : 0;
  const departDuVolet = departDuVoletDEntree(VOLET_D_ENTREE, attenteDeLaCharge);
  const passageEntree =
    tEntree === null
      ? null
      : chronoTombe || !entreeEnMain
        ? passageDEntree(VOLET_D_ENTREE, tEntree, null, departDuVolet)
        : passageDEntree(VOLET_D_ENTREE, tEntree, entreeEnMain.arriveeMs, entreeEnMain.departMs);
  const laRevelationCourt =
    passageEntree !== null &&
    tEntree !== null &&
    // La révélation de CETTE question : avec sa feinte ou sa ruée, elle dure plus.
    revelationEnCours(passageEntree, tEntree, dureeDeRevelation(entreeEnMain?.tour ?? resolution?.tour ?? 0));
  const gel = !chronoTombe && entreeEnMain?.gel && passageEntree && !passageEntree.basculee ? entreeEnMain.gel : null;
  const departDeLaRevelation = passageEntree ? departDeRevelation(passageEntree) : null;
  const revelationDansMs = departDeLaRevelation !== null && tEntree !== null ? departDeLaRevelation - tEntree : 0;

  // LE PASSAGE DE SORTIE — de la trappe vers la question suivante, joué entier
  // avant l'instant connu où le tour finit : il a fini de se rouvrir quand la
  // lecture de la question commence.
  const passageSortie =
    resolution?.suite.quoi === "question" && dureeBalayageMs > 0
      ? passageDeSortie(VOLET_DE_SORTIE, balayageElapsedMs - dureeBalayageMs)
      : null;

  /*
   * LES QUATRE TEMPS D'UNE QUESTION : le décompte, la révélation, la lecture,
   * la réponse. La décision est pure et testée (`tempsDeRoyale`) ; ici on ne
   * fait que la lire.
   */
  const temps = tempsDeRoyale({
    elapsedMs,
    balayageElapsedMs,
    dureeBalayageMs,
    lectureMs: lectureDe(ecran.quoi === "question" ? (ecran.question?.question ?? "") : ""),
    // La question se pose sous le passage à sa bascule, et attend d'être
    // découverte pour commencer.
    cedeAvantMs: passageSortie?.basculeMs != null ? -passageSortie.basculeMs : 0,
  });

  // Le classement final posé, l'horloge peut s'arrêter : voir classementPose.
  // Ajusté pendant le rendu, comme le veut React pour un état dérivé d'un
  // autre ; il ne repasse à faux que si un relevé rouvre la partie.
  const classementAffiche =
    ecran.quoi === "fin" &&
    tempsDeFinDeRoyale({ balayageElapsedMs, dureeBalayageMs, revelationEnCours: laRevelationCourt }) === "classement";
  if (classementAffiche !== classementPose) setClassementPose(classementAffiche);

  // La forme des tuiles suit le nombre de cases, jamais le plafond : les
  // éliminées gardent la leur depuis le 14 octobre 2026 (voir palierDeRoyale).
  const palier = palierDeRoyale(table.aTable);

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
          departMs: enQuestion ? departDuVolet : 0,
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
  // Le tunnel d'arrivée (lib/arrivee/) : la première question, puis l'écran de fin.
  useEtapeDArrivee("partie", ecran.quoi === "question");
  useEtapeDArrivee("fin", ecran.quoi === "fin");
  const depart = enJeu
    ? consequenceDuDepart(
        ecran.quoi === "salon" ? "waiting" : "playing",
        hote,
        deboutSiJePars(table.grille, username),
        "royale",
        t.multi.depart,
      )
    : null;
  useEffect(() => {
    setPartieEnCours(enJeu, depart);
    return () => setPartieEnCours(false);
  }, [enJeu, depart]);

  const envoyer = useEnvoyer("Battle Royale");

  /**
   * CE QUE PERDRE UNE VIE DISAIT À UN LECTEUR D'ÉCRAN : rien. Les cœurs de la
   * jauge sont `aria-hidden`, la grille est décorative, et aucune région vivante
   * n'existait sur ce trajet — on sortait du jeu sans qu'un mot soit prononcé.
   *
   * Le texte ne change qu'une fois par tour, donc la région n'annonce qu'une
   * fois : c'est la résolution qui le porte, pas le rendu. Il dit aussi ce
   * que montre la trappe — la bonne réponse, « Le savais-tu ? », l'astuce —,
   * qu'on n'entendait jamais (audit d'accessibilité du 20 novembre 2026).
   */
  const annonce = resolution
    ? annonceDuTourDeRoyale({
        sort: monSort,
        enLice: table.enLice,
        mesVies: table.mesVies,
        solution: resolution.solution,
        mot: resolution.motDeLaFin,
      }, t)
    : "";


  const enveloppe = (couches: Couche[]) => (
    <div className="relative z-10">
      <MusiqueDuDuel auMenu={ecran.quoi === "salon"} />
      <BandeauHorsLigne visible={horsLigne} panneServeur={panneServeur} />
      <p role="status" aria-live="polite" className="sr-only">
        {annonce}
      </p>
      <ScenesDeRoyale couches={couches} />
      {/* Plus aucun volet jaune en royale (14 octobre 2026). Le vertical, vers
          la réponse, est parti à la demande de Pierre : la question reste
          figée jusqu'à la charge, et la trappe part à son arrivée. Le
          horizontal, vers la question suivante, à la demande de Tony : l'écran
          change d'un coup, comme il le faisait déjà sous mouvement réduit. Les
          temps du passage restent réservés (voir passages.ts). */}
    </div>
  );

  /**
   * L'ÉCRAN DE JEU : les colonnes, et au milieu la question ou la trappe.
   *
   * UNE SEULE COUCHE POUR LES DEUX, SOUS LA MÊME CLÉ, et c'est ce qui garde les
   * colonnes en place : seul le bloc du milieu change de clé, donc seul lui se
   * remonte (Pierre, 27 octobre 2026). Chaque écran posait ses propres
   * colonnes : à chaque question, cinquante figures se démontaient puis
   * rejouaient leur cascade d'arrivée. La trappe se joue désormais sur ces
   * colonnes-ci (`[data-scene-de-jeu]`, trappe-de-royale.tsx).
   */
  const sceneDeJeu = (figuresDuJeu: FigureDeRoyale[], palierDuJeu: PalierDeRoyale, cleDuCentre: string, centre: ReactNode): Couche => ({
    cle: "jeu",
    contenu: (
      <div data-scene-de-jeu="" className="relative">
        <ColonnesDeRoyale
          figures={
            monEmote || masquerEmotes
              ? figuresDuJeu.map((f) => {
                  const emote = f.ligne.username === username ? (monEmote ?? f.ligne.emote) : f.ligne.emote;
                  const montree = emoteAMontrer(emote, f.ligne.username, username, masquerEmotes);
                  return montree === f.ligne.emote ? f : { ...f, ligne: { ...f.ligne, emote: montree } };
                })
              : figuresDuJeu
          }
          monUsername={username}
          palier={palierDuJeu}
          onEmote={(ancre) => setMenuEmote((ouvert) => (ouvert ? null : ancre))}
          onEnvoyerEmote={envoyerEmote}
        >
          <div key={cleDuCentre} data-centre={cleDuCentre}>
            {centre}
          </div>
        </ColonnesDeRoyale>
      </div>
    ),
  });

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
  }): Couche =>
    sceneDeJeu(
      d.figures,
      d.palier,
      `q-${d.index}`,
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
        repondre={(questionId, label, atMs, entree) => repondreMultiAction(partieId, questionId, label, atMs, entree)}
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
      />,
    );

  /*
   * LA RÉPONSE SUR L'ÉCRAN DE LA QUESTION. La trappe joue sur les mêmes
   * colonnes, à la même forme (`palier` de la question jouée), et pose la même
   * carte et les mêmes propositions : c'est la demande de Pierre du
   * 10 octobre 2026 — même dessin, même taille. Les figures sont celles
   * d'AVANT le tour, comme à la question ; la trappe montre elle-même qui perd
   * une vie et qui tombe.
   */
  const sceneDeRevelation = (r: ResolutionDeTour): Couche =>
    sceneDeJeu(
      entreeEnMain?.gel?.figures ?? figuresAvant,
      entreeEnMain?.gel?.palier ?? palierDeRoyale(r.sorts.filter((sort) => !sort.abandonne).length),
      `rev-${r.tour}`,
      <TrappeDeRoyale
        resolution={r}
        monUsername={username}
        ordreAffiche={entreeEnMain?.ordre ?? null}
        departDansMs={revelationDansMs}
      />,
    );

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
                {tr.salle.cEstFini}
              </span>
              <p className="text-sm font-black uppercase tracking-[0.2em] text-muted-foreground">
                {tr.salle.onCompte}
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
                {ecran.parti ? tr.salle.aQuitte : tr.salle.arretee}
              </p>
              <Link href="/royale" transitionTypes={[NAV_BACK]} className="text-sm underline">
                {tr.salle.nouvelle}
              </Link>
            </div>
          ),
        };

      case "salon":
        return {
          cle: "salon",
          contenu: (
            <SalonDePartie
              surtitre={tr.salle.salon}
              titre={tr.salle.titre}
              accroche={tr.salle.accroche(plafondDe("royale"))}
              teinte={COULEURS_DES_MODES.royale.teinte}
              tuiles={[
                {
                  cle: "vies",
                  nom: tr.salle.viesNom,
                  etiquette: tr.salle.viesEtiquette,
                  options: CRANS.vies,
                  valeur: ecran.etat.mesVies,
                  note: tr.salle.viesNote,
                  regler: (v) => {
                    garderReglagesDeLaRoyale({ vies: Number(v) });
                    return modifierReglagesAction(partieId, { viesInitiales: Number(v) });
                  },
                },
                tuileDuTemps(
                  ecran.etat.timerSeconds,
                  (v) => {
                    garderReglagesDeLaRoyale({ temps: v });
                    return modifierReglagesAction(partieId, { timerSeconds: v });
                  },
                  tr.salle.tempsNote,
                ),
                tuileDesBots("royale", ecran.etat.joueurs.filter((j) => estBot(j.username)).length, (v) => {
                  garderReglagesDeLaRoyale({ bots: v });
                  return reglerLesBotsAction(partieId, v);
                }),
              ]}
              matieres={
                themes.length > 0
                  ? {
                      resume: libelleDesMatieres(ecran.etat.theme, nomDeLaMatiere, t),
                      editeur: (
                        <MatieresPicker
                          themes={themes}
                          value={ecran.etat.theme}
                          etiquette={tr.salle.matieres}
                          onChange={(theme) => {
                            garderReglagesDeLaRoyale({ theme });
                            void modifierReglagesAction(partieId, { theme });
                          }}
                        />
                      ),
                    }
                  : undefined
              }
              joueurs={ecran.etat.joueurs}
              hostUsername={ecran.etat.hostUsername}
              username={username}
              code={ecran.etat.code}
              plafond={plafondDe("royale")}
              tablee
              retirerBot={(bot) => envoyer(retirerBotAction(partieId, bot), "retirer un bot")}
              choisirFigure={(id) => envoyer(choisirAvatarMultiAction(partieId, id), "choisir sa figure")}
              playFx={playFx}
              lancement={{
                libelle: tr.salle.lancer,
                quoi: tr.salle.lancerQuoi,
                teinte: "or",
                onLancer: () => envoyer(lancerPartieAction(partieId), "lancer la royale"),
              }}
              regle={
                tr.salle.regle
              }
            />
          ),
        };

      case "fin": {
        // La bonne réponse de la dernière question se dit aussi, avant le
        // classement : c'est souvent elle qui a décidé de tout
        // (`tempsDeFinDeRoyale`).
        const tempsDeFin = tempsDeFinDeRoyale({ balayageElapsedMs, dureeBalayageMs, revelationEnCours: laRevelationCourt });
        if (tempsDeFin === "revelation" && resolution) return sceneDeRevelation(resolution);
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
         * PLUSIEURS ÉCRANS DANS UNE SEULE FORME, et non autant de formes d'`EcranDeRoyale`.
         *
         * `ecranDeRoyale` reste une fonction de ce que le SERVEUR a dit, ce qui est
         * ce qui la rend testable : elle ne reçoit pas d'horloge. Or le passage
         * révélation → question est une affaire de millisecondes, relue à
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
                  {tr.jauge.enLice(table.enLice)}
                </p>
              </div>
            ),
          };
        }
        if (temps === "revelation" && resolution) return sceneDeRevelation(resolution);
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
   * LES COUCHES : l'écran du moment, sauf sous le volet d'entrée tant qu'il
   * n'a pas basculé — on y garde la question qui vient de finir.
   *
   * L'attente du premier relevé ne dit plus « Chargement » (LoadingScreen) :
   * le décor seul, et le volet de `useFinDeChargement` découvre la partie
   * quand elle arrive.
   */
  const couches = (): Couche[] => {
    if (!chargementFini) return [{ cle: "chargement", contenu: <LoadingScreen /> }];
    if (gel) return [sceneDeQuestion(gel)];
    return [sceneCourante()];
  };

  return (
    <>
      {enveloppe(couches())}
      {menuEmote && <MenuEmotes ancre={menuEmote} onJouer={envoyerEmote} onFermer={() => setMenuEmote(null)} />}
    </>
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
/** Comment une royale s'est terminée pour quelqu'un, en toutes lettres. */
function issueDe(ligne: RangDeRoyale, t: Dictionnaire["royale"]["fin"]): string {
  if (ligne.sort === "parti") return t.aQuitte;
  if (ligne.sort === "debout") return t.debout;
  // « Hors jeu » plutôt qu'un participe accordé au masculin : l'interface
  // s'adresse à qui joue sans lui supposer un genre, et `inclusive.test.ts`
  // le garde désormais — sa liste ne nommait pas ce cas, et la royale est
  // passée par le trou.
  return ligne.elimineAuTour === null ? t.horsJeu : t.question(ligne.elimineAuTour + 1);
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
  const dict = useT().royale;
  const t = dict.fin;
  const avatarDe = (u: string) => grille.find((l) => l.username === u)?.avatar ?? null;
  const jaiGagne = vainqueurs.includes(username);
  const monRang = classement.find((l) => l.username === username)?.rang;

  return (
    <div className="mx-auto w-full max-w-3xl px-6 pb-16 pt-[max(5vh,4.5rem)] sm:px-10">
      <h1
        className="ui-arrivee candy-title mb-2 text-center text-5xl sm:text-6xl"
        style={{ color: jaiGagne ? "var(--candy-gold)" : "var(--candy-lose-texte)" }}
      >
        {jaiGagne ? t.victoire : t.finDeLaRoyale}
      </h1>

      <p className="mb-8 text-center text-sm font-bold text-muted-foreground">
        {vainqueurs.length === 0
          ? t.personne
          : vainqueurs.length === 1
            ? t.resteDebout(playerName(vainqueurs[0]))
            : t.exAequo(vainqueurs.length)}
        {/* Le rang 1 à part : « 1ᵉ » n'est pas un ordinal français, et le
            vainqueur passait par cette phrase comme tout le monde. */}
        {monRang === 1 && ` ${t.enTete(classement.length)}`}
        {monRang !== undefined && monRang > 1 && ` ${t.tuFinis(monRang, classement.length)}`}
      </p>

      {/* Les vainqueurs en grand, avant le tableau : c'est ce qu'on vient voir. */}
      <div className="mb-10 flex flex-wrap items-end justify-center gap-4">
        {vainqueurs.map((u, i) => (
          <div key={u} className="duel-rise flex w-28 flex-col items-center gap-2" style={{ animationDelay: `${i * 150}ms` }}>
            <span className="text-6xl leading-none">
              <FigureDuJoueur avatar={avatarDe(u)} joueur={u} className="block size-[1.2em]" vivante />
            </span>
            <span className="w-full truncate text-center text-sm font-black">{playerName(u)}</span>
            <span className="text-2xl leading-none" aria-hidden="true">
              👑
            </span>
          </div>
        ))}
      </div>

      <table className="candy-card w-full overflow-hidden text-sm" aria-label={t.classement}>
        <thead>
          <tr className="text-left text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">
            <th className="px-4 py-3">{t.rang}</th>
            <th className="px-4 py-3">{t.pseudo}</th>
            <th className="px-4 py-3 text-right">{t.fin}</th>
          </tr>
        </thead>
        <tbody>
          {classement.map((l) => (
            <tr
              key={l.username}
              data-classement={l.username}
              className="border-t-2 border-accent"
              data-ami={l.username !== username && !estBot(l.username) ? "" : undefined}
              style={
                l.username === username
                  ? { background: "color-mix(in srgb, var(--candy-gold) 14%, transparent)" }
                  : !estBot(l.username)
                    ? { background: "color-mix(in srgb, var(--candy-p1) 12%, transparent)" }
                    : undefined
              }
            >
              <td className="px-4 py-2.5 font-mono font-black">{l.rang}</td>
              <td className="px-4 py-2.5 font-bold">
                <span className="mr-2">
                  <FigureDuJoueur avatar={avatarDe(l.username)} joueur={l.username} className="inline-block size-[1.2em] align-[-0.25em]" vivante />
                </span>
                {playerName(l.username)}
              </td>
              <td className="px-4 py-2.5 text-right font-mono text-muted-foreground">{issueDe(l, t)}</td>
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
          className="candy-btn px-8 py-4 text-lg text-[var(--candy-ink)]"
          style={{ background: "var(--candy-lose)", borderColor: "rgba(0,0,0,0.25)" }}
        >
          {dict.salle.nouvelle}
        </Link>
      </div>
    </div>
  );
}
