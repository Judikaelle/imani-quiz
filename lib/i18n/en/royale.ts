/** La branche « royale » du dictionnaire anglais — voir lib/i18n/en.ts. */
import { pluriel } from "../pluriel";
import type { Traduction } from "../types";

/** 1st, 2nd, 3rd, 4th… */
const ordinal = (n: number) => {
  const suffixes: Record<string, string> = { one: "st", two: "nd", few: "rd" };
  return `${n}${suffixes[new Intl.PluralRules("en", { type: "ordinal" }).select(n)] ?? "th"}`;
};

export const royale: NonNullable<Traduction["royale"]> = {
  jauge: {
    enLice: (n: number) => `${n} still in`,
    ilTeReste: (n: number) => pluriel("en", n, { one: "You have # life left", other: "You have # lives left" }),
    spectacle: "watching",
  },
  figures: {
    emotesAria: "Your emotes (E key)",
    emotesTitre: "Your emotes — E, or 1 to 0 for a reaction",
    etats: {
      parti: "left",
      tombe: "is out",
      spectateur: "watching",
      blesse: "loses a life",
      enJeu: "still in",
    },
    toi: "you",
    premiereMoitie: "The players, first half",
    secondeMoitie: "The players, second half",
    bande: "The players",
    sorties: "Out",
    sortiesListe: "The players who are out",
  },
  salle: {
    cEstFini: "It's over",
    onCompte: "Counting who's left…",
    aQuitte: "You left this royale.",
    arretee: "This royale has ended.",
    nouvelle: "New royale",
    salon: "Lobby",
    titre: "Battle Royale",
    accroche: (n: number) => `Up to ${n} at the table. A mistake costs a life, and so does silence. Last one standing wins.`,
    viesNom: "Lives",
    viesEtiquette: "Starting lives",
    viesNote: "at the start, for everyone",
    tempsNote: "to answer, once the question is read",
    matieres: "Subjects",
    lancer: "Start the royale",
    lancerQuoi: "the royale",
    regle: "A mistake costs a life, and so does silence. At zero lives you stay at the table: watching the rest is part of the game.",
  },
  fin: {
    victoire: "Victory!",
    finDeLaRoyale: "End of the royale",
    personne: "Nobody is left standing.",
    resteDebout: (nom: string) => `${nom} is still standing.`,
    exAequo: (n: number) => `${n} tied, out on the same question.`,
    enTete: (n: number) => `You stay in the lead out of ${n}.`,
    tuFinis: (rang: number, n: number) => `You finish ${ordinal(rang)} out of ${n}.`,
    classement: "Royale ranking",
    rang: "Rank",
    pseudo: "Nickname",
    fin: "Result",
    aQuitte: "Left",
    debout: "Standing",
    horsJeu: "Out",
    question: (n: number) => `Question ${n}`,
  },
  trappe: {
    question: (n: number) => `Question ${n}`,
    quiAChoisi: "Who picked what?",
    clac: "Clack!",
    bonneReponse: "And the right answer is…",
    toi: "you",
    psst: "psst…",
    souvenir: "To remember it",
    publicite: "Ad",
    slogan: (i: number) =>
      [
        "The soda that can't pick between two bubbles.",
        "Best drunk with confidence.",
        "Contains no right answers.",
        "Refreshing even after the trapdoor.",
      ][i % 4],
    pile: "TAILS",
    face: "HEADS",
    generiquePartie: "A game by Pierre and Tony",
    generiqueQuestions: "Questions: Hyphe",
    generiqueTrappes: "Trapdoors: real wood",
    generiqueBoule: "No ball was harmed during filming",
    generiqueFin: "The End",
  },
  annonce: {
    tuSors: "You're out. You can stay and watch the rest.",
    bonne: (enLice: number) => `Right answer. ${enLice} still in.`,
    perdu: (vies: number) => `You lose a life. ${vies} left.`,
    laBonneReponse: (solution: string) => `The right answer: ${solution}`,
    leSavaisTu: (info: string) => `Did you know? ${info}`,
    pourSEnSouvenir: (astuce: string) => `To remember it: ${astuce}`,
  },
};
