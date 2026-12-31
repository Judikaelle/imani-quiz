/** La branche « collection » du dictionnaire français — voir lib/i18n/fr.ts. */
import { pluriel } from "../pluriel";

/** « 1er », « 2e » : le rang comme il se dit. */
const rang = (n: number) => (n === 1 ? "1er" : `${n}e`);

export const collection = {
  historique: {
    titre: "Historique",
    sousTitre: "Tout ce que tu as joué, et ce que ça dit de toi.",
    /** Le nom de la barre d'onglets, pour les lecteurs d'écran. */
    navigation: "Historique",
    onglets: {
      parties: "Parties",
      statistiques: "Statistiques",
      questions: "Questions",
    },
    /** Lu après le nombre d'erreurs encore à revoir, sur l'onglet Questions. */
    aRevoir: "à revoir",
  },
  parties: {
    /** Le titre, pour les lecteurs d'écran. */
    titre: "Parties",
    vide: "Rien encore. Ta première partie ouvrira cet historique.",
    filtrer: "Filtrer les parties",
    tout: "Tout",
    aujourdhui: "Aujourd’hui",
    hier: "Hier",
    modes: {
      multi: "Multijoueur",
      playoffs: "Playoffs",
      royale: "Battle Royale",
      entrainement: "Entraînement",
      duel: "Anciens duels",
    },
    intitules: {
      multi: (joueurs: number) => `Multijoueur à ${joueurs}`,
      royale: (joueurs: number) => `Battle Royale à ${joueurs}`,
      playoffs: (bo: number, adversaire: string) => `Playoffs BO${bo} contre ${adversaire}`,
      playoffsTable: (bo: number, joueurs: number) => `Playoffs BO${bo} à ${joueurs}`,
      duel: (adversaire: string | null) => `Duel contre ${adversaire ?? "Adversaire inconnu"}`,
      entrainement: "Entraînement",
    },
    manches: "Une matière par manche",
    seance: (nom: string, questions: number) => `${nom} · ${pluriel("fr", questions, { one: "# question", other: "# questions" })}`,
    rang: (n: number, sur: number) => `${rang(n)} sur ${sur}`,
    score: (moi: number, autre: number) => `${moi}–${autre}`,
    /** Le mot d'une issue, devant le score d'un duel ou d'un match. */
    issues: { victoire: "Victoire", defaite: "Défaite", nul: "Égalité" },
    seanceFinie: (justes: number, repondues: number) => `${justes} sur ${repondues}`,
    aReprendre: "À reprendre",
  },
  statistiques: {
    titre: "Statistiques",
    intro: "Toutes les parties terminées : Multijoueur, Playoffs, Battle Royale, et les anciens duels.",
    vide: "Aucune partie terminée pour l'instant.",
    victoires: "Victoires",
    defaites: "Défaites",
    nuls: "Nuls",
    serieEnCours: (issue: "victoire" | "defaite", n: number) =>
      `🔥 Série en cours : ${
        issue === "victoire"
          ? pluriel("fr", n, { one: "# victoire", other: "# victoires" })
          : pluriel("fr", n, { one: "# défaite", other: "# défaites" })
      } d'affilée`,
    meilleureSerie: (n: number) => `Meilleure série de victoires : ${n}`,
    parTheme: "Par thème",
    /** Le bilan d'une matière : victoires, défaites, et nuls s'il y en a. */
    bilanParTheme: (victoires: number, defaites: number, nuls: number) =>
      `${victoires}V · ${defaites}D${nuls > 0 ? ` · ${nuls}N` : ""}`,
  },
  questions: {
    titre: "Questions",
    intro: "Toutes les questions déjà tombées, et de quoi les retenir.",
    filtres: {
      toutes: "Toutes",
      ratees: "Mes erreurs",
      "a-revoir": "À revoir",
      repetees: "Répétées",
      assurees: "Annoncées haut",
    },
    vide: "Aucune question pour l'instant. Joue une partie : chaque question rencontrée viendra se ranger ici, avec de quoi la retenir.",
    chercher: "Chercher une question",
    chercherPlaceholder: "Chercher une question…",
    onPrepare: "On prépare…",
    rejouer: (n: number) => `🎯 Rejouer ${n > 1 ? "ces questions" : "cette question"}`,
    ratee: (n: number) => `ratée ${n} fois`,
    assureeIndice: "Annoncée haut : une croyance fausse, pas un trou",
    rattrapee: "✓ rattrapée",
    laBonne: "La bonne",
    taDerniereReponse: "Ta dernière réponse",
    tonErreurDAvant: "Ton erreur d'avant",
    pourquoiFaux: (choix: string) => `Pourquoi « ${choix} » était faux :`,
    /** Une réponse du corpus, entre guillemets. */
    citer: (texte: string) => `« ${texte} »`,
    vue: (n: number) => (n > 1 ? `vue ${n} fois` : "vue une fois"),
    ratees: (n: number) => (n > 0 ? `, ratée ${n === 1 ? "une fois" : `${n} fois`}` : ", jamais ratée"),
    derniereFois: "dernière fois le",
    aucuneCorrespondance: "Aucune question ne correspond à ta recherche.",
    rienDansCeFiltre: "Rien dans ce filtre — ce qui est plutôt une bonne nouvelle.",
  },
  /**
   * Les autocollants, gardés en base sous leur titre français : ce titre est la
   * clé de sa traduction. Un titre absent d'ici reste en français.
   */
  catalogue: {
    "Envers et contre tous": {
      titre: "Envers et contre tous",
      sous: "La seule bonne réponse",
      comment: "Être la seule personne à trouver, quand on est trois ou plus à table.",
    },
    Éclair: {
      titre: "Éclair",
      sous: "La plus vive des bonnes réponses",
      comment: "Prendre le point de vitesse : la plus rapide des bonnes réponses.",
    },
    "Joli coup": {
      titre: "Joli coup",
      sous: "Le meilleur score de la question",
      comment: "Marquer le plus sur une question où rien d'autre ne s'est passé.",
    },
    "Nouveau leader": { titre: "Nouveau leader", sous: "La tête change de mains", comment: "Prendre seul la tête du classement." },
    Remontada: { titre: "Remontada", sous: "Deux places d'un coup", comment: "Gagner deux places ou plus au classement sur une seule question." },
    "Carton plein": { titre: "Carton plein", sous: "Tout le monde a bon", comment: "Toute la table trouve, à deux ou plus." },
    Hécatombe: { titre: "Hécatombe", sous: "Personne ne l'a eue", comment: "Personne à table ne trouve." },
    "Le troupeau": {
      titre: "Le troupeau",
      sous: "Au même endroit, à tort",
      comment: "Se tromper avec la majorité, sur la même mauvaise réponse.",
    },
    "Pari perdu": {
      titre: "Pari perdu",
      sous: "Tout misé, et raté",
      comment: "Se tromper en ayant annoncé « J'y crois » ou « Les yeux fermés ».",
    },
    Dégringolade: {
      titre: "Dégringolade",
      sous: "Deux places d'un coup",
      comment: "Perdre deux places ou plus au classement sur une seule question.",
    },
  },
  succes: {
    "premier-shiny": { nom: "Premier shiny", description: "Un autocollant shiny, n'importe lequel." },
    "les-dix": { nom: "Les dix", description: "Chaque autocollant au moins une fois." },
    "page-complete": { nom: "Page complète", description: "Un autocollant dans ses quatre raretés." },
    "seul-contre-tous": { nom: "Contre vents et marées", description: "Dix « Envers et contre tous »." },
    "plus-vif": { nom: "Plus vif que l'éclair", description: "Vingt-cinq « Éclair »." },
    "toutes-les-gaffes": { nom: "Toutes les gaffes", description: "Pari perdu et Dégringolade, une fois chacun." },
  },
  stickers: {
    decoller: (libelle: string) => `${libelle} — cliquer pour décoller`,
    exemplaires: (libelle: string, n: number) => `${libelle}, ${n} exemplaires`,
    dansLaPile: (n: number) => `${n} autocollants dans la pile`,
  },
  figure: {
    categories: {
      couleur: "Couleur",
      forme: "Forme",
      yeux: "Yeux",
      bouche: "Bouche",
      coiffe: "Coiffe",
      accessoire: "Accessoire",
      badge: "Badge",
    },
    options: {
      couleur: {
        ff5fa8: "Rose",
        ff5a63: "Rouge",
        ff8f6b: "Corail",
        ff9a3d: "Orange",
        ffc63d: "Or",
        "9be15d": "Pomme",
        "2ee6c8": "Menthe",
        "1fb8de": "Cyan",
        "6d8bff": "Bleu",
        a46bff: "Violet",
        f7a1ff: "Orchidée",
        e8dcff: "Lavande",
        fff1d6: "Crème",
        "3b4466": "Nuit",
      },
      forme: { rond: "Rond", oeuf: "Œuf", goutte: "Goutte", pave: "Pavé", fantome: "Fantôme", nuage: "Nuage", etoile: "Étoile", bonbon: "Bonbon" },
      yeux: { ronds: "Ronds", points: "Points", tarte: "Tarte", manga: "Manga", chat: "Chat", cyclope: "Cyclope", paupieres: "Paupières", etoiles: "Étoiles" },
      bouche: { sourire: "Sourire", rire: "Rire", lapin: "Lapin", oh: "Oh !", chat: "Chat", langue: "Langue", crocs: "Crocs", moue: "Moue" },
      coiffe: {
        aucune: "Aucune",
        couronne: "Couronne",
        haut: "Haut-de-forme",
        casquette: "Casquette",
        bonnet: "Bonnet",
        beret: "Béret",
        cornes: "Cornes",
        helice: "Hélice",
      },
      accessoire: {
        aucun: "Aucun",
        lunettes: "Lunettes",
        soleil: "Solaires",
        monocle: "Monocle",
        moustache: "Moustache",
        noeud: "Nœud",
        echarpe: "Écharpe",
        rousseur: "Rousseur",
        boucles: "Boucles d'oreilles",
        paillettes: "Paillettes",
        maquillage: "Maquillage",
      },
      badge: {
        aucun: "Aucun",
        arcenciel: "Arc-en-ciel",
        trans: "Trans",
        bi: "Bisexuel",
        pan: "Pansexuel",
        lesbien: "Lesbien",
        nonbinaire: "Non-binaire",
        ace: "Asexuel",
        intersexe: "Intersexe",
      },
    },
    /** La figure dite en mots, pour un lecteur d'écran ; les noms arrivent tels que la liste les écrit. */
    description: (forme: string, couleur: string, coiffe: string | null, accessoire: string | null, badge: string | null) =>
      `${forme} ${couleur.toLowerCase()}${coiffe ? `, ${coiffe.toLowerCase()}` : ""}${accessoire ? `, ${accessoire.toLowerCase()}` : ""}${badge ? `, drapeau ${badge.toLowerCase()}` : ""}`,
  },
  atelier: {
    titre: "Ta figure",
    aide: "Ce que les autres voient de toi, du salon jusqu'à la trappe.",
    ouvrir: "Ta figure : ouvrir l'atelier",
    fermerLAtelier: "Fermer l'atelier",
    fermer: "Fermer",
    auHasardFait: "Nouvelle figure tirée au hasard.",
    pasGardee: "La figure n'a pas pu être gardée. Réessaie dans un instant.",
    ceQuOnRegle: "Ce qu'on règle",
    auHasard: "Au hasard",
    annuler: "Annuler",
    garder: "Garder cette figure",
    categorie: "catégorie",
    choisir: "choisir",
    aideClavier: "les flèches pour parcourir, un clic à côté pour fermer",
    /** Les touches dessinées dans l'atelier : celles de la manette, puis du clavier. */
    touches: { y: "Y", b: "B", a: "A", lb: "LB", rb: "RB", start: "Start", r: "R", q: "Q", e: "E", echap: "Échap", entree: "Entrée" },
    quitter: {
      titre: "Quitter sans garder\u00a0?",
      note: "Tu as changé ta figure sans la garder. En quittant, tu retrouves celle d'avant.",
      continuer: "Continuer à la modifier",
      garderEtFermer: "Garder et fermer",
      quitter: "Quitter sans garder",
    },
  },
  emotes: {
    menu: "Tes emotes",
    recentes: "Récentes",
    reactions: "Réactions",
    touches: "touches 1 à 0",
    phrases: "Phrases",
    touche: (nom: string, touche: string) => `${nom}, touche ${touche}`,
    /** Les réactions, par emoji : ce que lisent les lecteurs d'écran. */
    noms: {
      "🎉": "Fête",
      "😂": "Mort de rire",
      "🔥": "En feu",
      "😱": "Panique",
      "😎": "Trop facile",
      "🤔": "Hmm",
      "👏": "Bravo",
      "🙈": "Je ne regarde pas",
      "😭": "Larmes",
      GG: "Good game",
    },
    /** Les phrases, par texte tel qu'écrit en base : le texte français sert de clé. */
    texte: {
      "Bravo !": "Bravo !",
      "Bien joué !": "Bien joué !",
      "Je le savais !": "Je le savais !",
      "Hmm…": "Hmm…",
      "Allez !": "Allez !",
      "Ouf !": "Ouf !",
      "Oups…": "Oups…",
      "Trop dur": "Trop dur",
      "Facile !": "Facile !",
    },
  },
};
