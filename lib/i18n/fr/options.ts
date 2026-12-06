/** La branche « options » du dictionnaire français — voir lib/i18n/fr.ts. */
import { pluriel } from "../pluriel";

export const options = {
  titre: "Options",
  aide: "Réglages gardés sur cet appareil.",
  groupeDesRubriques: "Rubriques des options",
  /** Le nom de chaque rubrique, et ce qu'elle contient (lib/options/rubriques.ts). */
  rubriques: {
    audio: { label: "Audio", quoi: "musique · bruitages" },
    accessibilite: { label: "Accessibilité", quoi: "texte · police · mouvement · lecture" },
    apparence: { label: "Apparence", quoi: "fond · couleurs · décor" },
    animations: { label: "Animations", quoi: "saignée" },
    affichage: { label: "Affichage", quoi: "plein écran · langue · arrivée" },
    manette: { label: "Manette", quoi: "boutons · diagnostic" },
    clavier: { label: "Clavier", quoi: "raccourcis" },
    profil: { label: "Profil", quoi: "figure · compte" },
  },
  audio: {
    titre: "Son",
    musique: "Musique",
    bruitages: "Bruitages",
    bruitagesAide: "Les sons du jeu : réponses, décompte, verdict.",
    volumeBruitages: "Volume des bruitages",
  },
  affichage: {
    pleinEcran: "Plein écran",
    pleinEcranAide: "Masque le navigateur. F11 fait la même chose de son côté, sans que la page le sache.",
    masquerCode: "Masquer le code du salon",
    masquerCodeAide: "Pour diffuser sa partie : le code reste copiable, mais n'est plus lisible à l'écran.",
    masquerEmotes: "Masquer les emotes des autres",
    masquerEmotesAide: "Les réactions des autres ne s'affichent plus, ni ne sonnent. Les tiennes, si.",
  },
  accessibilite: {
    titre: "Accessibilité",
    police: "Police du texte",
    policeAide: "Les titres gardent la leur ; tout le reste change à l'instant.",
    /** Chaque police, montrée dans ses propres lettres (lib/apparence.ts, POLICES). */
    polices: {
      origine: { nom: "D'origine", quoi: "Geist, la police du jeu." },
      lisible: { nom: "Atkinson Hyperlegible", quoi: "Dessinée pour la basse vision : I, l et 1 ne se confondent plus." },
      luciole: { nom: "Luciole", quoi: "Dessinée en France pour les personnes malvoyantes, accents compris." },
    },
    enonceEntier: "Énoncé affiché d'un coup",
    enonceEntierAide: "La question paraît entière au lieu de s'écrire lettre à lettre. Le temps laissé pour la lire ne change pas.",
    sansLimite: "Besoin de plus de temps ? À l'Entraînement, le temps de réponse peut être « Sans limite » : la question attend ta réponse.",
    page: "Tout ce que le jeu fait pour l'accessibilité",
  },
  tailleDuTexte: {
    titre: "Taille du texte",
    aide: "Tout le jeu grandit avec elle, sans toucher au zoom du navigateur.",
  },
  manette: {
    titre: "Manette",
    aide: "Branchée, elle prend la main sans réglage.",
    nonDetectee:
      "Manette non détectée ? Clique une fois dans la fenêtre, puis appuie sur un bouton : les navigateurs n'en révèlent l'existence qu'à ce moment-là. Inutile de la débrancher.",
    /** Ce que fait chaque bouton, tel que lib/gamepad/lecture.ts les lit. */
    boutons: {
      croix: { touche: "Croix directionnelle", action: "Se déplacer" },
      a: { touche: "A", action: "Valider, ou entrer dans un réglage" },
      reglage: { touche: "◀ ▶ en réglage", action: "Changer la valeur" },
      b: { touche: "B", action: "Retour, ou sortir du réglage" },
      start: { touche: "Start", action: "Menu de pause" },
    },
    /** Le bandeau de la manette (components/gamepad/gamepad-navigator.tsx). */
    detectee: "Manette détectée — mode manette actif",
    deconnectee: "Manette déconnectée",
    valider: "Valider",
    retour: "Retour",
  },
  clavier: {
    titre: "Clavier",
    aide: "Tout le jeu se joue sans la souris.",
    touches: {
      tab: { touche: "Tab · Maj+Tab", action: "Passer d'un élément au suivant" },
      entree: { touche: "Entrée", action: "Valider" },
      espace: { touche: "Espace", action: "Avancer le projecteur d'un temps" },
      fleches: { touche: "◀ ▶", action: "Changer la valeur d'un réglage" },
      debutFin: { touche: "Début · Fin", action: "Valeur minimale ou maximale" },
      echap: { touche: "Échap", action: "Menu de pause, ou fermer une fenêtre" },
    },
  },
  profil: {
    titre: "Compte",
    saFigure: "Ta figure",
    demo: "Compte de démonstration",
    personnel: "Compte personnel",
    modifierMaFigure: "Modifier ma figure",
  },
  deconnexion: {
    bouton: "🚪 Se déconnecter",
    titre: "Se déconnecter ?",
    note: "Pour revenir, il faudra taper ton identifiant et ton mot de passe — au clavier.",
    annuler: "Annuler",
    confirmer: "Se déconnecter",
  },
  apparence: {
    titre: "Apparence",
    fond: "Fond",
    sombres: "Sombres",
    clairs: "Clairs",
    fondsSombres: "Fonds sombres",
    fondsClairs: "Fonds clairs",
    touche: "Touche de couleur",
    toucheAide:
      "Elle colore les titres, les choix et le décor. Les couleurs de chaque place à table et du verdict, elles, ne changent pas : elles doivent dire la même chose sur tous les écrans.",
    decor: "Décor en arrière-plan",
  },
  /** Le nom de chaque fond (lib/apparence.ts, FONDS). */
  fonds: {
    bonbon: "Bonbon nuit",
    minuit: "Minuit",
    reglisse: "Réglisse",
    foret: "Forêt",
    cacao: "Cacao",
    ardoise: "Ardoise",
    framboise: "Framboise",
    guimauve: "Guimauve",
    papier: "Papier",
    ciel: "Ciel",
  },
  /** Le nom de chaque touche de couleur (TOUCHES). */
  touches: {
    bonbon: "Or et violet",
    agrume: "Agrume",
    fraise: "Fraise et ciel",
    menthe: "Menthe et citron",
    lagon: "Lagon",
    lilas: "Lilas et pêche",
    corail: "Corail et jade",
    trans: "Fierté trans",
    bi: "Fierté bi",
    pan: "Fierté pan",
    lesbienne: "Fierté lesbienne",
    nonbinaire: "Fierté non-binaire",
    ace: "Fierté ace",
  },
  /** Le nom de chaque décor (DECORS). */
  decors: {
    friandises: "Friandises",
    savoirs: "Savoirs",
    espace: "Espace",
    jardin: "Jardin",
    jeux: "Salle de jeux",
    ocean: "Océan",
    fierte: "Fierté",
    aucun: "Aucun",
  },
  animations: {
    titre: "Animations",
    reduire: "Réduire les animations",
    reduireSysteme: "Ton système le demande déjà : elles sont réduites, que ce soit coché ou non.",
    reduireAide: "Les transitions, les envols et la frappe lettre à lettre s’arrêtent ; tout s’affiche à sa place.",
    saignee: "Saignée",
    saigneeAide:
      "Passé le chrono, la question reste ouverte et le score saigne : un tic toutes les 3 s. Ce qui la montre, en plus de la phrase qui la chiffre.",
    apercuDuel: "Duel · Multijoueur",
    apercuEntrainement: "Entraînement",
    pts: "pts",
    ontValide: "2 sur 3 ont validé",
    questionDApercu: "Combien de cœurs a une pieuvre ?",
    phraseDeSaignee: (cumul: number) =>
      `Temps écoulé, mais la question reste ouverte — −${cumul} ${pluriel("fr", cumul, { one: "pt", other: "pts" })} pour l’instant.`,
  },
  /** Le nom de chaque saignée, et ce qu'elle montre (lib/animations.ts, SAIGNEES). */
  saignees: {
    recommandee: {
      nom: "Recommandée",
      quoi: "Le compteur et la vignette en Duel et en Multijoueur ; les pièces à l’Entraînement, où le score est à l’écran.",
    },
    "compteur-vignette": {
      nom: "Compteur + vignette",
      quoi: "Le compteur dit combien et quand, la vignette dit que ça continue — partout.",
    },
    compteur: { nom: "Le compteur", quoi: "Un badge rouge porte la perte ; son anneau se remplit jusqu’au tic suivant." },
    vignette: { nom: "La vignette", quoi: "Les bords de l’écran rougissent et se resserrent, avec un battement à chaque tic." },
    barre: { nom: "La barre qui saigne", quoi: "La barre du chrono se remplit de rouge sombre, et chaque tic en détache une goutte." },
    pieces: { nom: "Les pièces", quoi: "Les points s’envolent du score, pièce par pièce. Là où le score est caché, le compteur." },
    texte: { nom: "Texte seul", quoi: "La phrase sous les propositions, sans rien qui bouge." },
  },
  arrivee: {
    titre: "Animation d'arrivée",
    aide: "Comment les titres, les boutons et les cartes arrivent à l'écran.",
    apercu: "Aperçu",
    rejouer: "Rejouer",
  },
  /** Le nom de chaque arrivée, et ce qu'elle fait (lib/arrivee.ts, ARRIVEES). */
  arrivees: {
    pose: { nom: "Posé", quoi: "Un peu grand et penché, puis plaqué à sa place, comme un sticker pressé du pouce." },
    fondu: { nom: "Fondu montant", quoi: "Il apparaît en montant de quelques pixels." },
    glisse: { nom: "Glissé", quoi: "Il glisse depuis la gauche et s'arrête net." },
    zoom: { nom: "Zoom doux", quoi: "Il grandit un peu en apparaissant." },
    tampon: { nom: "Coup de tampon", quoi: "Il tombe de haut, penché, et s'écrase à plat d'un coup." },
    bascule: { nom: "Bascule", quoi: "Il pivote depuis le côté, comme une carte qu'on pose." },
    aucune: { nom: "Aucune", quoi: "Tout est là, tout de suite." },
  },
  diagnostic: {
    titre: "Diagnostic",
    api: "API manette :",
    presente: "présente",
    absente: "absente",
    fenetre: "fenêtre au premier plan :",
    oui: "oui",
    non: "non",
    connexions: "connexions annoncées :",
    chercher: "Chercher la manette",
    trouvees: (n: number) => `${n} manette(s) au moment du clic`,
    aucune:
      "Aucune manette vue par le navigateur. Clique dans la fenêtre, puis appuie sur un bouton : c'est ce geste qui la révèle. Si rien n'apparaît, le blocage est dans le navigateur et non dans le jeu.",
    linux:
      "Sous Linux, avec un navigateur dérivé de Firefox installé en Flatpak : il lui faut l'accès à udev, sans quoi il ne trouve aucune manette tant qu'on ne la rebranche pas. En terminal :",
    nonStandard: "(non standard)",
    ligne: (index: number, mapping: string, boutons: number, axes: number) =>
      `#${index} · ${mapping} · ${boutons} boutons · ${axes} axes`,
    enfonces: "enfoncés :",
    direction: "direction lue :",
    axes: "axes :",
  },
  calibration: {
    titre: "Calibration",
    question: "Quand tu annonces « J'y crois », tu as raison combien de fois en vrai ?",
    reponses: (n: number) => pluriel("fr", n, { one: "# réponse", other: "# réponses" }),
    alerte:
      "⚠ Ta confiance ne prédit pas bien ta réussite en ce moment — annoncer « J'y crois » n'améliore presque pas tes chances par rapport à « Pas trop ».",
  },
};
