/** La branche « royale » du dictionnaire français — voir lib/i18n/fr.ts. */
import { pluriel } from "../pluriel";

export const royale = {
  /** La jauge du mode : combien en lice, et mes vies. */
  jauge: {
    enLice: (n: number) => `${n} en lice`,
    ilTeReste: (n: number) => pluriel("fr", n, { one: "Il te reste # vie", other: "Il te reste # vies" }),
    spectacle: "spectacle",
  },
  /** Les colonnes de figures. */
  figures: {
    emotesAria: "Tes emotes (touche E)",
    emotesTitre: "Tes emotes — E, ou 1 à 0 pour une réaction",
    etats: {
      parti: "a quitté",
      tombe: "sort du jeu",
      spectateur: "regarde",
      blesse: "perd une vie",
      enJeu: "en lice",
    },
    toi: "toi",
    premiereMoitie: "Les figures, première moitié",
    secondeMoitie: "Les figures, seconde moitié",
    bande: "Les figures",
    sorties: "Sorties",
    sortiesListe: "Les figures sorties du jeu",
  },
  /** La salle : l'attente, le salon, le décompte. */
  salle: {
    cEstFini: "C'est fini",
    onCompte: "On compte qui reste…",
    aQuitte: "Tu as quitté cette royale.",
    arretee: "Cette royale s'est arrêtée.",
    nouvelle: "Nouvelle royale",
    salon: "Salon",
    titre: "Battle Royale",
    accroche: (n: number) => `Jusqu’à ${n} à table. Une erreur coûte une vie, le silence aussi. Qui reste debout gagne.`,
    viesNom: "Vies",
    viesEtiquette: "Vies au départ",
    viesNote: "au départ, pour tout le monde",
    tempsNote: "pour répondre, une fois l’énoncé lu",
    matieres: "Matières",
    lancer: "Lancer la royale",
    lancerQuoi: "la royale",
    regle: "Une erreur coûte une vie, le silence aussi. À zéro vie on reste à table : regarder la suite fait partie du jeu.",
  },
  /** La fin : le couronnement et le classement. */
  fin: {
    victoire: "Victoire !",
    finDeLaRoyale: "Fin de la royale",
    personne: "Personne ne reste debout.",
    resteDebout: (nom: string) => `${nom} reste debout.`,
    exAequo: (n: number) => `${n} ex aequo, sortie à la même question.`,
    enTete: (n: number) => `Tu restes en tête sur ${n}.`,
    tuFinis: (rang: number, n: number) => `Tu finis ${rang}ᵉ sur ${n}.`,
    classement: "Classement de la royale",
    rang: "Rang",
    pseudo: "Pseudo",
    fin: "Fin",
    aQuitte: "A quitté",
    debout: "Debout",
    horsJeu: "Hors jeu",
    question: (n: number) => `Question ${n}`,
  },
  /** La trappe : la scène qui dit la bonne réponse. */
  trappe: {
    question: (n: number) => `Question ${n}`,
    quiAChoisi: "Qui a choisi quoi ?",
    clac: "Clac !",
    bonneReponse: "Et la bonne réponse est…",
    toi: "toi",
    psst: "psst…",
    souvenir: "Pour s'en souvenir",
    publicite: "Publicité",
    slogan: (i: number) =>
      [
        "Le soda qui hésite entre deux bulles.",
        "À boire avec certitude.",
        "Ne contient aucune bonne réponse.",
        "Rafraîchit même après la trappe.",
      ][i % 4],
    pile: "PILE",
    face: "FACE",
    generiquePartie: "Une partie de Pierre et Tony",
    generiqueQuestions: "Questions : Hyphe",
    generiqueTrappes: "Trappes : bois véritable",
    generiqueBoule: "Aucune boule n'a été blessée pendant le tournage",
    generiqueFin: "Fin",
  },
  /** Ce que la région vivante dit d'un tour fermé. */
  annonce: {
    tuSors: "Tu sors du jeu. Tu peux rester regarder la suite.",
    bonne: (enLice: number) => `Bonne réponse. Il reste ${enLice} en lice.`,
    perdu: (vies: number) => `Tu perds une vie. Il t'en reste ${vies}.`,
    laBonneReponse: (solution: string) => `La bonne réponse : ${solution}`,
    leSavaisTu: (info: string) => `Le savais-tu ? ${info}`,
    pourSEnSouvenir: (astuce: string) => `Pour s'en souvenir : ${astuce}`,
  },
};
