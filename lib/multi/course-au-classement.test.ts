import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scorePlayer } from "@/lib/duel/scoring";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  courseDe,
  type DetailDesPoints,
  detailDe,
  type Evenement,
  ordreDansLaCourse,
  phraseDe,
  scoresDansLaCourse,
  vagueEnCours,
} from "./course-au-classement";

const JOUEURS = ["toi", "bip", "pixel", "watt", "boulon", "circuit"];

/** Le fleuve le plus long : Toi et Pixel ont juste, Bip a tout misé sur la Seine. */
const AVANT = { bip: 38, toi: 35, pixel: 34, watt: 33, boulon: 29, circuit: 27 };
const d = (reponse: number, mise: number, chrono = 0, serie = 0, retard = 0): DetailDesPoints => ({ retard, reponse, mise, chrono, serie });
const DETAIL: Record<string, DetailDesPoints> = {
  toi: d(10, 1, 1),
  pixel: d(10, 2),
  bip: d(5, -5),
  watt: d(5, 1),
  boulon: d(5, 2),
  circuit: d(5, -2),
};
const REPONSES: Record<string, { correct: boolean; confidence: Confidence }> = {
  toi: { correct: true, confidence: "high" },
  pixel: { correct: true, confidence: "certain" },
  bip: { correct: false, confidence: "certain" },
  watt: { correct: false, confidence: "unsure" },
  boulon: { correct: false, confidence: "low" },
  circuit: { correct: false, confidence: "high" },
};

const course = (extra: Partial<Parameters<typeof courseDe>[0]> = {}) =>
  courseDe({ avant: AVANT, detail: DETAIL, reponses: REPONSES, joueurs: JOUEURS, ...extra });
const resume = (e: Evenement) =>
  e.type === "egaliteTete" ? `égalité en tête ${e.qui.join("+")}` : e.type === "tete" ? `tête ${e.qui}` : `${e.type} ${e.qui}>${e.sur}`;

describe("la course au classement", () => {
  it("les vagues suivent l'ordre du barème, et une vague qui ne déplace personne est sautée", () => {
    assert.deepEqual(
      course().vagues.map((v) => v.cle),
      ["reponse", "mise", "chrono"],
    );
  });

  it("chaque dépassement est nommé dans la vague qui le cause, au moment où il a lieu", () => {
    const c = course();
    const [reponse, mise, chrono] = c.vagues;
    assert.deepEqual(reponse.evenements.map(resume), ["depasse toi>bip", "tête toi", "depasse pixel>bip"]);
    assert.deepEqual(mise.evenements.map(resume), ["egalite pixel>toi", "égalité en tête toi+pixel", "depasse watt>bip"]);
    assert.deepEqual(chrono.evenements.map(resume), ["tête toi"]);
    for (const v of c.vagues) for (const e of v.evenements) assert.ok(e.t > v.mouvement && e.t < v.fin, `${resume(e)} dans ${v.cle}`);
  });

  it("un pari perdu fait reculer : c'est celui qui recule qu'on nomme", () => {
    const e = course().evenements.find((x) => x.type === "depasse" && x.qui === "watt");
    assert.ok(e && e.type === "depasse" && e.recule);
    assert.equal(phraseDe(e, "toi"), "Bip recule derrière Watt");
    const avance = course().evenements.find((x) => x.type === "depasse" && x.qui === "toi")!;
    assert.equal(phraseDe(avance, "toi"), "Tu passes devant Bip");
    assert.equal(phraseDe(avance, "bip"), "Toi te double");
  });

  it("une égalité dit si l'on y monte ou si l'on y descend", () => {
    const monte = course().evenements.find((e) => e.type === "egalite")!;
    assert.equal(phraseDe(monte, "toi"), "Pixel revient à ta hauteur");
    // Toi rate avec 😎 et retombe sur Pixel : on n'y « revient » pas, on y redescend.
    const c = courseDe({
      avant: { toi: 30, pixel: 28 },
      detail: { toi: d(5, -2), pixel: d(5, 0) },
      reponses: { toi: { correct: false, confidence: "high" }, pixel: { correct: false, confidence: "medium" } },
      joueurs: ["toi", "pixel"],
    });
    const descend = c.evenements.find((e) => e.type === "egalite")!;
    assert.equal(phraseDe(descend, "toi"), "Tu redescends à égalité avec Pixel");
    assert.equal(phraseDe(descend, "pixel"), "Toi redescend à ta hauteur");
  });

  it("le ralenti, une seule fois : autour de la première prise de tête", () => {
    const c = course();
    assert.equal(c.vagues.filter((v) => v.lent).length, 1);
    const prise = c.evenements.find((e) => e.type === "tete")!;
    assert.ok(c.ralenti && prise.t >= c.ralenti.de && prise.t <= c.ralenti.a);
  });

  it("une égalité en tête se dit, et la vague suivante la tranche : la tête est reprise", () => {
    const reprise = course().vagues[2].evenements[0];
    assert.ok(reprise.type === "tete" && reprise.reprend);
    assert.equal(phraseDe(reprise, "toi"), "Tu reprends la tête");
  });

  it("à la fin de la course, chacun a exactement ses points — et au départ, ceux d'avant", () => {
    const c = course();
    assert.deepEqual(scoresDansLaCourse(c, AVANT, JOUEURS, 0), AVANT);
    const fin = scoresDansLaCourse(c, AVANT, JOUEURS, c.duree);
    for (const u of JOUEURS) {
      const total = Object.values(DETAIL[u]).reduce((a, b) => a + b, 0);
      assert.equal(fin[u], AVANT[u as keyof typeof AVANT] + total, u);
    }
  });

  it("pendant une vague, les barres partent ensemble et avancent à la même vitesse", () => {
    const c = course();
    const reponse = c.vagues[0];
    // Avant le ralenti : 2 points parcourus par tout le monde.
    const t = reponse.mouvement + 200;
    const s = scoresDansLaCourse(c, AVANT, JOUEURS, t);
    assert.equal(s.toi - AVANT.toi, s.bip - AVANT.bip);
    assert.ok(s.toi - AVANT.toi > 0);
    assert.equal(vagueEnCours(c, t)?.cle, "reponse");
  });

  it("à égalité, l'ordre d'avant la question départage l'écran", () => {
    const c = course();
    const apresLesMises = scoresDansLaCourse(c, AVANT, JOUEURS, c.vagues[1].fin);
    assert.equal(apresLesMises.toi, apresLesMises.pixel);
    assert.deepEqual(ordreDansLaCourse(c, apresLesMises).slice(0, 2), ["toi", "pixel"]);
  });

  it("à la première question, les barres courent mais rien n'est annoncé ni ralenti", () => {
    const zero = Object.fromEntries(JOUEURS.map((u) => [u, 0]));
    const c = courseDe({ avant: zero, detail: DETAIL, reponses: REPONSES, joueurs: JOUEURS, premiere: true });
    assert.equal(c.evenements.length, 0);
    assert.equal(c.ralenti, null);
    assert.ok(c.duree > 0);
  });

  it("un joueur parti court aussi, mais aucun croisement ne le nomme", () => {
    const c = course({ partis: ["bip"] });
    assert.ok(!c.evenements.some((e) => e.type !== "tete" && e.type !== "egaliteTete" && (e.qui === "bip" || e.sur === "bip")));
  });

  it("les mises disent leur barème : les plus lourdes d'abord", () => {
    assert.equal(course().vagues[1].regle, "🎯 raté −5 · 🎯 juste +2 · 🎲 raté +2");
  });
});

describe("le détail du barème, rangé par vague", () => {
  it("sa somme fait les points de la question, saignée et silences compris", () => {
    const limite = 10_000;
    const s = scorePlayer(
      ["q1", "q2", "q3", "q4"],
      [
        { username: "a", questionId: "q1", correct: true, answeredAtMs: 2_000, confidence: "certain" },
        // En retard : la saignée mord sur le score d'avant.
        { username: "a", questionId: "q2", correct: true, answeredAtMs: 19_000, stakedAtMs: 19_000, confidence: "high" },
        // q3 sans réponse : le silence saigne aussi.
        { username: "a", questionId: "q4", correct: false, answeredAtMs: 3_000, confidence: "low" },
      ],
      () => limite,
      (qid) => qid === "q1",
    );
    let avant = 0;
    for (const qid of ["q1", "q2", "q3", "q4"]) {
      const q = s.perQuestion.get(qid)!;
      const detail = detailDe(q);
      assert.equal(Object.values(detail).reduce((x, y) => x + y, 0), q.cumul - avant, qid);
      avant = q.cumul;
    }
    assert.ok(detailDe(s.perQuestion.get("q2")!).retard < 0, "la saignée a sa vague");
    assert.ok(detailDe(s.perQuestion.get("q3")!).retard < 0, "celle d'un silence aussi");
    assert.equal(detailDe(s.perQuestion.get("q2")!).serie, 1, "la série a la sienne");
    assert.equal(detailDe(s.perQuestion.get("q3")!).reponse, 0, "un silence ne rapporte pas la base");
  });
});
