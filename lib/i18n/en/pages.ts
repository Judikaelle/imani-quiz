/** La branche « pages » du dictionnaire anglais — voir lib/i18n/en.ts. */
import type { Traduction } from "../types";

export const pages: NonNullable<Traduction["pages"]> = {
  aPropos: {
    titre: "About",
    accroche: "Imani Quiz is an open-source project, made for fun and for learning.",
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
  accessibilite: {
    titre: "Accessibility",
    accroche: "What the game does to be playable by as many people as possible — and where to set it.",
    sections: {
      lire: {
        titre: "Reading",
        points: [
          "Text grows up to 200%, in six steps, without touching the browser zoom.",
          "Two fonts designed for low vision: Atkinson Hyperlegible and Luciole.",
          "Light and dark backgrounds, and a verdict that is never told by color alone.",
        ],
      },
      rythme: {
        titre: "Playing at your own pace",
        points: [
          "In Practice, the answer time can be set: 15, 30 or 60 seconds, or no limit.",
          "The question types out at the chosen speed, or appears all at once.",
          "Pausing stops the Practice timer. With others, the table picks its time, from 10 to 30 seconds.",
        ],
      },
      mouvement: {
        titre: "Less motion",
        points: [
          "Animations can be reduced in the game, and follow the system setting automatically.",
          "Light effects have been reworked so they never flash in bursts.",
        ],
      },
      commandes: {
        titre: "Controls",
        points: [
          "Mouse, keyboard, touchscreen or gamepad, even several at once.",
          "The whole game plays with the keyboard; shortcuts are listed in the Options.",
        ],
      },
      ecoute: {
        titre: "Listening",
        points: [
          "Questions, time left and the verdict are announced to screen readers.",
          "Music and sound effects can each be adjusted, or turned off.",
        ],
      },
      tous: {
        titre: "For everyone",
        points: [
          "The game only asks for a nickname, and names players instead of using pronouns.",
          "A hurtful or wrong question can be reported from within the game.",
        ],
      },
    },
    options: "Set all this in the Options",
    luciole: {
      intro: "Luciole font © Laurent Bourcellier & Jonathan Perez,",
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
