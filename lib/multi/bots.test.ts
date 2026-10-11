import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { tirage } from "@/lib/reveal/rarete";
import { encoderFigure, figureDe, lireFigure, paireDe } from "@/lib/figure/figure";
import {
  botsQuiRepondent,
  CARACTERES,
  caractereDe,
  choixDuBot,
  estBot,
  figuresDesBotsAReprendre,
  NOMBRE_MAX_DE_BOTS,
  placesDeBots,
  planDuBot,
  prochainBot,
  USURE_MIN_DES_BOTS,
  usureDesBots,
  usernameDuBot,
} from "./bots";

/** L'effectif d'une table pleine : l'usure n'y change rien, c'est le cas d'avant. */
const PLEINE = 50;
import { plafondDe } from "./regles";

const LIMITE = 15_000;
/** Assez de questions pour que chaque caractère montre ce qu'il fait. */
const QUESTIONS = Array.from({ length: 200 }, (_, i) => `q${i}`);
/** Tous les exemplaires d'un caractère dans une royale pleine : `bot:bip`, puis `bot:bip#2`… */
const EXEMPLAIRES = Array.from({ length: NOMBRE_MAX_DE_BOTS / CARACTERES.length }, (_, i) => i + 1);
const estUnPiege = (qid: string) => tirage(`p1:${qid}:piege`) < 0.2;
const question = (id: string) => ({ id, answer: "Canberra", choices: ["Sydney", "Canberra", "Melbourne", "Perth"] });

describe("les bots du Multijoueur", () => {
  it("décident toujours la même chose pour la même question — l'arbitre les rejoue chaque seconde", () => {
    for (const c of CARACTERES) assert.deepEqual(planDuBot(c.id, 1, "p1", "q7", LIMITE, PLEINE), planDuBot(c.id, 1, "p1", "q7", LIMITE, PLEINE));
  });

  it("ne dépassent jamais le chrono, même au plus court : un bot ne paie pas de saignée", () => {
    // Rouille répond jusqu'à 13 s : au cran de 10 s, seule la borne le retient.
    for (const limite of [10_000, LIMITE])
      for (const c of CARACTERES)
        for (const q of QUESTIONS) {
          const p = planDuBot(c.id, 1, "p1", q, limite, PLEINE);
          assert.ok(p.answeredAtMs < limite, `${c.id} sur ${q} à ${limite} ms : ${p.answeredAtMs} ms`);
        }
  });

  it("sur un piège, tous se trompent sauf Circuit — envers et contre tous", () => {
    const pieges = QUESTIONS.filter(estUnPiege);
    assert.ok(pieges.length > 10, "il faut des pièges pour le vérifier");
    for (const q of pieges)
      for (const c of CARACTERES) assert.equal(planDuBot(c.id, 1, "p1", q, LIMITE, PLEINE).correct, c.id === "circuit", `${c.id} sur ${q}`);
  });

  it("les moutons qui se trompent se retrouvent sur la même mauvaise réponse", () => {
    let ensemble = 0;
    for (const q of QUESTIONS) {
      const b = planDuBot("boulon", 1, "p1", q, LIMITE, PLEINE);
      const o = planDuBot("octet", 1, "p1", q, LIMITE, PLEINE);
      if (b.correct || o.correct) continue;
      assert.equal(choixDuBot(b, "boulon", 1, "p1", question(q)), choixDuBot(o, "octet", 1, "p1", question(q)));
      ensemble++;
    }
    assert.ok(ensemble > 50);
  });

  it("une erreur n'est jamais la bonne réponse", () => {
    for (const c of CARACTERES)
      for (const q of QUESTIONS) {
        const p = planDuBot(c.id, 1, "p1", q, LIMITE, PLEINE);
        if (!p.correct) assert.notEqual(choixDuBot(p, c.id, 1, "p1", question(q)), "Canberra");
      }
  });

  it("Pixel talonne Bip de moins d'une seconde : de quoi faire des photo-finish", () => {
    for (const q of QUESTIONS) {
      const ecart = planDuBot("pixel", 1, "p1", q, LIMITE, PLEINE).answeredAtMs - planDuBot("bip", 1, "p1", q, LIMITE, PLEINE).answeredAtMs;
      assert.ok(ecart > 0 && ecart < 1_000, `${q} : ${ecart} ms`);
    }
  });

  it("deux exemplaires d'un caractère ne décident pas la même chose — sinon cinquante bots font sept blocs", () => {
    // Le plan se tire de la partie, de la question ET de l'exemplaire. Sans le
    // dernier, les sept Bip d'une royale répondent à la même milliseconde,
    // avec le même verdict et la même certitude : sept comportements pour
    // cinquante joueurs, et le projecteur n'a plus rien à raconter.
    for (const c of CARACTERES) {
      const heures = new Set(EXEMPLAIRES.map((n) => planDuBot(c.id, n, "p1", "q7", LIMITE, PLEINE).answeredAtMs));
      assert.equal(heures.size, EXEMPLAIRES.length, `${c.id} : ${[...heures].join(", ")}`);
    }
  });

  it("chaque exemplaire garde son caractère : Pixel 3 talonne Bip 3, pas le premier Bip", () => {
    for (const n of EXEMPLAIRES)
      for (const q of QUESTIONS) {
        const ecart = planDuBot("pixel", n, "p1", q, LIMITE, PLEINE).answeredAtMs - planDuBot("bip", n, "p1", q, LIMITE, PLEINE).answeredAtMs;
        assert.ok(ecart > 0 && ecart < 1_000, `Pixel ${n} sur ${q} : ${ecart} ms`);
      }
  });

  it("deux exemplaires qui se trompent « à soi » ne choisissent pas la même mauvaise proposition", () => {
    // Bip se trompe toujours « à soi ». Le troupeau, lui, doit rester groupé :
    // c'est le test des moutons, plus haut dans ce fichier, qui le garde.
    let ensemble = 0;
    let distincts = 0;
    for (const q of QUESTIONS) {
      const un = planDuBot("bip", 1, "p1", q, LIMITE, PLEINE);
      const deux = planDuBot("bip", 2, "p1", q, LIMITE, PLEINE);
      if (un.correct || deux.correct) continue;
      ensemble++;
      if (choixDuBot(un, "bip", 1, "p1", question(q)) !== choixDuBot(deux, "bip", 2, "p1", question(q))) distincts++;
    }
    assert.ok(ensemble > 20, `il faut des erreurs pour le vérifier : ${ensemble}`);
    // Sur trois mauvaises propositions, deux tirages indépendants tombent à
    // côté l'un de l'autre deux fois sur trois. Sans l'exemplaire dans la
    // graine, ils se suivent toujours : zéro.
    assert.ok(distincts > ensemble / 2, `${distincts} choix distincts sur ${ensemble} erreurs communes`);
  });

  it("Watt parie toujours à fond, et Rouille est le seul à laisser passer des questions", () => {
    for (const q of QUESTIONS) assert.equal(planDuBot("watt", 1, "p1", q, LIMITE, PLEINE).confidence, "certain");
    const silences = (id: (typeof CARACTERES)[number]["id"]) => QUESTIONS.filter((q) => !planDuBot(id, 1, "p1", q, LIMITE, PLEINE).repond).length;
    assert.ok(silences("rouille") > 20);
    for (const c of CARACTERES) if (c.id !== "rouille") assert.equal(silences(c.id), 0, c.id);
  });
});

describe("les bots au salon", () => {
  it("entrent dans l'ordre des caractères, et plus aucun quand tous sont là", () => {
    assert.equal(prochainBot(["pierre"])?.id, "bip");
    assert.equal(prochainBot(["pierre", usernameDuBot("bip")])?.id, "boulon");
    assert.equal(prochainBot(CARACTERES.map((c) => usernameDuBot(c.id))), null);
  });

  it("se reconnaissent à leur nom, et seulement eux", () => {
    assert.equal(estBot("bot:bip"), true);
    assert.equal(caractereDe("bot:bip")?.nom, "Bip");
    assert.equal(estBot("pierre"), false);
    assert.equal(caractereDe("bot:inconnu"), null);
  });

  it("portent un numéro d'exemplaire dès le second, et le premier n'en porte pas", () => {
    assert.equal(usernameDuBot("bip"), "bot:bip");
    assert.equal(usernameDuBot("bip", 1), "bot:bip");
    assert.equal(usernameDuBot("bip", 12), "bot:bip#12");
    assert.equal(caractereDe("bot:bip")?.numero, 1);
    assert.equal(caractereDe("bot:bip#12")?.nom, "Bip");
    assert.equal(caractereDe("bot:bip#12")?.numero, 12);
    assert.equal(caractereDe("bot:bip#12")?.username, "bot:bip#12");
  });

  it("continuent d'entrer au-delà du septième quand le mode en admet plus", () => {
    const sept = CARACTERES.map((c) => usernameDuBot(c.id));
    // À sept places, plus personne — c'est le mode classique, et il y reste.
    assert.equal(prochainBot(sept, CARACTERES.length), null);
    // À quarante-neuf, le huitième est le second exemplaire du premier caractère.
    assert.equal(prochainBot(sept, 49)?.username, "bot:bip#2");
    assert.equal(prochainBot([...sept, "bot:bip#2"], 49)?.username, "bot:boulon#2");
  });

  it("assoient quarante-neuf exemplaires distincts, chacun sous sa propre silhouette", () => {
    const places = placesDeBots(49);
    assert.equal(places.length, 49);
    assert.equal(new Set(places.map((p) => p.username)).size, 49);
    for (const [i, c] of CARACTERES.entries()) assert.equal(places[i].username, usernameDuBot(c.id));
    // Couleur et forme : ce à quoi on se repère d'un coup d'œil, dans une
    // colonne de vingt-cinq.
    assert.equal(new Set(places.map((p) => paireDe(lireFigure(p.avatar)!))).size, 49);
  });

  it("ne prennent jamais la silhouette d'une personne présente (Pierre, 11 octobre 2026)", () => {
    const toutes = placesDeBots(49).map((p) => paireDe(lireFigure(p.avatar)!));
    // La personne a pris la silhouette du premier bot, puis celle du vingtième.
    for (const prise of [toutes[0], toutes[19]]) {
      const places = placesDeBots(49, new Set([prise]));
      assert.ok(places.every((p) => paireDe(lireFigure(p.avatar)!) !== prise), prise);
      assert.equal(new Set(places.map((p) => paireDe(lireFigure(p.avatar)!))).size, 49);
    }
    const premier = prochainBot([], CARACTERES.length)!;
    const sienne = paireDe(lireFigure(premier.avatar)!);
    assert.notEqual(paireDe(lireFigure(prochainBot([], CARACTERES.length, new Set([sienne]))!.avatar)!), sienne);
  });

  it("se rhabillent quand une personne arrive sous la silhouette de l'un d'eux", () => {
    // Assis à côté de Pierre, comme au salon : aucun ne lui ressemble.
    const places = placesDeBots(7, new Set([paireDe(figureDe(null, "pierre"))]));
    const prise = lireFigure(places[2].avatar)!;
    // Tony arrive avec la couleur et la forme de Pixel, mais ses yeux à lui.
    const tony = encoderFigure({ ...prise, yeux: prise.yeux === "ronds" ? "points" : "ronds" });
    const joueurs = [{ username: "pierre", avatar: null }, ...places.map((p) => ({ username: p.username, avatar: p.avatar })), { username: "tony", avatar: tony }];
    const reprises = figuresDesBotsAReprendre(joueurs);
    assert.deepEqual(reprises.map((r) => r.username), [places[2].username]);
    assert.notEqual(paireDe(lireFigure(reprises[0].avatar)!), paireDe(prise));
    // Personne d'autre ne bouge, et rien ne bouge quand personne ne se ressemble.
    assert.deepEqual(figuresDesBotsAReprendre(joueurs.filter((j) => j.username !== "tony")), []);
  });

  it("ont de quoi remplir la plus grande royale : autant d'exemplaires que de places, moins l'hôte", () => {
    // Le jour où le plafond d'une royale monte, c'est CE test qui le dit —
    // sinon la royale asseoit moins de bots qu'on lui en demande, en silence.
    assert.ok(
      NOMBRE_MAX_DE_BOTS >= plafondDe("royale") - 1,
      `${NOMBRE_MAX_DE_BOTS} exemplaires pour ${plafondDe("royale") - 1} places de bots : NOMBRE_MAX_DE_BOTS est à relever`,
    );
  });

  it("n'admettent qu'une écriture par exemplaire : rien qui donnerait deux noms au même bot", () => {
    // `bot:bip#1` s'écrirait `bot:bip` ; l'accepter mettrait deux lignes de
    // partie_joueur sur un seul exemplaire, chacune perdant ses vies à part.
    assert.equal(caractereDe("bot:bip#1"), null);
    assert.equal(caractereDe("bot:bip#02"), null);
    assert.equal(caractereDe("bot:bip#"), null);
    assert.equal(caractereDe("bot:bip#2#3"), null);
    assert.equal(caractereDe("bot:bip#deux"), null);
    assert.equal(caractereDe("bot:bip#-2"), null);
  });
});

describe("les bots, sur le sondage de l'arbitre", () => {
  const plan = (repond: boolean, answeredAtMs: number) => ({ repond, correct: true, erreur: "sienne" as const, answeredAtMs, confidence: "medium" as const });
  const bots = [
    { username: "bot:bip", plan: plan(true, 2_000) },
    { username: "bot:watt", plan: plan(true, 3_000) },
    { username: "bot:rouille", plan: plan(false, 1_000) },
    { username: "bot:circuit", plan: plan(true, 9_000) },
  ];

  it("ne font répondre que ceux dont c'est l'heure, qui comptent répondre, et n'ont pas encore répondu", () => {
    // Bip a déjà répondu au sondage d'avant : le réinsérer, c'est une écriture
    // de plus chaque seconde, et une base verrouillée.
    const aJouer = botsQuiRepondent(bots, new Set(["bot:bip"]), 5_000);
    assert.deepEqual(
      aJouer.map((b) => b.username),
      ["bot:watt"],
    );
  });

  it("personne, quand tous ceux dont c'est l'heure ont répondu", () => {
    assert.deepEqual(botsQuiRepondent(bots, new Set(["bot:bip", "bot:watt"]), 5_000), []);
  });
});

describe("l'usure des bots quand le champ se vide", () => {
  it("ne change rien tant que la table est fournie", () => {
    // Une royale à cinquante se joue exactement comme avant : l'usure n'est pas
    // un rééquilibrage des caractères, c'est une pression de fin de partie.
    assert.equal(usureDesBots(50), 1);
    assert.equal(usureDesBots(12), 1);
  });

  it("monte à mesure qu'il reste peu de monde", () => {
    assert.ok(usureDesBots(8) < 1);
    assert.ok(usureDesBots(4) < usureDesBots(8));
    assert.ok(usureDesBots(2) < usureDesBots(4));
  });

  it("ne descend jamais sous son plancher, ni au-dessus de un", () => {
    for (const n of [-5, 0, 1, 2, 3, 7, 13, 50, 500]) {
      const u = usureDesBots(n);
      assert.ok(u >= USURE_MIN_DES_BOTS && u <= 1, `${n} en lice donne ${u}`);
    }
  });

  it("fait douter même celui qui ne tombe pas dans les pièges", () => {
    // LE POINT DE TOUT CECI. Circuit réussit 88 % des questions et les pièges
    // l'AIDENT : à trois bots dont lui, neuf vies mettaient six questions à
    // brûler, et on regardait. L'usure le touche comme les autres.
    const q = (enLice: number) =>
      planDuBot("circuit", 1, "p", "q-circuit-usure", 15_000, enLice);
    const aTablePleine = q(50);
    const aTroisEnLice = q(3);
    assert.equal(aTablePleine.repond, aTroisEnLice.repond, "il répond toujours : c'est son caractère");
    // Le tirage est le même — seule la barre a bougé.
    assert.ok(
      aTablePleine.correct || !aTroisEnLice.correct,
      "l'usure ne peut que rendre une réponse fausse, jamais juste",
    );
  });

  it("ne rend jamais juste une réponse qui était fausse, quel que soit le caractère", () => {
    // L'invariante qui dit que l'usure est bien une usure : elle abaisse une
    // barre, elle ne redistribue rien.
    for (const id of ["bip", "pixel", "boulon", "octet", "watt", "circuit", "rouille"] as const) {
      for (let q = 0; q < 40; q++) {
        const plein = planDuBot(id, 1, "p", `q${q}`, 15_000, 50);
        const rare = planDuBot(id, 1, "p", `q${q}`, 15_000, 2);
        if (!plein.correct) {
          assert.equal(rare.correct, false, `${id} sur q${q} : faux à cinquante, juste à deux`);
        }
      }
    }
  });
});
