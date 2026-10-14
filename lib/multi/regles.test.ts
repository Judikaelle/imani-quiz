import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import {
  consequenceDuDepart,
  deciderEntreeMulti,
  doitArbitrerMulti,
  estUnMode,
  modeDeLaPartie,
  meneurDe,
  type ModeDePartie,
  MULTI_MAX_JOUEURS,
  partieSArreteApresDepart,
  piedDuClassement,
  cadenceDuMatch,
  CADENCE_DU_MATCH_PENDANT_LA_MANCHE_MS,
  plafondDe,
  peutLancerMancheSuivante,
  peutMenerLeReveal,
  questionCloseMulti,
  REPLI_DU_REVEAL_MS,
  salleOuverte,
  vainqueurDeVitesse,
} from "./regles";

const joueurs = (n: number) => Array.from({ length: n }, (_, i) => ({ username: `j${i}` }));

describe("entrer dans une partie à plusieurs", () => {
  it("on entre dans un salon qui attend, jusqu'à huit", () => {
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, joueurs(7), "nouveau"), { quoi: "prendre-une-place" });
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, joueurs(MULTI_MAX_JOUEURS), "nouveau"), { quoi: "complet" });
  });

  it("qui en fait partie y retourne, même partie lancée ou pleine", () => {
    assert.deepEqual(deciderEntreeMulti({ status: "playing" }, joueurs(8), "j3"), { quoi: "dedans" });
    assert.deepEqual(deciderEntreeMulti({ status: "finished" }, joueurs(2), "j1"), { quoi: "dedans" });
  });

  it("une partie lancée ne prend plus personne", () => {
    assert.deepEqual(deciderEntreeMulti({ status: "playing" }, joueurs(3), "nouveau"), { quoi: "introuvable" });
    assert.deepEqual(deciderEntreeMulti(null, [], "nouveau"), { quoi: "introuvable" });
  });
});

describe("la fin d'une question à plusieurs", () => {
  const engage = (username: string) => ({ username, confidence: "medium" });
  const choisi = (username: string) => ({ username, confidence: null });

  it("attend que chaque joueur encore là se soit engagé", () => {
    assert.equal(questionCloseMulti(["a", "b", "c"], [engage("a"), engage("b"), choisi("c")], 5_000, 15_000), false);
    assert.equal(questionCloseMulti(["a", "b", "c"], [engage("a"), engage("b"), engage("c")], 5_000, 15_000), true);
  });

  it("n'attend pas un joueur parti", () => {
    // `c` a quitté : il n'est plus dans la liste des actifs.
    assert.equal(questionCloseMulti(["a", "b"], [engage("a"), engage("b")], 5_000, 15_000), true);
  });

  it("se ferme de toute façon passé le chrono et sa grâce", () => {
    const fin = 15_000 + DUEL_STAKE_GRACE_SECONDS * 1000;
    assert.equal(questionCloseMulti(["a", "b"], [], fin - 1, 15_000), false);
    assert.equal(questionCloseMulti(["a", "b"], [], fin, 15_000), true);
  });
});

describe("qui arbitre une partie à plusieurs", () => {
  const partie = { hostUsername: "hote", questionStartedAt: new Date(0), timerSeconds: 15 };
  const liste = (...noms: [string, boolean][]) => noms.map(([username, abandonne]) => ({ username, abandonne }));
  const tot = 1_000;
  const tard = (15 + DUEL_STAKE_GRACE_SECONDS) * 1000 + 1;

  it("l'hôte, et lui seul tant que le chrono court", () => {
    const js = liste(["hote", false], ["b", false], ["c", false]);
    assert.equal(doitArbitrerMulti(partie, js, "hote", tot), true);
    assert.equal(doitArbitrerMulti(partie, js, "b", tot), false);
  });

  it("le premier arrivé qui reste, si l'hôte a quitté", () => {
    const js = liste(["hote", true], ["b", false], ["c", false]);
    assert.equal(doitArbitrerMulti(partie, js, "hote", tot), false);
    assert.equal(doitArbitrerMulti(partie, js, "b", tot), true);
    assert.equal(doitArbitrerMulti(partie, js, "c", tot), false);
  });

  it("n'importe quel joueur actif, passé le chrono et sa grâce", () => {
    const js = liste(["hote", false], ["b", false], ["c", true]);
    assert.equal(doitArbitrerMulti(partie, js, "b", tard), true);
    assert.equal(doitArbitrerMulti(partie, js, "c", tard), false, "un joueur parti n'arbitre plus");
    assert.equal(doitArbitrerMulti(partie, js, "inconnu", tard), false);
  });
});

describe("le repli d'arbitrage", () => {
  const p = { hostUsername: "a", questionStartedAt: new Date(0), timerSeconds: 15 };
  const table = [
    { username: "a", abandonne: false },
    { username: "b", abandonne: false },
  ];

  it("garde quarante-cinq secondes quand on ne lui dit rien", () => {
    assert.equal(doitArbitrerMulti(p, table, "b", 59_000), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 61_000), true);
  });

  it("accepte un repli plus court — celui de la royale", () => {
    // Quarante-cinq secondes d'écran figé dans une soirée à cinquante est
    // intenable : à la charnière, le meneur est le seul à arbitrer.
    assert.equal(doitArbitrerMulti(p, table, "b", 17_000, { repliMs: 3_000 }), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 19_000, { repliMs: 3_000 }), true);
  });

  it("compte sur le chrono effectif, et non sur le réglage du salon", () => {
    // Le chrono d'une question est celui que l'appelant lui passe : sans le
    // lui dire, le repli se comptait sur un chrono supposé, et s'ouvrait
    // avant même la fin du vrai.
    assert.equal(doitArbitrerMulti(p, table, "b", 61_000, { limitMs: 30_000 }), false);
    assert.equal(doitArbitrerMulti(p, table, "b", 76_000, { limitMs: 30_000 }), true);
  });

  it("laisse le meneur arbitrer à tout instant, quel que soit le repli", () => {
    assert.equal(doitArbitrerMulti(p, table, "a", 1, { repliMs: 3_000 }), true);
  });
});

describe("le point de vitesse à plusieurs", () => {
  const r = (username: string, correct: boolean, ms: number) => ({ username, correct, answeredAtMs: ms, stakedAtMs: ms });

  it("va au plus rapide de ceux qui ont juste", () => {
    assert.equal(vainqueurDeVitesse([r("a", false, 1_000), r("b", true, 3_000), r("c", true, 2_000)]), "c");
  });

  it("personne, si les deux premiers sont ex æquo", () => {
    assert.equal(vainqueurDeVitesse([r("a", true, 2_000), r("b", true, 2_000), r("c", true, 5_000)]), null);
  });

  it("personne, si un seul a juste : il n'a battu personne de vitesse", () => {
    assert.equal(vainqueurDeVitesse([r("a", false, 1_000), r("b", true, 3_000), r("c", false, 2_000)]), null);
  });

  it("personne, si personne n'a juste", () => {
    assert.equal(vainqueurDeVitesse([r("a", false, 1_000), r("b", false, 2_000)]), null);
  });
});

describe("qui mène le projecteur", () => {
  const partie = { hostUsername: "hote", revealStartedAt: new Date(0) };
  const js = (hoteParti: boolean) => [
    { username: "hote", abandonne: hoteParti },
    { username: "b", abandonne: false },
    { username: "c", abandonne: false },
  ];

  it("l'hôte, ou le premier arrivé qui reste s'il est parti", () => {
    assert.equal(meneurDe("hote", js(false)), "hote");
    assert.equal(meneurDe("hote", js(true)), "b");
  });

  it("les autres ne prennent la main qu'après le délai de repli", () => {
    assert.equal(peutMenerLeReveal(partie, js(false), "hote", 1_000), true);
    assert.equal(peutMenerLeReveal(partie, js(false), "c", 1_000), false);
    assert.equal(peutMenerLeReveal(partie, js(false), "c", REPLI_DU_REVEAL_MS + 1), true);
    assert.equal(peutMenerLeReveal(partie, js(true), "hote", REPLI_DU_REVEAL_MS + 1), false, "un joueur parti ne mène plus rien");
  });
});

describe("lancer la manche suivante d'un Playoffs", () => {
  const js = (hoteParti: boolean) => [
    { username: "hote", abandonne: hoteParti },
    { username: "b", abandonne: false },
  ];
  const classement = { status: "finished", revealIndex: 5, questionCount: 5, revealStartedAt: new Date(0) };

  it("le meneur, dès que le classement est à l'écran", () => {
    assert.equal(peutLancerMancheSuivante(classement, "hote", js(false), "hote", 1_000), true);
  });

  it("personne pendant les questions", () => {
    assert.equal(peutLancerMancheSuivante({ ...classement, status: "playing" }, "hote", js(false), "hote", 1_000), false);
  });

  it("le meneur même pendant le projecteur des autres — passer au classement ne le saute que chez lui", () => {
    const pendant = { ...classement, revealIndex: 2 };
    assert.equal(peutLancerMancheSuivante(pendant, "hote", js(false), "hote", 1_000), true);
    assert.equal(peutLancerMancheSuivante(pendant, "hote", js(false), "b", REPLI_DU_REVEAL_MS + 1), false);
  });

  it("les autres seulement après le délai de repli, et jamais un joueur parti", () => {
    assert.equal(peutLancerMancheSuivante(classement, "hote", js(false), "b", 1_000), false);
    assert.equal(peutLancerMancheSuivante(classement, "hote", js(false), "b", REPLI_DU_REVEAL_MS + 1), true);
    assert.equal(peutLancerMancheSuivante(classement, "hote", js(true), "b", 1_000), true, "l'hôte parti, b mène");
    assert.equal(peutLancerMancheSuivante(classement, "hote", js(true), "hote", REPLI_DU_REVEAL_MS + 1), false);
  });
});

describe("le pied du classement d'une manche", () => {
  it("le résumé, dès que le match est décidé", () => {
    assert.equal(piedDuClassement(["b"], "finished"), "resume");
    assert.equal(piedDuClassement([], "finished"), "resume", "un tableau vide est une issue, pas une absence d'issue");
  });

  it("la manche suivante, quand le match a vu la manche finir sans être décidé", () => {
    assert.equal(piedDuClassement(null, "finished"), "suite");
    assert.equal(piedDuClassement(null, "abandoned"), "suite", "une manche abandonnée est jouée : elle compte et on enchaîne");
  });

  it("rien tant que le match n'a pas vu la manche finir", () => {
    // Le cas qui refusait une poussée sur deux ou trois : le classement est à
    // l'écran (la manche a son sondage) alors que le relevé du match la croit
    // encore en cours, donc ne la compte pas — « Manche suivante » y était
    // proposée sur un match déjà joué, et le serveur la refusait en silence.
    assert.equal(piedDuClassement(null, "playing"), "attente");
    assert.equal(piedDuClassement(null, null), "attente");
  });
});

describe("rejoindre sans code", () => {
  const plein = Array.from({ length: MULTI_MAX_JOUEURS }, (_, i) => `j${i}`);

  it("passe un salon plein pour le suivant qui a de la place", () => {
    assert.equal(salleOuverte([{ id: "recent", joueurs: plein }, { id: "ancien", joueurs: ["x"] }], "moi"), "ancien");
  });

  it("le plus récent d'abord, même si l'on est resté inscrit dans un plus ancien", () => {
    // Un vieux salon quitté en fermant l'onglet ne doit pas retenir : les
    // amis viennent d'en ouvrir un autre.
    assert.equal(salleOuverte([{ id: "recent", joueurs: ["x"] }, { id: "ancien", joueurs: ["moi", "y"] }], "moi"), "recent");
  });

  it("un salon plein où l'on est déjà reste le sien", () => {
    const pleinAvecMoi = ["moi", ...plein.slice(1)];
    assert.equal(salleOuverte([{ id: "le-mien", joueurs: pleinAvecMoi }, { id: "autre", joueurs: ["x"] }], "moi"), "le-mien");
  });

  it("rien, si tous sont pleins", () => {
    assert.equal(salleOuverte([{ id: "a", joueurs: plein }], "moi"), null);
  });
});

describe("les bots et la conduite de la partie", () => {
  it("un bot ne mène jamais : il ne regarde pas l'écran", () => {
    const js = [
      { username: "hote", abandonne: true },
      { username: "bot:bip", abandonne: false },
      { username: "tony", abandonne: false },
    ];
    assert.equal(meneurDe("hote", js), "tony");
    assert.equal(meneurDe("hote", [{ username: "bot:bip", abandonne: false }]), null);
  });

  it("la partie s'arrête s'il ne reste qu'une personne, ou que des bots", () => {
    assert.equal(partieSArreteApresDepart(["tony"]), true);
    assert.equal(partieSArreteApresDepart(["bot:bip", "bot:watt"]), true);
    assert.equal(partieSArreteApresDepart(["tony", "bot:bip"]), false);
  });
});

describe("ce que la confirmation annonce en partant", () => {
  it("l'hôte d'un salon le ferme pour tout le monde", () => {
    assert.match(consequenceDuDepart("waiting", true, ["b"]), /Le salon fermera/);
    assert.doesNotMatch(consequenceDuDepart("waiting", false, ["hote"]), /fermera/);
  });

  it("en jeu, la partie continue — sauf s'il ne resterait personne à affronter", () => {
    assert.match(consequenceDuDepart("playing", true, ["b", "c"]), /continue sans toi/);
    assert.match(consequenceDuDepart("playing", false, ["hote"]), /s'arrêtera/);
    assert.match(consequenceDuDepart("playing", false, ["hote", "bot:rita"]), /continue sans toi/);
  });

  it("en royale, la confirmation suit la règle de quitterPartie : le dernier debout, bots compris", () => {
    // Le serveur n'arrête une royale qu'au dernier debout, et des bots debout
    // y tiennent la partie : la règle du classique, qui l'arrête devant des
    // bots seuls, annonçait la fin d'une partie qui continuait.
    assert.match(consequenceDuDepart("playing", false, ["bot:bip", "bot:watt"], "royale"), /fin de classement/);
    assert.match(consequenceDuDepart("playing", false, ["tony"], "royale"), /s'arrêtera/);
    assert.match(consequenceDuDepart("playing", false, ["tony", "bot:bip"], "royale"), /fin de classement/);
  });

  it("en royale, elle dit ce que partir coûte vraiment : le rang, pas la suite de la partie", () => {
    // « Elle continue sans toi » était vrai et ne servait à rien : en royale,
    // qui part passe derrière tous les éliminés (classementRoyale), alors que
    // rester à table, même sans vie, garde son rang. C'est ce qui se décide.
    const texte = consequenceDuDepart("playing", false, ["tony", "zoe"], "royale");
    assert.doesNotMatch(texte, /continue sans toi/);
    assert.match(texte, /derrière qui a perdu toutes ses vies/);
    // Et un dernier debout ne voit pas « personne à affronter » : il gagne.
    assert.match(consequenceDuDepart("playing", false, ["tony"], "royale"), /dernière personne debout la gagnera/);
  });
});

/**
 * Le seul point où un mode se décide. Tant qu'il n'existait pas, chaque
 * lecture faisait `(p.modeDeJeu ?? "classique") as ModeDePartie` — une
 * assertion qui affirme sans vérifier, et qui laissait donc passer jusqu'à
 * `plafondDe` une valeur absente de PLAFONDS.
 */
describe("les modes que le jeu connaît", () => {
  it("reconnaît les deux modes, et rien d'autre", () => {
    assert.equal(estUnMode("classique"), true);
    assert.equal(estUnMode("royale"), true);
    assert.equal(estUnMode("royale-bis"), false);
    assert.equal(estUnMode(""), false);
    assert.equal(estUnMode(undefined), false);
    assert.equal(estUnMode(null), false);
  });

  it("ne prend pas une propriété héritée d'Object pour un mode", () => {
    // `valeur in PLAFONDS` aurait dit oui, et `plafondDe` aurait rendu une
    // fonction là où le salon attend un nombre.
    assert.equal(estUnMode("constructor"), false);
    assert.equal(estUnMode("toString"), false);
  });

  it("rend de la partie lue un mode que plafondDe sait chiffrer", () => {
    assert.equal(modeDeLaPartie({ modeDeJeu: "royale" }), "royale");
    assert.equal(modeDeLaPartie({ modeDeJeu: "royale-bis" }), "classique");
    assert.equal(modeDeLaPartie({ modeDeJeu: null }), "classique");
    assert.equal(modeDeLaPartie(null), "classique");
    assert.equal(modeDeLaPartie(undefined), "classique");
  });

  it("n'a plus de plafond indéfini à donner au salon", () => {
    // Le défaut, dit en une ligne : c'est `undefined` ici qui rendait
    // `joueurs.length >= plafondDe(mode)` faux pour toujours.
    assert.equal(plafondDe(modeDeLaPartie({ modeDeJeu: "royale-bis" })), MULTI_MAX_JOUEURS);
  });
});

describe("le plafond de joueurs", () => {
  it("dépend du mode : huit en classique, cinquante en royale", () => {
    assert.equal(plafondDe("classique"), 8);
    assert.equal(plafondDe("royale"), 50);
  });

  it("laisse MULTI_MAX_JOUEURS valoir le plafond classique", () => {
    // Une douzaine d'appels la lisent encore ; elle doit rester d'accord.
    assert.equal(MULTI_MAX_JOUEURS, plafondDe("classique"));
  });

  it("ouvre une royale bien au-delà de huit", () => {
    const table = Array.from({ length: 30 }, (_, i) => ({ username: `j${i}` }));
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, table, "nouveau", "royale"), {
      quoi: "prendre-une-place",
    });
    assert.deepEqual(deciderEntreeMulti({ status: "waiting" }, table, "nouveau", "classique"), { quoi: "complet" });
  });

  it("rend le plafond du classique pour un mode qu'il ne connaît pas", () => {
    // La création est une action serveur : un mode inventé y arrive aussi
    // facilement qu'un chrono à zéro. Sans ce filet, `PLAFONDS[mode]` rend
    // `undefined`, et `joueurs.length >= undefined` est faux quel que soit
    // l'effectif — la garde de `deciderEntreeMulti` ne garde alors plus rien.
    // Le classique est le repli : le pire qu'un mode inconnu puisse faire est
    // de se comporter comme le mode le plus contraint, jamais l'inverse.
    const inconnu = "n'importe-quoi" as unknown as ModeDePartie;
    assert.equal(plafondDe(inconnu), plafondDe("classique"));
  });
});

describe("rejoindre sans code, et le plafond du mode", () => {
  it("salleOuverte respecte le plafond du mode, pas celui du classique", () => {
    // Neuf joueurs : complet en classique (huit), encore ouvert en royale
    // (cinquante). Sans le mode, `salleOuverte` gardait `MULTI_MAX_JOUEURS`
    // écrit en dur, et une royale à neuf passait pour pleine.
    const neuf = Array.from({ length: 9 }, (_, i) => `j${i}`);
    assert.equal(salleOuverte([{ id: "royale", joueurs: neuf }], "moi", "royale"), "royale");
    assert.equal(salleOuverte([{ id: "classique", joueurs: neuf }], "moi", "classique"), null);
  });
});

describe("cadenceDuMatch", () => {
  const match = (status: string, ...manches: (string | null)[]) => ({
    status,
    activeRound: manches.length,
    rounds: manches.map((m) => ({ status: m })),
  });

  it("espace le relevé du match pendant qu'une manche se joue", () => {
    // L'écran de la manche sonde déjà sa partie chaque seconde.
    assert.equal(cadenceDuMatch(match("playing", "finished", "playing")), CADENCE_DU_MATCH_PENDANT_LA_MANCHE_MS);
  });

  it("garde la cadence ordinaire partout ailleurs", () => {
    // Au salon, entre deux manches — où l'on attend que le meneur lance la
    // suivante —, à la fin : l'état du match est alors ce qui bouge.
    assert.equal(cadenceDuMatch(match("waiting")), null);
    assert.equal(cadenceDuMatch(match("playing", "finished")), null);
    assert.equal(cadenceDuMatch(match("playing", "abandoned")), null);
    assert.equal(cadenceDuMatch(match("playing", null)), null, "la manche n'est pas encore créée");
    assert.equal(cadenceDuMatch(match("finished", "finished")), null);
    assert.equal(cadenceDuMatch(null), null);
  });
});
