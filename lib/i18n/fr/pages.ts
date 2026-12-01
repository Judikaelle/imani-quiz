/** La branche « pages » du dictionnaire français — voir lib/i18n/fr.ts. */

export const pages = {
  aPropos: {
    titre: "À propos",
    accroche: "Tricky Quiz est un projet open source, fait pour s'amuser et pour apprendre.",
    raisons: {
      amuser: {
        titre: "Pour s'amuser",
        texte:
          "Un quiz où l'on mise sur sa propre certitude : savoir, c'est bien ; savoir ce qu'on sait, c'est tout le jeu. À deux, à huit, ou à cinquante.",
      },
      apprendre: {
        titre: "Pour apprendre",
        texte:
          "Chaque écran est un prétexte pour apprendre quelque chose : le temps réel, l'animation, l'accessibilité, les tests. Et chaque question, un prétexte pour retenir.",
      },
      ouvert: {
        titre: "Open source",
        texte: "Le code est ouvert : on peut le lire, s'en inspirer, le reprendre, ou proposer une idée. Le jeu est gratuit, et le restera.",
      },
      tous: {
        titre: "Pour tout le monde",
        texte:
          "Le jeu ne suppose rien de qui joue : ni son genre, ni son nom. Un pseudo suffit, les figures n'ont pas de genre, et une question qui blesse se signale comme une erreur.",
      },
    },
    soutien: {
      titre: "Soutenir le projet",
      avecLien: "Si le jeu te plaît et que tu veux nous encourager à continuer, c'est par ici.",
      sansLien: "Une page de soutien arrive bientôt. En attendant, le meilleur soutien reste de jouer, et de nous dire ce qui cloche.",
      bouton: "Soutenir sur Patreon",
      bientot: "Patreon · bientôt",
    },
    version: (v: string) => `Version ${v}`,
    ceQuiAChange: "Ce qui a changé",
    lireLeCode: "Lire le code",
    /** La licence des emojis demande de citer leur auteur. */
    emojis: {
      intro: "Emojis :",
      auteur: "Firefox OS Emoji",
      droits: ", © Mozilla,",
      licence: "CC BY 4.0",
      /** La page de la licence, dans la langue de la page. */
      lienDeLicence: "https://creativecommons.org/licenses/by/4.0/deed.fr",
    },
  },
  nouveautes: {
    titre: "Nouveautés",
    version: (v: string) => `Version ${v} — la v1 sera là quand tous les modes de jeu le seront.`,
    parPersonne: "Trier par personne",
    parNature: "Trier par nature",
    toutAfficher: "Tout afficher",
    rienNeCorrespond: "Rien ne correspond à ce croisement — par exemple une nature qui ne figure pas chez la personne choisie.",
    /** La nature d'un changement (lib/changelog.ts, KIND_LABEL). */
    natures: { ajout: "Nouveau", correctif: "Corrigé", changement: "Modifié" },
    /** D'où pousse chaque personne, qui donne son fuseau à l'heure (lib/changelog.ts, LIEUX). */
    lieux: { Tony: "ailleurs", Pierre: "ailleurs" },
    /** « 19:54 » s'écrit « 19 h 54 ». */
    heure: (hhmm: string) => `à ${hhmm.replace(":", " h ")}`,
    parQui: (qui: string, lieu: string) => `par ${qui}, depuis ${lieu}`,
  },
};
