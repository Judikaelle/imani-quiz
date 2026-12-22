import { pluriel } from "./pluriel";
import { multi as multiFr } from "./fr/multi";
import { royale as royaleFr } from "./fr/royale";
import { options as optionsFr } from "./fr/options";
import { pages as pagesFr } from "./fr/pages";
import { collection as collectionFr } from "./fr/collection";

/**
 * Le dictionnaire de référence : tout le texte de l'interface, rangé par écran.
 * Les chaînes restent ordinaires (pas de `as const`) pour que `Dictionnaire`
 * en fasse des `string`, que chaque langue peut remplir.
 */
export const fr = {
  commun: {
    chargement: "Chargement",
    fermer: "Fermer",
    retourAuMenu: "Retour au menu",
    valider: "Valider",
    tempsRestant: "Temps restant",
    pts: "pts",
    /** Les cinq niveaux de certitude (lib/quiz/confidence.ts), par valeur. */
    certitudes: {
      low: "Au hasard",
      unsure: "Pas trop",
      medium: "Moyen",
      high: "J'y crois",
      certain: "Les yeux fermés",
    },
  },
  /** Rangée par slug (`cg-histoire`) ; vide en français, qui vient de la base. */
  matieres: {} as Record<string, string>,
  langue: {
    titre: "Langue",
    aide: "La langue de l'interface. Les questions restent en français pour l'instant.",
  },
  meta: {
    titre: "Imani Quiz",
    /** Le titre de l'accueil, dans les résultats de recherche et les aperçus de liens. */
    titreComplet: "Imani Quiz — le quiz à plusieurs où l'on mise sur sa certitude",
    description:
      "Quiz de culture générale à plusieurs, en temps réel : mise sur ta certitude, de 2 à 8 en Multijoueur ou jusqu'à 50 en Battle Royale. Questions vérifiées et expliquées.",
    pages: {
      aPropos: "Qui fait Imani Quiz, comment le jeu est né, et comment le soutenir.",
      accessibilite:
        "Ce qu'Imani Quiz fait pour être jouable par le plus grand nombre : texte jusqu'à 200 %, polices pour la basse vision, jeu sans limite de temps, clavier et manette.",
      nouveautes: "Ce qui change dans Imani Quiz, jour après jour : les nouveautés, les améliorations et les corrections.",
      mentionsLegales: "Qui édite et héberge Imani Quiz, ce que le jeu garde de qui joue, combien de temps, et comment le faire effacer.",
    },
  },
  /** L'accueil public, ce que voit qui arrive sans compte — et ce que lisent les moteurs de recherche. */
  accueil: {
    sousTitre: "Le quiz à plusieurs où l'on mise sur sa certitude.",
    intro:
      "Même question, même instant, pour toute la table. Choisis ta réponse, dis à quel point tu y crois : une bonne réponse assumée rapporte gros, une erreur assumée coûte cher. Les séries et la vitesse font le reste.",
    jouer: "Jouer",
    autreLangue: "English version",
    /** L'essai de l'accueil (components/accueil/essai.tsx) : une vraie question, pour sentir la mise avant de jouer. */
    essai: {
      titre: "Essaie, là, tout de suite",
      question: "Combien de cœurs a une pieuvre ?",
      choix: ["Deux", "Trois", "Huit", "Un seul"],
      bonne: 1,
      miser: "Et tu y crois à quel point ?",
      juste: "Bonne réponse !",
      rate: "Raté, c'était « Trois ».",
      rapporte: (points: string) => `Ta certitude te rapporte ${points}.`,
      coute: (points: string) => `Ta certitude te coûte ${points}.`,
      neutre: "Ta certitude ne change rien.",
      pourquoi: "Deux cœurs pompent le sang vers les branchies, le troisième vers le reste du corps.",
      points: (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)} point${Math.abs(n) > 1 ? "s" : ""}`,
      rejouer: "Recommencer",
    },
    modesTitre: "Trois façons de jouer",
    modes: [
      { nom: "Multijoueur", texte: "De 2 à 8 autour d'une table, avec un code à partager : partie rapide, ou Playoffs en BO3, BO5 ou BO7." },
      { nom: "Battle Royale", texte: "Jusqu'à 50 à la même table. Chaque erreur coûte une vie, et qui reste debout gagne." },
      { nom: "Entraînement", texte: "En solo, à ton rythme — même sans limite de temps —, pour revoir les questions manquées." },
    ],
    atoutsTitre: "Ce qui le distingue",
    atouts: [
      "Des questions vérifiées une à une, et expliquées après la réponse.",
      "Une astuce pour retenir chaque réponse, et des dessins quand ils aident.",
      "Certitude à cinq niveaux, séries et bonus de vitesse.",
      "Jouable à la souris, au clavier et à la manette.",
      "Texte jusqu'à 200 %, polices pour la basse vision, mouvement réduit.",
      "En français et en anglais.",
    ],
    plus: "En savoir plus",
    /** Des réponses directes : la forme que les moteurs et les IA reprennent telle quelle. */
    faqTitre: "Questions fréquentes",
    faq: [
      { q: "Qu'est-ce qu'Imani Quiz ?", r: "Un jeu de quiz de culture générale à plusieurs, en temps réel, qui se joue dans le navigateur. À chaque question, on choisit sa réponse et son niveau de certitude : plus la certitude est haute, plus on gagne — ou on perd." },
      { q: "Peut-on jouer à plusieurs en ligne ?", r: "Oui. Le Multijoueur réunit de 2 à 8 joueurs autour d'une table, avec un code à partager, en partie rapide ou en Playoffs. La Battle Royale accueille jusqu'à 50 joueurs. Des bots peuvent compléter la table." },
      { q: "Peut-on jouer seul ?", r: "Oui, avec l'Entraînement : en solo, au rythme de son choix, même sans limite de temps, pour revoir les questions manquées." },
      { q: "Faut-il un compte ?", r: "Non. Un pseudo suffit pour jouer en invité, seul ou à plusieurs, sur les mêmes questions que tout le monde. La session d'invité dure un mois après la dernière visite." },
      { q: "Faut-il installer quelque chose ?", r: "Non. Imani Quiz se joue dans le navigateur, sur ordinateur comme sur téléphone, à la souris, au clavier ou à la manette." },
      { q: "Dans quelles langues ?", r: "En français et en anglais : l'interface comme les questions." },
      { q: "D'où viennent les questions ?", r: "Elles sont écrites et vérifiées une à une, et chacune s'explique après la réponse, avec une astuce pour la retenir." },
    ],
  },
  /** Les pages publiques des questions (lib/seo/questions.ts) : lues sans compte, et par les moteurs. */
  questionsPubliques: {
    titre: "Questions du jeu",
    description: "Des questions de culture générale d'Imani Quiz, vérifiées et expliquées : chacune avec sa réponse, une astuce pour la retenir, ses sources et un dessin.",
    intro: "Quelques-unes des questions du jeu — celles qui ont un dessin. Essaie d'y répondre, puis ouvre la réponse : elle s'explique, avec une astuce pour la retenir et ses sources.",
    compte: (n: number) => `${n} questions`,
    voirLaReponse: "Voir la réponse",
    bonneReponse: "La bonne réponse",
    pourquoiPas: "Pourquoi pas les autres",
    astuce: "Pour retenir",
    sources: "Sources :",
    dessin: (reponse: string) => `Dessin animé qui illustre la réponse : ${reponse}`,
    jouerTitre: "D'autres questions comme celle-ci, à plusieurs ou en solo",
    jouerTexte: "Un pseudo suffit pour jouer, sans compte, dans le navigateur.",
    jouer: "Jouer",
    toutes: "Toutes les questions",
    autreLangue: "English version",
    descriptionDeLaPage: (question: string) => `${question} La réponse expliquée, avec une astuce pour la retenir et ses sources.`,
  },
  /** Le bouton « Un retour ? », sur tous les écrans hors partie (components/retours/bouton-de-retour.tsx). */
  retours: {
    bouton: "Un retour ?",
    titre: "Ton avis sur le jeu",
    intro: "Un bug, une idée, une question mal posée, ce qui te plaît : tout nous aide. On lit chaque message.",
    message: "Ton message",
    pseudo: "Ton pseudo",
    encore: (n: number) => `Encore ${n} caractère${n > 1 ? "s" : ""} pour pouvoir envoyer.`,
    envoyer: "Envoyer",
    envoi: "Envoi…",
    merci: "Merci ! Ton message est bien arrivé.",
    erreurs: {
      vide: "Écris au moins une phrase : 20 caractères.",
      "trop-long": "C'est un peu long : 2 000 caractères au plus.",
      pseudo: "Il faut un pseudo pour signer.",
      "trop-de-retours": "Tu as déjà envoyé beaucoup de messages aujourd'hui : réessaie demain.",
      reseau: "L'envoi n'a pas marché. Réessaie dans un instant.",
    },
  },
  connexion: {
    accroche:
      "Même question, deux écrans. Mise sur ta certitude, garde ta série en vie, et découvre les points au projecteur.",
    atouts: {
      certitude: "Certitude à 5 niveaux",
      series: "Séries et bonus de vitesse",
      playoffs: "Playoffs BO3, BO5, BO7",
    },
    titre: "Connexion",
    identifiant: "Identifiant",
    motDePasse: "Mot de passe",
    pseudo: "Ton pseudo",
    consigneDuPseudo: "C'est lui qui s'affiche aux autres pendant les parties.",
    seConnecter: "Se connecter",
    /** Jouer sans compte : un pseudo, une session d'invité (lib/auth/connexion.ts, verifierInvite). */
    sansCompte: {
      titre: "Jouer sans compte",
      texte: "Un pseudo suffit. La session d'invité dure un mois après ta dernière visite, sur cet appareil.",
      jouer: "Jouer",
      enCours: "C'est parti…",
      ouCompte: "J'ai un compte",
    },
    connexionEnCours: "Connexion…",
    /** Ce qui manque à une soumission incomplète, par champ. */
    manque: {
      identifiant: "Il manque ton identifiant.",
      "mot-de-passe": "Il manque ton mot de passe.",
      prenom: "Il manque ton pseudo : c'est lui qui s'affiche en partie.",
    },
    /** Les refus du serveur, par code (lib/auth/connexion.ts). */
    erreurs: {
      "trop-d-essais": "Trop d'essais. Réessaie dans un quart d'heure.",
      "identifiants-incorrects": "Identifiant ou mot de passe incorrect.",
      "pseudo-manquant": "Choisis un pseudo à afficher.",
      "pseudo-imite-un-bot": "Ce pseudo imite un bot — choisis-en un autre.",
      "pseudo-d-un-compte": "Ce pseudo est celui d'un compte du jeu — choisis-en un autre.",
      "pseudo-grossier": "Ce pseudo ne passe pas — choisis-en un autre.",
      "invites-fermes": "Le jeu sans compte est fermé pour l'instant.",
    },
  },
  menu: {
    bienvenue: (pseudo: string) => `Bienvenue, ${pseudo}`,
    nomCourt: "Imani",
    version: (v: string) => `v${v}`,
    etiquette: "Menu principal",
    entrees: {
      jouer: "Jouer",
      historique: "Historique",
      options: "Options",
      nouveautes: "Nouveautés",
      aPropos: "À propos",
      debug: "Debug",
    },
    nouveautesNonLues: "Des nouveautés que tu n'as pas encore lues",
    jouer: {
      surtitre: "À plusieurs, ou seul",
      titre: "Jouer",
      etiquette: "Modes de jeu",
    },
    modes: {
      multi: "Multijoueur",
      multiDe: "de 2 à 8",
      royale: "Battle Royale",
      royaleJusqua: (n: number) => `jusqu’à ${n}`,
      solo: "Entraînement",
      soloAside: "en solo, à ton rythme",
    },
    rejoindre: {
      surtitre: "On t'attend quelque part ?",
      titre: "Rejoindre",
      code: "Code de la table",
      modeleDeCode: "XXXXX",
      complete: "Cette table est complète.",
      introuvable: "Code introuvable, ou la partie a déjà commencé.",
      aide: "Partie rapide, Playoffs ou Battle Royale : le code suffit.",
    },
  },
  /** Les noms d'écran, annoncés au changement de page et sur le bouton retour. */
  nav: {
    titres: {
      accueil: "Menu principal",
      jouer: "Jouer",
      multi: "Multijoueur",
      matchMulti: "Playoffs à plusieurs",
      royale: "Battle Royale",
      historique: "Historique",
      statistiques: "Statistiques",
      questions: "Questions",
      album: "Album",
      solo: "Entraînement",
      options: "Options",
      nouveautes: "Nouveautés",
      aPropos: "À propos",
      accessibilite: "Accessibilité",
      mentionsLegales: "Mentions légales",
      debug: "Debug",
      connexion: "Connexion",
      salonMatchMulti: "Salon des Playoffs à plusieurs",
      salleMulti: "Partie à plusieurs",
      salleRoyale: "Partie de Battle Royale",
      seanceSolo: "Séance d'entraînement",
      bilan: "Bilan de la séance",
      ailleurs: "Imani Quiz",
    },
    destinations: {
      menu: "Menu",
      jouer: "Jouer",
      historique: "Historique",
      solo: "Entraînement",
    },
  },
  barre: {
    navigation: "Navigation du jeu",
    menuPrincipal: "Menu principal",
    allerAuMenu: "Aller au menu principal",
    retourTitre: (ecran: string) => `Retour — ${ecran}`,
    retourAria: (ecran: string) => `Retour vers ${ecran}`,
    reglages: "Réglages",
    couperLeSon: "Couper le son",
    retablirLeSon: "Rétablir le son",
    volume: "Volume général",
    volumeEnPourcent: (pourcent: number) => `Volume général : ${pourcent} %`,
    quitterLePleinEcran: "Quitter le plein écran",
    passerEnPleinEcran: "Passer en plein écran",
    langue: (nom: string) => `Langue : ${nom}`,
    options: "Options",
    ouvrirLesOptions: "Ouvrir les options",
    quitterLaPartie: "Quitter la partie ?",
    consequenceParDefaut: "Tu la quittes ; elle continue sans toi.",
    quitter: "Quitter",
    continuer: "Continuer à jouer",
  },
  pause: {
    options: "Options",
    retour: "‹ Retour",
    fermerLesOptions: "Fermer les options",
    pause: "Pause",
    menu: "Menu",
    reprendre: "Reprendre",
    quitterLaPartie: "Quitter la partie",
    legende: {
      salonHote: "Au salon, rien ne tourne : la partie attend que tu la lances.",
      salonInvite: "Au salon, rien ne tourne encore : la partie commence quand l'hôte la lance.",
      chronoArrete: "Le chrono est arrêté : il repart quand tu reprends.",
      enPartie: "Le chrono continue de tourner — l'arbitrage est côté serveur.",
      auMenu: "Start ou Échap pour refermer.",
    },
  },
  horsLigne: {
    serveur: "Le serveur a un souci — on réessaie…",
    connexion: "Connexion perdue — on réessaie…",
  },
  signature: {
    version: (v: string) => `v${v}`,
  },
  erreur: {
    surtitre: "Aïe",
    titre: "Ça a cassé",
    explication:
      "Quelque chose n'a pas tenu de notre côté. L'incident est remonté ; rien de ce que tu as joué n'est perdu.",
    reessayer: "Réessayer",
    reference: "réf.",
    demarrage: "Imani Quiz n'a pas pu démarrer",
    incidentRemonte: "L'incident est remonté. Un rechargement suffit le plus souvent.",
    recharger: "Recharger",
    introuvable: "Cette adresse ne mène nulle part. Elle a peut-être existé, ou t'est fermée.",
  },
  /** Ce que lisent l'Entraînement, le tour de question et leurs pièces communes. */
  quiz: {
    question: "Question",
    lectureDeLaQuestion: "Lecture de la question…",
    preparezVous: "Préparez-vous…",
    caVaPartir: "ça va partir !",
    ayezConfiance: "Ayez confiance en vous…",
    soyezHonnetes: "…mais soyez honnêtes 😉",
    reponsesArrivent: "Les réponses arrivent…",
    taReponse: "Ta réponse…",
    horsJeu: "Tu es hors jeu : tu regardes la suite, sans y répondre.",
    chaqueSecondeCoute: (pertes: number) =>
      `Chaque seconde coûte maintenant : −${pluriel("fr", pertes, { one: "# pt", other: "# pts" })} pour l'instant.`,
    tempsEcouleOuverte: (pertes: number) =>
      `Temps écoulé, mais la question reste ouverte — chaque seconde coûte : −${pluriel("fr", pertes, { one: "# pt", other: "# pts" })} pour l’instant.`,
    verdict: { juste: "Juste", tropTard: "Trop tard", rate: "Raté" },
    laBonneReponse: "La bonne réponse :",
    source: "Source :",
    porteEnCours: "On prépare…",
    choixDeMatieres: {
      titre: "Matières",
      toutes: "Toutes les matières",
      toutesCourt: "Toutes",
      nomAccessible: (etiquette: string, libelle: string) => `${etiquette} : ${libelle}`,
      et: (a: string, b: string) => `${a} et ${b}`,
      nombre: (n: number) => pluriel("fr", n, { one: "# matière", other: "# matières" }),
    },
    rythme: {
      titre: "Rythme du reveal",
      aide: "Le projecteur du duel, au Banc d'essai et dans cet aperçu.",
      tempos: { pose: "Posé", normal: "Normal", rapide: "Rapide" },
    },
    saignee: {
      ouverte: "Question ouverte",
      fermee: "question fermée",
      plusRienAPerdre: "plus rien à perdre",
      prochain: (n: number) => `prochain : −${n}`,
      pointsPerdus: (n: number) => pluriel("fr", n, { one: "# point perdu", other: "# points perdus" }),
    },
    /** La carte du code du salon (components/quiz/duel-menu.tsx). */
    codeDuSalon: {
      partage: "Partage ce code\u00a0:",
      lienCopie: "Lien copié",
      copierLeLien: "Copier le lien d'invitation",
      afficher: "Afficher le code",
      masquer: "Masquer le code pour le stream",
      lienCopieFait: "Lien d'invitation copié !",
      masqueConseil: "Masqué pour le stream — le lien se copie toujours.",
      streamConseil: "En stream ? Masque-le avec l'œil.",
    },
  },
  /** Ce que disent à voix haute les régions vivantes et la barre de temps. */
  annonces: {
    secondes: (n: number) => pluriel("fr", n, { one: "# seconde.", other: "# secondes." }),
    tempsEcoule: "Temps écoulé.",
    finAvecSaignee: "Temps écoulé, mais la question reste ouverte : chaque seconde coûte des points.",
    chronoEngage: "Réponse engagée",
    chronoSecondes: (n: number) => pluriel("fr", n, { one: "# seconde", other: "# secondes" }),
    chronoEcouleOuvert: "Temps écoulé, la question reste ouverte",
    chronoEcoule: "Temps écoulé",
    question: (numero: number, enonce: string) => `Question ${numero}. ${enonce}`,
    questionSurTotal: (numero: number, total: number, enonce: string) => `Question ${numero} sur ${total}. ${enonce}`,
    ecrisTaReponse: "Le chrono part : écris ta réponse.",
    propositions: (liste: string) => `Le chrono part. Propositions : ${liste}.`,
    gagne: (n: number) => `plus ${pluriel("fr", n, { one: "# point", other: "# points" })}`,
    perdu: (n: number) => `moins ${pluriel("fr", n, { one: "# point", other: "# points" })}`,
    laBonneReponse: (reponse: string) => `La bonne réponse : ${reponse}.`,
  },
  solo: {
    seances: {
      titre: "Tes dernières séances",
      vide: "Rien encore. La première séance ouvre cette liste.",
      questions: (n: number) => pluriel("fr", n, { one: "# question", other: "# questions" }),
      resultat: (justes: number, repondues: number) => `${justes} sur ${repondues}`,
      aReprendre: "à reprendre",
    },
    creer: {
      titre: "Entraînement",
      accroche: "En solo, à ton rythme, avec la correction après chaque question.",
      commencer: "Commencer une séance",
      // Zéro seconde, c'est « sans limite » (lib/duel/chrono.ts).
      note: (secondes: number) =>
        secondes === 0
          ? "Aucun chrono : chaque question attend ta réponse, aussi longtemps qu’il le faut."
          : `Chaque question te laisse ${secondes} secondes, une fois l’énoncé lu. La pause arrête le chrono.`,
      resume: (n: number, secondes: number, lecture: string, matieres: string) =>
        `${pluriel("fr", n, { one: "# question", other: "# questions" })} · ${secondes === 0 ? "sans limite" : `${secondes} s`} · lecture ${lecture} · ${matieres}`,
      ajuster: "Ajuster la séance",
      questions: "Questions",
      dansLaSeance: "dans la séance",
      tempsDeReponse: "Temps de réponse",
      parQuestion: "par question, après la lecture",
      secondes: (s: number) => (s === 0 ? "Sans limite" : `${s} s`),
      lecture: "Lecture",
      vitesse: "la vitesse à laquelle l’énoncé s’écrit",
      lectures: { 100: "Normale", 150: "Posée", 200: "Lente" },
      sujets: "Matières",
      /** Pourquoi une séance ne s'ouvre pas, par code (lib/solo/echec-de-creation.ts). */
      refus: {
        "seance-vide": "Aucune question disponible pour ces matières — essaie un autre réglage.",
        "session-expiree": "Ta session a expiré — reconnecte-toi pour lancer une séance.",
        "trop-de-creations": "Beaucoup de parties ont été créées d'ici en peu de temps — réessaie dans une heure.",
        panne: "La séance n'a pas pu démarrer : la connexion ou le serveur a lâché. Réessaie dans un instant.",
      },
    },
    retenu: {
      titre: "Ce que tu retiens",
      vide: "Rien à dire encore. Ce bloc compare chaque question à la fois d'avant : il lui faut une seconde rencontre pour avoir un avis.",
      rencontrees: (n: number) =>
        `Sur ${pluriel("fr", n, { one: "# question rencontrée", other: "# questions rencontrées" })}, en duel comme à l'entraînement.`,
      familles: {
        acquises: { nom: "acquises", quoi: "Ratées un jour, justes la dernière fois." },
        resistent: { nom: "résistent", quoi: "Fausses à la dernière rencontre." },
        sues: { nom: "sues", quoi: "Justes à chaque fois — tu les savais." },
      },
      aucuneRevue:
        "Aucune question n'a encore été revue : tant qu'une question n'est pas retombée une seconde fois, personne ne peut dire si elle tient.",
      revues: (n: number) =>
        `${pluriel("fr", n, { one: "# question est retombée", other: "# questions sont retombées" })} au moins deux fois — c'est là-dessus que « retenir » veut dire quelque chose.`,
      rattrape: (n: number) => `Tu en as rattrapé ${n}.`,
      reprendre: (n: number) => `Reprendre les ${n} qui résistent →`,
    },
    bilan: {
      termine: "Séance terminée",
      enMoyenne: (secondes: string) => `${secondes} s en moyenne`,
      points: "points",
      surTotal: (n: number) => `sur ${n}`,
      meilleureSerie: "meilleure série",
      parQuestion: "Question par question",
      taReponse: (choix: string) => `Ta réponse : « ${choix} » — `,
      sansReponse: "Sans réponse — ",
      laBonne: "la bonne :",
      autreSeance: "Une autre séance",
      revoirErreurs: "Revoir mes erreurs",
    },
    jeu: {
      question: (numero: number, total: number) => `Question ${numero}/${total}`,
      justes: (n: number) => pluriel("fr", n, { one: "juste", other: "justes" }),
      tempsPasse: "Le temps imparti est passé.",
      sansLimite: "Sans limite de temps : la question attend ta réponse.",
      changerDAvis: "Tu peux encore changer d'avis.",
      confiance:
        "Quelle confiance donnes-tu à ta réponse ? C’est ce choix qui la valide — et qui déclenche la correction.",
      referme: "Temps écoulé — la question se referme.",
      astuce: "Pour t'en souvenir",
      pourquoiFaux: "Pourquoi c'était faux : ",
      voirLeBilan: "Voir le bilan",
      suivante: "Question suivante ›",
      pause: "Pause",
      pauseTitre: "La séance t'attend dans l'Entraînement, « à reprendre » à la question suivante.",
    },
    /** Ce que dit la confirmation « Quitter la partie ? » pendant une séance. */
    depart: {
      enQuestion:
        "Ta séance reste ouverte : tu la reprendras depuis l'Entraînement, mais la question en cours comptera sans réponse.",
      entreQuestions: "Ta séance reste ouverte : tu la reprendras depuis l'Entraînement, à la question suivante.",
    },
  },
  signalement: {
    signaler: "Signaler",
    signalee: "Signalée",
    ariaSignalee: "Question signalée — cliquer pour retirer",
    ariaSignaler: "Signaler cette question",
    titreSignalee: "Signalée : tu pourras dire pourquoi à la fin de la partie.",
    titreSignaler: "Signaler cette question — une erreur, une ambiguïté, une faute",
    annonces: {
      retire: "Signalement retiré.",
      partie: "🚩 Question signalée — tu diras pourquoi à la fin de la partie.",
      recap: "🚩 Question signalée — dis pourquoi dans la fenêtre des signalements.",
    },
    titreDeLaListe: (n: number) => `🚩 Tes signalements (${n})`,
    merci: "Merci ! C'est transmis à l'équipe.",
    invite: "Dis-nous ce qui ne va pas : on relit chaque question signalée.",
    inviteLongue:
      "Dis-nous ce qui ne va pas : on relit chaque question signalée. Sans raison, le signalement n'est pas transmis.",
    /** Sous un champ trop court (RAISON_MIN, lib/signalements/regles.ts). */
    encore: (n: number) => (n > 1 ? `Encore ${n} caractères pour que ce signalement parte.` : "Encore 1 caractère pour que ce signalement parte."),
    motifsAria: "Motifs",
    /** Les motifs en un clic, par code (lib/signalements/regles.ts) ; le texte choisi entre dans la raison. */
    motifs: {
      fausse: "La réponse est fausse",
      ambigue: "La question est ambiguë",
      faute: "Il y a une faute",
      plusieurs: "Plusieurs réponses conviennent",
      blessant: "Le contenu est blessant ou stéréotypé",
    },
    pourquoiAria: (enonce: string) => `Pourquoi signaler : ${enonce}`,
    pourquoi: "Pourquoi ? Si la réponse est fausse, laquelle est juste ?",
    envoyer: "Envoyer",
    envoi: "Envoi…",
    plusTard: "Plus tard",
    /** Un signalement à la fois : « 1 sur 3 » au-dessus de la question. */
    position: (i: number, n: number) => `${i} sur ${n}`,
    envoye: "Signalement envoyé !",
    envoyeDetail: "Merci : on relira cette question.",
    auSuivant: (n: number) => `Au suivant… il en reste ${n}.`,
    dernier: "C'était le dernier. Merci pour ton aide !",
    continuer: "Continuer",
    /** Au suivant sans rien envoyer : une raison est exigée, on ne doit pas rester bloqué sur une question. */
    passer: "Passer ›",
  },
  /** Les panneaux du bilan des statistiques (components/quiz/bilan-panels.tsx). */
  bilan: {
    toutesMatieres: "Toutes matières",
    plusieursMatieres: "Plusieurs matières",
    pointsParQuestion: "Points par question",
    surQuestions: (n: number) =>
      `sur ${pluriel("fr", n, { one: "# question jouée", other: "# questions jouées" })}`,
    tendance: "sur tes dix dernières parties",
    tendanceContre: "contre les dix précédentes",
    ventilation: {
      titre: "D'où viennent tes points",
      intro:
        "Toutes parties confondues. C'est le barème vu de loin : ce que tes annonces te rapportent vraiment, et ce que l'hésitation te reprend.",
      base: "base",
      bonnesReponses: "bonnes réponses",
      annonces: "annonces",
      vitesse: "vitesse",
      series: "séries",
      tempsPerdu: "temps perdu",
      total: "total",
    },
    parMatiere: {
      titre: "Ce que chaque matière rapporte",
      intro:
        "Par question, et non par partie : c'est la seule façon de comparer une matière jouée deux fois à une jouée trente fois.",
      laPlusCouteuse: "La plus coûteuse :",
      /** `n` : la valeur telle qu'affichée, à une décimale. */
      aLaQuestion: (valeur: string, n: number) =>
        `, à ${valeur} ${pluriel("fr", n, { one: "point", other: "points" }, { minimumFractionDigits: 1 })} la question`,
      annoncesPerdent: (n: number) =>
        ` — et tes annonces y perdent ${pluriel("fr", n, { one: "# point", other: "# points" })}.`,
    },
    calibration: {
      titre: "Ce que tu annonces, matière par matière",
      intro:
        "La part de bonnes réponses derrière chaque niveau de certitude. C'est le croisement que la calibration globale ne montre pas : on peut être juste en moyenne et s'avancer bien trop sur un seul sujet.",
      matiere: "matière",
      surTotal: (justes: number, total: number) => `${justes} sur ${total}`,
      pourcent: (n: number) => `${n} %`,
    },
  },
  multi: multiFr,
  royale: royaleFr,
  options: optionsFr,
  pages: pagesFr,
  collection: collectionFr,
};

export type Dictionnaire = typeof fr;
