import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  APRES_LA_DECISION_MS,
  avanceeDe,
  AVANT_LE_DEPART_MS,
  batailleDe,
  DUREE_DU_PHOTO_FINISH_MS,
  eclairHorsDesVedettes,
  horlogeDe,
  JUSQU_A_LA_DECISION_MS,
  quandLeTempsSeLit,
  TENUE_DE_LA_BATAILLE_MS,
  verdictDe,
} from "./bataille-au-temps";
import { courseDe, type DetailDesPoints, ordreAvantDe } from "./course-au-classement";
import { histoireDe, type QuestionAuProjecteur } from "./reveal";

const JOUEURS = ["toi", "bip", "pixel", "watt"];
/** Bip mène, puis Toi, Pixel et Watt. */
const ORDRE = ["bip", "toi", "pixel", "watt"];
type Rep = [correct: boolean, ms: number];
const reponses = (reps: Record<string, Rep>): QuestionAuProjecteur["reponses"] =>
  Object.fromEntries(
    Object.entries(reps).map(([u, [correct, ms]]) => [u, { correct, ms, choice: correct ? "La Loire" : "La Seine", confidence: "medium" as Confidence }]),
  );
const bataille = (reps: Record<string, Rep>, vitesse: string | null) => batailleDe({ reponses: reponses(reps), ordre: ORDRE, vitesse });

describe("la bataille au temps", () => {
  it("n'a lieu qu'à deux bonnes réponses au moins", () => {
    assert.equal(bataille({ toi: [true, 3_000], bip: [false, 2_000], pixel: [false, 4_000] }, null), null);
    assert.equal(bataille({ toi: [false, 3_000], bip: [false, 2_000] }, null), null);
    assert.notEqual(bataille({ toi: [true, 3_000], pixel: [true, 9_000] }, "toi"), null);
  });

  it("range les couloirs dans le classement d'avant, pas dans l'ordre d'arrivée", () => {
    const b = bataille({ watt: [true, 2_000], pixel: [true, 5_000], toi: [true, 8_000], bip: [false, 1_000] }, "watt")!;
    assert.deepEqual(b.couloirs, ["toi", "pixel", "watt"]);
  });

  it("chacun franchit sa ligne quand l'horloge affiche son vrai temps", () => {
    const b = bataille({ watt: [true, 2_000], pixel: [true, 5_000], toi: [true, 21_000] }, "watt")!;
    for (const u of b.couloirs) {
      assert.ok(Math.abs(horlogeDe(b, b.arrivees[u]) - b.temps[u]) < 1, `${u} arrive à ${b.temps[u]} ms`);
      assert.ok(avanceeDe(b, u, b.arrivees[u] - 50) < 1, `${u} n'y est pas avant`);
      assert.equal(avanceeDe(b, u, b.arrivees[u]), 1);
    }
    assert.ok(b.arrivees.watt < b.arrivees.pixel && b.arrivees.pixel < b.arrivees.toi);
    assert.equal(b.decision, b.arrivees.pixel, "le deuxième décide");
  });

  it("l'horloge ne part qu'une fois les couloirs vus, et ne recule jamais", () => {
    const b = bataille({ watt: [true, 2_000], pixel: [true, 5_000], toi: [true, 21_000] }, "watt")!;
    assert.equal(horlogeDe(b, AVANT_LE_DEPART_MS), 0);
    let avant = -1;
    for (let t = 0; t <= b.duree; t += 20) {
      const h = horlogeDe(b, t);
      assert.ok(h >= avant);
      avant = h;
    }
  });

  it("le deuxième arrive au même moment, quels que soient les temps — sa place ne se devine pas", () => {
    const vite = bataille({ toi: [true, 2_000], pixel: [true, 4_000] }, "toi")!;
    // Un troisième, bien plus lent, n'y change rien : c'est le deuxième qui décide.
    const lent = bataille({ toi: [true, 9_000], pixel: [true, 18_000], watt: [true, 29_000] }, "toi")!;
    assert.equal(vite.decision, AVANT_LE_DEPART_MS + JUSQU_A_LA_DECISION_MS);
    assert.equal(lent.decision, vite.decision);
  });

  it("trente secondes de réponse tiennent à l'écran : les suivants arrivent vite une fois la bataille jouée", () => {
    const b = bataille({ watt: [true, 2_000], pixel: [true, 4_000], toi: [true, 30_000] }, "watt")!;
    assert.ok(b.arrivees.toi - b.decision <= APRES_LA_DECISION_MS + 1);
    assert.equal(b.duree, b.arrivees.toi + TENUE_DE_LA_BATAILLE_MS);
  });

  it("moins de 0,6 s entre les deux premiers : photo-finish, au ralenti, autour des deux arrivées", () => {
    const b = bataille({ toi: [true, 3_400], pixel: [true, 3_000], watt: [true, 12_000] }, "pixel")!;
    assert.ok(b.ralenti);
    assert.ok(b.ralenti.a - b.ralenti.de >= DUREE_DU_PHOTO_FINISH_MS - 1e-6);
    assert.ok(b.ralenti.de < b.arrivees.pixel && b.arrivees.toi <= b.ralenti.a);
    // Les deux lignes, bien séparées à l'écran.
    assert.ok(b.arrivees.toi - b.arrivees.pixel > 600);
    assert.equal(bataille({ toi: [true, 3_600], pixel: [true, 3_000] }, "pixel")!.ralenti, null);
  });

  it("ex æquo : les deux premiers passent ensemble, et personne n'a l'Éclair", () => {
    const b = bataille({ toi: [true, 3_000], pixel: [true, 3_000], watt: [true, 5_000] }, null)!;
    assert.equal(b.exAequo, true);
    assert.equal(b.eclair, null);
    assert.equal(b.arrivees.toi, b.arrivees.pixel);
    assert.ok(b.ralenti);
  });

  it("l'Éclair est celui du barème", () => {
    assert.equal(bataille({ toi: [true, 3_000], pixel: [true, 4_000] }, "toi")!.eclair, "toi");
    assert.equal(bataille({ toi: [true, 3_000], pixel: [true, 4_000] }, null)!.eclair, null);
  });
});

describe("le temps de chacun, sur son panneau", () => {
  const b = bataille({ toi: [true, 2_400], pixel: [true, 2_600], bip: [false, 1_000] }, "toi")!;
  const VERDICT = 9_000;
  const DEBUT = 15_000;

  it("ne se lit, pour qui court la bataille, qu'une fois qu'elle est jouée", () => {
    assert.ok(quandLeTempsSeLit("toi", VERDICT, { b, debut: DEBUT }) > DEBUT + b.decision);
    assert.ok(quandLeTempsSeLit("pixel", VERDICT, { b, debut: DEBUT }) > DEBUT + b.decision);
  });

  it("ni avant le verdict, bataille ou pas : la cacher seulement là où il y en aura une le dirait", () => {
    assert.equal(quandLeTempsSeLit("bip", VERDICT, { b, debut: DEBUT }), VERDICT);
    assert.equal(quandLeTempsSeLit("toi", VERDICT, null), VERDICT);
  });
});

describe("ce que la bataille a donné", () => {
  const b = bataille({ watt: [true, 2_880], pixel: [true, 3_000], toi: [true, 3_400] }, "watt")!;
  it("se dit à qui l'a gagnée, à qui l'a perdue, et à qui regarde", () => {
    assert.equal(verdictDe(b, "watt"), "Éclair : ta réponse était la plus vive, 0,12 s d'avance. +1 !");
    assert.equal(verdictDe(b, "toi"), "Watt a répondu plus vite : 2,88 s contre 3,40 s");
    assert.equal(verdictDe(b, "bip"), "⚡ Éclair pour Watt, 0,12 s devant Pixel");
  });

  it("ex æquo, personne ne l'a", () => {
    assert.equal(verdictDe(bataille({ toi: [true, 3_000], pixel: [true, 3_000] }, null)!, "toi"), "Ex æquo en tête : pas d'Éclair");
  });
});

describe("la bataille dans la course au classement", () => {
  const d = (reponse: number, chrono = 0, serie = 0): DetailDesPoints => ({ retard: 0, reponse, mise: 1, chrono, serie });
  const AVANT = { bip: 30, toi: 28, pixel: 20, watt: 12 };
  const REPONSES = { toi: { correct: true, confidence: "high" as Confidence }, pixel: { correct: true, confidence: "high" as Confidence } };
  const course = (detail: Record<string, DetailDesPoints>, duree?: number) =>
    courseDe({ avant: AVANT, detail, reponses: REPONSES, joueurs: JOUEURS, bataille: duree });

  it("se joue entre les mises et la vague du chrono, qui la paie aussitôt", () => {
    const c = course({ toi: d(10, 1, 2), pixel: d(10, 0, 1), bip: d(5), watt: d(5) }, 4_000);
    const mise = c.vagues.find((v) => v.cle === "mise")!;
    const chrono = c.vagues.find((v) => v.cle === "chrono")!;
    assert.deepEqual(c.bataille, { debut: mise.fin, fin: mise.fin + 4_000 });
    assert.equal(chrono.debut, c.bataille!.fin);
    assert.ok(Math.abs(c.duree - (course({ toi: d(10, 1, 2), pixel: d(10, 0, 1), bip: d(5), watt: d(5) }).duree + 4_000)) < 1e-6);
  });

  it("deux premiers ex æquo : la bataille a lieu, la vague du chrono non, et la série suit", () => {
    const c = course({ toi: d(10, 0, 2), pixel: d(10, 0, 1), bip: d(5), watt: d(5) }, 4_000);
    assert.equal(c.vagues.some((v) => v.cle === "chrono"), false);
    assert.equal(c.vagues.find((v) => v.cle === "serie")!.debut, c.bataille!.fin);
  });

  it("sans bataille, la course ne s'arrête pas", () => {
    const c = course({ toi: d(10), pixel: d(5), bip: d(5), watt: d(5) });
    assert.equal(c.bataille, null);
  });

  it("l'ordre des couloirs est celui que la course tient pour l'ordre d'avant", () => {
    assert.deepEqual(ordreAvantDe(AVANT, JOUEURS), course({ toi: d(10), pixel: d(5), bip: d(5), watt: d(5) }).ordreAvant);
    assert.deepEqual(ordreAvantDe({ a: 3, b: 3, c: 5 }, ["a", "b", "c"]), ["c", "a", "b"]);
  });
});

describe("l'Éclair, collé dans la bataille", () => {
  const q = (reps: Record<string, Rep>, vitesse: string | null): QuestionAuProjecteur => ({
    questionId: "fleuve",
    answer: "La Loire",
    choices: ["La Seine", "La Loire"],
    reponses: reponses(reps),
    points: { toi: 16, pixel: 15, bip: 5 },
    cumul: {},
    vitesse,
  });

  it("quitte les vedettes, que l'album continue de lire telles quelles", () => {
    const h = histoireDe(q({ toi: [true, 3_000], pixel: [true, 4_000], bip: [false, 2_000] }, "toi"), JOUEURS);
    assert.ok(h.vedettes.some((v) => v.sticker.titre === "Éclair"), "l'album le compte toujours");
    const { histoire, eclair } = eclairHorsDesVedettes(h, "toi");
    assert.equal(eclair?.username, "toi");
    assert.equal(eclair?.sticker, h.vedettes.find((v) => v.sticker.titre === "Éclair")!.sticker, "même rareté");
    assert.equal(histoire.vedettes.some((v) => v.sticker.titre === "Éclair"), false);
    assert.deepEqual(
      histoire.vedettes,
      h.vedettes.filter((v) => v.sticker.titre !== "Éclair"),
    );
  });

  it("sans point de vitesse, les vedettes restent ce qu'elles sont", () => {
    const h = histoireDe(q({ toi: [true, 3_000], pixel: [true, 3_000] }, null), JOUEURS);
    assert.deepEqual(eclairHorsDesVedettes(h, null), { histoire: h, eclair: null });
  });
});
