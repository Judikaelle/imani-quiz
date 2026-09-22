import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { tirage } from "@/lib/reveal/rarete";
import { botsQuiRepondent, CARACTERES, caractereDe, choixDuBot, estBot, planDuBot, prochainBot, usernameDuBot } from "./bots";

const LIMITE = 15_000;
/** Assez de questions pour que chaque caractère montre ce qu'il fait. */
const QUESTIONS = Array.from({ length: 200 }, (_, i) => `q${i}`);
const estUnPiege = (qid: string) => tirage(`p1:${qid}:piege`) < 0.2;
const question = (id: string) => ({ id, answer: "Canberra", choices: ["Sydney", "Canberra", "Melbourne", "Perth"] });

describe("les bots du Multijoueur", () => {
  it("décident toujours la même chose pour la même question — l'arbitre les rejoue chaque seconde", () => {
    for (const c of CARACTERES) assert.deepEqual(planDuBot(c.id, "p1", "q7", LIMITE), planDuBot(c.id, "p1", "q7", LIMITE));
  });

  it("ne dépassent jamais le chrono, même au plus court : un bot ne paie pas de saignée", () => {
    // Rouille répond jusqu'à 13 s : au cran de 10 s, seule la borne le retient.
    for (const limite of [10_000, LIMITE])
      for (const c of CARACTERES)
        for (const q of QUESTIONS) {
          const p = planDuBot(c.id, "p1", q, limite);
          assert.ok(p.answeredAtMs < limite, `${c.id} sur ${q} à ${limite} ms : ${p.answeredAtMs} ms`);
        }
  });

  it("sur un piège, tous se trompent sauf Circuit — envers et contre tous", () => {
    const pieges = QUESTIONS.filter(estUnPiege);
    assert.ok(pieges.length > 10, "il faut des pièges pour le vérifier");
    for (const q of pieges)
      for (const c of CARACTERES) assert.equal(planDuBot(c.id, "p1", q, LIMITE).correct, c.id === "circuit", `${c.id} sur ${q}`);
  });

  it("les moutons qui se trompent se retrouvent sur la même mauvaise réponse", () => {
    let ensemble = 0;
    for (const q of QUESTIONS) {
      const b = planDuBot("boulon", "p1", q, LIMITE);
      const o = planDuBot("octet", "p1", q, LIMITE);
      if (b.correct || o.correct) continue;
      assert.equal(choixDuBot(b, "boulon", "p1", question(q)), choixDuBot(o, "octet", "p1", question(q)));
      ensemble++;
    }
    assert.ok(ensemble > 50);
  });

  it("une erreur n'est jamais la bonne réponse", () => {
    for (const c of CARACTERES)
      for (const q of QUESTIONS) {
        const p = planDuBot(c.id, "p1", q, LIMITE);
        if (!p.correct) assert.notEqual(choixDuBot(p, c.id, "p1", question(q)), "Canberra");
      }
  });

  it("Pixel talonne Bip de moins d'une seconde : de quoi faire des photo-finish", () => {
    for (const q of QUESTIONS) {
      const ecart = planDuBot("pixel", "p1", q, LIMITE).answeredAtMs - planDuBot("bip", "p1", q, LIMITE).answeredAtMs;
      assert.ok(ecart > 0 && ecart < 1_000, `${q} : ${ecart} ms`);
    }
  });

  it("Watt parie toujours à fond, et Rouille est le seul à laisser passer des questions", () => {
    for (const q of QUESTIONS) assert.equal(planDuBot("watt", "p1", q, LIMITE).confidence, "certain");
    const silences = (id: (typeof CARACTERES)[number]["id"]) => QUESTIONS.filter((q) => !planDuBot(id, "p1", q, LIMITE).repond).length;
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
