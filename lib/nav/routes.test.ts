import assert from "node:assert/strict";
import test from "node:test";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { fr } from "@/lib/i18n/fr";
import { abandonTargetOf, boutonsDeNavigation, demandeConfirmation, depuisLHistorique, estAdministration, isInGame, parentOf, titleOf } from "./routes";

test("parentOf : le menu et la connexion n'ont pas de parent", () => {
  assert.equal(parentOf("/"), null);
  assert.equal(parentOf("/login"), null);
  assert.equal(parentOf("/login?next=%2Fmulti"), null);
});

test("parentOf : les écrans du menu remontent au menu", () => {
  for (const chemin of ["/jouer", "/historique", "/historique/statistiques", "/historique/questions", "/options", "/nouveautes", "/a-propos"]) {
    assert.deepEqual(parentOf(chemin), { href: "/", cle: "menu" }, chemin);
  }
});

test("parentOf : un mode de jeu remonte à Jouer, pas au menu", () => {
  // Sans quoi le retour sauterait l'écran qu'on vient d'utiliser pour venir,
  // et changer d'avis entre deux modes demanderait de traverser le menu.
  for (const chemin of ["/multi", "/royale", "/solo"]) {
    assert.deepEqual(parentOf(chemin), { href: "/jouer", cle: "jouer" }, chemin);
  }
});

test("parentOf : une salle remonte à son écran de création, pas au menu", () => {
  assert.deepEqual(parentOf("/multi/AB12CD"), { href: "/jouer", cle: "jouer" });
  assert.deepEqual(parentOf("/multi/match/AB12CD"), { href: "/jouer", cle: "jouer" });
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

test("estAdministration : /debug et lui seul", () => {
  assert.equal(estAdministration("/debug"), true);
  assert.equal(estAdministration("/debug/quelque-chose"), true);
  assert.equal(estAdministration("/debugger"), false);
  assert.equal(estAdministration("/"), false);
  assert.equal(estAdministration("/multi/AB12CD"), false);
});

test("titleOf : chaque écran a un nom à annoncer", () => {
  assert.equal(titleOf("/", fr), "Menu principal");
  assert.equal(titleOf("/jouer", fr), "Jouer");
  assert.equal(titleOf("/options", fr), "Options");
  assert.equal(titleOf("/historique", fr), "Historique");
  assert.equal(titleOf("/historique/statistiques", fr), "Statistiques");
  assert.equal(titleOf("/historique/questions", fr), "Questions");
  // Une salle n'est pas dans la table : elle est reconnue à sa forme.
  assert.equal(titleOf("/multi/AB12CD", fr), "Partie à plusieurs");
  assert.equal(titleOf("/multi/match/AB12CD", fr), "Salon des Playoffs à plusieurs");
  // Un chemin inconnu ne doit pas annoncer un nom faux.
  assert.equal(titleOf("/quelque-chose", fr), "Imani Quiz");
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
  assert.deepEqual(apres?.retour, { href: "/jouer", cle: "jouer" });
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
  assert.deepEqual(salle?.retour, { href: "/jouer", cle: "jouer" });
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
  assert.deepEqual(parentOf("/multi"), { href: "/jouer", cle: "jouer" });
  assert.deepEqual(parentOf("/multi/abc-123"), { href: "/jouer", cle: "jouer" });
  assert.equal(isInGame("/multi/abc-123"), true);
  assert.equal(isInGame("/multi"), false);
  assert.deepEqual(abandonTargetOf("/multi/abc-123"), { kind: "multi", id: "abc-123" });
  assert.equal(abandonTargetOf("/multi"), null);
  assert.equal(titleOf("/multi", fr), "Multijoueur");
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
  assert.deepEqual(parentOf("/royale/abc-123"), { href: "/jouer", cle: "jouer" });
  assert.equal(titleOf("/royale/abc-123", fr), "Partie de Battle Royale");

  // Son écran de configuration n'est pas une salle, et vit sous Jouer.
  assert.equal(isInGame("/royale"), false);
  assert.equal(abandonTargetOf("/royale"), null);
  assert.deepEqual(parentOf("/royale"), { href: "/jouer", cle: "jouer" });
  assert.equal(titleOf("/royale", fr), "Battle Royale");

  // Pendant la partie, pas de retour d'un clic distrait ; le classement
  // affiché, il ramène à Jouer : /royale ouvre un salon (30 octobre 2026).
  assert.equal(boutonsDeNavigation("/royale/abc-123", true)?.retour, null);
  assert.deepEqual(boutonsDeNavigation("/royale/abc-123", false)?.retour, { href: "/jouer", cle: "jouer" });
});

test("les Playoffs à plusieurs : /multi/match n'est pas une salle, sa salle si", () => {
  // /multi/match a la forme d'une salle de partie rapide (/multi/<id>) sans
  // en être une : c'est l'adresse qui ouvre un salon de Playoffs.
  assert.equal(isInGame("/multi/match"), false);
  assert.equal(abandonTargetOf("/multi/match"), null);
  assert.deepEqual(parentOf("/multi/match"), { href: "/jouer", cle: "jouer" });
  assert.equal(titleOf("/multi/match", fr), "Playoffs à plusieurs");

  // Sa salle, elle, une fois le match créé.
  assert.equal(isInGame("/multi/match/abc-123"), true);
  assert.deepEqual(abandonTargetOf("/multi/match/abc-123"), { kind: "multi-match", id: "abc-123" });
  assert.deepEqual(parentOf("/multi/match/abc-123"), { href: "/jouer", cle: "jouer" });
  assert.equal(titleOf("/multi/match/abc-123", fr), "Salon des Playoffs à plusieurs");
});

test("parentOf : une partie ouverte depuis l'Historique y ramène, et seulement elle", () => {
  for (const chemin of ["/multi/abc123", "/multi/match/abc123", "/royale/abc123", "/solo/abc123/recap", "/solo/abc123"]) {
    assert.deepEqual(parentOf(chemin, "historique"), { href: "/historique", cle: "historique" }, chemin);
  }
  // Sans le dire, une salle remonte toujours à Jouer : c'est le chemin de qui vient de jouer.
  assert.deepEqual(parentOf("/multi/abc123"), { href: "/jouer", cle: "jouer" });
  // Le paramètre ne détourne pas les écrans de menu.
  assert.deepEqual(parentOf("/multi", "historique"), { href: "/jouer", cle: "jouer" });
  assert.deepEqual(boutonsDeNavigation("/multi/abc123", false, "historique")?.retour, { href: "/historique", cle: "historique" });
});

test("depuisLHistorique : le paramètre s'ajoute à l'adresse, qu'elle en ait déjà ou non", () => {
  assert.equal(depuisLHistorique("/multi/abc"), "/multi/abc?depuis=historique");
  assert.equal(depuisLHistorique("/solo/abc/recap?x=1"), "/solo/abc/recap?x=1&depuis=historique");
});

test("titleOf et les destinations se disent en anglais", () => {
  const en = dictionnaire("en");
  assert.equal(titleOf("/", en), "Main menu");
  assert.equal(titleOf("/multi/AB12CD", en), "Multiplayer game");
  assert.equal(titleOf("/login", en), "Log in");
  assert.equal(en.nav.destinations[parentOf("/multi")!.cle], "Play");
  assert.equal(en.nav.destinations[parentOf("/solo/abc")!.cle], "Practice");
});
