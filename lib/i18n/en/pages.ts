/** La branche « pages » du dictionnaire anglais — voir lib/i18n/en.ts. */
import type { Traduction } from "../types";

export const pages: NonNullable<Traduction["pages"]> = {
  aPropos: {
    titre: "About",
    accroche: "Tricky Quiz is an open-source project, made for fun and for learning.",
    raisons: {
      amuser: {
        titre: "For fun",
        texte:
          "A quiz where you bet on your own certainty: knowing is good; knowing what you know is the whole game. For two, for eight, or for fifty.",
      },
      apprendre: {
        titre: "For learning",
        texte:
          "Every screen is an excuse to learn something: real time, animation, accessibility, testing. And every question, an excuse to remember.",
      },
      ouvert: {
        titre: "Open source",
        texte: "The code is open: you can read it, take inspiration from it, reuse it, or suggest an idea. The game is free, and will stay that way.",
      },
      tous: {
        titre: "For everyone",
        texte:
          "The game assumes nothing about who is playing: not gender, not name. A nickname is enough, the figures have no gender, and a question that hurts can be reported like a mistake.",
      },
    },
    soutien: {
      titre: "Support the project",
      avecLien: "If you like the game and want to encourage us to keep going, it's right here.",
      sansLien: "A support page is coming soon. Until then, the best support is still to play, and to tell us what's broken.",
      bouton: "Support on Patreon",
      bientot: "Patreon · coming soon",
    },
    version: (v: string) => `Version ${v}`,
    ceQuiAChange: "What's changed",
    lireLeCode: "Read the code",
    emojis: {
      intro: "Emojis:",
      auteur: "Firefox OS Emoji",
      droits: ", © Mozilla,",
      licence: "CC BY 4.0",
      lienDeLicence: "https://creativecommons.org/licenses/by/4.0/deed.en",
    },
  },
  nouveautes: {
    titre: "What's new",
    version: (v: string) => `Version ${v} — v1 will be here once every game mode is.`,
    parPersonne: "Sort by person",
    parNature: "Sort by kind",
    toutAfficher: "Show all",
    rienNeCorrespond: "Nothing matches this combination — for example a kind that doesn't appear for the chosen person.",
    natures: { ajout: "New", correctif: "Fixed", changement: "Changed" },
    lieux: { Tony: "ailleurs", Pierre: "ailleurs" },
    heure: (hhmm: string) => `at ${hhmm}`,
    parQui: (qui: string, lieu: string) => `by ${qui}, from ${lieu}`,
  },
};
