import assert from "node:assert/strict";
import test from "node:test";
import { abandonTargetOf, boutonsDeNavigation, demandeConfirmation, depuisLHistorique, isInGame, parentOf, titleOf } from "./routes";

test("parentOf : le menu et la connexion n'ont pas de parent", () => {
  assert.equal(parentOf("/"), null);
  assert.equal(parentOf("/login"), null);
  assert.equal(parentOf("/login?next=%2Fmulti"), null);
});

test("parentOf : les écrans du menu remontent au menu", () => {
  for (const chemin of ["/jouer", "/historique", "/historique/statistiques", "/historique/questions", "/options", "/nouveautes", "/a-propos"]) {
    assert.deepEqual(parentOf(chemin), { href: "/", label: "Menu" }, chemin);
  }
});

test("parentOf : un mode de jeu remonte à Jouer, pas au menu", () => {
  // Sans quoi le retour sauterait l'écran qu'on vient d'utiliser pour venir,
  // et changer d'avis entre deux modes demanderait de traverser le menu.
  for (const chemin of ["/multi", "/royale", "/solo"]) {
    assert.deepEqual(parentOf(chemin), { href: "/jouer", label: "Jouer" }, chemin);
  }
});

test("parentOf : une salle remonte à son écran de création, pas au menu", () => {
  assert.deepEqual(parentOf("/multi/AB12CD"), { href: "/jouer", label: "Jouer" });
  assert.deepEqual(parentOf("/multi/match/AB12CD"), { href: "/jouer", label: "Jouer" });
});

test("isInGame : seules les salles comptent comme une partie en cours", () => {
  assert.equal(isInGame("/multi/AB12CD"), true);
  assert.equal(isInGame("/multi/match/AB12CD"), true);
  // Sinon quitter les Playoffs depuis leur écran de création, ou les
  // statistiques, demanderait de confirmer l'abandon d'une partie qui
  // n'existe pas.
  assert.equal(isInGame("/multi"), false);
  assert.equal(isInGame("/multi/match"), false);
  assert.equal(isInGame("/historique/statistiques"), false);
  assert.equal(isInGame("/historique/questions"), false);
  assert.equal(isInGame("/"), false);
});

test("titleOf : chaque écran a un nom à annoncer", () => {
  assert.equal(titleOf("/"), "Menu principal");
  assert.equal(titleOf("/jouer"), "Jouer");
  assert.equal(titleOf("/options"), "Options");
  assert.equal(titleOf("/historique"), "Historique");
  assert.equal(titleOf("/historique/statistiques"), "Statistiques");
  assert.equal(titleOf("/historique/questions"), "Questions");
  // Une salle n'est pas dans la table : elle est reconnue à sa forme.
  assert.equal(titleOf("/multi/AB12CD"), "Partie à plusieurs");
  assert.equal(titleOf("/multi/match/AB12CD"), "Salon des Playoffs à plusieurs");
  // Un chemin inconnu ne doit pas annoncer un nom faux.
  assert.equal(titleOf("/quelque-chose"), "Tricky Quiz");
});

test("abandonTargetOf : seule une salle abandonne quelque chose", () => {
  assert.deepEqual(abandonTargetOf("/multi/AB12CD"), { kind: "multi", id: "AB12CD" });
  assert.deepEqual(abandonTargetOf("/multi/match/AB12CD"), { kind: "multi-match", id: "AB12CD" });
  // /multi/match a la forme d'une salle sans en être une : l'abandonner
  // enverrait au serveur un identifiant qui n'existe pas.
  assert.equal(abandonTargetOf("/multi/match"), null);
  assert.equal(abandonTargetOf("/historique/statistiques"), null);
  assert.equal(abandonTargetOf("/historique/questions"), null);
  assert.equal(abandonTargetOf("/"), null);
  assert.equal(abandonTargetOf("/options"), null);
});

test("demandeConfirmation : une partie terminée ne s'abandonne pas", () => {
  // Le classement vit à la même adresse que la question qui vient d'être
  // posée : sans l'état, on demandait de confirmer l'abandon d'une partie
  // déjà finie.
  assert.equal(demandeConfirmation("/multi/AB12CD", true), true);
  assert.equal(demandeConfirmation("/multi/AB12CD", false), false);
  assert.equal(demandeConfirmation("/multi/match/AB12CD", true), true);
  assert.equal(demandeConfirmation("/multi/match/AB12CD", false), false);
  // Hors d'une salle, l'état n'y change rien : il n'y a jamais rien à quitter.
  for (const chemin of ["/", "/multi", "/multi/match", "/historique/statistiques", "/historique/questions", "/options"]) {
    assert.equal(demandeConfirmation(chemin, true), false, chemin);
  }
});

test("boutonsDeNavigation : le menu reste pendant une partie, le retour non", () => {
  // On ne recule pas d'un clic distrait au milieu d'une question, mais il
  // faut toujours une sortie visible — celle-ci demande confirmation.
  const enJeu = boutonsDeNavigation("/multi/AB12CD", true);
  assert.equal(enJeu?.retour, null, "le retour disparaît pendant une partie");
  assert.equal(enJeu?.menu, true, "le menu, lui, doit rester atteignable");

  // La partie terminée, tout revient : le classement a la même adresse que
  // la question précédente.
  const apres = boutonsDeNavigation("/multi/AB12CD", false);
  assert.deepEqual(apres?.retour, { href: "/jouer", label: "Jouer" });
  assert.equal(apres?.menu, true);
});

test("boutonsDeNavigation : le menu partout, le retour au deuxième cran", () => {
  // Depuis un écran de menu, revenir et rentrer sont le même geste : deux
  // boutons y feraient doublon. Le retour n'apparaît qu'un cran plus loin.
  const options = boutonsDeNavigation("/options", false);
  assert.equal(options?.menu, true, "le menu est le point de repère, il est partout");
  assert.equal(options?.retour, null, "revenir depuis un écran de menu, c'est rentrer");

  const salle = boutonsDeNavigation("/multi/match/AB12CD", false);
  assert.equal(salle?.menu, true);
  assert.deepEqual(salle?.retour, { href: "/jouer", label: "Jouer" });
});

test("boutonsDeNavigation : le menu s'affiche jusque sur le menu", () => {
  // Un coin qui se vide d'un écran à l'autre se cherche à chaque fois. Le
  // repère ne bouge pas, même là où il ne mène nulle part.
  const accueil = boutonsDeNavigation("/", false);
  assert.equal(accueil?.menu, true);
  assert.equal(accueil?.retour, null, "il n'y a rien derrière l'accueil");

  // La connexion fait exception : on n'y est pas encore chez soi.
  assert.equal(boutonsDeNavigation("/login", false), null);
  assert.equal(boutonsDeNavigation("/login?next=%2Fmulti", false), null);
});

test("la partie à plusieurs : sa salle remonte à son écran, et la quitter se confirme", () => {
  assert.deepEqual(parentOf("/multi"), { href: "/jouer", label: "Jouer" });
  assert.deepEqual(parentOf("/multi/abc-123"), { href: "/jouer", label: "Jouer" });
  assert.equal(isInGame("/multi/abc-123"), true);
  assert.equal(isInGame("/multi"), false);
  assert.deepEqual(abandonTargetOf("/multi/abc-123"), { kind: "multi", id: "abc-123" });
  assert.equal(abandonTargetOf("/multi"), null);
  assert.equal(titleOf("/multi"), "Multijoueur");
});

test("le Battle Royale : sa salle remonte à son écran, et la quitter se confirme", () => {
  // Absente de ces règles, une royale se quittait sans confirmation et sans
  // prévenir le serveur : un appui sur B, un stick qui dérive ou l'icône du
  // menu sortaient d'une partie à cinquante, la personne restait en lice et
  // perdait ses vies en silence — et un hôte parti du salon y laissait les
  // autres attendre un lancement qui ne viendrait plus.
  assert.equal(isInGame("/royale/abc-123"), true);
  assert.equal(demandeConfirmation("/royale/abc-123", true), true);
  assert.equal(demandeConfirmation("/royale/abc-123", false), false);
  // Une royale est une partie : elle se quitte par le même geste que le
  // Multijoueur, quitterPartieAction.
  assert.deepEqual(abandonTargetOf("/royale/abc-123"), { kind: "multi", id: "abc-123" });
  assert.deepEqual(parentOf("/royale/abc-123"), { href: "/jouer", label: "Jouer" });
  assert.equal(titleOf("/royale/abc-123"), "Partie de Battle Royale");

  // Son écran de configuration n'est pas une salle, et vit sous Jouer.
  assert.equal(isInGame("/royale"), false);
  assert.equal(abandonTargetOf("/royale"), null);
  assert.deepEqual(parentOf("/royale"), { href: "/jouer", label: "Jouer" });
  assert.equal(titleOf("/royale"), "Battle Royale");

  // Pendant la partie, pas de retour d'un clic distrait ; le classement
  // affiché, il ramène à Jouer : /royale ouvre un salon (30 octobre 2026).
  assert.equal(boutonsDeNavigation("/royale/abc-123", true)?.retour, null);
  assert.deepEqual(boutonsDeNavigation("/royale/abc-123", false)?.retour, { href: "/jouer", label: "Jouer" });
});

test("les Playoffs à plusieurs : /multi/match n'est pas une salle, sa salle si", () => {
  // /multi/match a la forme d'une salle de partie rapide (/multi/<id>) sans
  // en être une : c'est l'adresse qui ouvre un salon de Playoffs.
  assert.equal(isInGame("/multi/match"), false);
  assert.equal(abandonTargetOf("/multi/match"), null);
  assert.deepEqual(parentOf("/multi/match"), { href: "/jouer", label: "Jouer" });
  assert.equal(titleOf("/multi/match"), "Playoffs à plusieurs");

  // Sa salle, elle, une fois le match créé.
  assert.equal(isInGame("/multi/match/abc-123"), true);
  assert.deepEqual(abandonTargetOf("/multi/match/abc-123"), { kind: "multi-match", id: "abc-123" });
  assert.deepEqual(parentOf("/multi/match/abc-123"), { href: "/jouer", label: "Jouer" });
  assert.equal(titleOf("/multi/match/abc-123"), "Salon des Playoffs à plusieurs");
});

test("parentOf : une partie ouverte depuis l'Historique y ramène, et seulement elle", () => {
  for (const chemin of ["/multi/abc123", "/multi/match/abc123", "/royale/abc123", "/solo/abc123/recap", "/solo/abc123"]) {
    assert.deepEqual(parentOf(chemin, "historique"), { href: "/historique", label: "Historique" }, chemin);
  }
  // Sans le dire, une salle remonte toujours à Jouer : c'est le chemin de qui vient de jouer.
  assert.deepEqual(parentOf("/multi/abc123"), { href: "/jouer", label: "Jouer" });
  // Le paramètre ne détourne pas les écrans de menu.
  assert.deepEqual(parentOf("/multi", "historique"), { href: "/jouer", label: "Jouer" });
  assert.deepEqual(boutonsDeNavigation("/multi/abc123", false, "historique")?.retour, { href: "/historique", label: "Historique" });
});

test("depuisLHistorique : le paramètre s'ajoute à l'adresse, qu'elle en ait déjà ou non", () => {
  assert.equal(depuisLHistorique("/multi/abc"), "/multi/abc?depuis=historique");
  assert.equal(depuisLHistorique("/solo/abc/recap?x=1"), "/solo/abc/recap?x=1&depuis=historique");
});
