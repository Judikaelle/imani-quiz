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
  },
  /** Rangée par slug (`cg-histoire`) ; vide en français, qui vient de la base. */
  matieres: {} as Record<string, string>,
  langue: {
    titre: "Langue",
    aide: "La langue de l'interface. Les questions restent en français pour l'instant.",
  },
  meta: {
    titre: "Tricky Quiz",
    description: "Quiz à plusieurs, en temps réel",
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
    },
  },
  menu: {
    bienvenue: (pseudo: string) => `Bienvenue, ${pseudo}`,
    nomCourt: "Tricky",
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
      debug: "Debug",
      connexion: "Connexion",
      salonMatchMulti: "Salon des Playoffs à plusieurs",
      salleMulti: "Partie à plusieurs",
      salleRoyale: "Partie de Battle Royale",
      seanceSolo: "Séance d'entraînement",
      bilan: "Bilan de la séance",
      ailleurs: "Tricky Quiz",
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
    studio: "La singerie grecque",
    version: (v: string) => `· v${v}`,
  },
  erreur: {
    surtitre: "Aïe",
    titre: "Ça a cassé",
    explication:
      "Quelque chose n'a pas tenu de notre côté. L'incident est remonté ; rien de ce que tu as joué n'est perdu.",
    reessayer: "Réessayer",
    reference: "réf.",
    demarrage: "Tricky Quiz n'a pas pu démarrer",
    incidentRemonte: "L'incident est remonté. Un rechargement suffit le plus souvent.",
    recharger: "Recharger",
    introuvable: "Cette adresse ne mène nulle part. Elle a peut-être existé, ou t'est fermée.",
  },
};

export type Dictionnaire = typeof fr;
